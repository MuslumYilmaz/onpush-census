#!/usr/bin/env node
// Builds adjudication prompts for the items where a reader and the tool disagree: the same code the readers saw,
// plus every party's reasoning (the readers' sentences and the tool's evidence lines), for a fresh session to
// decide which label the code supports. Output: <pack>/adjudication/items/<id>.md and a manifest.
//   node scripts/validation-adjudicate.mjs <pack dir>
import fs from 'node:fs/promises';
import path from 'node:path';

const pack = process.argv[2];
const ADJ = process.env.ADJ_DIR || 'adjudication';
const blind = process.argv.includes('--blind'); // no tool position shown: the adjudicator sees the code and the two readers only
const key = JSON.parse(await fs.readFile(path.join(pack, 'key.json'), 'utf8'));
const csv = await fs.readFile(path.join(pack, 'disagreements.csv'), 'utf8');
const parseCsv = (text) => { const rows = []; let row = [], cell = '', q = false; for (let i = 0; i < text.length; i++) { const ch = text[i]; if (q) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; } else if (ch === '"') q = true; else if (ch === ',') { row.push(cell); cell = ''; } else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; } else cell += ch; } if (cell || row.length) { row.push(cell); rows.push(row); } return rows; };
const rows = parseCsv(csv);
const header = rows[0];
const items = rows.slice(1).filter((r) => r.length >= header.length).map((r) => Object.fromEntries(header.map((h, i) => [h, r[i]])));
const readers = header.filter((h) => h.endsWith('_label')).map((h) => h.replace(/_label$/, ''));
const outDir = path.join(pack, ADJ, 'items');
await fs.mkdir(outDir, { recursive: true });
const RUBRIC_END = '## Code';
const manifest = ['id,reference,' + readers.map((r) => r + '_label').join(',') + ',policy_divergence'];
for (const it of items) {
  const prompt = await fs.readFile(path.join(pack, 'items', `${it.id}.md`), 'utf8');
  const k = key[it.id];
  const parts = blind
    ? [prompt, '', '## Positions to adjudicate', '', 'Two reviewers labeled this component, and at least one of them disagrees with a third reading you are not shown. Decide which label the code supports, using only the rubric above and the code shown; you may choose a label neither reviewer chose. Do not defer to either reviewer; a position is right only if the code bears it out.', '']
    : [prompt, '', '## Positions to adjudicate', '', 'A static analysis tool and independent reviewers labeled this component differently. Decide which label the code supports, using only the rubric above and the code shown. Do not defer to any party; a position is right only if the code bears it out.', ''];
  if (!blind) parts.push(`- Tool: **${it.reference}**. Evidence: ${(k.tool?.reasons || []).join(' | ') || 'no rule fired'}${k.tool?.decided_by_unknown_callback ? ' (a callback handed to an unknown API was treated as asynchronous)' : ''}`);
  readers.forEach((r, i) => parts.push(`- Reviewer ${blind ? String.fromCharCode(65 + i) : r}: **${it[r + '_label']}**. ${it[r + '_reason']}`));
  if (blind) parts.push('', 'Answer with a single JSON object on one line and nothing else:', '{"label": "ready|probable|blocked|unknown", "decisive_code": "<file>:<line or member>", "reason": "<one sentence>"}');
  else parts.push('', 'Answer with a single JSON object on one line and nothing else:', '{"label": "ready|probable|blocked|unknown", "decisive_code": "<file>:<line or member>", "reason": "<one sentence>", "who_was_right": "tool|reviewers|neither|both-partly"}');
  await fs.writeFile(path.join(outDir, `${it.id}.md`), parts.join('\n'));
  manifest.push([it.id, it.reference, ...readers.map((r) => it[r + '_label']), it.policy_divergence || ''].join(','));
}
await fs.writeFile(path.join(pack, ADJ, 'manifest.csv'), manifest.join('\n') + '\n');
process.stderr.write(`adjudication${blind ? ' (blind)' : ''}: ${items.length} items → ${outDir}\n`);
