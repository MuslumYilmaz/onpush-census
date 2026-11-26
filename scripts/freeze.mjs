#!/usr/bin/env node
// Step 2 of the OnPush readiness study: freeze the sample.
// Applies manual overrides and exclusions to the census, keeps eligible
// applications and pins every repository to the commit at its default branch head.
// Output: data/sample/<date>/{sample.json,sample.csv,excluded.csv,summary.md}
import fs from 'node:fs/promises';
import path from 'node:path';
import { execSync } from 'node:child_process';

const API = 'https://api.github.com';
const TOKEN = process.env.GITHUB_TOKEN || execSync('gh auth token', { encoding: 'utf8' }).trim();
const DATE = process.env.CENSUS_DATE || new Date().toISOString().slice(0, 10);
const CENSUS = path.resolve('data/census', DATE);
const OUT = path.resolve('data/sample', DATE);
const MIN_MAJOR = 17;
const MIN_FILES = 20; // loose size proxy; the scan applies the exact @Component threshold
const MIN_STARS = 5; // design-doc fallback floor; the Eager code-search source has no star filter of its own
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (m) => process.stderr.write(`[${new Date().toISOString().slice(11, 19)}] ${m}\n`);

async function gh(url) {
  for (let attempt = 0; attempt < 6; attempt++) {
    let res;
    try { res = await fetch(url, { headers: { Authorization: `Bearer ${TOKEN}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'onpush-census' } }); } catch (e) { log(`network error (${e.code || e.cause?.code || e.message}); retrying`); await sleep(3000 * (attempt + 1)); continue; }
    if (res.status === 404 || res.status === 409) return null;
    if (res.status === 403 || res.status === 429) { const wait = Number(res.headers.get('retry-after')) || 60; log(`rate limited; waiting ${wait}s`); await sleep(wait * 1000); continue; }
    if (!res.ok) { await sleep(2000 * (attempt + 1)); continue; }
    return res.json();
  }
  return null;
}

const loadJson = async (p) => JSON.parse(await fs.readFile(p, 'utf8'));
const csvEscape = (v) => { if (v === null || v === undefined) return ''; const s = Array.isArray(v) ? v.join('|') : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };

const rows = (await fs.readFile(path.join(CENSUS, 'repos.jsonl'), 'utf8')).split('\n').filter((l) => l.trim()).map((l) => JSON.parse(l));
const exclusions = await loadJson('data/exclusions.json');
const overrides = await loadJson('data/overrides.json');

const sizeOk = (r) => r.component_files >= MIN_FILES || (r.angular_major >= 20 && r.html_files >= MIN_FILES);
const candidates = rows.filter((r) => !r.error && r.has_angular_app && r.angular_major >= MIN_MAJOR && r.stars >= MIN_STARS && sizeOk(r));
const excluded = [];
const kept = [];
for (const r of candidates) {
  const kind = overrides[r.full_name]?.kind || r.kind;
  const ex = exclusions[r.full_name];
  if (ex) { excluded.push({ ...r, reason: ex.reason, note: ex.note }); continue; }
  if (kind === 'library') { excluded.push({ ...r, reason: 'library-auto', note: (r.library_signals || []).join(', ') }); continue; }
  kept.push({ ...r, kind_final: kind, override: overrides[r.full_name]?.note || '' });
}
log(`candidates ${candidates.length}: kept ${kept.length}, excluded ${excluded.length}`);

let i = 0;
async function worker() {
  while (i < kept.length) {
    const r = kept[i++];
    const c = await gh(`${API}/repos/${r.full_name}/commits/${encodeURIComponent(r.default_branch)}`);
    r.sha = c?.sha || null;
    r.sha_date = c?.commit?.committer?.date || null;
    if (!r.sha) log(`no head commit for ${r.full_name}`);
  }
}
await Promise.all(Array.from({ length: 4 }, worker));
const sample = kept.filter((r) => r.sha).sort((a, b) => b.stars - a.stars);

await fs.mkdir(OUT, { recursive: true });
const sampleCols = ['full_name', 'html_url', 'default_branch', 'sha', 'sha_date', 'stars', 'pushed_at', 'license', 'angular_major', 'angular_core', 'component_files', 'html_files', 'app_names', 'sources', 'kind_final', 'override'];
await fs.writeFile(path.join(OUT, 'sample.json'), JSON.stringify(sample.map((r) => Object.fromEntries(sampleCols.map((c) => [c, r[c]]))), null, 1));
await fs.writeFile(path.join(OUT, 'sample.csv'), [sampleCols.join(','), ...sample.map((r) => sampleCols.map((c) => csvEscape(r[c])).join(','))].join('\n') + '\n');
const exCols = ['full_name', 'stars', 'angular_major', 'component_files', 'reason', 'note', 'html_url'];
await fs.writeFile(path.join(OUT, 'excluded.csv'), [exCols.join(','), ...excluded.sort((a, b) => b.stars - a.stars).map((r) => exCols.map((c) => csvEscape(r[c])).join(','))].join('\n') + '\n');

const count = (arr, fn) => { const m = {}; for (const x of arr) { const k = fn(x); m[k] = (m[k] || 0) + 1; } return m; };
const byReason = count(excluded, (r) => r.reason);
const byMajor = count(sample, (r) => r.angular_major);
const byStars = count(sample, (r) => (r.stars >= 1000 ? '1000+' : r.stars >= 100 ? '100-999' : r.stars >= 20 ? '20-99' : '5-19'));
const bySource = count(sample, (r) => r.sources.slice().sort().join('+'));
const lines = [`# Sample freeze ${DATE}`, '', `Census candidates with an Angular application, Angular ${MIN_MAJOR}+, at least ${MIN_STARS} stars and at least ${MIN_FILES} component or template files: ${candidates.length}.`, '', '| Step | Count |', '|---|---|', `| Excluded | ${excluded.length} |`];
for (const [k, v] of Object.entries(byReason).sort((a, b) => b[1] - a[1])) lines.push(`| ... ${k} | ${v} |`);
lines.push(`| Kept without a pinned commit (dropped) | ${kept.length - sample.length} |`, `| **Sample** | **${sample.length}** |`, '');
lines.push('## By Angular major', '', '| Major | Repos |', '|---|---|');
for (const k of Object.keys(byMajor).sort((a, b) => Number(b) - Number(a))) lines.push(`| ${k} | ${byMajor[k]} |`);
lines.push('', '## By stars', '', '| Stars | Repos |', '|---|---|');
for (const k of ['1000+', '100-999', '20-99', '5-19']) lines.push(`| ${k} | ${byStars[k] || 0} |`);
lines.push('', '## By discovery source', '', '| Sources | Repos |', '|---|---|');
for (const [k, v] of Object.entries(bySource).sort((a, b) => b[1] - a[1])) lines.push(`| ${k} | ${v} |`);
lines.push('', 'Every repository is pinned to the head commit of its default branch at freeze time (sample.json: sha, sha_date). The clone-based scan applies the exact `@Component` count threshold; repos that fall below it are reported, not silently dropped.', '');
await fs.writeFile(path.join(OUT, 'summary.md'), lines.join('\n'));
log(`sample: ${sample.length} repos → ${OUT}`);
