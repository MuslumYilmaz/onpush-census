#!/usr/bin/env node
// Steps 5-6 of the OnPush readiness study: classify every non-test component of the
// cloned sample (or of a local directory) with the six rules and aggregate.
//
// Usage: node scripts/analyze.mjs [--sample=data/sample/<date>/sample.json] [--only=owner/repo]
//        node scripts/analyze.mjs --local=/path/to/app [--major=22]   (calibration on a local codebase)
import fs from 'node:fs/promises';
import path from 'node:path';
import { classifyRepo } from './lib/classify.mjs';
import { inventory } from './lib/inventory.mjs';

const args = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k, v ?? true]; }));
const log = (m) => process.stderr.write(`[${new Date().toISOString().slice(11, 19)}] ${m}\n`);
const pct = (n, d) => (d ? `${(100 * n / d).toFixed(1)}%` : '-');
const csvEscape = (v) => { if (v === null || v === undefined) return ''; const s = typeof v === 'object' ? JSON.stringify(v) : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };

async function latestDir(base) {
  const dates = (await fs.readdir(base)).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort();
  return path.join(base, dates.at(-1));
}

function summarize(repos, title) {
  const L = [`# Readiness (${title})`, ''];
  const VERDICTS = ['ready', 'probable', 'blocked', 'unknown'];
  const comps = repos.flatMap((r) => r.results.map((c) => ({ ...c, repo: r.full_name, eager_only: r.eager_only, main: r.main })));
  const classified = comps.filter((c) => c.verdict !== 'onpush');
  const table = (name, cs) => {
    const cl = cs.filter((c) => c.verdict !== 'onpush');
    L.push(`## ${name}`, '', `${new Set(cs.map((c) => c.repo)).size} repos, ${cs.length} non-test components, ${cs.length - cl.length} already OnPush, ${cl.length} classified.`, '', '| Verdict | Final | Share | Own (before child propagation) | Share |', '|---|---|---|---|---|');
    for (const v of VERDICTS) { const f = cl.filter((c) => c.verdict === v).length; const o = cl.filter((c) => c.own_verdict === v).length; L.push(`| ${v} | ${f} | ${pct(f, cl.length)} | ${o} | ${pct(o, cl.length)} |`); }
    const leaves = cl.filter((c) => c.is_leaf);
    L.push(`| leaf components (no in-repo children) | ${leaves.length} | ${pct(leaves.length, cl.length)} | ready among leaves: ${leaves.filter((c) => c.verdict === 'ready').length} | ${pct(leaves.filter((c) => c.verdict === 'ready').length, leaves.length)} |`, '');
  };
  const main = comps.filter((c) => c.main);
  table('All sampled repos with 30+ components', main);
  table('Angular 22 components, repos found independently of the Eager code search', main.filter((c) => c.angular_major >= 22 && !c.eager_only));
  table('Angular 22 components, all sources', main.filter((c) => c.angular_major >= 22));
  table('Angular 17-21 components', main.filter((c) => !(c.angular_major >= 22)));
  // blockers
  const count = (arr, fn) => { const m = {}; for (const x of arr) { const k = fn(x); if (k === undefined || k === null) continue; m[k] = (m[k] || 0) + 1; } return Object.entries(m).sort((a, b) => b[1] - a[1]); };
  const blocked = classified.filter((c) => c.main && c.own_verdict === 'blocked');
  L.push('## Why components are blocked (own verdict, main repos; a component can have several reasons)', '', '| Rule | Components |', '|---|---|');
  for (const [k, v] of count(blocked.flatMap((c) => [...new Set(c.reasons.map((r) => r.rule))]), (x) => x)) L.push(`| ${k} | ${v} |`);
  L.push('', '## R1 contexts (which asynchronous context wrote a rendered field)', '', '| Context | Occurrences |', '|---|---|');
  for (const [k, v] of count(blocked.flatMap((c) => c.reasons.filter((r) => r.rule === 'R1-async-write').map((r) => r.detail.replace(/^.*written in /, '').replace(/ \(.*$/, ''))), (x) => x).slice(0, 15)) L.push(`| ${k} | ${v} |`);
  const unknown = classified.filter((c) => c.main && c.own_verdict === 'unknown');
  L.push('', '## Why components are unknown (own verdict)', '', '| Reason | Components |', '|---|---|');
  for (const [k, v] of count(unknown.map((c) => (c.reasons[0] || {}).rule || 'child'), (x) => x)) L.push(`| ${k} | ${v} |`);
  const dep = classified.filter((c) => c.main && c.decided_by_unknown_callback).length;
  L.push('', '## Sensitivity and coverage', '', '| Measure | Value |', '|---|---|');
  L.push(`| Blocked verdicts that rest on an unclassified callback (treated as asynchronous) | ${dep} |`);
  L.push(`| Components with inherited members from an unresolved base class | ${classified.filter((c) => c.main && c.base_unresolved).length} |`);
  L.push(`| Components with ambiguous child selectors | ${classified.filter((c) => c.main && c.children.ambiguous.length).length} |`);
  L.push(`| Components rendering unknown third-party elements | ${classified.filter((c) => c.main && c.children.library_unknown).length} |`);
  L.push(`| Components rendering known-OnPush library elements (mat-, cdk-, nz-, tui-, ion-) | ${classified.filter((c) => c.main && c.children.library_onpush).length} |`, '');
  // per app ready share
  const perApp = repos.filter((r) => r.main).map((r) => { const cl = r.results.filter((c) => c.verdict !== 'onpush'); const readyAll = r.results.filter((c) => c.verdict === 'ready' || c.verdict === 'onpush').length; return { name: r.full_name, major: r.angular_major, n: r.results.length, classified: cl.length, ready: cl.filter((c) => c.verdict === 'ready').length, probable: cl.filter((c) => c.verdict === 'probable').length, blocked: cl.filter((c) => c.verdict === 'blocked').length, unknown: cl.filter((c) => c.verdict === 'unknown').length, onpush: r.results.length - cl.length, readyAll }; });
  const med = (vals) => { const s = vals.slice().sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : 0; };
  L.push('## Per app', '', `Median share of components that are ready or already OnPush: ${pct(med(perApp.map((a) => a.readyAll / a.n)), 1)}; median share ready among the non-OnPush ones: ${pct(med(perApp.filter((a) => a.classified).map((a) => a.ready / a.classified)), 1)}.`, '');
  L.push('| Repo | Major | Components | OnPush | Ready | Probable | Blocked | Unknown |', '|---|---|---|---|---|---|---|---|');
  for (const a of perApp.sort((x, y) => y.n - x.n)) L.push(`| ${a.name} | ${a.major} | ${a.n} | ${a.onpush} | ${a.ready} | ${a.probable} | ${a.blocked} | ${a.unknown} |`);
  return L.join('\n') + '\n';
}

async function run() {
  const out = [];
  if (args.local) {
    const root = path.resolve(args.local);
    const major = Number(args.major || 22);
    const inv = await inventory(root, { rootMajor: major });
    inv.components = inv.components.filter((c) => !c.is_test);
    const results = await classifyRepo(root, inv);
    out.push({ full_name: path.basename(root), angular_major: major, eager_only: false, main: true, results });
    const OUT = path.resolve('data/analysis/local', path.basename(root));
    await fs.mkdir(OUT, { recursive: true });
    await fs.writeFile(path.join(OUT, 'results.json'), JSON.stringify(results, null, 1));
    await fs.writeFile(path.join(OUT, 'summary.md'), summarize(out, path.basename(root)));
    log(`local: ${results.length} components → ${OUT}`);
    return;
  }
  const scanDir = args.scan || (await latestDir('data/scan'));
  const date = path.basename(scanDir);
  const samplePath = args.sample || path.join('data/sample', date, 'sample.json');
  let sample = JSON.parse(await fs.readFile(samplePath, 'utf8'));
  if (args.only) sample = sample.filter((r) => r.full_name === args.only);
  const OUT = path.resolve('data/analysis', date);
  await fs.mkdir(path.join(OUT, 'repos'), { recursive: true });
  for (const r of sample) {
    const scan = JSON.parse(await fs.readFile(path.join(scanDir, 'repos', `${r.full_name.replace('/', '__')}.json`), 'utf8'));
    if (scan.error) { log(`skip ${r.full_name}: ${scan.error}`); continue; }
    const root = path.resolve('data/clones', r.full_name.replace('/', '__'));
    const t0 = Date.now();
    let results;
    try { results = await classifyRepo(root, scan); } catch (e) { log(`ERR ${r.full_name}: ${e.stack || e}`); continue; }
    const rec = { full_name: r.full_name, angular_major: r.angular_major, eager_only: r.sources.length === 1 && r.sources[0] === 'eager', main: scan.counts.components >= 30, results };
    out.push(rec);
    await fs.writeFile(path.join(OUT, 'repos', `${r.full_name.replace('/', '__')}.json`), JSON.stringify(rec, null, 1));
    const v = (k) => results.filter((c) => c.verdict === k).length;
    log(`${r.full_name}: ${results.length} comps → onpush ${v('onpush')} ready ${v('ready')} probable ${v('probable')} blocked ${v('blocked')} unknown ${v('unknown')} (${Date.now() - t0}ms)`);
  }
  const cols = ['repo', 'angular_major', 'file', 'line', 'class', 'selector', 'strategy', 'verdict', 'own_verdict', 'is_leaf', 'reasons', 'child_reasons', 'children', 'reads', 'notes'];
  const rows = out.flatMap((r) => r.results.map((c) => [r.full_name, c.angular_major, c.file, c.line, c.class, c.selector, c.strategy, c.verdict, c.own_verdict, c.is_leaf, c.reasons, c.child_reasons, c.children, c.reads, c.notes].map(csvEscape).join(',')));
  await fs.writeFile(path.join(OUT, 'components.csv'), [cols.join(','), ...rows].join('\n') + '\n');
  await fs.writeFile(path.join(OUT, 'summary.md'), summarize(out, `${date} sample`));
  log(`done: ${out.length} repos, ${rows.length} components → ${OUT}`);
}

run().catch((e) => { log(`fatal: ${e.stack || e}`); process.exit(1); });
