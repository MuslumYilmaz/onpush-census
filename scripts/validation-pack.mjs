#!/usr/bin/env node
// Builds a blind-reading pack: a stratified sample of classified components, one prompt file per component
// holding the rubric and the code a reader needs (component, template, base classes, parents), plus a key
// with the tool's verdicts that readers must not see.
//
//   node scripts/validation-pack.mjs --n=300 [--seed=11] [--analysis=data/analysis/2026-11-16] [--out=data/validation/<date>]
//   node scripts/validation-pack.mjs --fixtures            (one item per pattern-suite component; truth from the @expect lines)
import fs from 'node:fs/promises';
import path from 'node:path';
import { inventory, walk } from './lib/inventory.mjs';
import { classifyRepo } from './lib/classify.mjs';
import { expectations } from './lib/patterns.mjs';

const args = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k, v ?? true]; }));
const log = (m) => process.stderr.write(`[${new Date().toISOString().slice(11, 19)}] ${m}\n`);
let seed = Number(args.seed || 11);
const rand = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const shuffle = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const MAX_LINES = { component: 700, template: 400, base: 300, parent: 300 };

export const RUBRIC = `You are reviewing one Angular component to decide whether it would keep working if its change detection strategy were switched to ChangeDetectionStrategy.OnPush with no other code change. Judge the component itself (its class and template, including inherited members), not its children.

Under OnPush, Angular re-renders a component's template only when:
1. an input bound in the parent's template receives a new value (compared with Object.is),
2. an event handler bound in this component's template or in a descendant's template runs (including @HostListener and output bindings),
3. something marks the view: ChangeDetectorRef.markForCheck(), the async pipe, or
4. a signal that the template reads changes.

Labels:
- blocked: the template shows data that can change through a path none of the four triggers covers. Typical: a field the template reads is written inside a subscribe/then/setTimeout/setInterval/requestAnimationFrame/addEventListener/effect callback or after an await, without markForCheck; a parent mutates in place an object or array it binds to this component's input (push, splice, property assignment on the same reference) or writes into this component's fields through a @ViewChild/ComponentRef reference; the component drives change detection by hand with ApplicationRef.tick().
- probable: the template depends on something that may change without a trigger, but whether it matters cannot be settled from the code alone: the template reads mutable state of an injected service (directly or through a getter/method); the component calls detectChanges() itself or detaches and reattaches its own view; it hands an ng-template it declares to another component's input. (Use this label only when no "blocked" condition applies.)
- ready: every change the template can show arrives through one of the four triggers (signals, inputs, event handlers, markForCheck after asynchronous writes, async pipe), or the template is static. A component whose asynchronous writes only touch fields the template never reads is ready. A component already using OnPush is "ready".
- unknown: the code needed to decide is not in front of you (dynamic template, missing file, base class from a library whose members the template uses) or the template does not parse.

Decide from the code shown. Angular Material, CDK and other library elements rendered by the template do not affect the label. Do not guess at code you cannot see; if a decision hinges on it, answer unknown.

Answer with a single JSON object on one line and nothing else:
{"label": "ready|probable|blocked|unknown", "reason": "<one sentence naming the decisive code>", "evidence": "<file>:<line or member name>", "confidence": "high|medium|low"}`;

async function readLines(p, max) {
  try {
    const text = await fs.readFile(p, 'utf8');
    const lines = text.split('\n');
    if (lines.length <= max) return text;
    return lines.slice(0, max).join('\n') + `\n// ... (${lines.length - max} more lines not shown)\n`;
  } catch { return null; }
}

async function findClassFiles(root, names, exclude) {
  const found = new Map();
  if (!names.length) return found;
  const want = new Set(names);
  for await (const p of walk(root)) {
    if (!p.endsWith('.ts') || p.endsWith('.d.ts')) continue;
    const rel = path.relative(root, p).replace(/\\/g, '/');
    if (rel === exclude) continue;
    let text; try { text = await fs.readFile(p, 'utf8'); } catch { continue; }
    for (const n of want) if (!found.has(n) && new RegExp(`\\bclass\\s+${n}\\b`).test(text)) found.set(n, rel);
    if (found.size === want.size) break;
  }
  return found;
}

function fence(lang, title, text) { return `\n### ${title}\n\n\`\`\`${lang}\n${text.replace(/```/g, '`​``')}\n\`\`\`\n`; }

async function buildPrompt(root, comp, res, allResults, parentFiles) {
  const parts = [RUBRIC, '', '## Code', ''];
  const compText = await readLines(path.join(root, comp.file), MAX_LINES.component);
  parts.push(fence('ts', `Component: ${comp.file} (class ${comp.class}, line ${comp.line})`, compText ?? '// file not readable'));
  if (comp.template === 'url' && comp.template_file) {
    const t = await readLines(path.join(root, comp.template_file), MAX_LINES.template);
    parts.push(fence('html', `Template: ${comp.template_file}`, t ?? '// template file missing'));
  }
  const bases = res.bases || [];
  if (bases.length) {
    const files = await findClassFiles(root, bases, comp.file);
    for (const b of bases) { const f = files.get(b); if (f) parts.push(fence('ts', `Base class ${b}: ${f}`, (await readLines(path.join(root, f), MAX_LINES.base)) ?? '')); else parts.push(`\n### Base class ${b}\n\nNot found in the repository (library class).\n`); }
  }
  // injected services declared in the repository, so the reader can tell a signal from a method or a plain property
  const injected = Object.entries(res.injected_types || {}).slice(0, 4);
  if (injected.length) {
    const files = await findClassFiles(root, injected.map(([, t]) => t), comp.file);
    for (const [field, type] of injected) { const f = files.get(type); if (f) parts.push(fence('ts', `Injected service ${type} (field ${field}): ${f}`, (await readLines(path.join(root, f), MAX_LINES.base)) ?? '')); else parts.push(`\n### Injected service ${type} (field ${field})\n\nNot found in the repository (library class).\n`); }
  }
  for (const pf of parentFiles.slice(0, 2)) parts.push(fence('ts', `A parent component that renders <${comp.selector}>: ${pf}`, (await readLines(path.join(root, pf), MAX_LINES.parent)) ?? ''));
  if (!parentFiles.length) parts.push('\nNo component in the repository renders this component in its template (it may be routed, created dynamically, or the root).\n');
  return parts.join('\n');
}

async function fixturesPack(out) {
  const root = path.resolve('test/fixtures/patterns');
  const inv = await inventory(root, { rootMajor: 22 });
  const results = await classifyRepo(root, inv);
  const exp = await expectations(root);
  await fs.mkdir(path.join(out, 'items'), { recursive: true });
  const key = {}; const manifest = ['id,class,file,line,truth'];
  let id = 0;
  for (const r of results) {
    const comp = inv.components.find((c) => c.class === r.class && c.file === r.file);
    const e = exp.find((x) => x.class === r.class);
    if (!e) continue;
    const parents = results.filter((p) => p.children.resolved.includes(r.class)).map((p) => p.file);
    const itemId = `F${String(++id).padStart(3, '0')}`;
    // isolate the component: only its own file (fixture files hold many classes; the reader must judge one)
    const text = await fs.readFile(path.join(root, comp.file), 'utf8');
    const prompt = [RUBRIC, '', '## Code', '', `Judge only the class **${r.class}** in the file below; the other classes are context.`, fence('ts', `Component file: ${comp.file}`, text.replace(/^\/\/ @expect.*$/gm, '').trim()),
      comp.template === 'url' && comp.template_file ? fence('html', `Template: ${comp.template_file}`, (await readLines(path.join(root, comp.template_file), 200)) ?? '// template file missing') : '',
      ...(await Promise.all([...new Set([...parents, ...(r.bases.length ? [...(await findClassFiles(root, r.bases, comp.file)).values()] : [])])].filter((f) => f !== comp.file).slice(0, 3).map(async (f) => fence('ts', `Related file: ${f}`, (await readLines(path.join(root, f), 300)).replace(/^\/\/ @expect.*$/gm, '').trim()))))].join('\n');
    await fs.writeFile(path.join(out, 'items', `${itemId}.md`), prompt);
    key[itemId] = { class: r.class, file: comp.file, truth: e.verdict, why: e.why, tool: { verdict: r.verdict, own_verdict: r.own_verdict, reasons: r.reasons.map((x) => `${x.rule}: ${x.detail}`) } };
    manifest.push([itemId, r.class, comp.file, comp.line, e.verdict].join(','));
  }
  await fs.writeFile(path.join(out, 'key.json'), JSON.stringify(key, null, 1));
  await fs.writeFile(path.join(out, 'manifest.csv'), manifest.join('\n') + '\n');
  log(`fixtures pack: ${id} items → ${out}`);
}

async function samplePack(out) {
  const analysisDir = args.analysis || path.join('data/analysis', (await fs.readdir('data/analysis')).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort().at(-1));
  const date = path.basename(analysisDir);
  const sample = JSON.parse(await fs.readFile(path.join('data/sample', date, 'sample.json'), 'utf8'));
  const sha = Object.fromEntries(sample.map((r) => [r.full_name, r.sha || r.head_sha || r.pinned_sha || r.commit || null]));
  const repos = [];
  for (const f of await fs.readdir(path.join(analysisDir, 'repos'))) repos.push(JSON.parse(await fs.readFile(path.join(analysisDir, 'repos', f), 'utf8')));
  const N = Number(args.n || 300);
  // --exclude=<pack dir>: leave out every component that pack already holds (held-out sampling)
  const exclude = args.exclude ? new Set(Object.values(JSON.parse(await fs.readFile(path.join(args.exclude, 'key.json'), 'utf8'))).map((k) => `${k.repo}::${k.file}::${k.class}`)) : null;
  // strata on the component's own verdict; blocked split by decisive rule
  const pool = [];
  for (const r of repos) {
    if (!r.main) continue;
    const scan = JSON.parse(await fs.readFile(path.join('data/scan', date, 'repos', `${r.full_name.replace('/', '__')}.json`), 'utf8'));
    for (const c of r.results) {
      if (c.verdict === 'onpush') continue;
      const comp = scan.components.find((s) => s.class === c.class && s.file === c.file && s.line === c.line);
      if (!comp) continue;
      if (exclude && exclude.has(`${r.full_name}::${c.file}::${c.class}`)) continue;
      // optional filters: --strategy=unspecified --major=22 --indep=1 --own=blocked
      if (args.strategy && c.strategy !== args.strategy) continue;
      if (args.major && c.angular_major !== Number(args.major)) continue;
      if (args.indep && (r.eager_only || c.angular_major < 22)) continue;
      if (args.own && c.own_verdict !== args.own) continue;
      const rules = c.reasons.map((x) => x.rule);
      const stratum = c.own_verdict !== 'blocked' ? c.own_verdict : rules.find((x) => x.startsWith('R2-viewchild')) ? 'blocked:R2-viewchild' : rules.find((x) => x.startsWith('R5')) ? 'blocked:R5' : rules.find((x) => x.startsWith('R6-manual')) ? 'blocked:R6-manual' : rules.find((x) => x.startsWith('R2')) ? 'blocked:R2' : 'blocked:R1';
      pool.push({ repo: r.full_name, major: r.angular_major, indep: !r.eager_only && r.angular_major >= 22, comp, res: c, stratum, results: r.results });
    }
  }
  const quota = { ready: Math.round(N * 0.5), probable: Math.round(N * 0.15), 'blocked:R1': Math.round(N * 0.18), 'blocked:R2': Math.round(N * 0.06), 'blocked:R6-manual': Math.round(N * 0.03), 'blocked:R2-viewchild': Math.round(N * 0.02), 'blocked:R5': Math.round(N * 0.02), unknown: Math.round(N * 0.04) };
  const perRepo = {};
  const picked = [];
  // --flat=1: no strata, N items uniformly from the (filtered) pool, at most 3 per repo
  if (args.flat) { for (const p of shuffle(pool)) { if (picked.length >= N) break; if ((perRepo[p.repo] || 0) >= 3) continue; perRepo[p.repo] = (perRepo[p.repo] || 0) + 1; picked.push(p); } log(`flat: ${picked.length}/${N} (pool ${pool.length})`); }
  for (const [stratum, q] of Object.entries(args.flat ? {} : quota)) {
    const cands = shuffle(pool.filter((p) => p.stratum === stratum));
    // independent v22 repos first (half of the quota), then the rest
    const ordered = [...cands.filter((p) => p.indep), ...cands.filter((p) => !p.indep)];
    let taken = 0;
    for (const p of ordered) {
      if (taken >= q) break;
      const k = p.repo; if ((perRepo[k] || 0) >= 3) continue;
      perRepo[k] = (perRepo[k] || 0) + 1; picked.push(p); taken++;
    }
    log(`${stratum}: ${taken}/${q} (pool ${cands.length})`);
  }
  await fs.mkdir(path.join(out, 'items'), { recursive: true });
  const key = {}; const manifest = ['id,repo,angular_major,independent_v22,class,file,line,stratum,permalink'];
  const ordered = shuffle(picked);
  let id = 0;
  for (const p of ordered) {
    const itemId = `S${String(++id).padStart(3, '0')}`;
    const root = path.resolve('data/clones', p.repo.replace('/', '__'));
    const parentFiles = [...new Set(p.results.filter((o) => o.children.resolved.includes(p.comp.class) && o.file !== p.comp.file).map((o) => o.file))];
    // parents that the tool blames (R2/R5/viewchild) come first so the reader sees them
    const blamed = p.res.reasons.filter((x) => /^(R2|R5)/.test(x.rule) && x.file && x.file !== p.comp.file).map((x) => x.file);
    const parents = [...new Set([...blamed, ...parentFiles])];
    const prompt = await buildPrompt(root, p.comp, p.res, p.results, parents);
    await fs.writeFile(path.join(out, 'items', `${itemId}.md`), prompt);
    const link = sha[p.repo] ? `https://github.com/${p.repo}/blob/${sha[p.repo]}/${p.comp.file}#L${p.comp.line}` : '';
    key[itemId] = { repo: p.repo, class: p.comp.class, file: p.comp.file, line: p.comp.line, stratum: p.stratum, tool: { verdict: p.res.verdict, own_verdict: p.res.own_verdict, reasons: p.res.reasons.map((x) => `${x.rule}: ${x.detail}${x.line ? ` @${x.file || p.comp.file}:${x.line}` : ''}`), child_reasons: p.res.child_reasons.map((x) => `${x.rule}: ${x.detail}`), decided_by_unknown_callback: p.res.decided_by_unknown_callback, base_unresolved: p.res.base_unresolved }, parents_shown: parents.slice(0, 2) };
    manifest.push([itemId, p.repo, p.major, p.indep, p.comp.class, p.comp.file, p.comp.line, p.stratum, link].map((v) => (/[",]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : v)).join(','));
  }
  await fs.writeFile(path.join(out, 'key.json'), JSON.stringify(key, null, 1));
  await fs.writeFile(path.join(out, 'manifest.csv'), manifest.join('\n') + '\n');
  const sizes = await Promise.all(ordered.map((_, i) => fs.stat(path.join(out, 'items', `S${String(i + 1).padStart(3, '0')}.md`)).then((s) => s.size)));
  log(`sample pack: ${id} items → ${out}; prompt bytes median ${sizes.sort((a, b) => a - b)[Math.floor(sizes.length / 2)]}, max ${sizes.at(-1)}`);
}

// --rekey=<pack dir>: keep the items and prompts, refresh key.json from the latest analysis (the readers' answers stay valid)
async function rekey(packDir) {
  const analysisDir = args.analysis || path.join('data/analysis', (await fs.readdir('data/analysis')).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort().at(-1));
  const key = JSON.parse(await fs.readFile(path.join(packDir, 'key.json'), 'utf8'));
  const cache = new Map();
  let changed = 0;
  for (const [id, k] of Object.entries(key)) {
    if (!cache.has(k.repo)) cache.set(k.repo, JSON.parse(await fs.readFile(path.join(analysisDir, 'repos', `${k.repo.replace('/', '__')}.json`), 'utf8')));
    const r = cache.get(k.repo).results.find((x) => x.file === k.file && x.class === k.class && x.line === k.line);
    if (!r) { log(`${id}: component not found in ${analysisDir}`); continue; }
    const tool = { verdict: r.verdict, own_verdict: r.own_verdict, reasons: r.reasons.map((x) => `${x.rule}: ${x.detail}${x.line ? ` @${x.file || k.file}:${x.line}` : ''}`), child_reasons: r.child_reasons.map((x) => `${x.rule}: ${x.detail}`), decided_by_unknown_callback: r.decided_by_unknown_callback, base_unresolved: r.base_unresolved, notes: r.notes.map((n) => `${n.note}: ${n.detail}`) };
    if (tool.own_verdict !== k.tool.own_verdict) changed++;
    k.tool_previous = k.tool_previous || k.tool;
    k.tool = tool;
  }
  await fs.writeFile(path.join(packDir, 'key.json'), JSON.stringify(key, null, 1));
  log(`rekeyed ${Object.keys(key).length} items from ${analysisDir}; own verdict changed for ${changed}`);
}

const out = path.resolve(args.out || path.join('data/validation', args.fixtures ? 'fixtures-' + new Date().toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10)));
(args.rekey ? rekey(path.resolve(args.rekey)) : args.fixtures ? fixturesPack(out) : samplePack(out)).catch((e) => { log(`fatal: ${e.stack || e}`); process.exit(1); });
