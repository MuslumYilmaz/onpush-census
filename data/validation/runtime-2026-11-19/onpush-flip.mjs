#!/usr/bin/env node
// Adds `changeDetection: ChangeDetectionStrategy.OnPush` to the @Component decorator of each listed file (runtime check only).
// Usage: node onpush-flip.mjs <frontend root> <file> [<file> ...]
import fs from 'node:fs';
import path from 'node:path';
const [root, ...files] = process.argv.slice(2);
for (const rel of files) {
  const p = path.join(root, rel);
  let s = fs.readFileSync(p, 'utf8');
  if (/changeDetection\s*:/.test(s)) { console.log(`skip (has changeDetection): ${rel}`); continue; }
  const before = s;
  s = s.replace(/@Component\(\{/, '@Component({\n  changeDetection: ChangeDetectionStrategy.OnPush, // onpush-runtime-check');
  if (s === before) { console.log(`no @Component found: ${rel}`); continue; }
  if (!/\bChangeDetectionStrategy\b/.test(before)) {
    const m = s.match(/import\s*\{([^}]*)\}\s*from\s*'@angular\/core';/);
    if (m) s = s.replace(m[0], `import {${m[1].replace(/[\s,]+$/, '')}, ChangeDetectionStrategy } from '@angular/core';`);
    else s = `import { ChangeDetectionStrategy } from '@angular/core';\n` + s;
  }
  fs.writeFileSync(p, s);
  console.log(`flipped: ${rel}`);
}
