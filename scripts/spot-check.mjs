#!/usr/bin/env node
// Builds a spot-check kit: N components from the census with the same prompt the model readers saw, an empty answer sheet,
// and the tool's verdicts sealed in key/ so that whoever labels them does not see them first.
//   node scripts/spot-check.mjs [--n=20] [--seed=<number>] [--out=data/validation/spot-check-<date>]
// Score with: node scripts/spot-check-score.mjs <kit dir>
import fs from 'node:fs/promises';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const args = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k, v ?? true]; }));
const n = Number(args.n || 20);
const seed = Number(args.seed || Date.now() % 100000);
const out = path.resolve(args.out || path.join('data/validation', `spot-check-${new Date().toISOString().slice(0, 10)}`));
// leave out every component a published reading pack already holds
const exclude = {}; let i = 0;
for (const d of await fs.readdir('data/validation')) {
  if (!/^(sample|heldout|unspecified)/.test(d)) continue;
  try { for (const k of Object.values(JSON.parse(await fs.readFile(path.join('data/validation', d, 'key.json'), 'utf8')))) exclude[`X${++i}`] = { repo: k.repo, file: k.file, class: k.class }; } catch { /* no key */ }
}
await fs.mkdir('data/validation/_exclude-spot-check', { recursive: true });
await fs.writeFile('data/validation/_exclude-spot-check/key.json', JSON.stringify(exclude));
const r = spawnSync('node', ['scripts/validation-pack.mjs', `--n=${n}`, `--seed=${seed}`, '--exclude=data/validation/_exclude-spot-check', `--out=${out}`], { stdio: 'inherit' });
if (r.status !== 0) process.exit(r.status);
await fs.mkdir(path.join(out, 'key'), { recursive: true });
await fs.rename(path.join(out, 'key.json'), path.join(out, 'key', 'key.json'));
const ids = (await fs.readdir(path.join(out, 'items'))).filter((f) => f.endsWith('.md')).map((f) => f.replace('.md', '')).sort();
await fs.writeFile(path.join(out, 'answers.csv'), ['id,label,reason', ...ids.map((id) => `${id},,`)].join('\n') + '\n');
await fs.writeFile(path.join(out, 'README.md'), `# Spot-check kit (${ids.length} components, seed ${seed})

Each file in \`items/\` holds the rules (the four conditions under which Angular checks an OnPush view and the four labels) followed by one component: its class, its template, its base classes, the services it injects from the same repository and a parent that renders it. Read the component and decide: **ready**, **probable**, **blocked** or **unknown**. Write the label and one sentence into \`answers.csv\`. Do not open \`key/\` until you are done; it holds the tool's verdicts and evidence.

Scoring: \`node scripts/spot-check-score.mjs ${path.relative(process.cwd(), out)}\` prints your agreement with the tool, item by item, with the tool's evidence next to your reason. Two to four minutes per component is typical; 20 components take about an hour.
`);
process.stderr.write(`spot-check kit: ${ids.length} items → ${out} (key sealed in key/)\n`);
