// Component inventory for a directory (shared by the sample scan and local runs).
import fs from 'node:fs/promises';
import path from 'node:path';
import { parseFile } from './components.mjs';

export const SKIP_DIR = new Set(['node_modules', '.git', 'dist', '.angular', '.nx', 'coverage', 'out-tsc', 'tmp', '.cache', 'build']);

// Builds the skip test used while walking `root`: the built-in names plus the user's `--exclude` values.
// A value with a slash is a path from the root (src/legacy); a bare value is a name matched at any depth (vendor).
export function makeSkip(root, exclude = []) {
  const names = new Set(SKIP_DIR);
  const paths = new Set();
  for (const raw of exclude) {
    const value = String(raw).replace(/\\/g, '/').replace(/^\.\//, '').replace(/\/+$/, '');
    if (!value) continue;
    if (value.includes('/')) paths.add(value); else names.add(value);
  }
  return (entryPath, name) => names.has(name) || (paths.size > 0 && paths.has(path.relative(root, entryPath).split(path.sep).join('/')));
}

export async function* walk(dir, skip = (_p, name) => SKIP_DIR.has(name)) {
  for (const e of await fs.readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (skip(p, e.name)) continue;
    if (e.isDirectory()) yield* walk(p, skip);
    else if (e.isFile()) yield p;
  }
}

export async function inventory(root, { rootMajor = null, exclude = [] } = {}) {
  const out = { components: [], files: { ts: 0, html: 0 }, zoneless: false };
  const htmlFiles = new Set();
  const tsFiles = [];
  for await (const p of walk(root, makeSkip(root, exclude))) {
    if (p.endsWith('.html')) { htmlFiles.add(path.relative(root, p).replace(/\\/g, '/')); out.files.html++; }
    else if (p.endsWith('.ts') && !p.endsWith('.d.ts')) { tsFiles.push(p); out.files.ts++; }
  }
  for (const p of tsFiles) {
    let text;
    try { text = await fs.readFile(p, 'utf8'); } catch { continue; }
    const res = parseFile(p, text, { repoRoot: root });
    if (res.zoneless && !res.is_test) out.zoneless = true;
    for (const c of res.components) {
      c.angular_major = rootMajor;
      if (c.template === 'url' && !htmlFiles.has(c.template_file)) { try { await fs.access(path.join(root, c.template_file)); } catch { c.template_missing = true; } }
      out.components.push(c);
    }
  }
  return out;
}
