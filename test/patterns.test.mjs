// Known-answer suite: every component under test/fixtures/patterns carries an `@expect` line
// stating the verdict a careful reader assigns from the Angular documentation, and the tool
// must reproduce every one of them. Each line reads:
//   // @expect ClassName verdict [rule=<rule that must appear>] [flag=unknown-callback] [notes=none] -- why
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { inventory } from '../scripts/lib/inventory.mjs';
import { expectations } from '../scripts/lib/patterns.mjs';
import { classifyRepo } from '../scripts/lib/classify.mjs';

const root = path.resolve('test/fixtures/patterns');

export async function runPatterns(dir = root) {
  const inv = await inventory(dir, { rootMajor: 22 });
  const results = await classifyRepo(dir, inv);
  const exp = await expectations(dir);
  const by = Object.fromEntries(results.map((r) => [r.class, r]));
  const rows = [];
  for (const e of exp) {
    const r = by[e.class];
    const problems = [];
    if (!r) problems.push('component not found in the inventory');
    else {
      if (r.verdict !== e.verdict) problems.push(`verdict ${r.verdict} (expected ${e.verdict})`);
      const rules = [...r.reasons.map((x) => x.rule), ...r.child_reasons.map((x) => x.rule)];
      if (e.rule && !rules.includes(e.rule)) problems.push(`rule ${e.rule} missing (got ${rules.join(', ') || 'none'})`);
      if (e.flag === 'unknown-callback' && !r.decided_by_unknown_callback) problems.push('decided_by_unknown_callback not set');
      if (e.notes === 'none' && r.notes.length) problems.push(`notes ${JSON.stringify(r.notes)}`);
      if (e.notes && e.notes !== 'none' && !r.notes.some((n) => n.note === e.notes)) problems.push(`note ${e.notes} missing (got ${JSON.stringify(r.notes)})`);
    }
    rows.push({ ...e, got: r ? r.verdict : null, reasons: r ? r.reasons.map((x) => `${x.rule}: ${x.detail}`) : [], child_reasons: r ? r.child_reasons.map((x) => x.rule) : [], problems });
  }
  const unannotated = results.filter((r) => !exp.some((e) => e.class === r.class)).map((r) => r.class);
  return { rows, unannotated, results };
}

test('pattern suite: every documented pattern gets the documented verdict', async () => {
  const { rows, unannotated } = await runPatterns();
  const failed = rows.filter((r) => r.problems.length);
  const byVerdict = {};
  for (const r of rows) { const b = byVerdict[r.verdict] || (byVerdict[r.verdict] = { n: 0, ok: 0 }); b.n++; if (!r.problems.length) b.ok++; }
  const summary = Object.entries(byVerdict).map(([v, b]) => `${v} ${b.ok}/${b.n}`).join(', ');
  const report = failed.map((r) => `  ${r.class}: ${r.problems.join('; ')}\n    reasons: ${r.reasons.join(' | ') || '-'}; child: ${r.child_reasons.join(', ') || '-'}`).join('\n');
  process.stderr.write(`patterns: ${rows.length - failed.length}/${rows.length} correct (${summary})\n${report ? report + '\n' : ''}`);
  assert.deepEqual(unannotated, [], `components without an @expect line: ${unannotated.join(', ')}`);
  assert.equal(failed.length, 0, `${failed.length} pattern(s) off:\n${report}`);
});
