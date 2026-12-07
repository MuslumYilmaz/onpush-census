#!/usr/bin/env node
// Turns the SARIF report of one run into step outputs and a job summary.
//   node summarize.mjs <sarif-file> <exit-code>
// Writes to $GITHUB_OUTPUT and $GITHUB_STEP_SUMMARY when they are set; prints the summary otherwise.
import fs from 'node:fs';

const REPORT_URL = 'https://frontendatlas.com/research/angular-onpush-readiness';
const REPO_URL = 'https://github.com/MuslumYilmaz/onpush-census';
const [sarifFile, exitArg] = process.argv.slice(2);
if (!sarifFile) { console.error('usage: summarize.mjs <sarif-file> <exit-code>'); process.exit(2); }

const sarif = JSON.parse(fs.readFileSync(sarifFile, 'utf8'));
const run = sarif.runs?.[0];
const totals = run?.properties?.totals;
const gate = run?.properties?.gate || { fail_on: [], components: 0, exit_code: Number(exitArg || 0) };
if (!run || !totals) { console.error(`summarize.mjs: ${sarifFile} carries no onpush-census totals.`); process.exit(2); }
const exitCode = Number(exitArg ?? gate.exit_code ?? 0);
const version = run.tool?.driver?.version || '';
const major = run.properties?.angular_major;
const rest = totals.components - totals.onpush;
const share = (n) => (rest ? `${Math.round((100 * n) / rest)}%` : '-');

const outputs = {
  'sarif-file': sarifFile,
  components: totals.components, onpush: totals.onpush, ready: totals.ready, probable: totals.probable,
  blocked: totals.blocked, unknown: totals.unknown, gated: gate.components, 'exit-code': exitCode,
};
if (process.env.GITHUB_OUTPUT) {
  fs.appendFileSync(process.env.GITHUB_OUTPUT, Object.entries(outputs).map(([key, value]) => `${key}=${value}\n`).join(''));
}

const results = Array.isArray(run.results) ? run.results : [];
const firstReason = (result) => {
  const reasons = result.properties?.reasons;
  return Array.isArray(reasons) && reasons.length ? reasons[0] : '';
};
const listed = results.filter((r) => r.ruleId === 'blocked').slice(0, 10);
const lines = [
  `## OnPush readiness (onpush-census${version ? ` ${version}` : ''})`,
  '',
  `Angular ${major ?? '?'} · ${totals.components} components · ${totals.onpush} already OnPush`,
  '',
  '| Verdict | Components | Share of the rest |',
  '|---|---|---|',
  ...['ready', 'probable', 'blocked', 'unknown'].map((v) => `| ${v} | ${totals[v]} | ${share(totals[v])} |`),
  '',
];
if (gate.fail_on?.length) {
  lines.push(`Gate \`fail-on: ${gate.fail_on.join(',')}\`: ${gate.components} component${gate.components === 1 ? '' : 's'}, exit code ${exitCode}.`, '');
}
if (listed.length) {
  lines.push(`### Blocked${results.filter((r) => r.ruleId === 'blocked').length > listed.length ? ' (first 10)' : ''}`, '');
  for (const result of listed) {
    const location = result.locations?.[0]?.physicalLocation;
    const where = location ? `${location.artifactLocation?.uri}:${location.region?.startLine ?? 1}` : '';
    const reason = firstReason(result);
    lines.push(`- **${result.properties?.class || result.message?.text}** ${where}${reason ? `: ${reason}` : ''}`);
  }
  lines.push('');
}
lines.push(
  'ready = every change the template can show arrives through an OnPush trigger · probable = depends on something a reader should check · blocked = a change path no trigger covers · unknown = the code needed to decide is not available.',
  '',
  `Static reading only; nothing in the workspace was executed. Method, validation and the fix for each blocking pattern: ${REPORT_URL} · Tool: ${REPO_URL}`,
  '',
);
const summary = lines.join('\n');
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
else process.stdout.write(summary);
