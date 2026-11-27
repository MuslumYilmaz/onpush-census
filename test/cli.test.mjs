// The command-line contract: output formats, the --fail-on gate, --exclude, --include-tests, --version and usage errors.
// Fixtures: test/fixtures/cli/good holds only ready components, test/fixtures/cli/bad one blocked component plus a
// blocked test host in a .spec.ts file.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const bin = fileURLToPath(new URL('../bin/onpush-census.mjs', import.meta.url));
const patterns = fileURLToPath(new URL('./fixtures/patterns', import.meta.url));
const good = fileURLToPath(new URL('./fixtures/cli/good', import.meta.url));
const bad = fileURLToPath(new URL('./fixtures/cli/bad', import.meta.url));
const pkg = JSON.parse(await fs.readFile(new URL('../package.json', import.meta.url), 'utf8'));

function run(args) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [bin, ...args], { stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    let err = '';
    child.stdout.on('data', (d) => { out += d; });
    child.stderr.on('data', (d) => { err += d; });
    child.on('error', reject);
    child.on('close', (code) => resolve({ code, out, err }));
  });
}

test('--json output is complete when stdout is a pipe', async () => {
  // Writes to a pipe beyond its buffer (64 KB) are asynchronous, so exiting right after a large write loses the tail.
  const { code, out } = await run([patterns, '--json']);
  assert.equal(code, 0);
  assert.ok(out.length > 65536, `the fixture output must exceed one pipe buffer to test this (${out.length} bytes)`);
  const json = JSON.parse(out);
  assert.equal(json.totals.components, 203);
  assert.deepEqual(json.gate, { fail_on: [], components: 0, exit_code: 0 });
});

test('without --fail-on the exit code is 0 even with blocked components', async () => {
  const { code, out } = await run([bad]);
  assert.equal(code, 0);
  assert.match(out, /\| blocked \| 1 \|/);
  assert.doesNotMatch(out, /Gate --fail-on/);
});

test('--fail-on blocked exits 1 on a blocked component and prints the gate line', async () => {
  const { code, out } = await run([bad, '--fail-on', 'blocked']);
  assert.equal(code, 1);
  assert.match(out, /^Gate --fail-on blocked: 1 component, exit code 1\.$/m);
  assert.match(out, /- \*\*BlockedComponent\*\* — src\/app\/blocked\.component\.ts:\d+/);
  assert.match(out, /R1-async-write/);
});

test('--fail-on blocked exits 0 on ready components', async () => {
  const { code, out } = await run([good, '--fail-on=blocked']);
  assert.equal(code, 0);
  assert.match(out, /\| ready \| 2 \| 100% \|/);
  assert.match(out, /^Gate --fail-on blocked: 0 components, exit code 0\.$/m);
});

test('--fail-on takes a comma-separated list and ignores verdicts not on it', async () => {
  const { code } = await run([bad, '--fail-on', 'probable,unknown']);
  assert.equal(code, 0);
});

test('--json carries the gate and the exit code follows --fail-on', async () => {
  const { code, out } = await run([bad, '--json', '--fail-on', 'blocked']);
  assert.equal(code, 1);
  const json = JSON.parse(out);
  assert.deepEqual(json.gate, { fail_on: ['blocked'], components: 1, exit_code: 1 });
  assert.equal(json.totals.blocked, 1);
});

test('--format sarif reports one result per non-ready component at its declaration', async () => {
  const { code, out } = await run([bad, '--format', 'sarif']);
  assert.equal(code, 0);
  const sarif = JSON.parse(out);
  assert.equal(sarif.version, '2.1.0');
  const run0 = sarif.runs[0];
  assert.equal(run0.tool.driver.name, 'onpush-census');
  assert.equal(run0.tool.driver.version, pkg.version);
  assert.deepEqual(run0.tool.driver.rules.map((r) => [r.id, r.defaultConfiguration.level]), [['blocked', 'error'], ['probable', 'warning'], ['unknown', 'note']]);
  assert.equal(run0.results.length, 1);
  const [result] = run0.results;
  assert.equal(result.ruleId, 'blocked');
  assert.equal(result.level, 'error');
  assert.match(result.message.text, /^BlockedComponent is blocked for OnPush: R1-async-write/);
  assert.equal(result.locations[0].physicalLocation.artifactLocation.uri, 'src/app/blocked.component.ts');
  assert.ok(result.locations[0].physicalLocation.region.startLine >= 1);
  assert.ok(run0.originalUriBaseIds['%SRCROOT%'].uri.startsWith('file://'));
  assert.ok(run0.originalUriBaseIds['%SRCROOT%'].uri.endsWith('/'));
  const clean = JSON.parse((await run([good, '--format', 'sarif'])).out);
  assert.equal(clean.runs[0].results.length, 0);
});

test('--out writes the report to a file and keeps stdout empty', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'onpush-census-'));
  const file = path.join(dir, 'report.sarif');
  const { code, out, err } = await run([bad, '--format', 'sarif', '--out', file, '--fail-on', 'blocked']);
  assert.equal(code, 1);
  assert.equal(out, '');
  assert.match(err, /written /);
  const sarif = JSON.parse(await fs.readFile(file, 'utf8'));
  assert.equal(sarif.runs[0].results.length, 1);
  assert.equal(sarif.runs[0].invocations[0].exitCode, 1);
  await fs.rm(dir, { recursive: true, force: true });
});

test('--include-tests also judges components in test files', async () => {
  const skipped = JSON.parse((await run([bad, '--json'])).out);
  const included = JSON.parse((await run([bad, '--json', '--include-tests'])).out);
  assert.equal(skipped.totals.components, 1);
  assert.equal(included.totals.components, 2);
  assert.equal(included.totals.blocked, 2);
  assert.ok(included.components.some((c) => c.class === 'SpecHostComponent'));
});

test('--exclude skips a directory by name at any depth or by path from the root', async () => {
  for (const args of [['--exclude', 'app'], ['--exclude=src/app'], ['--exclude', 'vendor,app']]) {
    const { code, out } = await run([bad, ...args, '--fail-on', 'blocked']);
    assert.equal(code, 0, args.join(' '));
    assert.match(out, /· 0 components/);
  }
  const { code, out } = await run([bad, '--exclude', 'src/other', '--fail-on', 'blocked']);
  assert.equal(code, 1);
  assert.match(out, /· 1 components/);
});

test('--version prints the package version and --help the usage', async () => {
  const version = await run(['--version']);
  assert.equal(version.code, 0);
  assert.equal(version.out.trim(), pkg.version);
  const help = await run(['--help']);
  assert.equal(help.code, 0);
  assert.match(help.out, /^Usage: onpush-census \[path\] \[options\]/);
  assert.match(help.out, /--fail-on <verdicts>/);
  assert.match(help.out, /--exclude <dir>/);
});

test('usage errors exit with code 2 and say what is wrong', async () => {
  const cases = [
    [[bad, '--fail-on', 'nope'], /--fail-on accepts blocked, probable, unknown/],
    [[bad, '--format', 'xml'], /--format must be one of text, json, sarif/],
    [[bad, '--bogus'], /unknown option --bogus/],
    [[bad, '--fail-on'], /--fail-on needs a value/],
    [[bad, '--major', 'x'], /--major needs a whole number/],
    [[path.join(bad, 'missing')], /does not exist/],
    [[bad, good], /one path expected/],
  ];
  for (const [args, message] of cases) {
    const { code, err } = await run(args);
    assert.equal(code, 2, args.join(' '));
    assert.match(err, message);
  }
});
