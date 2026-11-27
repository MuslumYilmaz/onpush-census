#!/usr/bin/env node
// onpush-census: is this Angular workspace ready for OnPush?
// Reads every @Component with the TypeScript compiler API and every template with Angular's own parser, applies six
// documented rules and prints one verdict per component with the line of code behind it. Nothing is executed.
//
//   npx onpush-census [path] [--format text|json|sarif] [--out <file>] [--fail-on <verdicts>] [--exclude <dir>]
//                     [--major <n>] [--include-tests] [--classify-onpush] [--version] [--help]
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { inventory } from '../scripts/lib/inventory.mjs';
import { classifyRepo } from '../scripts/lib/classify.mjs';

const REPO_URL = 'https://github.com/MuslumYilmaz/onpush-census';
const VERDICTS = ['blocked', 'probable', 'unknown'];
const FORMATS = ['text', 'json', 'sarif'];
const VALUE_FLAGS = new Set(['format', 'out', 'fail-on', 'exclude', 'major']);
const BOOLEAN_FLAGS = new Set(['json', 'include-tests', 'classify-onpush', 'version', 'help']);
const USAGE = `Usage: onpush-census [path] [options]

Reads every @Component under <path> (default: the current directory) and prints one OnPush verdict per
component: ready, probable, blocked or unknown. Components already on OnPush are listed, not judged.

Options:
  --format <text|json|sarif>  Output format (default: text). --json is short for --format json.
  --out <file>                Write the output to a file instead of stdout.
  --fail-on <verdicts>        Exit with code 1 when any component has one of these verdicts, comma-separated
                              from blocked, probable and unknown. Without it the exit code is always 0.
  --exclude <dir>             Skip a directory: a name matched at any depth (vendor) or a path from <path>
                              (src/legacy). Repeatable. node_modules, dist, coverage and friends are always skipped.
  --major <n>                 Angular major version, when package.json does not name @angular/core.
  --include-tests             Also judge components declared in test files.
  --classify-onpush           Judge components that already declare OnPush as if they did not.
  --version                   Print the version and exit.
  --help                      Print this help and exit.

Exit codes: 0 done, 1 a verdict listed in --fail-on occurred, 2 wrong usage.
Rules, verdicts and validation: ${REPO_URL}`;

function fail(message) { process.stderr.write(`onpush-census: ${message}\nRun onpush-census --help for usage.\n`); process.exit(2); }

const argv = process.argv.slice(2);
const flags = {};
const positional = [];
const exclude = [];
for (let i = 0; i < argv.length; i++) {
  const arg = argv[i];
  if (arg === '-h') { flags.help = true; continue; }
  if (arg === '-v') { flags.version = true; continue; }
  if (!arg.startsWith('--')) { positional.push(arg); continue; }
  const eq = arg.indexOf('=');
  const key = eq === -1 ? arg.slice(2) : arg.slice(2, eq);
  let value = eq === -1 ? undefined : arg.slice(eq + 1);
  if (VALUE_FLAGS.has(key)) {
    if (value === undefined) { value = argv[i + 1]; if (value === undefined || value.startsWith('--')) fail(`--${key} needs a value`); i++; }
    if (key === 'exclude') { exclude.push(...value.split(',').map((s) => s.trim()).filter(Boolean)); continue; }
    flags[key] = value;
  } else if (BOOLEAN_FLAGS.has(key)) {
    if (value !== undefined) fail(`--${key} takes no value`);
    flags[key] = true;
  } else fail(`unknown option --${key}`);
}

const pkg = JSON.parse(await fs.readFile(new URL('../package.json', import.meta.url), 'utf8'));
if (flags.help) { console.log(USAGE); process.exit(0); }
if (flags.version) { console.log(pkg.version); process.exit(0); }
if (positional.length > 1) fail(`one path expected, got ${positional.length}`);
const format = flags.json ? 'json' : (flags.format || 'text');
if (!FORMATS.includes(format)) fail(`--format must be one of ${FORMATS.join(', ')}`);
if (flags.json && flags.format && flags.format !== 'json') fail('--json and --format disagree');
const failOn = flags['fail-on'] ? flags['fail-on'].split(',').map((s) => s.trim()).filter(Boolean) : [];
for (const v of failOn) if (!VERDICTS.includes(v)) fail(`--fail-on accepts ${VERDICTS.join(', ')}; got "${v}"`);
if (flags.major !== undefined && !/^\d+$/.test(flags.major)) fail(`--major needs a whole number, got "${flags.major}"`);
const root = path.resolve(positional[0] || '.');
try { if (!(await fs.stat(root)).isDirectory()) fail(`${root} is not a directory`); } catch (e) { if (e?.code === 'ENOENT') fail(`${root} does not exist`); throw e; }

async function detectMajor(dir) {
  try {
    const p = JSON.parse(await fs.readFile(path.join(dir, 'package.json'), 'utf8'));
    const v = (p.dependencies || {})['@angular/core'] || (p.devDependencies || {})['@angular/core'] || '';
    const m = String(v).match(/(\d+)/);
    if (m) return Number(m[1]);
  } catch {}
  return null;
}
const major = flags.major !== undefined ? Number(flags.major) : await detectMajor(root);
const includeTests = !!flags['include-tests'];
const inv = await inventory(root, { rootMajor: major, exclude });
if (!includeTests) inv.components = inv.components.filter((c) => !c.is_test);
const results = await classifyRepo(root, inv, { classifyOnPush: !!flags['classify-onpush'], exclude, includeTests });
const classified = results.filter((r) => r.verdict !== 'onpush');
const count = (v) => results.filter((r) => r.verdict === v).length;
const pct = (n, d) => (d ? `${(100 * n / d).toFixed(0)}%` : '-');
const failing = results.filter((r) => failOn.includes(r.verdict));
const exitCode = failing.length ? 1 : 0;
const gate = { fail_on: failOn, components: failing.length, exit_code: exitCode };
const totals = { components: results.length, onpush: count('onpush'), ready: count('ready'), probable: count('probable'), blocked: count('blocked'), unknown: count('unknown') };
const explain = (r) => r.reasons.filter((x) => x.rule.startsWith('R')).map((x) => `${x.rule}: ${x.detail}${x.line ? ` (${x.file || r.file}:${x.line})` : ''}`).concat(r.child_reasons.map((x) => `${x.rule}: ${x.detail}`));

let out;
if (format === 'json') {
  out = JSON.stringify({ root, angular_major: major, generated: new Date().toISOString(), totals, gate, components: results }, null, 1) + '\n';
} else if (format === 'sarif') {
  out = JSON.stringify(toSarif(), null, 1) + '\n';
} else {
  out = toText();
}
if (flags.out) {
  await fs.writeFile(flags.out, out);
  process.stderr.write(`written ${flags.out}\n`);
} else {
  // Wait for the write to finish: exiting right after a large write to a pipe drops everything past 64 KB.
  await new Promise((resolve) => process.stdout.write(out, resolve));
}
process.exitCode = exitCode;

function toText() {
  const L = [];
  L.push(`# OnPush readiness: ${path.basename(root)}`, '', `Angular ${major ?? '?'} · ${results.length} components${includeTests ? '' : ' (test files skipped)'} · ${count('onpush')} already OnPush`, '');
  L.push('| Verdict | Components | Share of the rest |', '|---|---|---|');
  for (const v of ['ready', 'probable', 'blocked', 'unknown']) L.push(`| ${v} | ${count(v)} | ${pct(count(v), classified.length)} |`);
  L.push('', 'ready = every change the template can show arrives through an OnPush trigger · probable = depends on something a reader should check (service state, detectChanges, form streams, templates handed on) · blocked = a change path no trigger covers · unknown = the code needed to decide is not available', '');
  if (failOn.length) L.push(`Gate --fail-on ${failOn.join(',')}: ${failing.length} component${failing.length === 1 ? '' : 's'}, exit code ${exitCode}.`, '');
  for (const v of ['blocked', 'probable', 'unknown']) {
    const list = results.filter((r) => r.verdict === v);
    if (!list.length) continue;
    L.push(`## ${v} (${list.length})`, '');
    for (const r of list) {
      L.push(`- **${r.class}** — ${r.file}:${r.line}`);
      const lines = explain(r);
      for (const e of lines.slice(0, 4)) L.push(`  - ${e}`);
      if (lines.length > 4) L.push(`  - … ${lines.length - 4} more`);
    }
    L.push('');
  }
  const notes = results.flatMap((r) => r.notes.map((n) => n.note));
  if (notes.length) { const c = {}; for (const n of notes) c[n] = (c[n] || 0) + 1; L.push('## Noted but not counted', '', ...Object.entries(c).sort((a, b) => b[1] - a[1]).map(([k, v]) => `- ${k}: ${v}`), ''); }
  L.push(`Generated by onpush-census ${pkg.version} on ${new Date().toISOString().slice(0, 10)}. Every verdict is a static reading of the code; nothing was executed. Method and validation: ${REPO_URL}`);
  return L.join('\n') + '\n';
}

// SARIF 2.1.0: one result per component whose verdict is not ready, at the component's declaration.
// blocked = error, probable = warning, unknown = note. The exit code still follows --fail-on only.
function toSarif() {
  const LEVEL = { blocked: 'error', probable: 'warning', unknown: 'note' };
  const SHORT = {
    blocked: 'The template shows data that can change through a path no OnPush trigger covers.',
    probable: 'The template depends on something that may change without an OnPush trigger, but the code alone cannot settle it.',
    unknown: 'The code needed to decide is not available: dynamic template, missing template file, library base class or a template that does not parse.',
  };
  const rules = VERDICTS.map((id) => ({ id, name: id[0].toUpperCase() + id.slice(1), shortDescription: { text: SHORT[id] }, helpUri: `${REPO_URL}#what-the-verdicts-mean`, defaultConfiguration: { level: LEVEL[id] } }));
  const sarifResults = results.filter((r) => LEVEL[r.verdict]).map((r) => {
    const reasons = explain(r);
    return {
      ruleId: r.verdict,
      level: LEVEL[r.verdict],
      message: { text: `${r.class} is ${r.verdict} for OnPush${reasons.length ? `: ${reasons.join('; ')}` : ''}` },
      locations: [{ physicalLocation: { artifactLocation: { uri: r.file, uriBaseId: '%SRCROOT%' }, region: { startLine: r.line || 1 } } }],
      properties: { class: r.class, verdict: r.verdict, own_verdict: r.own_verdict, reasons },
    };
  });
  return {
    $schema: 'https://json.schemastore.org/sarif-2.1.0.json',
    version: '2.1.0',
    runs: [{
      tool: { driver: { name: 'onpush-census', version: pkg.version, informationUri: REPO_URL, rules } },
      originalUriBaseIds: { '%SRCROOT%': { uri: pathToFileURL(root).href.replace(/\/?$/, '/') } },
      invocations: [{ executionSuccessful: true, exitCode, commandLine: ['onpush-census', ...argv].join(' ') }],
      results: sarifResults,
      properties: { angular_major: major, totals, gate },
    }],
  };
}
