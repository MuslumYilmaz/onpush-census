// Component inventory for a directory (shared by the sample scan and local runs).
import fs from 'node:fs/promises';
import path from 'node:path';
import { parseFile } from './components.mjs';

const SKIP_DIR = new Set(['node_modules', '.git', 'dist', '.angular', '.nx', 'coverage', 'out-tsc', 'tmp', '.cache', 'build']);

export async function* walk(dir) {
  for (const e of await fs.readdir(dir, { withFileTypes: true })) {
    if (SKIP_DIR.has(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else if (e.isFile()) yield p;
  }
}

export async function inventory(root, { rootMajor = null } = {}) {
  const out = { components: [], files: { ts: 0, html: 0 }, zoneless: false };
  const htmlFiles = new Set();
  const tsFiles = [];
  for await (const p of walk(root)) {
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
