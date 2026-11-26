#!/usr/bin/env node
// Finds repositories whose default branch contains `ChangeDetectionStrategy.Eager`,
// i.e. projects that ran the v22 change-detection-eager migration (or wrote Eager by hand).
// Output: data/census/<date>/eager-candidates.json in the census candidate shape.
import fs from 'node:fs/promises';
import path from 'node:path';
import { execSync } from 'node:child_process';

const API = 'https://api.github.com';
const TOKEN = process.env.GITHUB_TOKEN || execSync('gh auth token', { encoding: 'utf8' }).trim();
const TODAY = process.env.CENSUS_DATE || new Date().toISOString().slice(0, 10);
const OUT = path.resolve('data/census', TODAY);
const QUERIES = [
  '"ChangeDetectionStrategy.Eager" extension:ts',
  '"ChangeDetectionStrategy.Eager" path:src/app extension:ts',
  '"ChangeDetectionStrategy.Eager" path:apps extension:ts',
  '"ChangeDetectionStrategy.Eager" path:projects extension:ts',
];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (m) => process.stderr.write(`[${new Date().toISOString().slice(11, 19)}] ${m}\n`);

async function gh(url) {
  for (let attempt = 0; attempt < 6; attempt++) {
    let res;
    try { res = await fetch(url, { headers: { Authorization: `Bearer ${TOKEN}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'onpush-census' } }); } catch (e) { log(`network error (${e.code || e.cause?.code || e.message}); retrying`); await sleep(3000 * (attempt + 1)); continue; }
    if (res.status === 404 || res.status === 451) return null;
    if (res.status === 403 || res.status === 429 || res.status === 422) {
      const retryAfter = Number(res.headers.get('retry-after')) || 65;
      if (res.status === 422) { log(`422 for ${url.slice(0, 120)}: ${(await res.text()).slice(0, 200)}`); return null; }
      log(`rate limited; waiting ${retryAfter}s`);
      await sleep(retryAfter * 1000);
      continue;
    }
    if (!res.ok) { await sleep(2000 * (attempt + 1)); continue; }
    return res.json();
  }
  return null;
}

const files = new Map(); // full_name -> Set of file paths
for (const q of QUERIES) {
  for (let page = 1; page <= 10; page++) {
    const data = await gh(`${API}/search/code?q=${encodeURIComponent(q)}&per_page=100&page=${page}`);
    await sleep(2500);
    if (!data || !Array.isArray(data.items)) break;
    for (const it of data.items) {
      const name = it.repository?.full_name;
      if (!name) continue;
      if (!files.has(name)) files.set(name, new Set());
      files.get(name).add(it.path);
    }
    log(`${q} page ${page}: total ${data.total_count}, repos so far ${files.size}`);
    if (data.items.length < 100) break;
  }
}

const out = [];
const names = [...files.keys()];
let i = 0;
async function worker() {
  while (i < names.length) {
    const name = names[i++];
    const repo = await gh(`${API}/repos/${name}`);
    if (!repo || repo.fork || repo.archived) continue;
    out.push({
      full_name: repo.full_name, html_url: repo.html_url, name: repo.name, description: repo.description,
      stars: repo.stargazers_count, pushed_at: repo.pushed_at, created_at: repo.created_at, default_branch: repo.default_branch,
      topics: repo.topics || [], license: repo.license?.spdx_id || null, size_kb: repo.size, owner_type: repo.owner?.type || null,
      sources: ['eager'], eager_files_seen: files.get(name).size,
    });
  }
}
await Promise.all(Array.from({ length: 4 }, worker));
out.sort((a, b) => b.stars - a.stars);
await fs.mkdir(OUT, { recursive: true });
await fs.writeFile(path.join(OUT, 'eager-candidates.json'), JSON.stringify(out, null, 1));
log(`done: ${out.length} repos with ChangeDetectionStrategy.Eager (from ${names.length} search hits)`);
