#!/usr/bin/env node
// Aggregates adjudicator answers: for each disagreement item, the adjudicators' labels, who they found right, and the
// resulting adjudicated label (both adjudicators agree) or 'split'. Appends a section to <pack>/score.md.
//   node scripts/validation-adjudication-score.mjs <pack dir>
import fs from 'node:fs/promises';
import path from 'node:path';
const pack = process.argv[2];
const key = JSON.parse(await fs.readFile(path.join(pack, 'key.json'), 'utf8'));
const ADJ = process.env.ADJ_DIR || 'adjudication';
const base = path.join(pack, ADJ, 'readers');
const adj = {};
for (const r of await fs.readdir(base)) {
  adj[r] = {};
  for (const f of await fs.readdir(path.join(base, r))) {
    if (!f.endsWith('.txt')) continue;
    const raw = await fs.readFile(path.join(base, r, f), 'utf8');
    const m = raw.match(/\{[\s\S]*\}/);
    let p = null; try { p = m && JSON.parse(m[0]); } catch {}
    adj[r][f.replace('.txt', '')] = p ? { label: String(p.label || '').toLowerCase(), who: p.who_was_right || '', reason: p.reason || '', code: p.decisive_code || '' } : { label: 'unparsed' };
  }
}
const names = Object.keys(adj);
const ids = [...new Set(names.flatMap((n) => Object.keys(adj[n])))].sort();
const ref = (id) => { const v = key[id].tool.own_verdict; return v === 'onpush' ? 'ready' : v; };
const rows = ['id,tool,' + names.map((n) => `${n}_label,${n}_who`).join(',') + ',adjudicated,class,repo,reasons'];
const tally = {}; // tool verdict -> { adjudicated label -> n }
const who = {};
for (const id of ids) {
  const labels = names.map((n) => adj[n][id]?.label || '');
  const final = labels.every((l) => l === labels[0]) ? labels[0] : 'split';
  const t = ref(id);
  (tally[t] ??= {})[final] = ((tally[t] ??= {})[final] || 0) + 1;
  for (const n of names) { const w = adj[n][id]?.who || '?'; (who[w] ??= 0); who[w]++; }
  rows.push([id, t, ...names.flatMap((n) => [adj[n][id]?.label || '', adj[n][id]?.who || '']), final, key[id].class, key[id].repo, `"${(key[id].tool.reasons || []).join(' | ').replace(/"/g, '""').slice(0, 300)}"`].join(','));
}
await fs.writeFile(path.join(pack, ADJ, 'results.csv'), rows.join('\n') + '\n');
const L = ['', `## Adjudication${ADJ === 'adjudication' ? '' : ` (${ADJ})`} (${names.join(', ')}; ${ids.length} disputed items)`, '', '| tool verdict | ' + ['ready', 'probable', 'blocked', 'unknown', 'split'].join(' | ') + ' |', '|---|---|---|---|---|---|'];
for (const t of ['ready', 'probable', 'blocked', 'unknown']) if (tally[t]) L.push(`| ${t} | ${['ready', 'probable', 'blocked', 'unknown', 'split'].map((l) => tally[t][l] || 0).join(' | ')} |`);
L.push('', `who_was_right votes: ${Object.entries(who).map(([k, v]) => `${k} ${v}`).join(', ')}`, '');
await fs.appendFile(path.join(pack, 'score.md'), L.join('\n') + '\n');
process.stdout.write(L.join('\n') + '\n');
