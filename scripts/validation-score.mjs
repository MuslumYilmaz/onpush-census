#!/usr/bin/env node
// Scores a reading pack: parses each reader's answers, compares them with the truth (fixtures) or with the
// tool (sample), reports agreement and lists the disagreements for adjudication.
//   node scripts/validation-score.mjs <pack dir>
import fs from 'node:fs/promises';
import path from 'node:path';

const pack = process.argv[2];
const LABELS = ['ready', 'probable', 'blocked', 'unknown'];
const key = JSON.parse(await fs.readFile(path.join(pack, 'key.json'), 'utf8'));
const readersDir = path.join(pack, 'readers');
const readers = {};
for (const r of (await fs.readdir(readersDir).catch(() => []))) {
  const answers = {};
  for (const f of await fs.readdir(path.join(readersDir, r))) {
    if (!f.endsWith('.txt')) continue;
    const raw = await fs.readFile(path.join(readersDir, r, f), 'utf8');
    const m = raw.match(/\{[\s\S]*\}/);
    let parsed = null;
    if (m) { try { parsed = JSON.parse(m[0]); } catch { const lab = raw.match(/"label"\s*:\s*"(\w+)"/); if (lab) parsed = { label: lab[1], reason: raw.slice(0, 300) }; } }
    const label = parsed && LABELS.includes(String(parsed.label).toLowerCase()) ? String(parsed.label).toLowerCase() : 'unparsed';
    answers[f.replace('.txt', '')] = { label, reason: parsed?.reason || '', evidence: parsed?.evidence || '', confidence: parsed?.confidence || '' };
  }
  readers[r] = answers;
}
const ids = Object.keys(key).sort();
const isFixtures = ids.length && 'truth' in key[ids[0]];
// Readers judge the component itself, so the reference is the component's own verdict: a fixture whose final verdict
// comes from a child (R3 rules) is referenced by the tool's own verdict; "onpush" reads as ready.
const ref = (id) => { const k = key[id]; const v = isFixtures ? (k.truth === k.tool.verdict && k.tool.own_verdict !== k.tool.verdict ? k.tool.own_verdict : k.truth) : k.tool.own_verdict; return v === 'onpush' ? 'ready' : v; };
// Known policy differences (not reading errors): the tool calls an unknown callback asynchronous (blocked) where a reader
// cannot tell (unknown); the tool trusts a service member call (ready) where a reader sees service state (probable).
const policyDivergence = (id, label) => { const k = key[id]; const reasons = k.tool?.reasons || []; if (label === 'unknown' && ref(id) === 'blocked' && (k.tool?.decided_by_unknown_callback || reasons.some((r) => /unknown-callback|stored-callback/.test(r)))) return 'unknown-callback policy'; if ((label === 'probable' || label === 'unknown') && ref(id) === 'ready' && /service|Service/.test((k.why || '') + reasons.join(' '))) return 'service-call policy'; return null; };
const pct = (a, b) => (b ? `${(100 * a / b).toFixed(1)}%` : '-');
const L = [`# Reading scores: ${path.basename(pack)}`, '', `${ids.length} items; reference = ${isFixtures ? 'truth from the pattern suite' : "the tool's own verdict"}; readers: ${Object.keys(readers).join(', ') || 'none yet'}.`, ''];
const confusion = (ans) => { const m = {}; for (const id of ids) { const a = ans[id]?.label; if (!a) continue; const r = ref(id); m[r] ??= {}; m[r][a] = (m[r][a] || 0) + 1; } return m; };
const kappa = (a, b) => { let n = 0, agree = 0; const pa = {}, pb = {}; for (const id of ids) { const x = a[id]?.label, y = b[id]?.label; if (!x || !y || x === 'unparsed' || y === 'unparsed') continue; n++; if (x === y) agree++; pa[x] = (pa[x] || 0) + 1; pb[y] = (pb[y] || 0) + 1; } if (!n) return { n: 0 }; const po = agree / n; let pe = 0; for (const l of LABELS) pe += ((pa[l] || 0) / n) * ((pb[l] || 0) / n); return { n, po, kappa: pe === 1 ? 1 : (po - pe) / (1 - pe) }; };
for (const [name, ans] of Object.entries(readers)) {
  const answered = ids.filter((id) => ans[id]);
  const parsed = answered.filter((id) => ans[id].label !== 'unparsed');
  const exact = parsed.filter((id) => ans[id].label === ref(id)).length;
  const policy = parsed.filter((id) => ans[id].label !== ref(id) && policyDivergence(id, ans[id].label)).length;
  const coarse = parsed.filter((id) => (ans[id].label === 'blocked') === (ref(id) === 'blocked')).length;
  L.push(`## Reader ${name}`, '', `answered ${answered.length}/${ids.length}, parsed ${parsed.length}; exact agreement with reference ${exact}/${parsed.length} (${pct(exact, parsed.length)}); known policy divergences ${policy}; other disagreements ${parsed.length - exact - policy}; blocked-vs-not agreement ${coarse}/${parsed.length} (${pct(coarse, parsed.length)}).`, '');
  const m = confusion(ans);
  L.push('| reference \\ reader | ' + LABELS.join(' | ') + ' | unparsed |', '|---|' + LABELS.map(() => '---').join('|') + '|---|');
  for (const r of LABELS) if (m[r]) L.push(`| ${r} | ${LABELS.map((l) => m[r][l] || 0).join(' | ')} | ${m[r].unparsed || 0} |`);
  L.push('');
}
const names = Object.keys(readers);
if (names.length > 1) {
  L.push('## Agreement between readers', '', '| A | B | n | agreement | kappa |', '|---|---|---|---|---|');
  for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) { const k = kappa(readers[names[i]], readers[names[j]]); if (k.n) L.push(`| ${names[i]} | ${names[j]} | ${k.n} | ${pct(k.po * k.n, k.n)} | ${k.kappa.toFixed(2)} |`); }
  L.push('');
}
// majority vote and precision of the reference label
if (names.length) {
  const majority = (id) => { const votes = {}; for (const n of names) { const l = readers[n][id]?.label; if (l && l !== 'unparsed') votes[l] = (votes[l] || 0) + 1; } const top = Object.entries(votes).sort((a, b) => b[1] - a[1]); return top.length && (top.length === 1 || top[0][1] > top[1][1]) ? top[0][0] : null; };
  L.push(`## Reference label vs reader majority`, '', '| reference | n | majority agrees | majority says blocked | majority says not blocked | no majority |', '|---|---|---|---|---|---|');
  for (const r of LABELS) {
    const sub = ids.filter((id) => ref(id) === r);
    if (!sub.length) continue;
    const maj = sub.map(majority);
    L.push(`| ${r} | ${sub.length} | ${maj.filter((m) => m === r).length} (${pct(maj.filter((m) => m === r).length, sub.length)}) | ${maj.filter((m) => m === 'blocked').length} | ${maj.filter((m) => m && m !== 'blocked').length} | ${maj.filter((m) => !m).length} |`);
  }
  L.push('');
  const rows = ['id,reference,' + names.map((n) => `${n}_label`).join(',') + ',' + names.map((n) => `${n}_reason`).join(',') + ',tool_reasons,class,file,policy_divergence'];
  let dis = 0;
  for (const id of ids) {
    const labels = names.map((n) => readers[n][id]?.label || '');
    if (!labels.some((l) => l && l !== 'unparsed' && l !== ref(id))) continue;
    dis++;
    const pol = names.map((n) => policyDivergence(id, readers[n][id]?.label)).find(Boolean) || '';
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""').replace(/\n/g, ' ')}"`;
    rows.push([id, ref(id), ...labels, ...names.map((n) => esc(readers[n][id]?.reason)), esc((key[id].tool?.reasons || []).join(' | ')), key[id].class, key[id].file, pol].join(','));
  }
  await fs.writeFile(path.join(pack, 'disagreements.csv'), rows.join('\n') + '\n');
  L.push(`${dis} items where at least one reader disagrees with the reference → disagreements.csv`, '');
}
await fs.writeFile(path.join(pack, 'score.md'), L.join('\n') + '\n');
process.stdout.write(L.join('\n') + '\n');
