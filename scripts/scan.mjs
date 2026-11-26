#!/usr/bin/env node
// Step 4 of the OnPush readiness study: inventory every @Component in the cloned
// sample (strategy, selector, template, standalone, signal usage) and aggregate.
// Reads clones only; never executes anything from them.
//
// Usage: node scripts/scan.mjs [--sample=data/sample/<date>/sample.json] [--only=owner/repo]
import fs from 'node:fs/promises';
import path from 'node:path';
import { parseFile } from './lib/components.mjs';

const args = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k, v ?? true]; }));
const CLONES = path.resolve('data/clones');
const SKIP_DIR = new Set(['node_modules', '.git', 'dist', '.angular', '.nx', 'coverage', 'out-tsc', 'tmp', '.cache', 'build']);
const log = (m) => process.stderr.write(`[${new Date().toISOString().slice(11, 19)}] ${m}\n`);

async function latestSample() {
  const dates = (await fs.readdir('data/sample')).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort();
  return path.join('data/sample', dates.at(-1), 'sample.json');
}

async function* walk(dir) {
  for (const e of await fs.readdir(dir, { withFileTypes: true })) {
    if (SKIP_DIR.has(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else if (e.isFile()) yield p;
  }
}

async function nearestAngularMajor(fileDir, root, cache) {
  let dir = fileDir;
  for (;;) {
    if (cache.has(dir)) return cache.get(dir);
    let found;
    try {
      const pkg = JSON.parse(await fs.readFile(path.join(dir, 'package.json'), 'utf8'));
      const v = pkg.dependencies?.['@angular/core'] || pkg.devDependencies?.['@angular/core'];
      if (typeof v === 'string') { const m = /(\d+)/.exec(v); found = m ? Number(m[1]) : null; }
    } catch {}
    if (found !== undefined) { cache.set(dir, found); return found; }
    if (dir === root || path.dirname(dir) === dir) { cache.set(dir, null); return null; }
    const parent = path.dirname(dir);
    const r = await nearestAngularMajor(parent, root, cache);
    cache.set(dir, r);
    return r;
  }
}

async function scanRepo(r) {
  const root = path.join(CLONES, r.full_name.replace('/', '__'));
  const t0 = Date.now();
  const out = {
    full_name: r.full_name, sha: null, angular_major_root: r.angular_major, sources: r.sources || [], majors_seen: {}, zoneless: false,
    files: { ts: 0, html: 0, parsed: 0, skipped_dts: 0 }, counts: { components: 0, test_components: 0, directives: 0, pipes: 0, injectables: 0, modules: 0 },
    strategy: { OnPush: 0, Eager: 0, Default: 0, unspecified: 0, unknown: 0 }, strategy_test: { OnPush: 0, Eager: 0, Default: 0, unspecified: 0, unknown: 0 },
    text_counts: { Eager: 0, OnPush: 0, Default: 0, Component: 0 }, template_missing: 0, major_fallbacks: 0, uses: {}, components: [], error: null, ms: 0,
  };
  try { out.sha = JSON.parse(await fs.readFile(path.join(root, '.census-ok'), 'utf8')).sha; } catch { out.error = 'not cloned'; return out; }
  const cache = new Map();
  const htmlFiles = new Set();
  const tsFiles = [];
  for await (const p of walk(root)) {
    if (p.endsWith('.html')) { htmlFiles.add(path.relative(root, p).replace(/\\/g, '/')); out.files.html++; }
    else if (p.endsWith('.d.ts')) out.files.skipped_dts++;
    else if (p.endsWith('.ts')) { tsFiles.push(p); out.files.ts++; }
  }
  for (const p of tsFiles) {
    let text;
    try { text = await fs.readFile(p, 'utf8'); } catch { continue; }
    const res = parseFile(p, text, { repoRoot: root });
    out.files.parsed++;
    if (res.zoneless && !res.is_test) out.zoneless = true;
    for (const k of Object.keys(out.text_counts)) out.text_counts[k] += res.text_counts[k];
    out.counts.directives += res.directives; out.counts.pipes += res.pipes; out.counts.injectables += res.injectables; out.counts.modules += res.modules;
    if (res.components.length === 0) continue;
    const major = await nearestAngularMajor(path.dirname(p), root, cache);
    for (const c of res.components) {
      c.angular_major = major ?? r.angular_major;
      c.major_source = major == null ? 'root' : 'package.json';
      if (major == null && !c.is_test) out.major_fallbacks++;
      if (c.template === 'url' && !htmlFiles.has(c.template_file)) {
        try { await fs.access(path.join(root, c.template_file)); } catch { c.template_missing = true; out.template_missing++; }
      }
      if (c.is_test) { out.counts.test_components++; out.strategy_test[c.strategy]++; }
      else {
        out.counts.components++;
        out.strategy[c.strategy]++;
        out.majors_seen[c.angular_major] = (out.majors_seen[c.angular_major] || 0) + 1;
        for (const [k, v] of Object.entries(c.uses)) if (v) out.uses[k] = (out.uses[k] || 0) + 1;
      }
      out.components.push(c);
    }
  }
  out.ms = Date.now() - t0;
  return out;
}

function pct(n, d) { return d ? `${(100 * n / d).toFixed(1)}%` : '-'; }
const csvEscape = (v) => { if (v === null || v === undefined) return ''; const s = typeof v === 'object' ? JSON.stringify(v) : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };

function summarize(repos, sampleDate) {
  const ok = repos.filter((x) => !x.error);
  const L = [`# Component inventory (${sampleDate} sample)`, ''];
  L.push(`Repos scanned: ${ok.length} of ${repos.length}${repos.length - ok.length ? ` (${repos.length - ok.length} not cloned: ${repos.filter((x) => x.error).map((x) => x.full_name).join(', ')})` : ''}.`, '');
  const main = ok.filter((x) => x.counts.components >= 30);
  const small = ok.filter((x) => x.counts.components >= 20 && x.counts.components < 30);
  const tiny = ok.filter((x) => x.counts.components < 20);
  L.push('| Repos by non-test `@Component` count | Count |', '|---|---|', `| 30 or more (main sample) | ${main.length} |`, `| 20-29 (reported, fallback band) | ${small.length} |`, `| below 20 (dropped, listed below) | ${tiny.length} |`, '');
  const sum = (arr, f) => arr.reduce((a, x) => a + f(x), 0);
  const totals = (arr) => ({ components: sum(arr, (x) => x.counts.components), test: sum(arr, (x) => x.counts.test_components), ...Object.fromEntries(['OnPush', 'Eager', 'Default', 'unspecified', 'unknown'].map((k) => [k, sum(arr, (x) => x.strategy[k])])) });
  const eagerOnly = (x) => x.sources.length === 1 && x.sources[0] === 'eager';
  const comps = (arr) => arr.flatMap((x) => x.components.filter((c) => !c.is_test).map((c) => ({ ...c, repo: x.full_name, eager_only: eagerOnly(x) })));
  const stratTable = (title, cs, repoCount, note) => {
    L.push(`## ${title}`, '', `${repoCount} repos, ${cs.length} non-test components. ${note}`, '', '| Strategy | Components | Share |', '|---|---|---|');
    for (const k of ['OnPush', 'Eager', 'Default', 'unspecified', 'unknown']) { const n = cs.filter((c) => c.strategy === k).length; L.push(`| ${k} | ${n} | ${pct(n, cs.length)} |`); }
    L.push('');
  };
  const mainComps = comps(main);
  const c22 = mainComps.filter((c) => c.angular_major >= 22);
  const cPre = mainComps.filter((c) => !(c.angular_major >= 22));
  const independent = main.filter((x) => !eagerOnly(x));
  stratTable('Components on Angular 22 (unspecified = OnPush by default)', c22, new Set(c22.map((c) => c.repo)).size, 'Each component is assigned the Angular major of the nearest package.json, so mixed monorepos are split correctly.');
  stratTable('Components on Angular 22, repos found independently of the Eager code search', c22.filter((c) => !c.eager_only), new Set(c22.filter((c) => !c.eager_only).map((c) => c.repo)).size, 'The Eager code-search source only finds repos that contain Eager, so this subset is the unbiased view.');
  stratTable('Components on Angular 17-21 (unspecified = Default/Eager behavior)', cPre, new Set(cPre.map((c) => c.repo)).size, '');
  const stampTable = (title, arr) => {
    const v22 = arr.filter((x) => x.angular_major_root >= 22);
    if (!v22.length) return;
    const shares = v22.map((x) => ({ eager: x.strategy.Eager / x.counts.components, onpush: x.strategy.OnPush / x.counts.components }));
    const med = (vals) => { const s = vals.slice().sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : 0; };
    L.push(`## ${title}`, '', `${v22.length} Angular 22 repos with 30+ components.`, '', '| Measure | Value |', '|---|---|');
    L.push(`| Repos with no Eager at all | ${shares.filter((s) => s.eager === 0).length} |`);
    L.push(`| Repos with Eager on 90%+ of components (migration kept as is) | ${shares.filter((s) => s.eager >= 0.9).length} |`);
    L.push(`| Repos with Eager on 1-89% (partly cleaned or mixed) | ${shares.filter((s) => s.eager > 0 && s.eager < 0.9).length} |`);
    L.push(`| Median Eager share | ${pct(med(shares.map((s) => s.eager)), 1)} |`);
    L.push(`| Median OnPush share | ${pct(med(shares.map((s) => s.onpush)), 1)} |`);
    L.push(`| Repos that are zoneless | ${v22.filter((x) => x.zoneless).length} |`, '');
  };
  stampTable('Eager stamp per Angular 22 repo, all sources', main);
  stampTable('Eager stamp per Angular 22 repo, repos found independently of the Eager code search', independent);
  const all = [...main, ...small];
  const useTotals = {};
  for (const x of all) for (const [k, v] of Object.entries(x.uses)) useTotals[k] = (useTotals[k] || 0) + v;
  const tAll = totals(all);
  L.push('## Usage inside non-test components (main + fallback band)', '', '| Pattern | Components | Share |', '|---|---|---|');
  for (const k of ['signal', 'signal_input', 'to_signal', 'decorator_input', 'inject_fn', 'subscribe', 'mark_for_check', 'detect_changes', 'detach', 'timers', 'async_await']) L.push(`| ${k} | ${useTotals[k] || 0} | ${pct(useTotals[k] || 0, tAll.components)} |`);
  L.push('');
  const textEager = sum(ok, (x) => x.text_counts.Eager);
  const parsedEager = sum(ok, (x) => x.strategy.Eager + x.strategy_test.Eager);
  L.push('## Reconciliation checks', '', '| Check | Value |', '|---|---|');
  L.push(`| Textual \`ChangeDetectionStrategy.Eager\` occurrences vs parsed Eager components | ${textEager} vs ${parsedEager} (diff ${textEager - parsedEager}) |`);
  L.push(`| Strategy counts sum to component counts | ${ok.every((x) => Object.values(x.strategy).reduce((a, b) => a + b, 0) === x.counts.components) ? 'yes' : 'NO'} |`);
  L.push(`| Components with unknown strategy | ${sum(ok, (x) => x.strategy.unknown)} |`);
  L.push(`| templateUrl files absent from the pinned commit (generated at build time; see missing-templates.json) | ${sum(ok, (x) => x.template_missing)} |`);
  L.push(`| Components declared inside functions (non-test) | ${sum(ok, (x) => x.components.filter((c) => !c.is_test && c.in_function).length)} |`);
  L.push(`| Non-test components whose Angular major fell back to the repo root (no package.json with @angular/core above them) | ${sum(ok, (x) => x.major_fallbacks)} |`);
  const textComp = sum(ok, (x) => x.text_counts.Component);
  const parsedComp = sum(ok, (x) => x.components.length);
  L.push(`| Textual \`@Component(\` occurrences vs parsed components (all files) | ${textComp} vs ${parsedComp} (diff ${textComp - parsedComp}) |`, '');
  const compDiffs = ok.filter((x) => x.text_counts.Component !== x.components.length).map((x) => `${x.full_name} ${x.text_counts.Component} vs ${x.components.length}`);
  if (compDiffs.length) L.push(`Repos where the textual \`@Component(\` count differs from the parsed count: ${compDiffs.join('; ')}`, '');
  const fallbackRepos = ok.filter((x) => x.major_fallbacks).map((x) => `${x.full_name} (${x.major_fallbacks})`);
  if (fallbackRepos.length) L.push(`Repos with root-major fallbacks: ${fallbackRepos.join('; ')}`, '');
  const unknowns = {};
  for (const x of ok) for (const c of x.components) if (c.strategy === 'unknown') unknowns[c.strategy_raw] = (unknowns[c.strategy_raw] || 0) + 1;
  if (Object.keys(unknowns).length) { L.push('Unknown strategy values:', ''); for (const [k, v] of Object.entries(unknowns).sort((a, b) => b[1] - a[1]).slice(0, 15)) L.push(`- \`${k}\`: ${v}`); L.push(''); }
  L.push('## Per repo', '', '| Repo | Major | Components | OnPush | Eager | Default | unspecified | unknown | test comps | zoneless |', '|---|---|---|---|---|---|---|---|---|---|');
  for (const x of ok.sort((a, b) => b.counts.components - a.counts.components)) L.push(`| ${x.full_name} | ${x.angular_major_root} | ${x.counts.components} | ${x.strategy.OnPush} | ${x.strategy.Eager} | ${x.strategy.Default} | ${x.strategy.unspecified} | ${x.strategy.unknown} | ${x.counts.test_components} | ${x.zoneless ? 'yes' : ''} |`);
  L.push('');
  if (tiny.length) { L.push('## Dropped below 20 components', '', tiny.map((x) => `- ${x.full_name}: ${x.counts.components}`).join('\n'), ''); }
  return L.join('\n');
}

const samplePath = args.sample || (await latestSample());
const sampleDate = path.basename(path.dirname(samplePath));
let sample = JSON.parse(await fs.readFile(samplePath, 'utf8'));
if (args.only) sample = sample.filter((r) => r.full_name === args.only);
const OUT = path.resolve('data/scan', sampleDate);
await fs.mkdir(path.join(OUT, 'repos'), { recursive: true });
const results = [];
for (const r of sample) {
  const res = await scanRepo(r);
  results.push(res);
  await fs.writeFile(path.join(OUT, 'repos', `${r.full_name.replace('/', '__')}.json`), JSON.stringify(res, null, 1));
  log(`${res.error ? 'skip' : 'ok  '} ${r.full_name}: ${res.counts.components} components (${res.strategy.OnPush} OnPush, ${res.strategy.Eager} Eager, ${res.strategy.unspecified} unspecified)${res.error ? ' ' + res.error : ''} ${res.ms}ms`);
}
const compCols = ['repo', 'angular_major', 'file', 'line', 'class', 'selector', 'strategy', 'strategy_raw', 'template', 'template_file', 'template_length', 'standalone', 'imports', 'host_listeners', 'is_test', 'in_function', 'uses'];
const rows = [];
for (const x of results) for (const c of x.components) rows.push([x.full_name, c.angular_major, c.file, c.line, c.class, c.selector, c.strategy, c.strategy_raw, c.template, c.template_file, c.template_length, c.standalone, c.imports, c.host_listeners, c.is_test, c.in_function, c.uses].map(csvEscape).join(','));
await fs.writeFile(path.join(OUT, 'components.csv'), [compCols.join(','), ...rows].join('\n') + '\n');
await fs.writeFile(path.join(OUT, 'summary.md'), summarize(results, sampleDate));
log(`done: ${results.length} repos, ${rows.length} components → ${OUT}`);
