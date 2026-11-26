#!/usr/bin/env node
// Scores a spot-check kit: answers.csv against the sealed key, item by item.
//   node scripts/spot-check-score.mjs <kit dir> [answers file, default <kit dir>/answers.csv]
import fs from 'node:fs/promises';
import path from 'node:path';
const dir = process.argv[2];
const answers = process.argv[3] || path.join(dir, 'answers.csv');
const key = JSON.parse(await fs.readFile(path.join(dir, 'key', 'key.json'), 'utf8'));
const lines = (await fs.readFile(answers, 'utf8')).trim().split('\n').slice(1);
const LABELS = ['ready', 'probable', 'blocked', 'unknown'];
let answered = 0, agree = 0, binary = 0;
const rows = [];
for (const line of lines) {
  const [id, label = '', ...rest] = line.split(',');
  const yours = label.trim().toLowerCase(); if (!LABELS.includes(yours)) continue;
  answered++;
  const k = key[id]; const tool = k.tool.own_verdict === 'onpush' ? 'ready' : k.tool.own_verdict;
  if (tool === yours) agree++;
  if ((tool === 'blocked') === (yours === 'blocked')) binary++;
  rows.push(`| ${id} | ${k.class} | ${yours} | ${tool} | ${(k.tool.reasons[0] || 'no rule fired').slice(0, 90)} | ${rest.join(',').slice(0, 80)} |`);
}
console.log(`answered ${answered}/${lines.length}; exact agreement with the tool ${agree}/${answered}; blocked-or-not agreement ${binary}/${answered}\n`);
console.log('| id | component | yours | tool | tool evidence | your reason |\n|---|---|---|---|---|---|');
console.log(rows.join('\n'));
