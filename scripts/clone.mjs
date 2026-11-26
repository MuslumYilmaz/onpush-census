#!/usr/bin/env node
// Step 3 of the OnPush readiness study: sparse partial clones of the frozen sample
// at the pinned commits. Only *.ts, *.html and a few config files are checked out.
// Nothing from the repositories is executed: no hooks, no install, no LFS smudge.
//
// Usage: node scripts/clone.mjs [--sample=data/sample/<date>/sample.json] [--only=owner/repo] [--limit=N] [--workers=4]
import fs from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';

const args = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k, v ?? true]; }));
const CLONES = path.resolve('data/clones');
const WORKERS = Number(args.workers || 4);
const PATTERNS = ['*.ts', '*.html', 'package.json', 'angular.json', 'project.json', 'tsconfig*.json', 'ng-package.json', '!**/node_modules/**'];
const ENV = { ...process.env, GIT_TERMINAL_PROMPT: '0', GIT_LFS_SKIP_SMUDGE: '1' };
const log = (m) => process.stderr.write(`[${new Date().toISOString().slice(11, 19)}] ${m}\n`);

async function latestSample() {
  const dates = (await fs.readdir('data/sample')).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort();
  return path.join('data/sample', dates.at(-1), 'sample.json');
}

function run(cmd, cmdArgs, { cwd, timeoutMs = 15 * 60_000 } = {}) {
  return new Promise((resolve) => {
    const child = spawn(cmd, cmdArgs, { cwd, env: ENV, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    let err = '';
    child.stdout.on('data', (d) => (out += d));
    child.stderr.on('data', (d) => (err += d));
    const timer = setTimeout(() => child.kill('SIGKILL'), timeoutMs);
    child.on('close', (code) => { clearTimeout(timer); resolve({ code, out, err }); });
    child.on('error', (e) => { clearTimeout(timer); resolve({ code: -1, out, err: String(e) }); });
  });
}

async function countFiles(dir) {
  const counts = { ts_files: 0, html_files: 0, size_kb: 0 };
  async function walk(d) {
    for (const e of await fs.readdir(d, { withFileTypes: true })) {
      if (e.name === '.git') continue;
      const p = path.join(d, e.name);
      if (e.isDirectory()) await walk(p);
      else if (e.isFile()) {
        const st = await fs.stat(p);
        counts.size_kb += st.size / 1024;
        if (e.name.endsWith('.ts')) counts.ts_files++;
        else if (e.name.endsWith('.html')) counts.html_files++;
      }
    }
  }
  await walk(dir);
  counts.size_kb = Math.round(counts.size_kb);
  return counts;
}

async function cloneOne(r) {
  const dir = path.join(CLONES, r.full_name.replace('/', '__'));
  const status = { full_name: r.full_name, sha: r.sha, head: null, dir: path.relative(process.cwd(), dir), ok: false, drift: false, error: null, ts_files: 0, html_files: 0, size_kb: 0, seconds: 0 };
  const t0 = Date.now();
  try {
    const marker = JSON.parse(await fs.readFile(path.join(dir, '.census-ok'), 'utf8'));
    const head = await run('git', ['-C', dir, 'rev-parse', 'HEAD']);
    if (head.code === 0 && head.out.trim() === marker.sha) {
      Object.assign(status, await countFiles(dir), { ok: true, head: marker.sha, drift: marker.sha !== r.sha, resumed: true });
      return status;
    }
  } catch {}
  await fs.rm(dir, { recursive: true, force: true });
  await fs.mkdir(dir, { recursive: true });
  const steps = [
    ['init', ['init', '-q']],
    ['remote', ['remote', 'add', 'origin', `https://github.com/${r.full_name}.git`]],
    ['sparse', ['sparse-checkout', 'set', '--no-cone', ...PATTERNS]],
    ['fetch', ['-c', 'protocol.version=2', 'fetch', '-q', '--depth', '1', '--filter=blob:none', 'origin', r.sha]],
    ['checkout', ['checkout', '-q', '--detach', 'FETCH_HEAD']],
  ];
  for (const [name, a] of steps) {
    const res = await run('git', ['-C', dir, ...a]);
    if (res.code === 0) continue;
    if (name === 'fetch') {
      const fb = await run('git', ['-C', dir, '-c', 'protocol.version=2', 'fetch', '-q', '--depth', '1', '--filter=blob:none', 'origin', r.default_branch]);
      if (fb.code === 0) { status.drift = true; continue; }
      status.error = `fetch: ${res.err.trim().slice(0, 300)} | fallback: ${fb.err.trim().slice(0, 200)}`;
      break;
    }
    status.error = `${name}: ${res.err.trim().slice(0, 300)}`;
    break;
  }
  if (!status.error) {
    const head = await run('git', ['-C', dir, 'rev-parse', 'HEAD']);
    status.head = head.out.trim();
    Object.assign(status, await countFiles(dir));
    await fs.writeFile(path.join(dir, '.census-ok'), JSON.stringify({ sha: status.head, pinned: r.sha, at: new Date().toISOString() }));
    status.ok = true;
  }
  status.seconds = Math.round((Date.now() - t0) / 1000);
  return status;
}

const samplePath = args.sample || (await latestSample());
let sample = JSON.parse(await fs.readFile(samplePath, 'utf8'));
if (args.only) sample = sample.filter((r) => r.full_name === args.only);
if (args.limit) sample = sample.slice(0, Number(args.limit));
await fs.mkdir(CLONES, { recursive: true });
log(`cloning ${sample.length} repos from ${samplePath} with ${WORKERS} workers`);
const statuses = [];
let i = 0;
async function worker() {
  while (i < sample.length) {
    const r = sample[i++];
    const s = await cloneOne(r);
    statuses.push(s);
    log(`${s.ok ? 'ok ' : 'ERR'} ${s.full_name} ts=${s.ts_files} html=${s.html_files} ${s.size_kb}KB ${s.seconds}s${s.drift ? ' DRIFT' : ''}${s.resumed ? ' (resumed)' : ''}${s.error ? ' ' + s.error : ''}`);
  }
}
await Promise.all(Array.from({ length: WORKERS }, worker));
statuses.sort((a, b) => a.full_name.localeCompare(b.full_name));
const statusPath = path.join(CLONES, 'status.json');
let prev = [];
try { prev = JSON.parse(await fs.readFile(statusPath, 'utf8')); } catch {}
const merged = new Map(prev.map((s) => [s.full_name, s]));
for (const s of statuses) merged.set(s.full_name, s);
await fs.writeFile(statusPath, JSON.stringify([...merged.values()].sort((a, b) => a.full_name.localeCompare(b.full_name)), null, 1));
const ok = statuses.filter((s) => s.ok).length;
log(`done: ${ok}/${statuses.length} ok, ${statuses.filter((s) => s.drift).length} drifted, ${statuses.filter((s) => s.error).length} failed; total ${Math.round(statuses.reduce((a, s) => a + s.size_kb, 0) / 1024)} MB`);
