// The pattern suite's expectation lines: `// @expect ClassName verdict [rule=...] [flag=...] [notes=...] -- why`.
import fs from 'node:fs/promises';
import path from 'node:path';
import { walk } from './inventory.mjs';

export async function expectations(dir) {
  const out = [];
  for await (const p of walk(dir)) {
    if (!p.endsWith('.ts')) continue;
    const text = await fs.readFile(p, 'utf8');
    for (const m of text.matchAll(/^\/\/ @expect (\w+) (\w+)((?: \w+=[\w-]+)*)(?: -- (.*))?$/gm)) {
      const opts = Object.fromEntries([...m[3].matchAll(/(\w+)=([\w-]+)/g)].map((x) => [x[1], x[2]]));
      out.push({ class: m[1], verdict: m[2], ...opts, why: m[4] || '', file: path.relative(dir, p) });
    }
  }
  return out;
}
