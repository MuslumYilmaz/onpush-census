#!/usr/bin/env node
// Step 1 of the OnPush readiness study: find candidate Angular application
// repositories on GitHub and apply the cheap filters that need no clone.
//
// Output: data/census/<date>/{candidates.json,repos.jsonl,repos.csv,eligible.csv,summary.md}
// Only metadata and small config files (angular.json, project.json,
// package.json) are fetched. Nothing from the repositories is executed.
//
// Flags: --smoke (search totals only), --limit=N (enrich the first N candidates),
//        --refresh-eligible (re-enrich only the eligible rows of an existing run).
import fs from 'node:fs/promises';
import path from 'node:path';
import { execSync } from 'node:child_process';

const API = 'https://api.github.com';
const TOKEN = process.env.GITHUB_TOKEN || execSync('gh auth token', { encoding: 'utf8' }).trim();
const TODAY = process.env.CENSUS_DATE || new Date().toISOString().slice(0, 10);
const SINCE = (() => { const d = new Date(`${TODAY}T00:00:00Z`); d.setUTCDate(d.getUTCDate() - 183); return d.toISOString().slice(0, 10); })();
const OUT = path.resolve('data/census', TODAY);
const WORKERS = 4;
const SMOKE = process.argv.includes('--smoke');
const REFRESH = process.argv.includes('--refresh-eligible');
const LIMIT = Number((process.argv.find((a) => a.startsWith('--limit=')) || '').split('=')[1] || 0);

const TOPIC_Q = `topic:angular language:TypeScript pushed:>=${SINCE} fork:false archived:false`;
const NAME_Q = `angular in:name,description language:TypeScript pushed:>=${SINCE} fork:false archived:false`;
const QUERIES = [
  { id: 'topic', q: TOPIC_Q, minStars: 10 },
  { id: 'name', q: NAME_Q, minStars: 20 },
  // Fallback thresholds from the design doc, added 2026-11-16 because the first pass left ~80 applications.
  { id: 'topic5', q: TOPIC_Q, minStars: 5, maxStars: 9 },
  { id: 'name10', q: NAME_Q, minStars: 10, maxStars: 19 },
];
const EXTRA = (process.argv.find((a) => a.startsWith('--extra=')) || '').split('=')[1] || '';

const KEYWORDS = ['tutorial', 'course', 'starter', 'boilerplate', 'template', 'seed', 'example', 'demo', 'sample',
  'playground', 'learning', 'bootcamp', 'udemy', 'workshop', 'kata', 'exercise', 'showcase', 'cheatsheet',
  'cheat-sheet', 'practice', 'clone', 'skeleton', 'scaffold', 'awesome', 'ui-library', 'component-library',
  'design-system', 'ui-kit', 'library', 'wrapper', 'sdk', 'plugin', 'toolkit', 'widget', 'directive'];

// Application project names that mean "demo of a library", not a product.
const DEMO_NAME = /(^|[-_.])(demo|demos|docs?|documentation|playground|showcase|dev-?app|examples?|sample|samples|sandbox|site|website|storybook|test|tests|test-?app|e2e|integration|kitchen-?sink|gallery|preview|dev|harness|bench|benchmark|perf|performance|consumer|elements|ssr|ssr-app|starter|portal)([-_.]|$)|^(angular|ng)-?\d+$|^\{\{|^<%/i;
// Descriptions that describe a library rather than an application.
const DESC_LIB = /\b(library|libraries|components? for angular|angular components?|ui components?|component collection|directives?|wrapper|sdk|plugin|plugins|toolkit|widgets?|data ?grid|datagrid|charts? (for|library)|date ?picker|ui kit|design system|ui framework|component library|state management|npm package)\b/i;

const APP_EXECUTOR = /^(@angular-devkit\/build-angular|@angular\/build|@nx\/angular|@nrwl\/angular|@analogjs\/platform|@ngx-env\/builder|@angular-builders\/custom-webpack):(application|browser|browser-esbuild|webpack-browser|vite)$/;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (msg) => process.stderr.write(`[${new Date().toISOString().slice(11, 19)}] ${msg}\n`);

async function gh(url, { retries = 4 } = {}) {
  for (let attempt = 0; ; attempt++) {
    let res;
    try { res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${TOKEN}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': 'onpush-census',
      },
    }); } catch (e) { log(`network error (${e.code || e.cause?.code || e.message}); retrying`); await sleep(3000 * (attempt + 1)); continue; }
    if (res.status === 404 || res.status === 409 || res.status === 451) return null;
    if (res.status === 403 || res.status === 429) {
      const retryAfter = Number(res.headers.get('retry-after'));
      const remaining = Number(res.headers.get('x-ratelimit-remaining'));
      const reset = Number(res.headers.get('x-ratelimit-reset')) * 1000;
      const wait = retryAfter ? retryAfter * 1000 : remaining === 0 && reset ? reset - Date.now() + 1000 : 60_000;
      log(`rate limited on ${url.slice(API.length, API.length + 60)}; waiting ${Math.round(wait / 1000)}s`);
      await sleep(Math.max(wait, 2000));
      if (attempt < retries + 3) continue;
    }
    if (!res.ok) {
      if (attempt < retries) { await sleep(1500 * (attempt + 1)); continue; }
      throw new Error(`HTTP ${res.status} for ${url}`);
    }
    return res.json();
  }
}

function trim(item) {
  return {
    full_name: item.full_name,
    html_url: item.html_url,
    name: item.name,
    description: item.description,
    stars: item.stargazers_count,
    pushed_at: item.pushed_at,
    created_at: item.created_at,
    default_branch: item.default_branch,
    topics: item.topics || [],
    license: item.license?.spdx_id || null,
    size_kb: item.size,
    owner_type: item.owner?.type || null,
  };
}

async function searchAll({ id, q, minStars, maxStars }) {
  const items = [];
  async function run(lo, hi) {
    const range = hi ? `stars:${lo}..${hi}` : `stars:>=${lo}`;
    const full = `${q} ${range}`;
    const base = `${API}/search/repositories?q=${encodeURIComponent(full)}&per_page=100&sort=stars&order=desc`;
    const first = await gh(`${base}&page=1`);
    await sleep(2100);
    log(`search ${id} ${range}: total ${first.total_count}`);
    if (SMOKE) return;
    if (first.total_count > 1000) {
      if (!hi) { const mid = Math.max(lo + 1, lo * 3); await run(lo, mid - 1); await run(mid); return; }
      const mid = Math.floor((lo + hi) / 2);
      if (mid <= lo) { items.push(...first.items.map(trim)); return; }
      await run(lo, mid); await run(mid + 1, hi); return;
    }
    items.push(...first.items.map(trim));
    const pages = Math.ceil(first.total_count / 100);
    for (let p = 2; p <= pages; p++) {
      const r = await gh(`${base}&page=${p}`);
      items.push(...r.items.map(trim));
      await sleep(2100);
    }
  }
  await run(minStars, maxStars);
  return items;
}

async function fetchJson(repo, filePath) {
  const data = await gh(`${API}/repos/${repo.full_name}/contents/${filePath.split('/').map(encodeURIComponent).join('/')}?ref=${encodeURIComponent(repo.default_branch)}`);
  if (!data || data.encoding !== 'base64' || typeof data.content !== 'string') return null;
  try { return JSON.parse(Buffer.from(data.content, 'base64').toString('utf8')); } catch { return null; }
}

const normRoot = (root) => {
  let r = String(root || '').replace(/^\.\//, '').replace(/^\/+/, '');
  if (r && !r.endsWith('/')) r += '/';
  return r;
};
const dirOf = (p) => (p.includes('/') ? p.slice(0, p.lastIndexOf('/') + 1) : '');

async function enrich(repo) {
  const r = { ...repo, error: null, tree_truncated: false };
  const tree = await gh(`${API}/repos/${repo.full_name}/git/trees/${encodeURIComponent(repo.default_branch)}?recursive=1`);
  if (!tree || !Array.isArray(tree.tree)) { r.error = 'no-tree'; return r; }
  r.tree_truncated = !!tree.truncated;
  const paths = tree.tree.filter((e) => e.type === 'blob').map((e) => e.path)
    .filter((p) => !/(^|\/)(node_modules|dist|\.angular|coverage|\.git)\//.test(p));
  r.angular_json = paths.filter((p) => /(^|\/)angular\.json$/.test(p));
  r.project_json = paths.filter((p) => /(^|\/)project\.json$/.test(p));
  r.package_json = paths.filter((p) => /(^|\/)package\.json$/.test(p));
  r.has_nx = paths.includes('nx.json');
  r.ng_package_json = paths.filter((p) => /(^|\/)ng-package\.json$/.test(p)).length;
  r.nx_libs = r.project_json.filter((p) => /^(libs|packages|libraries)\//.test(p)).length;
  r.nx_apps = r.project_json.filter((p) => /^apps\//.test(p)).length;
  const compPaths = paths.filter((p) => /\.component\.ts$/.test(p) && !/\.spec\.ts$/.test(p));
  r.component_files = compPaths.length;
  r.ts_files = paths.filter((p) => /\.ts$/.test(p) && !/\.d\.ts$/.test(p)).length;
  r.html_files = paths.filter((p) => /\.html$/.test(p) && !/(^|\/)index\.html$/.test(p)).length;
  r.spec_files = paths.filter((p) => /\.spec\.ts$/.test(p)).length;
  r.library_projects = 0;
  r.app_projects = [];
  r.app_names = [];
  r.builders = [];
  r.peer_angular = false;
  r.root_private = null;
  const appRoots = [];
  const libRoots = [];
  for (const aj of r.angular_json.slice(0, 5)) {
    const json = await fetchJson(repo, aj);
    if (!json || typeof json.projects !== 'object' || !json.projects) continue;
    const prefix = dirOf(aj);
    for (const [name, proj] of Object.entries(json.projects)) {
      if (!proj || typeof proj !== 'object') continue;
      const builder = proj.architect?.build?.builder || proj.targets?.build?.builder || '';
      const isApp = proj.projectType === 'application' || /:(application|browser|browser-esbuild)$/.test(builder);
      const root = normRoot(prefix + (typeof proj.root === 'string' ? proj.root : ''));
      if (proj.projectType === 'library') { r.library_projects++; libRoots.push(root); }
      if (isApp) { r.app_projects.push(`${aj}#${name}`); r.app_names.push(name); r.builders.push(builder || 'unknown'); appRoots.push(root); }
    }
  }
  if (r.app_projects.length === 0 && r.project_json.length > 0) {
    for (const pj of r.project_json.slice(0, 15)) {
      const json = await fetchJson(repo, pj);
      const executor = json?.targets?.build?.executor || '';
      if (APP_EXECUTOR.test(executor)) { r.app_projects.push(`${pj}#${json.name || ''}`); r.app_names.push(json.name || pj); r.builders.push(executor); appRoots.push(normRoot(dirOf(pj))); }
    }
  }
  for (const pj of r.project_json) {
    if (/^apps\//.test(pj)) appRoots.push(normRoot(dirOf(pj)));
    else if (/^(libs|packages|libraries)\//.test(pj)) libRoots.push(normRoot(dirOf(pj)));
  }
  r.has_angular_app = r.app_projects.length > 0;
  const matchLen = (p, roots) => roots.reduce((m, rt) => (p.startsWith(rt) && rt.length > m ? rt.length : m), -1);
  let a = 0, l = 0, o = 0;
  for (const p of compPaths) {
    const am = matchLen(p, appRoots);
    const lm = matchLen(p, libRoots);
    if (am < 0 && lm < 0) o++; else if (am >= lm) a++; else l++;
  }
  r.app_component_files = a;
  r.lib_component_files = l;
  r.other_component_files = o;
  r.app_roots = [...new Set(appRoots)].slice(0, 6);
  r.lib_roots = new Set(libRoots).size;
  r.angular_core = null;
  r.angular_major = null;
  const candidates = ['package.json', ...r.angular_json.map((p) => path.posix.join(dirOf(p), 'package.json'))]
    .filter((p, i, arr) => arr.indexOf(p) === i && r.package_json.includes(p));
  for (const pk of candidates.slice(0, 3)) {
    const json = await fetchJson(repo, pk);
    if (pk === 'package.json' && json) {
      r.root_private = json.private === true;
      r.peer_angular = typeof json.peerDependencies?.['@angular/core'] === 'string';
    }
    const v = json?.dependencies?.['@angular/core'] || json?.devDependencies?.['@angular/core'];
    if (typeof v === 'string') {
      r.angular_core = v;
      const m = /(\d+)/.exec(v);
      r.angular_major = m ? Number(m[1]) : null;
      break;
    }
  }
  const text = `${repo.name} ${repo.description || ''} ${repo.topics.join(' ')}`.toLowerCase();
  r.flags = KEYWORDS.filter((k) => text.includes(k));
  const appsAllDemo = r.app_names.length === 0 || r.app_names.every((n) => DEMO_NAME.test(n));
  const publishes = r.ng_package_json > 0 || r.peer_angular;
  const libDominant = r.lib_component_files > r.app_component_files;
  const descLib = DESC_LIB.test(repo.description || '');
  r.kind = !r.has_angular_app ? 'none'
    : publishes && (appsAllDemo || libDominant || descLib) ? 'library'
    : (r.library_projects > 0 || r.nx_libs > r.nx_apps) && appsAllDemo ? 'library'
    : 'app';
  r.library_signals = [publishes && 'publishes', appsAllDemo && 'apps-demo-named', libDominant && 'lib-dominant', descLib && 'desc-library'].filter(Boolean);
  return r;
}

function csvEscape(v) {
  if (v === null || v === undefined) return '';
  const s = Array.isArray(v) ? v.join('|') : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

const isEligible = (r) => !!r && !r.error && r.has_angular_app && r.angular_major >= 17 && (r.component_files >= 30 || (r.angular_major >= 20 && r.html_files >= 30));
function bucket(n) { return n >= 150 ? '150+' : n >= 30 ? '30-149' : n >= 10 ? '10-29' : '0-9'; }

function summarize(rows, counts) {
  const ok = rows.filter((r) => !r.error);
  const apps = ok.filter((r) => r.has_angular_app);
  const byMajor = {};
  for (const r of apps) { const k = r.angular_major ?? 'unknown'; byMajor[k] = (byMajor[k] || 0) + 1; }
  const modern = apps.filter((r) => r.angular_major >= 17);
  const buckets = {};
  for (const r of modern) { const b = bucket(r.component_files); buckets[b] = (buckets[b] || 0) + 1; }
  const eligible = modern.filter(isEligible);
  const eligibleApps = eligible.filter((r) => r.kind === 'app');
  const eligibleLibs = eligible.filter((r) => r.kind === 'library');
  const clean = eligibleApps.filter((r) => r.flags.length === 0);
  const v22 = apps.filter((r) => r.angular_major >= 22);
  const lines = [];
  lines.push(`# Census ${TODAY}`, '');
  lines.push(`Search window: pushed since ${SINCE}. Sources: topic:angular (>=10 stars; topic5 = 5-9 stars), "angular" in name/description (>=20 stars; name10 = 10-19 stars), TypeScript, no forks, not archived; eager = repos found by code search for ChangeDetectionStrategy.Eager.`, '');
  lines.push('| Step | Count |', '|---|---|');
  for (const [k, v] of Object.entries(counts)) lines.push(`| Candidates from source ${k} | ${v} |`);
  lines.push(`| Union (deduplicated) | ${rows.length} |`);
  lines.push(`| Tree fetched | ${ok.length} (errors ${rows.length - ok.length}, truncated trees ${ok.filter((r) => r.tree_truncated).length}) |`);
  lines.push(`| Has an Angular application project | ${apps.length} |`);
  lines.push(`| ... on Angular 17+ | ${modern.length} |`);
  lines.push(`| ... on Angular 22+ | ${v22.length} |`);
  lines.push(`| ... 17+ and eligible by size proxy (>=30 *.component.ts, or 20+ with >=30 templates) | ${eligible.length} |`);
  lines.push(`| ... of which detected as a library with demo apps | ${eligibleLibs.length} |`);
  lines.push(`| ... of which applications | ${eligibleApps.length} |`);
  lines.push(`| ... applications without review keywords | ${clean.length} |`, '');
  lines.push('Library detection: the repo publishes Angular packages (ng-package.json or a peerDependency on @angular/core) and its application projects are demo-named, or most component files sit under library roots, or the description describes a library; or it has library projects and only demo-named apps. Residue is handled by manual review (eligible.csv).', '');
  lines.push('## Angular major among repos with an application', '', '| Major | Repos |', '|---|---|');
  for (const k of Object.keys(byMajor).sort((x, y) => (Number(y) || 0) - (Number(x) || 0))) lines.push(`| ${k} | ${byMajor[k]} |`);
  lines.push('', '## *.component.ts file count among 17+ apps (proxy for component count)', '', '| Bucket | Repos |', '|---|---|');
  for (const b of ['150+', '30-149', '10-29', '0-9']) lines.push(`| ${b} | ${buckets[b] || 0} |`);
  lines.push('', 'Note: Angular 20+ projects may name components without the `.component` suffix, so this proxy undercounts; the real `@Component` count comes from the clone-based scan.', '');
  lines.push('## Top eligible applications by stars (kind=app, no review keywords)', '', '| Repo | Stars | Major | Component files (app/lib/other) | App projects | Pushed |', '|---|---|---|---|---|---|');
  for (const r of clean.sort((x, y) => y.stars - x.stars).slice(0, 40)) lines.push(`| ${r.full_name} | ${r.stars} | ${r.angular_major} | ${r.component_files} (${r.app_component_files}/${r.lib_component_files}/${r.other_component_files}) | ${r.app_names.slice(0, 4).join(', ')} | ${r.pushed_at.slice(0, 10)} |`);
  lines.push('', '## Detected as libraries among eligible (excluded from the main sample)', '', '| Repo | Stars | Component files (app/lib/other) | Signals | App projects |', '|---|---|---|---|---|');
  for (const r of eligibleLibs.sort((x, y) => y.stars - x.stars).slice(0, 80)) lines.push(`| ${r.full_name} | ${r.stars} | ${r.component_files} (${r.app_component_files}/${r.lib_component_files}/${r.other_component_files}) | ${r.library_signals.join(', ')} | ${r.app_names.slice(0, 4).join(', ')} |`);
  lines.push('', '## Flagged applications among eligible (manual review needed)', '', '| Repo | Stars | Flags | App projects |', '|---|---|---|---|');
  for (const r of eligibleApps.filter((x) => x.flags.length).sort((x, y) => y.stars - x.stars).slice(0, 80)) lines.push(`| ${r.full_name} | ${r.stars} | ${r.flags.join(', ')} | ${r.app_names.slice(0, 4).join(', ')} |`);
  return lines.join('\n') + '\n';
}

async function main() {
  await fs.mkdir(OUT, { recursive: true });
  const counts = {};
  let candidates = [];
  const candFile = path.join(OUT, 'candidates.json');
  const byName = new Map();
  try {
    for (const c of JSON.parse(await fs.readFile(candFile, 'utf8'))) byName.set(c.full_name, c);
    log(`loaded ${byName.size} candidates from ${candFile}`);
  } catch {}
  const present = new Set([...byName.values()].flatMap((c) => c.sources));
  const merge = (it, source) => {
    const prev = byName.get(it.full_name);
    if (prev) { if (!prev.sources.includes(source)) prev.sources.push(source); }
    else byName.set(it.full_name, { ...it, sources: [source] });
  };
  for (const q of QUERIES) {
    if (present.has(q.id)) continue;
    const items = await searchAll(q);
    for (const it of items) merge(it, q.id);
  }
  if (SMOKE) return;
  if (EXTRA) {
    const extra = JSON.parse(await fs.readFile(EXTRA, 'utf8'));
    for (const it of extra) for (const src of it.sources || ['extra']) merge(it, src);
    log(`merged ${extra.length} extra candidates from ${EXTRA}`);
  }
  candidates = [...byName.values()].sort((x, y) => y.stars - x.stars);
  for (const c of candidates) for (const src of c.sources) counts[src] = (counts[src] || 0) + 1;
  await fs.writeFile(candFile, JSON.stringify(candidates, null, 1));
  log(`candidates: ${candidates.length} (${Object.entries(counts).map(([k, v]) => `${k} ${v}`).join(', ')})`);
  if (LIMIT) candidates = candidates.slice(0, LIMIT);

  const jsonl = path.join(OUT, 'repos.jsonl');
  const done = new Map();
  try {
    for (const line of (await fs.readFile(jsonl, 'utf8')).split('\n')) if (line.trim()) { const r = JSON.parse(line); done.set(r.full_name, r); }
    log(`existing rows: ${done.size}`);
  } catch {}
  const todo = REFRESH
    ? candidates.filter((c) => isEligible(done.get(c.full_name)))
    : candidates.filter((c) => !done.has(c.full_name));
  log(`${REFRESH ? 'refreshing' : 'enriching'} ${todo.length} repos`);
  let i = 0;
  let processed = 0;
  async function worker() {
    while (i < todo.length) {
      const repo = todo[i++];
      let row;
      try { row = await enrich(repo); } catch (e) { row = { ...repo, error: String(e.message || e) }; }
      done.set(repo.full_name, row);
      if (!REFRESH) await fs.appendFile(jsonl, JSON.stringify(row) + '\n');
      processed++;
      if (processed % 50 === 0) log(`${REFRESH ? 'refreshed' : 'enriched'} ${processed}/${todo.length}`);
    }
  }
  await Promise.all(Array.from({ length: WORKERS }, worker));
  const rows = candidates.map((c) => done.get(c.full_name)).filter(Boolean);
  if (REFRESH) await fs.writeFile(jsonl, rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
  const cols = ['full_name', 'stars', 'pushed_at', 'created_at', 'license', 'owner_type', 'has_angular_app', 'kind', 'library_signals', 'angular_major', 'angular_core', 'component_files', 'app_component_files', 'lib_component_files', 'other_component_files', 'ts_files', 'html_files', 'spec_files', 'has_nx', 'nx_apps', 'nx_libs', 'library_projects', 'ng_package_json', 'peer_angular', 'root_private', 'app_names', 'app_roots', 'tree_truncated', 'flags', 'app_projects', 'builders', 'sources', 'error', 'html_url', 'description'];
  const csv = [cols.join(','), ...rows.map((r) => cols.map((c) => csvEscape(r[c])).join(','))].join('\n') + '\n';
  await fs.writeFile(path.join(OUT, 'repos.csv'), csv);
  const elCols = ['full_name', 'stars', 'angular_major', 'kind', 'library_signals', 'component_files', 'app_component_files', 'lib_component_files', 'other_component_files', 'html_files', 'app_names', 'flags', 'pushed_at', 'license', 'description'];
  const eligibleRows = rows.filter(isEligible).sort((x, y) => y.stars - x.stars);
  await fs.writeFile(path.join(OUT, 'eligible.csv'), [elCols.join(','), ...eligibleRows.map((r) => elCols.map((c) => csvEscape(r[c])).join(','))].join('\n') + '\n');
  await fs.writeFile(path.join(OUT, 'summary.md'), summarize(rows, counts));
  log(`done: ${rows.length} repos, ${eligibleRows.length} eligible; summary at ${path.join(OUT, 'summary.md')}`);
}

main().catch((e) => { log(`fatal: ${e.stack || e}`); process.exit(1); });
