import assert from 'node:assert/strict';
import test from 'node:test';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const runScript = path.join(root, 'scripts', 'action', 'run.sh');
const cli = `node ${path.join(root, 'bin', 'onpush-census.mjs')}`;

function runAction(fixture, env = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'onpush-action-'));
  const output = path.join(dir, 'output.txt');
  const summary = path.join(dir, 'summary.md');
  const sarif = path.join(dir, 'report.sarif');
  fs.writeFileSync(output, '');
  fs.writeFileSync(summary, '');
  const result = spawnSync('bash', [runScript], {
    cwd: root,
    encoding: 'utf8',
    env: {
      ...process.env,
      ONPUSH_CENSUS_BIN: cli,
      INPUT_PATH: path.join(root, 'test', 'fixtures', 'cli', fixture),
      INPUT_FAIL_ON: 'blocked',
      INPUT_EXCLUDE: '',
      INPUT_INCLUDE_TESTS: 'false',
      INPUT_MAJOR: '',
      INPUT_VERSION: '0.2',
      INPUT_SARIF_FILE: sarif,
      GITHUB_OUTPUT: output,
      GITHUB_STEP_SUMMARY: summary,
      ...env,
    },
  });
  const outputs = Object.fromEntries(fs.readFileSync(output, 'utf8').trim().split('\n').filter(Boolean).map((line) => line.split('=')));
  return { status: result.status, stdout: result.stdout, stderr: result.stderr, outputs, summary: fs.readFileSync(summary, 'utf8'), sarif, dir };
}

test('the action step writes outputs, a job summary and SARIF for a ready workspace and exits 0', (t) => {
  const run = runAction('good');
  t.after(() => fs.rmSync(run.dir, { recursive: true, force: true }));
  assert.equal(run.status, 0, run.stderr);
  assert.equal(run.outputs.blocked, '0');
  assert.equal(run.outputs.ready, '2');
  assert.equal(run.outputs.gated, '0');
  assert.equal(run.outputs['exit-code'], '0');
  assert.equal(run.outputs['sarif-file'], run.sarif);
  assert.match(run.summary, /## OnPush readiness \(onpush-census \d/);
  assert.match(run.summary, /\| ready \| 2 \| 100% \|/);
  assert.match(run.summary, /frontendatlas\.com\/research\/angular-onpush-readiness/);
  assert.doesNotMatch(run.summary, /### Blocked/);
  const sarif = JSON.parse(fs.readFileSync(run.sarif, 'utf8'));
  assert.equal(sarif.version, '2.1.0');
});

test('a blocked component surfaces in the outputs and the summary; the step itself succeeds so the SARIF upload still runs and the gate step fails the job', (t) => {
  const run = runAction('bad');
  t.after(() => fs.rmSync(run.dir, { recursive: true, force: true }));
  assert.equal(run.status, 0, run.stderr);
  assert.ok(Number(run.outputs.blocked) >= 1);
  assert.equal(run.outputs.gated, run.outputs.blocked);
  assert.equal(run.outputs['exit-code'], '1');
  assert.match(run.summary, /Gate `fail-on: blocked`/);
  assert.match(run.summary, /### Blocked/);
  assert.match(run.summary, /\.component\.ts:\d+/);
});

test('without fail-on the step reports and exits 0; exclude and include-tests reach the CLI', (t) => {
  const run = runAction('bad', { INPUT_FAIL_ON: '', INPUT_EXCLUDE: 'vendor, src/legacy\nmore', INPUT_INCLUDE_TESTS: 'true' });
  t.after(() => fs.rmSync(run.dir, { recursive: true, force: true }));
  assert.equal(run.status, 0, run.stderr);
  assert.equal(run.outputs['exit-code'], '0');
  const sarif = JSON.parse(fs.readFileSync(run.sarif, 'utf8'));
  const commandLine = sarif.runs[0].invocations[0].commandLine;
  assert.match(commandLine, /--exclude vendor --exclude src\/legacy --exclude more/);
  assert.match(commandLine, /--include-tests/);
  assert.doesNotMatch(commandLine, /--fail-on/);
});

test('a usage error stops the step with the CLI exit code and no summary', (t) => {
  const run = runAction('bad', { INPUT_FAIL_ON: 'nonsense' });
  t.after(() => fs.rmSync(run.dir, { recursive: true, force: true }));
  assert.equal(run.status, 2);
  assert.equal(run.summary, '');
  assert.match(run.stdout, /::error title=onpush-census::/);
  assert.match(run.stderr, /--fail-on accepts/);
});

test('action.yml is well-formed: composite, pinned actions, every output mapped from the census step', () => {
  const yaml = fs.readFileSync(path.join(root, 'action.yml'), 'utf8');
  assert.match(yaml, /^runs:\n  using: 'composite'/m);
  for (const uses of yaml.match(/uses: \S+/g)) assert.match(uses, /@[0-9a-f]{40}$/, `${uses} is not pinned to a commit SHA`);
  const outputs = [...yaml.matchAll(/^  ([a-z-]+):\n    description: .*\n    value: \$\{\{ steps\.census\.outputs\.([a-z-]+) \}\}/gm)];
  assert.ok(outputs.length >= 9);
  for (const [, name, source] of outputs) assert.equal(name, source);
  assert.match(yaml, /branding:\n  icon: '\w+'\n  color: '\w+'/);
  // GitHub Marketplace refuses an action whose description is 125 characters or longer.
  assert.ok(yaml.match(/^description: '(.*)'$/m)[1].length < 125, 'description too long for the Marketplace');
  assert.equal(execFileSync('bash', ['-n', runScript], { encoding: 'utf8' }), '');
});
