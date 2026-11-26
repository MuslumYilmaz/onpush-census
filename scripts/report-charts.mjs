#!/usr/bin/env node
// Numbers and charts for the report "OnPush by default: how much real Angular code is ready?".
// Everything the report cites is computed here from the published data, so the text can be checked
// against report/numbers.json and the charts regenerate when the data changes.
//
// Usage: node scripts/report-charts.mjs [--analysis=data/analysis/2026-11-16] [--scan=data/scan/2026-11-16]
//        [--sample=data/sample/2026-11-16/sample.json] [--clones=data/clones] [--out=report]
import fs from 'node:fs/promises';
import path from 'node:path';

const args = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k, v ?? true]; }));
const ANALYSIS = args.analysis || 'data/analysis/2026-11-16';
const SCAN = args.scan || 'data/scan/2026-11-16';
const SAMPLE = args.sample || 'data/sample/2026-11-16/sample.json';
const CLONES = args.clones || 'data/clones';
const OUT = args.out || 'report';
const log = (m) => process.stderr.write(`${m}\n`);

const VERDICTS = ['ready', 'probable', 'blocked', 'unknown'];
const GROUPS = {
  'v22-independent': ['Angular 22', 'topic or name search'],
  'v22-eager': ['Angular 22', 'Eager code search'],
  'v17-21': ['Angular 17-21', ''],
};
const groupLine2 = (g, n) => `${GROUPS[g][1] ? `${GROUPS[g][1]} · ` : ''}${n} apps`;
const pct = (n, d) => (d ? Math.round((1000 * n) / d) / 10 : null);
const share = (n, d) => (d ? n / d : 0);
const fmtInt = (n) => Number(n).toLocaleString('en-US');
const fmtPct = (x, digits = 0) => `${(100 * x).toFixed(digits)}%`;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const quantile = (vals, p) => { const s = vals.slice().sort((a, b) => a - b); if (!s.length) return null; const i = (s.length - 1) * p; const lo = Math.floor(i), hi = Math.ceil(i); return s[lo] + (s[hi] - s[lo]) * (i - lo); };
const wilson = (k, n, z = 1.96) => { if (!n) return null; const p = k / n, d = 1 + (z * z) / n, c = (p + (z * z) / (2 * n)) / d, h = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / d; return [Math.round(1000 * (c - h)) / 10, Math.round(1000 * (c + h)) / 10]; };
const count = (arr, fn) => { const m = new Map(); for (const x of arr) { const k = fn(x); if (k === undefined || k === null) continue; m.set(k, (m.get(k) || 0) + 1); } return m; };

// ---------------------------------------------------------------- load
async function hasZoneDep(root) {
  const stack = [[root, 0]];
  while (stack.length) {
    const [dir, depth] = stack.pop();
    let entries; try { entries = await fs.readdir(dir, { withFileTypes: true }); } catch { continue; }
    for (const e of entries) {
      if (e.isDirectory()) { if (depth < 3 && !['node_modules', 'dist', '.git'].includes(e.name)) stack.push([path.join(dir, e.name), depth + 1]); continue; }
      if (e.name !== 'package.json') continue;
      try { const p = JSON.parse(await fs.readFile(path.join(dir, e.name), 'utf8')); if ((p.dependencies && p.dependencies['zone.js']) || (p.devDependencies && p.devDependencies['zone.js'])) return true; } catch { /* ignore */ }
    }
  }
  return false;
}

async function load() {
  const sample = JSON.parse(await fs.readFile(SAMPLE, 'utf8'));
  const sampleBy = new Map(sample.map((r) => [r.full_name, r]));
  const repos = [];
  for (const f of (await fs.readdir(path.join(ANALYSIS, 'repos'))).filter((x) => x.endsWith('.json')).sort()) {
    const rec = JSON.parse(await fs.readFile(path.join(ANALYSIS, 'repos', f), 'utf8'));
    const scan = JSON.parse(await fs.readFile(path.join(SCAN, 'repos', f), 'utf8'));
    const s = sampleBy.get(rec.full_name) || {};
    const uses = new Map(scan.components.map((c) => [`${c.file}::${c.class}`, c.uses || {}]));
    rec.zoneless_call = !!scan.zoneless;
    rec.has_zonejs = await hasZoneDep(path.join(CLONES, f.replace(/\.json$/, '')));
    rec.zoneless = rec.zoneless_call || !rec.has_zonejs;
    rec.stars = s.stars; rec.sources = s.sources || []; rec.sha = s.sha;
    const groupOf = (major) => (major >= 22 ? (rec.eager_only ? 'v22-eager' : 'v22-independent') : 'v17-21');
    for (const c of rec.results) { c.repo = rec.full_name; c.group = groupOf(c.angular_major); c.main = rec.main; c.zoneless = rec.zoneless; c.uses = uses.get(`${c.file}::${c.class}`) || {}; }
    const majority = [...count(rec.results, (c) => c.group).entries()].sort((a, b) => b[1] - a[1])[0];
    rec.group = majority ? majority[0] : groupOf(rec.angular_major);
    rec.mixed_majors = new Set(rec.results.map((c) => c.angular_major)).size > 1;
    repos.push(rec);
  }
  return { sample, repos };
}

// ---------------------------------------------------------------- numbers
function verdictTable(comps) {
  const classified = comps.filter((c) => c.verdict !== 'onpush');
  const t = { repos: new Set(comps.map((c) => c.repo)).size, components: comps.length, onpush: comps.length - classified.length, onpush_share: pct(comps.length - classified.length, comps.length), classified: classified.length, final: {}, own: {}, final_share: {}, own_share: {} };
  for (const v of VERDICTS) {
    t.final[v] = classified.filter((c) => c.verdict === v).length; t.final_share[v] = pct(t.final[v], classified.length);
    t.own[v] = classified.filter((c) => c.own_verdict === v).length; t.own_share[v] = pct(t.own[v], classified.length);
  }
  const leaves = classified.filter((c) => c.is_leaf); const containers = classified.filter((c) => !c.is_leaf);
  t.leaves = { n: leaves.length, share_of_classified: pct(leaves.length, classified.length), ready: leaves.filter((c) => c.verdict === 'ready').length, ready_share: pct(leaves.filter((c) => c.verdict === 'ready').length, leaves.length), blocked_share: pct(leaves.filter((c) => c.verdict === 'blocked').length, leaves.length) };
  t.containers = { n: containers.length, ready_share: pct(containers.filter((c) => c.verdict === 'ready').length, containers.length), own_ready_share: pct(containers.filter((c) => c.own_verdict === 'ready').length, containers.length), blocked_share: pct(containers.filter((c) => c.verdict === 'blocked').length, containers.length), blocked_only_by_children: containers.filter((c) => c.verdict === 'blocked' && c.own_verdict !== 'blocked').length };
  t.blocked_only_by_children = classified.filter((c) => c.verdict === 'blocked' && c.own_verdict !== 'blocked').length;
  t.blocked_only_by_children_share_of_blocked = pct(t.blocked_only_by_children, t.final.blocked);
  return t;
}

const R1_CONTEXT = { subscribe: 'subscribe', observer: 'subscribe', 'after-await': 'await', promise: 'then', timer: 'timer', listener: 'listener', 'rxjs-operator': 'operator', effect: 'effect', 'cva-callback': 'cva', 'after-view-hook': 'after-view', 'stored-callback': 'unknown-callback', 'unknown-callback': 'unknown-callback' };
const PATTERNS = {
  subscribe: 'Field written in a subscribe callback',
  await: 'Field written after an await',
  then: 'Field written in a .then callback',
  timer: 'Field written in a timer or animation frame',
  listener: 'Field written in a hand-added event listener',
  operator: 'Field written inside an RxJS operator',
  'parent-mutation': 'Parent mutates a bound object in place',
  'view-query': 'Written or driven through a view query',
  'manual-cd': 'detach(), reattach() or ApplicationRef.tick()',
  instance: 'ComponentRef.instance written after creation',
  cva: 'writeValue() of a ControlValueAccessor',
  'after-view': 'Field written in an after-view hook',
  effect: 'effect() writing a plain field',
  'unknown-callback': 'Callback handed to an unknown API',
};
function patternsOf(c) {
  const set = new Set();
  for (const r of c.reasons) {
    if (r.rule === 'R1-async-write') {
      let ctx = r.detail.replace(/^.*written in /, '').replace(/ \(.*$/, '').replace(/^method via /, '').replace(/:(call|ref)$/, '');
      const key = R1_CONTEXT[ctx]; if (!key) log(`unmapped R1 context: ${ctx}`); set.add(key || `other:${ctx}`);
    } else if (r.rule === 'R2-input-mutated-by-parent') set.add('parent-mutation');
    else if (r.rule === 'R2-viewchild-write' || r.rule === 'R2-viewchild-call') set.add('view-query');
    else if (r.rule === 'R6-manual-cd') set.add('manual-cd');
    else if (r.rule === 'R5-instance-assignment') set.add('instance');
  }
  return set;
}
function blockers(comps) {
  const blocked = comps.filter((c) => c.verdict !== 'onpush' && c.own_verdict === 'blocked');
  const m = new Map(Object.keys(PATTERNS).map((k) => [k, 0]));
  let onlyR1 = 0, onlyR1Blocking = 0;
  const BLOCKING = new Set(['R1-async-write', 'R2-input-mutated-by-parent', 'R2-viewchild-write', 'R2-viewchild-call', 'R5-instance-assignment', 'R6-manual-cd', 'unknown-member']);
  for (const c of blocked) {
    for (const k of patternsOf(c)) m.set(k, (m.get(k) || 0) + 1);
    const rules = new Set(c.reasons.map((r) => r.rule));
    if (rules.size === 1 && rules.has('R1-async-write')) onlyR1++; // nothing else noted: ready after the fix
    const blocking = [...rules].filter((r) => BLOCKING.has(r));
    if (blocking.length === 1 && blocking[0] === 'R1-async-write') onlyR1Blocking++; // no other blocking rule: not blocked after the fix
  }
  // final-blocked components (own or via children) whose every blocking reason, own or inherited, is R1 cannot be known without the children; report the own-level figure.
  const rows = [...m.entries()].map(([k, n]) => ({ key: k, label: PATTERNS[k] || k, components: n, share: pct(n, blocked.length) })).sort((a, b) => b.components - a.components);
  return { blocked_own: blocked.length, rows, only_r1: onlyR1, only_r1_share: pct(onlyR1, blocked.length), only_r1_blocking: onlyR1Blocking, only_r1_blocking_share: pct(onlyR1Blocking, blocked.length) };
}
function perApp(repos) {
  return repos.map((r) => {
    const n = r.results.length; const cl = r.results.filter((c) => c.verdict !== 'onpush');
    const v = (k) => cl.filter((c) => c.verdict === k).length;
    const strat = count(r.results, (c) => (c.strategy === 'Default' ? 'unspecified' : c.strategy));
    return { repo: r.full_name, group: r.group, major: r.angular_major, stars: r.stars, zoneless: r.zoneless, components: n, onpush: n - cl.length, ready: v('ready'), probable: v('probable'), blocked: v('blocked'), unknown: v('unknown'), ready_or_onpush_share: share(n - cl.length + v('ready'), n), ready_share_classified: cl.length ? share(v('ready'), cl.length) : null, eager: strat.get('Eager') || 0, unspecified: strat.get('unspecified') || 0, eager_share: share(strat.get('Eager') || 0, n), onpush_share: share(n - cl.length, n) };
  });
}
function spread(vals) { return { n: vals.length, min: quantile(vals, 0), q1: quantile(vals, 0.25), median: quantile(vals, 0.5), q3: quantile(vals, 0.75), max: quantile(vals, 1) }; }
function cuts(comps) {
  const cl = comps.filter((c) => c.verdict !== 'onpush');
  const ready = (cs) => ({ n: cs.length, ready: cs.filter((c) => c.verdict === 'ready').length, ready_share: pct(cs.filter((c) => c.verdict === 'ready').length, cs.length), blocked_share: pct(cs.filter((c) => c.verdict === 'blocked').length, cs.length) });
  const usesSignals = (c) => (c.uses.signal || 0) + (c.uses.signal_input || 0) + (c.uses.to_signal || 0) > 0;
  const zl = comps.filter((c) => c.zoneless), zj = comps.filter((c) => !c.zoneless);
  return {
    zoneless: { repos: new Set(zl.map((c) => c.repo)).size, components: zl.length, onpush_share: pct(zl.length - zl.filter((c) => c.verdict !== 'onpush').length, zl.length), ...ready(zl.filter((c) => c.verdict !== 'onpush')) },
    zonejs: { repos: new Set(zj.map((c) => c.repo)).size, components: zj.length, onpush_share: pct(zj.length - zj.filter((c) => c.verdict !== 'onpush').length, zj.length), ...ready(zj.filter((c) => c.verdict !== 'onpush')) },
    signals: ready(cl.filter(usesSignals)), no_signals: ready(cl.filter((c) => !usesSignals(c))),
    subscribe: ready(cl.filter((c) => (c.uses.subscribe || 0) > 0)), no_subscribe: ready(cl.filter((c) => !((c.uses.subscribe || 0) > 0))),
    await: ready(cl.filter((c) => (c.uses.async_await || 0) > 0)), no_await: ready(cl.filter((c) => !((c.uses.async_await || 0) > 0))),
  };
}
function stamps(repos, comps) {
  const strat = count(comps, (c) => (c.strategy === 'Default' ? 'unspecified' : c.strategy));
  const apps = perApp(repos);
  const eager = comps.filter((c) => c.strategy === 'Eager');
  const eagerVerdicts = {}; for (const v of ['onpush', ...VERDICTS]) eagerVerdicts[v] = eager.filter((c) => c.verdict === v).length;
  const keepers = apps.filter((a) => a.eager_share >= 0.9), mixed = apps.filter((a) => a.eager_share > 0 && a.eager_share < 0.9), none = apps.filter((a) => a.eager === 0);
  const keeperComps = comps.filter((c) => keepers.some((k) => k.repo === c.repo) && c.verdict !== 'onpush');
  return {
    repos: new Set(comps.map((c) => c.repo)).size, apps_by_majority: repos.length, components: comps.length,
    strategy: { OnPush: strat.get('OnPush') || 0, Eager: strat.get('Eager') || 0, unspecified: strat.get('unspecified') || 0 },
    strategy_share: { OnPush: pct(strat.get('OnPush') || 0, comps.length), Eager: pct(strat.get('Eager') || 0, comps.length), unspecified: pct(strat.get('unspecified') || 0, comps.length) },
    repos_no_eager: none.length, repos_keep_90: keepers.length, repos_mixed: mixed.length,
    median_eager_share: quantile(apps.map((a) => a.eager_share), 0.5), median_onpush_share: quantile(apps.map((a) => a.onpush_share), 0.5),
    eager_components_verdicts: eagerVerdicts, eager_components_ready_share: pct(eagerVerdicts.ready, eager.length), eager_components_blocked_share: pct(eagerVerdicts.blocked, eager.length),
    keepers_classified: keeperComps.length, keepers_ready_share: pct(keeperComps.filter((c) => c.verdict === 'ready').length, keeperComps.length), keepers_blocked_share: pct(keeperComps.filter((c) => c.verdict === 'blocked').length, keeperComps.length),
    keepers_zoneless: keepers.filter((a) => a.zoneless).length, none_zoneless: none.filter((a) => a.zoneless).length,
    apps: apps.map((a) => ({ onpush_share: a.onpush_share, eager_share: a.eager_share, unspecified_share: share(a.unspecified, a.components), components: a.components })).sort((a, b) => a.eager_share - b.eager_share || b.onpush_share - a.onpush_share),
  };
}

function byStrategy(comps) {
  const out = {};
  for (const strat of ['Eager', 'unspecified', 'Default']) {
    const cs = comps.filter((c) => c.verdict !== 'onpush' && c.strategy === strat);
    if (!cs.length) continue;
    const t = { n: cs.length, final: {}, final_share: {}, own: {}, own_share: {} };
    for (const v of VERDICTS) { t.final[v] = cs.filter((c) => c.verdict === v).length; t.final_share[v] = pct(t.final[v], cs.length); t.own[v] = cs.filter((c) => c.own_verdict === v).length; t.own_share[v] = pct(t.own[v], cs.length); }
    t.blocked_only_by_children = cs.filter((c) => c.verdict === 'blocked' && c.own_verdict !== 'blocked').length;
    t.blocked_own_share = pct(t.own.blocked, cs.length);
    out[strat] = t;
  }
  return out;
}
function concentration(comps) {
  const byRepo = [...count(comps, (c) => c.repo).entries()].sort((a, b) => b[1] - a[1]);
  const total = comps.length; const top = (k) => byRepo.slice(0, k).reduce((s, [, n]) => s + n, 0);
  return { repos: byRepo.length, top1_share: pct(top(1), total), top5_share: pct(top(5), total), top10_share: pct(top(10), total), top5: byRepo.slice(0, 5).map(([r, n]) => ({ repo: r, components: n })) };
}
function transitions(comps) {
  const cl = comps.filter((c) => c.verdict !== 'onpush');
  return Object.fromEntries([...count(cl.filter((c) => c.own_verdict !== c.verdict), (c) => `${c.own_verdict}->${c.verdict}`).entries()].sort((a, b) => b[1] - a[1]));
}

async function packSummary(packDir) {
  // readers' agreement with the tool and, when adjudication ran, the confirmed-verdict table for one reading pack
  const key = JSON.parse(await fs.readFile(path.join(packDir, 'key.json'), 'utf8'));
  const refOf = (it) => { const v = it.tool.own_verdict || it.tool.verdict; return v === 'onpush' ? 'ready' : v; };
  const P = { pack: path.basename(packDir), items: Object.keys(key).length, strata: Object.fromEntries(count(Object.values(key), (it) => it.stratum.split(':')[0])), readers: {} };
  try { P.items_independent_v22 = (await fs.readFile(path.join(packDir, 'manifest.csv'), 'utf8')).trim().split('\n').slice(1).filter((l) => l.split(',')[3] === 'true').length; } catch { /* no manifest */ }
  let score = ''; try { score = await fs.readFile(path.join(packDir, 'score.md'), 'utf8'); } catch { return P; }
  for (const m of score.matchAll(/## Reader (\w+)\n\nanswered (\d+)\/(\d+).*?exact agreement with reference (\d+)\/(\d+) \(([\d.]+)%\).*?blocked-vs-not agreement (\d+)\/(\d+) \(([\d.]+)%\)/gs)) P.readers[m[1]] = { answered: +m[2], of: +m[3], agreement: +m[6], agreement_n: +m[4], blocked_vs_not: +m[9], blocked_vs_not_n: +m[7] };
  const ag = score.match(/\| opus \| sonnet \| (\d+) \| ([\d.]+)% \| ([\d.]+) \|/); if (ag) P.reader_agreement = { n: +ag[1], agreement: +ag[2], kappa: +ag[3] };
  const dm = score.match(/(\d+) items where at least one reader disagrees/); P.disputed = dm ? +dm[1] : null;
  const tableFrom = async (dir) => {
    let results; try { results = (await fs.readFile(path.join(packDir, dir, 'results.csv'), 'utf8')).trim().split('\n').slice(1).map((l) => l.split(',')); } catch { return null; }
    const disputed = new Map(results.map((r) => [r[0], r[6]]));
    const table = {}; for (const v of VERDICTS) table[v] = { n: 0, undisputed: 0, adjudicated: { ready: 0, probable: 0, blocked: 0, unknown: 0, split: 0 } };
    for (const [id, it] of Object.entries(key)) { const ref = refOf(it); table[ref].n++; if (disputed.has(id)) table[ref].adjudicated[disputed.get(id)] = (table[ref].adjudicated[disputed.get(id)] || 0) + 1; else table[ref].undisputed++; }
    for (const v of VERDICTS) { const t = table[v]; t.confirmed = t.undisputed + t.adjudicated[v]; t.confirmed_share = pct(t.confirmed, t.n); t.confirmed_ci = wilson(t.confirmed, t.n); }
    return { table, disputed: disputed.size };
  };
  const main = await tableFrom('adjudication'); if (!main) return P;
  const table = main.table; const disputed = { size: main.disputed };
  const blindT = await tableFrom('adjudication-blind'); if (blindT) P.table_blind = blindT.table;
  P.table = table; P.adjudicated = disputed.size;
  P.ready_turned_blocked = table.ready.adjudicated.blocked; P.ready_turned_blocked_share = pct(table.ready.adjudicated.blocked, table.ready.n); P.ready_turned_blocked_ci = wilson(table.ready.adjudicated.blocked, table.ready.n);
  P.blocked_turned_ready = table.blocked.adjudicated.ready;
  return P;
}

async function validation() {
  const V = { packs: {} };
  for (const d of ['sample-2026-11-18', 'heldout-2026-11-19', 'unspecified-2026-11-19', 'unspecified2-2026-11-19', 'unspecified3-2026-11-19']) { try { V.packs[d] = await packSummary(path.join('data/validation', d)); } catch (e) { log(`pack ${d}: ${e.message}`); } }
  const S = V.packs['sample-2026-11-18'] || {};
  Object.assign(V, { readers: S.readers, reader_agreement: S.reader_agreement, items: S.items, disputed: S.disputed, table: S.table, ready_turned_blocked: S.ready_turned_blocked, ready_turned_blocked_share: S.ready_turned_blocked_share, ready_turned_blocked_ci: S.ready_turned_blocked_ci, blocked_turned_ready: S.blocked_turned_ready, strata: S.strata, items_independent_v22: S.items_independent_v22 });
  const nat = await fs.readFile('data/validation/natural/summary.md', 'utf8');
  const nm = nat.match(/Predicted \(blocked or probable before the fix\): (\d+)\/(\d+)\. Missed \((\w+)\): (\d+)/);
  const rows = nat.split('\n').filter((l) => /^\| [^|]+\/[^|]+ \| /.test(l) && !l.startsWith('| Repo'));
  V.natural = nm ? { predicted: +nm[1], cases: +nm[2], missed: +nm[4], repos: new Set(rows.map((l) => l.split('|')[1].trim())).size, predicted_blocked: rows.filter((l) => /\(blocked\)/.test(l)).length, predicted_probable: rows.filter((l) => /\(probable\)/.test(l)).length } : null;
  const sm = await fs.readFile('data/stackmagic/summary.md', 'utf8');
  const a = sm.match(/Blocked-vs-not agreement between the two tools: (\d+)\/(\d+) \(([\d.]+)%\)/);
  const ours = sm.match(/\| onpush-census \(ours\) \| (\d+)\/(\d+) \(([\d.]+)%\) \| (\d+)\/(\d+) \(([\d.]+)%\) \| (\d+)\/(\d+) \(([\d.]+)%\) \|/);
  const theirs = sm.match(/\| angular-onpush-analyzer \| (\d+)\/(\d+) \(([\d.]+)%\) \| (\d+)\/(\d+) \(([\d.]+)%\) \| (\d+)\/(\d+) \(([\d.]+)%\) \|/);
  const common = sm.match(/Common components: (\d+) \((\d+) not already OnPush\)/); const ws = sm.match(/run on (\d+) sample workspaces/); const adj = sm.match(/(\d+) sampled components the analyzer also saw/);
  V.stackmagic = { workspaces: ws ? +ws[1] : null, common: common ? +common[1] : null, common_not_onpush: common ? +common[2] : null, agreement: a ? +a[3] : null, agreement_n: a ? +a[1] : null, agreement_of: a ? +a[2] : null, adjudicated_common: adj ? +adj[1] : null,
    ours: ours ? { precision: [+ours[1], +ours[2], +ours[3]], recall: [+ours[4], +ours[5], +ours[6]], precision_not_blocked: [+ours[7], +ours[8], +ours[9]] } : null,
    theirs: theirs ? { precision: [+theirs[1], +theirs[2], +theirs[3]], recall: [+theirs[4], +theirs[5], +theirs[6]], precision_not_blocked: [+theirs[7], +theirs[8], +theirs[9]] } : null };
  let flip = null; try { const flipDirs = (await fs.readdir('data/flip')).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort(); const f = await fs.readFile(path.join('data/flip', flipDirs.at(-1), 'summary.md'), 'utf8'); let ok = 0, total = 0, fail = 0; const ops = {}; for (const m of f.matchAll(/^\| (M\d\w*) \| (\d+) \| (\d+) \| (\d+) \| (\d+) \|/gm)) { ops[m[1]] = { attempted: +m[2], pass: +m[3], fail: +m[4], skipped: +m[5] }; total += +m[2]; ok += +m[3]; fail += +m[4]; } flip = { ok, total, fail, ops }; } catch { /* no flip summary */ }
  V.flip = flip;
  let patterns = 0; for (const f of await fs.readdir('test/fixtures/patterns/src/app')) if (f.endsWith('.ts')) patterns += ((await fs.readFile(path.join('test/fixtures/patterns/src/app', f), 'utf8')).match(/^\/\/ @expect /gm) || []).length;
  V.patterns = patterns;
  return V;
}

// ---------------------------------------------------------------- svg
const STYLE = `<style>
:root{--surface:#fcfcfb;--ink1:#0b0b0b;--ink2:#52514e;--muted:#898781;--grid:#e1e0d9;--axis:#c3c2b7;--s1:#2a78d6;--s2:#eb6834;--s3:#1baf7a}
@media (prefers-color-scheme: dark){:root{--surface:#1a1a19;--ink1:#f0efec;--ink2:#c3c2b7;--muted:#898781;--grid:#2c2c2a;--axis:#383835;--s1:#3987e5;--s2:#d95926;--s3:#199e70}}
text{font-family:system-ui,-apple-system,"Segoe UI",sans-serif;fill:var(--ink2)}
.t{font-size:14px;font-weight:600;fill:var(--ink1)}.sub{font-size:12px;fill:var(--ink2)}.lab{font-size:12px;fill:var(--ink1)}
.val{font-size:11px;fill:var(--ink2);font-variant-numeric:tabular-nums}.ax{font-size:11px;fill:var(--muted);font-variant-numeric:tabular-nums}
.in{font-size:11px;font-weight:600;fill:#ffffff}.note{font-size:11px;fill:var(--muted)}
.grid{stroke:var(--grid);stroke-width:1}.axis{stroke:var(--axis);stroke-width:1}.bg{fill:var(--surface)}
.s1{fill:var(--s1)}.s2{fill:var(--s2)}.s3{fill:var(--s3)}.s0{fill:var(--axis)}.ring{stroke:var(--surface);stroke-width:2}.med{stroke:var(--ink1);stroke-width:2}
</style>`;
const tw = (s, size = 11) => String(s).length * size * 0.56; // width estimate for the system sans
const text = (x, y, s, cls = 'lab', anchor = 'start', extra = '') => `<text x="${x}" y="${y}" class="${cls}" text-anchor="${anchor}" ${extra}>${esc(s)}</text>`;
const r2 = (n) => Math.round(n * 100) / 100;
function hbar(x, y, w, h, cls, round = true) {
  if (w <= 0) return '';
  const r = round ? Math.min(4, w / 2, h / 2) : 0;
  if (!r) return `<rect x="${r2(x)}" y="${r2(y)}" width="${r2(w)}" height="${h}" class="${cls}"/>`;
  return `<path d="M${r2(x)},${r2(y)} H${r2(x + w - r)} A${r},${r} 0 0 1 ${r2(x + w)},${r2(y + r)} V${r2(y + h - r)} A${r},${r} 0 0 1 ${r2(x + w - r)},${r2(y + h)} H${r2(x)} Z" class="${cls}"/>`;
}
function vbar(x, yTop, w, h, cls, round = true) {
  if (h <= 0) return '';
  const r = round ? Math.min(4, w / 2, h / 2) : 0;
  if (!r) return `<rect x="${r2(x)}" y="${r2(yTop)}" width="${w}" height="${r2(h)}" class="${cls}"/>`;
  return `<path d="M${r2(x)},${r2(yTop + h)} V${r2(yTop + r)} A${r},${r} 0 0 1 ${r2(x + r)},${r2(yTop)} H${r2(x + w - r)} A${r},${r} 0 0 1 ${r2(x + w)},${r2(yTop + r)} V${r2(yTop + h)} Z" class="${cls}"/>`;
}
function legend(x, y, items) { let out = '', cx = x; for (const [cls, label] of items) { out += `<rect x="${cx}" y="${y - 9}" width="10" height="10" rx="2" class="${cls}"/>` + text(cx + 15, y, label, 'sub'); cx += 15 + tw(label, 12) + 22; } return out; }
function stackedH(x, y, w, h, parts) {
  // parts: [{share, cls, label}] — 2px surface gaps, only the last non-empty part rounded, inside labels when they fit
  const nonEmpty = parts.filter((p) => p.share > 0); let out = '', cx = x;
  nonEmpty.forEach((p, i) => { const gap = i < nonEmpty.length - 1 ? 2 : 0; const pw = Math.max(0, p.share * w - gap); out += hbar(cx, y, pw, h, p.cls, i === nonEmpty.length - 1); if (p.label && pw >= tw(p.label, 11) + 12) out += text(cx + 6, y + h / 2 + 4, p.label, 'in'); cx += pw + gap; });
  return out;
}
function svgDoc(w, h, body, title) { return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="t"><title id="t">${esc(title)}</title>${STYLE}<rect class="bg" width="${w}" height="${h}"/>${body}</svg>\n`; }
const LEGEND3 = [['s1', 'OnPush'], ['s2', 'Eager stamp'], ['s3', 'No strategy set']];

function chartPopulation(N) {
  const W = 720, left = 250, right = 80, barH = 20, rowH = 40, top = 92;
  const rows = ['v22-independent', 'v22-eager', 'v17-21'].map((g) => ({ g, ...N.groups[g].stamps }));
  const H = top + rows.length * rowH + 36;
  const pw = W - left - right;
  let b = text(16, 24, 'Where the components come from', 't') + text(16, 42, `${fmtInt(N.population.main_components)} components in ${N.population.main_repos} apps with 30 or more components; the strategy each one declares`, 'sub') + legend(16, 66, LEGEND3);
  rows.forEach((r, i) => {
    const y = top + i * rowH;
    b += text(left - 12, y + 9, GROUPS[r.g][0], 'lab', 'end') + text(left - 12, y + 23, groupLine2(r.g, r.repos), 'note', 'end');
    const total = r.components; const parts = ['OnPush', 'Eager', 'unspecified'].map((k, j) => ({ share: share(r.strategy[k], total), cls: `s${j + 1}`, label: fmtPct(share(r.strategy[k], total)) }));
    b += stackedH(left, y, pw, barH, parts) + text(left + pw + 10, y + 14, fmtInt(total), 'val');
  });
  const ay = top + rows.length * rowH + 4;
  for (const tck of [0, 0.25, 0.5, 0.75, 1]) b += text(left + tck * pw, ay + 14, fmtPct(tck), 'ax', tck === 0 ? 'start' : tck === 1 ? 'end' : 'middle');
  b += `<line x1="${left}" y1="${ay}" x2="${left + pw}" y2="${ay}" class="axis"/>` + text(left + pw + 10, ay + 14, 'components', 'ax');
  return svgDoc(W, H, b, 'Strategy declared by components, by group');
}

function chartPerApp(N) {
  const W = 720, left = 250, right = 40, bandH = 80, top = 70;
  const groups = ['v22-independent', 'v22-eager', 'v17-21'];
  const H = top + groups.length * bandH + 30; const pw = W - left - right;
  let b = text(16, 24, 'Per app: components ready or already OnPush', 't') + text(16, 42, 'One dot per app; share of its components that are already OnPush or judged ready. The line is the median.', 'sub');
  for (const tck of [0, 0.25, 0.5, 0.75, 1]) { const x = left + tck * pw; b += `<line x1="${x}" y1="${top - 6}" x2="${x}" y2="${top + groups.length * bandH}" class="grid"/>` + text(x, top + groups.length * bandH + 16, fmtPct(tck), 'ax', tck === 0 ? 'start' : tck === 1 ? 'end' : 'middle'); }
  groups.forEach((g, gi) => {
    const apps = N.per_app.filter((a) => a.group === g); const y0 = top + gi * bandH; const cy = y0 + bandH / 2;
    b += text(left - 12, cy - 2, GROUPS[g][0], 'lab', 'end') + text(left - 12, cy + 13, groupLine2(g, apps.length), 'note', 'end');
    const placed = []; const r = 4, step = 2 * r + 3;
    for (const a of apps.slice().sort((p, q) => p.ready_or_onpush_share - q.ready_or_onpush_share)) {
      const x = left + a.ready_or_onpush_share * pw; let dy = 0;
      for (let k = 0; k < 7; k++) { const cand = k === 0 ? 0 : (k % 2 ? 1 : -1) * Math.ceil(k / 2) * step; if (!placed.some((p) => Math.hypot(p.x - x, p.dy - cand) < step - 1)) { dy = cand; break; } if (k === 6) dy = cand; }
      placed.push({ x, dy });
      b += `<circle cx="${r2(x)}" cy="${r2(cy + dy)}" r="${r}" class="s1 ring"/>`;
    }
    const med = N.groups[g].per_app.ready_or_onpush.median; const mx = left + med * pw;
    const ml = `median ${fmtPct(med)}`; const mw = tw(ml, 11) + 8; const mxl = med > 0.85 ? mx - 6 - mw : mx + 6;
    b += `<line x1="${r2(mx)}" y1="${y0 + 6}" x2="${r2(mx)}" y2="${y0 + bandH - 6}" class="med"/>` + `<rect x="${r2(mxl)}" y="${y0 + 4}" width="${r2(mw)}" height="15" rx="3" class="bg"/>` + text(mxl + 4, y0 + 15, ml, 'val');
    if (gi < groups.length - 1) b += `<line x1="${left}" y1="${y0 + bandH}" x2="${left + pw}" y2="${y0 + bandH}" class="grid"/>`;
  });
  return svgDoc(W, H, b, 'Share of components ready or already OnPush, one dot per app');
}

function chartCuts(N) {
  const C = N.groups['v22-independent'].cuts; const W = 720, left = 280, right = 70, barH = 16, top = 70;
  const rows = [
    ['Zoneless apps', C.zoneless, `${C.zoneless.repos} apps`], ['Apps with zone.js', C.zonejs, `${C.zonejs.repos} apps`], null,
    ['Components using signals', C.signals, `${fmtInt(C.signals.n)} components`], ['Components without signals', C.no_signals, `${fmtInt(C.no_signals.n)} components`],
  ];
  const pw = W - left - right; let y = top;
  let b = text(16, 24, 'Ready share by two cuts', 't') + text(16, 42, `Components not already OnPush in the ${N.groups['v22-independent'].stamps.repos} Angular 22 apps found by topic or name; share judged ready`, 'sub');
  for (const row of rows) {
    if (!row) { y += 12; continue; }
    const [label, c, sub] = row; const s = c.ready_share / 100;
    b += text(left - 12, y + 8, label, 'lab', 'end') + text(left - 12, y + 22, sub, 'note', 'end') + hbar(left, y, s * pw, barH, 's1') + text(left + s * pw + 8, y + 12, fmtPct(s), 'val');
    y += barH + 14;
  }
  b += `<line x1="${left}" y1="${top - 6}" x2="${left}" y2="${y - 6}" class="axis"/>`;
  return svgDoc(W, y + 10, b, 'Ready share by zoneless and signals');
}

function chartBlockers(N) {
  const A = N.groups['v22-independent'].blockers, B = N.groups.all.blockers; const W = 720, left = 340, right = 60, barH = 10, rowH = 30, top = 96;
  const rows = A.rows.filter((r) => r.components > 0 || (B.rows.find((x) => x.key === r.key) || {}).components > 0);
  const pw = W - left - right; const maxShare = Math.max(...rows.map((r) => r.share), ...rows.map((r) => (B.rows.find((x) => x.key === r.key) || {}).share || 0)) / 100;
  const scale = Math.min(1, Math.ceil(maxShare * 10) / 10); const H = top + rows.length * rowH + 30;
  let b = text(16, 24, 'What blocks a component', 't') + text(16, 42, 'Share of blocked components that show each pattern (a component can show several)', 'sub') + legend(16, 66, [['s1', `Angular 22 apps found by topic or name (${fmtInt(A.blocked_own)} blocked components)`], ['s2', `All ${N.population.main_repos} apps (${fmtInt(B.blocked_own)})`]]);
  for (const tck of [0, 0.2, 0.4, 0.6, 0.8, 1].filter((t) => t <= scale + 1e-9)) { const x = left + (tck / scale) * pw; b += `<line x1="${r2(x)}" y1="${top - 8}" x2="${r2(x)}" y2="${top + rows.length * rowH - 6}" class="grid"/>` + text(x, top + rows.length * rowH + 12, fmtPct(tck), 'ax', tck === 0 ? 'start' : 'middle'); }
  rows.forEach((r, i) => {
    const y = top + i * rowH; const other = B.rows.find((x) => x.key === r.key) || { share: 0 };
    const wa = (r.share / 100 / scale) * pw, wb = (other.share / 100 / scale) * pw;
    b += text(left - 12, y + 14, r.label, 'lab', 'end') + hbar(left, y, wa, barH, 's1') + text(left + wa + 6, y + 9, fmtPct(r.share / 100), 'val') + hbar(left, y + barH + 2, wb, barH, 's2');
  });
  b += `<line x1="${left}" y1="${top - 8}" x2="${left}" y2="${top + rows.length * rowH - 6}" class="axis"/>`;
  return svgDoc(W, H, b, 'Blocking patterns, share of blocked components');
}

function chartStamps(N) {
  const S = N.groups['v22-independent'].stamps; const W = 720, left = 56, top = 118, plotH = 170, colW = 9, gap = 2;
  const apps = S.apps; const pw = apps.length * (colW + gap) - gap; const H = top + plotH + 40;
  let b = text(16, 24, 'The Eager stamp, one release later', 't') + text(16, 42, `${S.repos} Angular 22 apps found by topic or name, one column per app.`, 'sub') + text(16, 58, 'Sorted by the share of components still carrying the Eager stamp.', 'sub') + legend(16, 82, LEGEND3);
  for (const tck of [0, 0.25, 0.5, 0.75, 1]) { const y = top + plotH - tck * plotH; b += `<line x1="${left}" y1="${r2(y)}" x2="${left + pw}" y2="${r2(y)}" class="grid"/>` + text(left - 8, y + 4, fmtPct(tck), 'ax', 'end'); }
  apps.forEach((a, i) => {
    const x = left + i * (colW + gap); const parts = [['OnPush', a.onpush_share, 's1'], ['Eager', a.eager_share, 's2'], ['unspecified', a.unspecified_share, 's3']].filter((p) => p[1] > 0);
    let yCursor = top + plotH;
    parts.forEach((p, j) => { const g = j < parts.length - 1 ? 2 : 0; const h = Math.max(0, p[1] * plotH - g); yCursor -= h; b += vbar(x, yCursor, colW, h, p[2], j === parts.length - 1); yCursor -= g; });
  });
  // band brackets
  const bands = [[`${S.repos_no_eager} apps: no stamp left`, 0, S.repos_no_eager], [`${S.repos_mixed} mixed`, S.repos_no_eager, S.repos_no_eager + S.repos_mixed], [`${S.repos_keep_90} apps: stamp on 90%+`, S.repos_no_eager + S.repos_mixed, apps.length]];
  for (const [label, from, to] of bands) { if (to <= from) continue; const x1 = left + from * (colW + gap), x2 = left + to * (colW + gap) - gap; const y = top - 10; b += `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" class="axis"/>` + text((x1 + x2) / 2, y - 6, label, 'note', 'middle'); }
  b += `<line x1="${left}" y1="${top + plotH}" x2="${left + pw}" y2="${top + plotH}" class="axis"/>`;
  return svgDoc(W, H, b, 'Eager stamp status per app');
}

function chartStrategies(N) {
  const W = 720, left = 250, right = 80, barH = 20, rowH = 46, top = 92;
  const G = N.groups;
  const rows = [
    ['Angular 22', 'topic or name search', 'Eager stamp', G['v22-independent'].by_strategy.Eager],
    ['Angular 22', 'topic or name search', 'No strategy, already OnPush', G['v22-independent'].by_strategy.unspecified],
    ['Angular 22', 'Eager code search', 'Eager stamp', G['v22-eager'].by_strategy.Eager],
    ['Angular 22', 'Eager code search', 'No strategy, already OnPush', G['v22-eager'].by_strategy.unspecified],
    ['Angular 17-21', '', 'No strategy, eager by default', G['v17-21'].by_strategy.unspecified],
  ].filter((r) => r[3]);
  const H = top + rows.length * rowH + 36; const pw = W - left - right;
  let b = text(16, 24, 'Verdicts by the strategy a component declares', 't') + text(16, 42, 'Components not declaring OnPush, judged by the six rules; final verdicts after child propagation', 'sub') + legend(16, 66, [['s1', 'Ready'], ['s3', 'Probable'], ['s2', 'Blocked'], ['s0', 'Unknown']]);
  rows.forEach(([g1, g2, strat, t], i) => {
    const y = top + i * rowH;
    b += text(left - 12, y + 3, `${g1}${g2 ? ', ' + g2 : ''}`, 'lab', 'end') + text(left - 12, y + 18, strat, 'note', 'end');
    const parts = [['ready', 's1'], ['probable', 's3'], ['blocked', 's2'], ['unknown', 's0']].map(([k, cls]) => ({ share: share(t.final[k], t.n), cls, label: fmtPct(share(t.final[k], t.n)) }));
    b += stackedH(left, y, pw, barH, parts) + text(left + pw + 10, y + 14, fmtInt(t.n), 'val');
  });
  const ay = top + rows.length * rowH + 4;
  for (const tck of [0, 0.25, 0.5, 0.75, 1]) b += text(left + tck * pw, ay + 14, fmtPct(tck), 'ax', tck === 0 ? 'start' : tck === 1 ? 'end' : 'middle');
  b += `<line x1="${left}" y1="${ay}" x2="${left + pw}" y2="${ay}" class="axis"/>` + text(left + pw + 10, ay + 14, 'components', 'ax');
  return svgDoc(W, H, b, 'Verdicts by declared strategy');
}

// ---------------------------------------------------------------- main
async function run() {
  const { sample, repos } = await load();
  const main = repos.filter((r) => r.main);
  const comps = main.flatMap((r) => r.results);
  const N = { generated: new Date().toISOString().slice(0, 10), snapshot: path.basename(ANALYSIS), population: {}, groups: {}, per_app: [], validation: null };
  const band = repos.filter((r) => !r.main);
  N.population = { sample_repos: sample.length, scanned_repos: repos.length, all_components: repos.reduce((s, r) => s + r.results.length, 0), main_repos: main.length, main_components: comps.length, band_repos: band.length, band_components: band.reduce((s, r) => s + r.results.length, 0),
    majors: Object.fromEntries([...count(sample, (r) => r.angular_major)].sort()), stars: { '1000+': sample.filter((r) => r.stars >= 1000).length, '100-999': sample.filter((r) => r.stars >= 100 && r.stars < 1000).length, '20-99': sample.filter((r) => r.stars >= 20 && r.stars < 100).length, '5-19': sample.filter((r) => r.stars < 20).length },
    sources: Object.fromEntries([...count(sample, (r) => r.sources.slice().sort().join('+'))].sort((a, b) => b[1] - a[1])), main_by_group: Object.fromEntries(['v22-independent', 'v22-eager', 'v17-21'].map((g) => [g, main.filter((r) => r.group === g).length])),
    zoneless_definitions: { call_only: main.filter((r) => r.zoneless_call).length, no_zonejs_dependency: main.filter((r) => !r.has_zonejs).length, either: main.filter((r) => r.zoneless).length, v22_independent_either: main.filter((r) => r.group === 'v22-independent' && r.zoneless).length, v22_independent_call_only: main.filter((r) => r.group === 'v22-independent' && r.zoneless_call).length } };
  N.per_app = perApp(main);
  const groupDefs = { all: [() => true, () => true], 'v22-independent': [(r) => r.group === 'v22-independent', (c) => c.group === 'v22-independent'], 'v22-eager': [(r) => r.group === 'v22-eager', (c) => c.group === 'v22-eager'], 'v22-all': [(r) => r.group !== 'v17-21', (c) => c.group !== 'v17-21'], 'v17-21': [(r) => r.group === 'v17-21', (c) => c.group === 'v17-21'] };
  N.population.mixed_major_repos = main.filter((r) => r.mixed_majors).map((r) => `${r.full_name} (root v${r.angular_major}, ${[...new Set(r.results.map((c) => c.angular_major))].sort().join('/')})`);
  for (const [g, [rfn, cfn]] of Object.entries(groupDefs)) {
    const rs = main.filter(rfn); const cs = comps.filter(cfn); const apps = N.per_app.filter((a) => rs.some((r) => r.full_name === a.repo));
    N.groups[g] = { verdicts: verdictTable(cs), blockers: blockers(cs), cuts: cuts(cs), stamps: stamps(rs, cs), by_strategy: byStrategy(cs), concentration: concentration(cs), transitions: transitions(cs), per_app: { ready_or_onpush: spread(apps.map((a) => a.ready_or_onpush_share)), ready_among_classified: spread(apps.filter((a) => a.ready_share_classified !== null).map((a) => a.ready_share_classified)), apps_80_plus: apps.filter((a) => a.ready_or_onpush_share >= 0.8).length, apps_below_50: apps.filter((a) => a.ready_or_onpush_share < 0.5).length } };
  }
  N.validation = await validation();
  await fs.mkdir(path.join(OUT, 'charts'), { recursive: true });
  await fs.writeFile(path.join(OUT, 'numbers.json'), JSON.stringify(N, null, 1));
  const charts = { 'c1-population.svg': chartPopulation(N), 'c2-per-app.svg': chartPerApp(N), 'c3-cuts.svg': chartCuts(N), 'c4-blockers.svg': chartBlockers(N), 'c5-stamps.svg': chartStamps(N), 'c6-strategies.svg': chartStrategies(N) };
  for (const [f, svg] of Object.entries(charts)) await fs.writeFile(path.join(OUT, 'charts', f), svg);
  // numbers.md: the tables the report quotes
  const L = [`# Report numbers (${N.snapshot} snapshot, generated ${N.generated})`, ''];
  L.push(`Sample ${N.population.sample_repos} repos; scanned ${N.population.scanned_repos}; ${fmtInt(N.population.all_components)} non-test components; main sample (30+ components) ${N.population.main_repos} repos / ${fmtInt(N.population.main_components)} components; 20-29 band ${N.population.band_repos} repos / ${fmtInt(N.population.band_components)} components.`, '');
  L.push(`Zoneless definitions (main repos): provider call ${N.population.zoneless_definitions.call_only}, no zone.js dependency ${N.population.zoneless_definitions.no_zonejs_dependency}, either ${N.population.zoneless_definitions.either}; independent v22 either ${N.population.zoneless_definitions.v22_independent_either} (call only ${N.population.zoneless_definitions.v22_independent_call_only}).`, '');
  for (const [g, G] of Object.entries(N.groups)) {
    const v = G.verdicts; L.push(`## ${g}`, '', `${v.repos} repos, ${fmtInt(v.components)} components, ${fmtInt(v.onpush)} already OnPush (${v.onpush_share}%), ${fmtInt(v.classified)} classified.`, '', '| verdict | final | % | own | % |', '|---|---|---|---|---|');
    for (const k of VERDICTS) L.push(`| ${k} | ${fmtInt(v.final[k])} | ${v.final_share[k]} | ${fmtInt(v.own[k])} | ${v.own_share[k]} |`);
    L.push('', `Leaves: ${fmtInt(v.leaves.n)} (${v.leaves.share_of_classified}% of classified), ready ${v.leaves.ready_share}%, blocked ${v.leaves.blocked_share}%. Containers: ${fmtInt(v.containers.n)}, ready ${v.containers.ready_share}% (own ${v.containers.own_ready_share}%), blocked ${v.containers.blocked_share}%; blocked only through children ${fmtInt(v.blocked_only_by_children)} (${v.blocked_only_by_children_share_of_blocked}% of blocked).`, '');
    const p = G.per_app; const q = (s) => `n ${s.n}: min ${fmtPct(s.min)}, Q1 ${fmtPct(s.q1)}, median ${fmtPct(s.median)}, Q3 ${fmtPct(s.q3)}, max ${fmtPct(s.max)}`;
    L.push(`Per app ready-or-OnPush: ${q(p.ready_or_onpush)}; apps at 80%+: ${p.apps_80_plus}; below 50%: ${p.apps_below_50}. Ready among classified: ${q(p.ready_among_classified)}.`, '');
    const c = G.cuts; L.push(`Cuts (classified): zoneless ${c.zoneless.repos} repos, OnPush ${c.zoneless.onpush_share}%, ready ${c.zoneless.ready_share}% of ${fmtInt(c.zoneless.n)}; zone.js ${c.zonejs.repos} repos, OnPush ${c.zonejs.onpush_share}%, ready ${c.zonejs.ready_share}% of ${fmtInt(c.zonejs.n)}. Signals ${c.signals.ready_share}% (${fmtInt(c.signals.n)}) vs ${c.no_signals.ready_share}% (${fmtInt(c.no_signals.n)}). Subscribe ${c.subscribe.ready_share}% (${fmtInt(c.subscribe.n)}) vs ${c.no_subscribe.ready_share}% (${fmtInt(c.no_subscribe.n)}). Await ${c.await.ready_share}% (${fmtInt(c.await.n)}) vs ${c.no_await.ready_share}% (${fmtInt(c.no_await.n)}).`, '');
    const bs = G.by_strategy; L.push('| strategy | judged | final ready | probable | blocked | unknown | own ready | own blocked | blocked only via children |', '|---|---|---|---|---|---|---|---|---|');
    for (const [k, t] of Object.entries(bs)) L.push(`| ${k} | ${fmtInt(t.n)} | ${t.final_share.ready}% (${fmtInt(t.final.ready)}) | ${t.final_share.probable}% | ${t.final_share.blocked}% (${fmtInt(t.final.blocked)}) | ${t.final_share.unknown}% | ${t.own_share.ready}% | ${t.own_share.blocked}% (${fmtInt(t.own.blocked)}) | ${fmtInt(t.blocked_only_by_children)} |`);
    const cc = G.concentration; L.push('', `Concentration: ${cc.repos} repos; top 1 ${cc.top1_share}%, top 5 ${cc.top5_share}%, top 10 ${cc.top10_share}% of components (${cc.top5.map((x) => `${x.repo} ${x.components}`).join(', ')}). Own→final transitions: ${JSON.stringify(G.transitions)}.`, '');
    const bl = G.blockers; L.push(`Blockers (own-blocked ${fmtInt(bl.blocked_own)}; only R1 among all reasons: ${fmtInt(bl.only_r1)} = ${bl.only_r1_share}%; only R1 among blocking rules: ${fmtInt(bl.only_r1_blocking)} = ${bl.only_r1_blocking_share}%)`, '', '| pattern | components | % of blocked |', '|---|---|---|');
    for (const r of bl.rows) L.push(`| ${r.label} | ${fmtInt(r.components)} | ${r.share} |`);
    const s = G.stamps; L.push('', `Stamps: OnPush ${fmtInt(s.strategy.OnPush)} (${s.strategy_share.OnPush}%), Eager ${fmtInt(s.strategy.Eager)} (${s.strategy_share.Eager}%), unspecified ${fmtInt(s.strategy.unspecified)} (${s.strategy_share.unspecified}%); repos no Eager ${s.repos_no_eager}, keep 90%+ ${s.repos_keep_90}, mixed ${s.repos_mixed}; median Eager share ${fmtPct(s.median_eager_share)}, median OnPush share ${fmtPct(s.median_onpush_share)}. Eager-stamped components: ready ${s.eager_components_ready_share}%, blocked ${s.eager_components_blocked_share}% (${JSON.stringify(s.eager_components_verdicts)}). Stamp keepers' classified components: ${fmtInt(s.keepers_classified)}, ready ${s.keepers_ready_share}%, blocked ${s.keepers_blocked_share}%; keepers zoneless ${s.keepers_zoneless}, no-Eager repos zoneless ${s.none_zoneless}.`, '');
  }
  const V = N.validation; L.push('## Validation', '', `Patterns suite: ${V.patterns}. Flip edits: ${V.flip ? `${fmtInt(V.flip.ok)}/${fmtInt(V.flip.total)}` : 'n/a'} ${V.flip ? JSON.stringify(V.flip.ops) : ''}.`, `Readers: ${JSON.stringify(V.readers)}; agreement ${JSON.stringify(V.reader_agreement)}. Items ${V.items} (independent v22: ${V.items_independent_v22}), disputed ${V.disputed}; strata ${JSON.stringify(V.strata)}.`, '', '| tool | n | confirmed | % | adj. ready | probable | blocked | unknown | split |', '|---|---|---|---|---|---|---|---|---|');
  for (const k of VERDICTS) { const t = V.table[k]; L.push(`| ${k} | ${t.n} | ${t.confirmed} | ${t.confirmed_share} (CI ${t.confirmed_ci.join('-')}) | ${t.adjudicated.ready} | ${t.adjudicated.probable} | ${t.adjudicated.blocked} | ${t.adjudicated.unknown} | ${t.adjudicated.split} |`); }
  L.push('', `Ready turned blocked: ${V.ready_turned_blocked}/${V.table.ready.n} = ${V.ready_turned_blocked_share}% (Wilson 95% CI ${V.ready_turned_blocked_ci.join('-')}).`);
  for (const [name, P] of Object.entries(V.packs)) {
    if (name === 'sample-2026-11-18') continue;
    L.push('', `### Pack ${name}: ${P.items} items (independent v22: ${P.items_independent_v22 ?? '?'}); strata ${JSON.stringify(P.strata)}; readers ${JSON.stringify(P.readers)}; agreement ${JSON.stringify(P.reader_agreement)}; disputed ${P.disputed ?? 'n/a'} (items where any reader disagrees with the tool); adjudicated ${P.adjudicated ?? 'n/a'}`);
    if (P.table) { L.push('', '| tool | n | confirmed | % | adj. ready | probable | blocked | unknown | split |', '|---|---|---|---|---|---|---|---|---|'); for (const k of VERDICTS) { const t = P.table[k]; if (!t.n) continue; L.push(`| ${k} | ${t.n} | ${t.confirmed} | ${t.confirmed_share} (CI ${t.confirmed_ci.join('-')}) | ${t.adjudicated.ready} | ${t.adjudicated.probable} | ${t.adjudicated.blocked} | ${t.adjudicated.unknown} | ${t.adjudicated.split} |`); } L.push('', `Ready turned blocked: ${P.ready_turned_blocked}/${P.table.ready.n} = ${P.ready_turned_blocked_share}% (Wilson 95% CI ${(P.ready_turned_blocked_ci || []).join('-')}); blocked turned ready ${P.blocked_turned_ready}.`); }
    if (P.table_blind) { L.push('', 'Blind adjudication (no tool evidence shown):', '', '| tool | n | confirmed | % | adj. ready | probable | blocked | unknown | split |', '|---|---|---|---|---|---|---|---|---|'); for (const k of VERDICTS) { const t = P.table_blind[k]; if (!t.n) continue; L.push(`| ${k} | ${t.n} | ${t.confirmed} | ${t.confirmed_share} (CI ${t.confirmed_ci.join('-')}) | ${t.adjudicated.ready} | ${t.adjudicated.probable} | ${t.adjudicated.blocked} | ${t.adjudicated.unknown} | ${t.adjudicated.split} |`); } }
  }
  L.push('', `Natural experiments: ${JSON.stringify(V.natural)}. Stackmagic: ${JSON.stringify(V.stackmagic)}.`, '');
  await fs.writeFile(path.join(OUT, 'numbers.md'), L.join('\n'));
  log(`wrote ${OUT}/numbers.json, ${OUT}/numbers.md and ${Object.keys(charts).length} charts`);
}
run().catch((e) => { log(e.stack || String(e)); process.exit(1); });
