#!/usr/bin/env node
// Generates test/fixtures/patterns/README.md from the @expect lines: the catalog of component authoring patterns,
// the verdict each one documents, and the reasoning. Run after editing fixtures: node scripts/patterns-catalog.mjs
import fs from 'node:fs/promises';
import path from 'node:path';
import { expectations } from './lib/patterns.mjs';

const root = path.resolve('test/fixtures/patterns');
const exp = await expectations(root);
const order = ['ready', 'probable', 'blocked', 'unknown', 'onpush'];
const title = { ready: 'Ready: every change the template can show arrives through an OnPush trigger', probable: 'Probable: review by hand', blocked: 'Blocked: a change path no trigger covers', unknown: 'Unknown: the code needed to decide is not available', onpush: 'Already OnPush' };
const L = ['# Pattern suite', '', `${exp.length} components whose verdict follows from the Angular documentation on OnPush (the four conditions under which an OnPush component is checked, and the two documented edge cases). \`node --test test/patterns.test.mjs\` requires the tool to reproduce every one of them. Each component's file carries its \`@expect\` line.`, ''];
for (const v of order) {
  const rows = exp.filter((e) => e.verdict === v);
  if (!rows.length) continue;
  L.push(`## ${title[v]} (${rows.length})`, '', '| Component | Rule that must fire | Why |', '|---|---|---|');
  for (const r of rows) L.push(`| \`${r.class}\` (${r.file}) | ${r.rule || ''} | ${r.why.replace(/\|/g, '/')} |`);
  L.push('');
}
await fs.writeFile(path.join(root, 'README.md'), L.join('\n') + '\n');
process.stderr.write(`catalog: ${exp.length} patterns → ${path.join(root, 'README.md')}\n`);
