#!/usr/bin/env node
// Layer 4, natural experiments: repositories where a component on OnPush later needed a markForCheck-style fix.
// For each case the repository is sparse-cloned at the commit BEFORE the fix, every component is classified as if
// it had no OnPush declaration (classifyOnPush), and the tool's verdict for the fixed component is compared with
// the fact that it broke: a "blocked" verdict is a correct prediction, "ready" a miss. Nothing is executed.
//
//   node scripts/natural.mjs [--cases=data/validation/natural/candidates.json] [--only=owner/repo]
import fs from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { inventory } from './lib/inventory.mjs';
import { classifyRepo } from './lib/classify.mjs';

const args = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k, v ?? true]; }));
const log = (m) => process.stderr.write(`[${new Date().toISOString().slice(11, 19)}] ${m}\n`);
const CLONES = path.resolve('data/clones-natural');
const PATTERNS = ['*.ts', '*.html', 'package.json', 'angular.json', 'project.json', 'tsconfig*.json', 'ng-package.json', '!**/node_modules/**'];
const ENV = { ...process.env, GIT_TERMINAL_PROMPT: '0', GIT_LFS_SKIP_SMUDGE: '1' };

function run(cmd, cmdArgs, { cwd, timeoutMs = 15 * 60_000 } = {}) {
  return new Promise((resolve) => {
    const child = spawn(cmd, cmdArgs, { cwd, env: ENV, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = ''; let err = '';
    child.stdout.on('data', (d) => (out += d)); child.stderr.on('data', (d) => (err += d));
    const timer = setTimeout(() => child.kill('SIGKILL'), timeoutMs);
    child.on('close', (code) => { clearTimeout(timer); resolve({ code, out, err }); });
    child.on('error', (e) => { clearTimeout(timer); resolve({ code: -1, out, err: String(e) }); });
  });
}

async function cloneAt(repo, sha) {
  const dir = path.join(CLONES, `${repo.replace('/', '__')}__${sha.slice(0, 10)}`);
  try { const marker = await fs.readFile(path.join(dir, '.census-ok'), 'utf8'); if (JSON.parse(marker).sha === sha) return { dir, resumed: true }; } catch {}
  await fs.rm(dir, { recursive: true, force: true });
  await fs.mkdir(dir, { recursive: true });
  const steps = [['init', '-q'], ['remote', 'add', 'origin', `https://github.com/${repo}.git`], ['sparse-checkout', 'set', '--no-cone', ...PATTERNS], ['-c', 'protocol.version=2', 'fetch', '-q', '--depth', '1', '--filter=blob:none', 'origin', sha], ['checkout', '-q', '--detach', 'FETCH_HEAD']];
  for (const a of steps) { const res = await run('git', ['-C', dir, ...a]); if (res.code !== 0) return { dir, error: `${a[0]}: ${res.err.trim().slice(0, 300)}` }; }
  await fs.writeFile(path.join(dir, '.census-ok'), JSON.stringify({ sha, at: new Date().toISOString() }));
  return { dir };
}

async function rootMajor(dir) {
  try { const pkg = JSON.parse(await fs.readFile(path.join(dir, 'package.json'), 'utf8')); const v = (pkg.dependencies || {})['@angular/core'] || (pkg.devDependencies || {})['@angular/core'] || ''; const m = String(v).match(/(\d+)/); return m ? Number(m[1]) : null; } catch { return null; }
}

const casesPath = args.cases || 'data/validation/natural/candidates.json';
const data = JSON.parse(await fs.readFile(casesPath, 'utf8'));
let cases = data.cases || [];
if (args.only) cases = cases.filter((c) => c.repo === args.only);
const results = [];
for (const c of cases) {
  const before = c.parent_sha || c.before_sha || c.parent;
  if (!before) { results.push({ ...c, status: 'no parent sha' }); continue; }
  log(`${c.repo} @${before.slice(0, 10)} ${c.component_file || c.file}`);
  const cl = await cloneAt(c.repo, before);
  if (cl.error) { results.push({ ...c, status: `clone failed: ${cl.error}` }); log(`  clone failed: ${cl.error}`); continue; }
  const major = await rootMajor(cl.dir);
  const inv = await inventory(cl.dir, { rootMajor: major });
  inv.components = inv.components.filter((x) => !x.is_test);
  let out;
  try { out = await classifyRepo(cl.dir, inv, { classifyOnPush: true }); } catch (e) { results.push({ ...c, status: `classify failed: ${e.message}` }); continue; }
  const file = (c.component_file || c.file || '').replace(/^\.?\//, '');
  const hits = out.filter((r) => r.file === file);
  if (!hits.length) { results.push({ ...c, status: 'component file not found in the before-commit inventory', inventory_size: out.length }); log(`  not found (${out.length} components)`); continue; }
  for (const r of hits) {
    results.push({ repo: c.repo, stars: c.stars, fix_sha: c.sha || c.commit_sha, before_sha: before, message: c.message || c.commit_message, pattern: c.pattern || c.bug_pattern, file, class: r.class, strategy_before: r.strategy, verdict: r.verdict, own_verdict: r.own_verdict, reasons: r.reasons.map((x) => `${x.rule}: ${x.detail}${x.line ? ` @${x.line}` : ''}`), child_reasons: r.child_reasons.map((x) => x.rule), status: 'classified', angular_major: major });
    log(`  ${r.class}: ${r.verdict} (own ${r.own_verdict}) ${r.reasons.slice(0, 2).map((x) => x.rule).join(', ')}`);
  }
}
const OUT = path.resolve('data/validation/natural');
await fs.writeFile(path.join(OUT, 'results.json'), JSON.stringify({ generated: new Date().toISOString(), results }, null, 1));
const classified = results.filter((r) => r.status === 'classified');
const L = ['# Natural experiments: did the tool predict the breakage?', '', `${cases.length} cases, ${classified.length} classified at the before-fix commit (components judged as if not OnPush).`, '', '| Repo | Component | Before | Tool verdict (own) | Decisive reasons | Fix pattern |', '|---|---|---|---|---|---|'];
for (const r of classified) L.push(`| ${r.repo} | ${r.class} | ${r.before_sha.slice(0, 7)} | ${r.verdict} (${r.own_verdict}) | ${r.reasons.slice(0, 2).join('; ').replace(/\|/g, '/')} | ${(r.pattern || '').replace(/\|/g, '/')} |`);
const hit = classified.filter((r) => r.own_verdict === 'blocked' || r.own_verdict === 'probable').length;
L.push('', `Predicted (blocked or probable before the fix): ${hit}/${classified.length}. Missed (ready): ${classified.filter((r) => r.own_verdict === 'ready').length}. Unknown: ${classified.filter((r) => r.own_verdict === 'unknown').length}.`, '');
for (const r of results.filter((r) => r.status !== 'classified')) L.push(`- not classified: ${r.repo} ${r.component_file || r.file || ''}: ${r.status}`);
await fs.writeFile(path.join(OUT, 'summary.md'), L.join('\n') + '\n');
log(`done → ${OUT}/summary.md`);
