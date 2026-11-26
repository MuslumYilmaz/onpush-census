#!/usr/bin/env node
// Fetches templateUrl files that the sparse clone skipped (for example *.svg templates)
// when they exist in the pinned commit, and records the ones that are absent from the
// tree (generated at build time). Output: data/scan/<date>/missing-templates.json
import fs from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';

const run = (args, cwd) => new Promise((resolve) => {
  const child = spawn('git', args, { cwd, env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GIT_LFS_SKIP_SMUDGE: '1' }, stdio: ['ignore', 'pipe', 'pipe'] });
  let out = ''; let err = '';
  child.stdout.on('data', (d) => (out += d)); child.stderr.on('data', (d) => (err += d));
  child.on('close', (code) => resolve({ code, out, err }));
});
const dates = (await fs.readdir('data/scan')).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort();
const SCAN = path.join('data/scan', dates.at(-1));
const report = {};
let fetched = 0; let absent = 0;
for (const f of (await fs.readdir(path.join(SCAN, 'repos'))).filter((n) => n.endsWith('.json'))) {
  const r = JSON.parse(await fs.readFile(path.join(SCAN, 'repos', f), 'utf8'));
  const missing = [...new Set(r.components.filter((c) => c.template_missing).map((c) => c.template_file))];
  if (!missing.length) continue;
  const dir = path.join('data/clones', r.full_name.replace('/', '__'));
  const inTree = []; const notInTree = [];
  for (const file of missing) {
    const ls = await run(['ls-tree', '-r', '--name-only', 'HEAD', '--', file], dir);
    (ls.code === 0 && ls.out.trim() ? inTree : notInTree).push(file);
  }
  if (inTree.length) {
    const add = await run(['sparse-checkout', 'add', '--no-cone', ...inTree.map((p) => '/' + p)], dir);
    const re = await run(['sparse-checkout', 'reapply'], dir);
    if (add.code !== 0 || re.code !== 0) process.stderr.write(`${r.full_name}: ${add.err || re.err}\n`);
  }
  const nowPresent = [];
  for (const file of inTree) { try { await fs.access(path.join(dir, file)); nowPresent.push(file); } catch {} }
  fetched += nowPresent.length; absent += notInTree.length;
  report[r.full_name] = { fetched: nowPresent, still_missing: inTree.filter((x) => !nowPresent.includes(x)), absent_from_tree: notInTree };
  process.stderr.write(`${r.full_name}: fetched ${nowPresent.length}/${inTree.length}, absent from tree ${notInTree.length}\n`);
}
await fs.writeFile(path.join(SCAN, 'missing-templates.json'), JSON.stringify(report, null, 1));
process.stderr.write(`done: fetched ${fetched}, absent from the pinned tree ${absent}\n`);
