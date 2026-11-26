#!/usr/bin/env node
// Metamorphic ("flip") checks on the cloned sample: edit a component in memory in a way whose effect on the
// verdict is known from the rules, classify again, and check that the verdict moved as it should. Every
// failure points at a code shape the parser does not see. Nothing from the clones is executed.
//
//   M1  add a timer that writes a template-read plain field        -> R1-async-write must appear (timer)
//   M1b add a timer that writes a template-read signal              -> no new R1 (signal writes are safe)
//   M2  add markForCheck after every own R1 write (detectChanges in   -> own R1 reasons must vanish
//       after-view hooks, where a markForCheck is lost)
//   M3  remove markForCheck/detectChanges around a neutralized write -> R1 must appear for that field
//   M4  add a method calling detach()                                -> R6-detached-view must appear
//   M5  append {{ svc.__censusProbe }} to the template               -> R4-service-state must appear for svc
//   M6  make the parent push() into an array it binds to a child    -> the child must gain R2-input-mutated-by-parent
//   M8  make the parent write into a queried child component        -> the target must gain R2-viewchild-write
//
// Usage: node scripts/flip.mjs [--scan=data/scan/<date>] [--only=owner/repo] [--ops=M1,M1b,M2,M3,M4,M5,M6,M8]
//        [--pair-sample=300] [--seed=7] [--limit=N components per repo]
import fs from 'node:fs/promises';
import path from 'node:path';
import ts from 'typescript';
import { RepoClassifier, classifyRepo } from './lib/classify.mjs';
import { findClass, parseSource } from './lib/classinfo.mjs';

const args = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k, v ?? true]; }));
const log = (m) => process.stderr.write(`[${new Date().toISOString().slice(11, 19)}] ${m}\n`);
const OPS = new Set((args.ops || 'M1,M1b,M2,M3,M4,M5,M6,M8').split(','));
const PAIR_SAMPLE = Number(args['pair-sample'] || 300);
const PROBE = '__censusProbe';
const CDR = '__censusCdr';

// deterministic PRNG for the pair samples
let seed = Number(args.seed || 7);
const rand = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const sampleOf = (arr, n) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, n); };

async function latestDir(base) { const dates = (await fs.readdir(base)).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort(); return path.join(base, dates.at(-1)); }
const norm = (t) => t.replace(/\s+/g, ' ').slice(0, 120);

function splice(text, edits) {
  let out = text;
  for (const e of edits.slice().sort((a, b) => b.pos - a.pos)) out = out.slice(0, e.pos) + (e.insert || '') + out.slice(e.pos + (e.del || 0));
  return out;
}
function classBodyStart(sf, cls) { const brace = cls.getChildren(sf).find((c) => c.kind === ts.SyntaxKind.OpenBraceToken); return brace ? brace.end : null; }
// All nodes on `line` whose text matches the snippet: the same write can appear twice on one line ({ next: () => (this.x = 1), error: () => (this.x = 1) }).
function findNodesAt(sf, line, snippet) {
  const found = [];
  const visit = (n) => { if (sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1 === line && norm(n.getText(sf)) === snippet) { found.push(n); return; } ts.forEachChild(n, visit); };
  visit(sf);
  return found;
}
const findNodeAt = (sf, line, snippet) => findNodesAt(sf, line, snippet)[0] || null;
// The statement that holds a write, or the expression body of an arrow function that is the write itself.
function statementOf(node) {
  let cur = node;
  while (cur.parent) {
    const p = cur.parent;
    if (ts.isBlock(p) || ts.isSourceFile(p) || ts.isCaseClause(p) || ts.isDefaultClause(p) || ts.isModuleBlock(p)) return { statement: cur };
    if (ts.isArrowFunction(p) && p.body === cur) return { exprBody: cur };
    if (ts.isClassDeclaration(p) || ts.isClassExpression(p)) return null;
    cur = p;
  }
  return null;
}
function enclosingFn(node) {
  let cur = node.parent;
  while (cur) { if (ts.isArrowFunction(cur) || ts.isFunctionExpression(cur) || ts.isMethodDeclaration(cur) || ts.isConstructorDeclaration(cur) || ts.isGetAccessorDeclaration(cur) || ts.isSetAccessorDeclaration(cur)) return cur; cur = cur.parent; }
  return null;
}
function cdCallsIn(fn, sf) {
  const calls = [];
  const visit = (n) => { if (ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression) && /^(markForCheck|detectChanges)$/.test(n.expression.name.text)) calls.push(n); ts.forEachChild(n, visit); };
  visit(fn.body || fn);
  return calls;
}
function inlineTemplateLiteral(cls) {
  const decorators = ts.canHaveDecorators(cls) ? ts.getDecorators(cls) || [] : [];
  for (const d of decorators) {
    const e = d.expression;
    if (!ts.isCallExpression(e) || !e.arguments[0] || !ts.isObjectLiteralExpression(e.arguments[0])) continue;
    for (const p of e.arguments[0].properties) {
      if (!ts.isPropertyAssignment(p)) continue;
      const key = ts.isIdentifier(p.name) || ts.isStringLiteral(p.name) ? p.name.text : null;
      if (key === 'template' && (ts.isStringLiteral(p.initializer) || ts.isNoSubstitutionTemplateLiteral(p.initializer))) return p.initializer;
    }
  }
  return null;
}
const rulesOf = (res) => res.reasons.map((r) => r.rule);
const r1For = (res, field) => res.reasons.filter((r) => r.rule === 'R1-async-write' && r.detail.startsWith(`${field} written in`));

async function runRepo(fullName, scanDir, results, counts) {
  const scan = JSON.parse(await fs.readFile(path.join(scanDir, 'repos', `${fullName.replace('/', '__')}.json`), 'utf8'));
  if (scan.error) return;
  const root = path.resolve('data/clones', fullName.replace('/', '__'));
  const comps = scan.components.filter((c) => !c.is_test && c.strategy !== 'OnPush');
  const base = new RepoClassifier(root, scan);
  const classIndex = await base.buildClassIndex();
  const compClasses = new Set(scan.components.filter((c) => !c.is_test).map((c) => c.class));
  const selectorToClasses = new Map();
  for (const c of scan.components.filter((c) => !c.is_test)) if (c.selector && c.selector !== 'dynamic') { const l = selectorToClasses.get(c.selector) || []; l.push(c.class); selectorToClasses.set(c.selector, l); }
  const pairCandidates = { M6: [], M8: [] };
  const limit = args.limit ? Number(args.limit) : Infinity;
  let n = 0;
  const record = (op, comp, status, detail) => { counts[op] ??= { pass: 0, fail: 0, skip: 0 }; counts[op][status]++; results.push({ repo: fullName, op, file: comp.file, line: comp.line, class: comp.class, status, detail }); };
  for (const comp of comps) {
    if (n++ >= limit) break;
    const baseline = await base.classify(comp);
    if (!baseline.flat || !baseline.tpl || baseline.verdict === 'unknown') continue;
    const text = await fs.readFile(path.join(root, comp.file), 'utf8');
    const sf = parseSource(comp.file, text);
    const cls = findClass(sf, comp.class, comp.line);
    const bodyStart = cls ? classBodyStart(sf, cls) : null;
    if (!cls || bodyStart === null) { record('class', comp, 'skip', 'class or body not found'); continue; }
    const withMethod = (body) => new Map([[comp.file, splice(text, [{ pos: bodyStart, insert: ` ${PROBE}() { ${body} }` }])]]);
    const classifyWith = async (overrides) => new RepoClassifier(root, scan, { overrides, classIndex }).classify(comp);
    const candidates = baseline.reads.candidates;
    const fields = baseline.flat.fields;
    // M1: timer write on a template-read plain field
    if (OPS.has('M1') && candidates.length) {
      const field = candidates[0];
      const res = await classifyWith(withMethod(`setTimeout(() => { this.${field} = this.${field}; });`));
      const hit = r1For(res, field).some((r) => /written in timer/.test(r.detail));
      record('M1', comp, hit ? 'pass' : 'fail', hit ? field : `no timer R1 for ${field}; rules: ${rulesOf(res).join(',') || '-'}`);
    }
    // M1b: timer write on a template-read signal must not create R1
    if (OPS.has('M1b')) {
      const sig = baseline.reads.safe.find((f) => fields[f] && fields[f].kind === 'signal');
      if (sig) {
        const res = await classifyWith(withMethod(`setTimeout(() => { this.${sig}.set(null as any); });`));
        const extra = res.reasons.filter((r) => r.rule === 'R1-async-write').length - baseline.reasons.filter((r) => r.rule === 'R1-async-write').length;
        record('M1b', comp, extra === 0 ? 'pass' : 'fail', extra === 0 ? sig : `${extra} new R1 after a signal write (${sig})`);
      }
    }
    // M2: neutralize every own R1 write with markForCheck; inside an after-view hook the hook runs while the ancestors are
    // still refreshing and a markForCheck is lost there (runtime/patterns, 10b), so the edit uses detectChanges instead
    if (OPS.has('M2')) {
      const own = baseline.reasons.filter((r) => r.rule === 'R1-async-write' && r.file === comp.file && !r.inherited);
      if (own.length) {
        const edits = [];
        const seen = new Set();
        let unplaced = 0;
        for (const r of own) {
          const call = /after-view-hook/.test(r.detail || '') ? 'detectChanges' : 'markForCheck';
          const nodes = findNodesAt(sf, r.line, r.snippet);
          if (!nodes.length) { unplaced++; continue; }
          for (const node of nodes) {
            const st = statementOf(node);
            if (!st) { unplaced++; continue; }
            if (st.statement) { if (!seen.has(st.statement.end)) { seen.add(st.statement.end); edits.push({ pos: st.statement.end, insert: ` this.${CDR}.${call}();` }); } }
            else if (!seen.has(st.exprBody.end)) { seen.add(st.exprBody.end); edits.push({ pos: st.exprBody.getStart(sf), insert: '{ ' }, { pos: st.exprBody.end, insert: `; this.${CDR}.${call}(); }` }); }
          }
        }
        if (unplaced) record('M2', comp, 'skip', `${unplaced} write(s) not placed`);
        else {
          const res = await classifyWith(new Map([[comp.file, splice(text, edits)]]));
          const left = res.reasons.filter((r) => r.rule === 'R1-async-write' && r.file === comp.file && !r.inherited);
          record('M2', comp, left.length === 0 ? 'pass' : 'fail', left.length === 0 ? `${own.length} write(s) neutralized` : `${left.length}/${own.length} R1 left: ${left.slice(0, 3).map((r) => `${r.detail} @${r.line}`).join(' | ')}`);
        }
      }
    }
    // M3: remove the neutralizer around a neutralized write of a template-read field
    if (OPS.has('M3')) {
      const w = baseline.flat.writes.find((x) => x.neutralized === true && x.file === comp.file && candidates.includes(x.field) && !r1For(baseline, x.field).length);
      if (w) {
        const node = findNodeAt(sf, w.line, w.snippet);
        const fn = node ? enclosingFn(node) : null;
        const calls = fn ? cdCallsIn(fn, sf) : [];
        // a write that is only neutralized through the method it sits in (invoked from a callback) has its calls in that method
        if (!calls.length) record('M3', comp, 'skip', node ? 'no cd call found in the enclosing function' : 'write not found');
        else {
          const res = await classifyWith(new Map([[comp.file, splice(text, calls.map((c) => ({ pos: c.getStart(sf), del: c.end - c.getStart(sf), insert: 'void 0' })))]]));
          const hit = r1For(res, w.field).length > 0;
          const other = res.notes.find((n) => /^(signal-written-in-same-callback|write-inside-async-piped-stream|mutation-not-rendered-inside|mutation-after-reassignment|datasource-write)$/.test(n.note) && String(n.detail).startsWith(w.path));
          if (!hit && other) record('M3', comp, 'skip', `another neutralizer applies: ${other.note}`);
          else if (!hit && res.reasons.some((r) => r.rule === 'R4-form-stream')) record('M3', comp, 'skip', 'form stream: probable by policy');
          else record('M3', comp, hit ? 'pass' : 'fail', hit ? `${w.field} (${w.context.kind})` : `no R1 for ${w.field} after removing ${calls.length} cd call(s) (${w.context.kind}${w.context.asyncVia ? ' via ' + w.context.asyncVia : ''})`);
        }
      }
    }
    // M4: detach()
    if (OPS.has('M4')) {
      const res = await classifyWith(withMethod(`this.${CDR}.changeDetectorRef.detach();`));
      const hit = rulesOf(res).includes('R6-detached-view') || rulesOf(res).includes('R6-manual-cd');
      record('M4', comp, hit ? 'pass' : 'fail', hit ? '' : `rules: ${rulesOf(res).join(',') || '-'}`);
    }
    // M5: template reads a service member
    if (OPS.has('M5')) {
      // ES private fields are not reachable from templates; names that are keywords in template expressions cannot be probed
      const TEMPLATE_KEYWORDS = new Set(['as', 'typeof', 'void', 'in', 'let', 'if', 'else', 'for', 'switch', 'case', 'default', 'this', 'true', 'false', 'null', 'undefined']);
      const svc = Object.entries(fields).find(([n, f]) => f.kind === 'injected' && !n.startsWith('#') && !TEMPLATE_KEYWORDS.has(n))?.[0];
      if (svc) {
        let overrides = null;
        if (comp.template === 'url' && !comp.template_missing) { try { overrides = new Map([[comp.template_file, (await fs.readFile(path.join(root, comp.template_file), 'utf8')) + ` {{ ${svc}.${PROBE} }}`]]); } catch {} }
        else if (comp.template === 'inline') { const lit = inlineTemplateLiteral(cls); if (lit) overrides = new Map([[comp.file, splice(text, [{ pos: lit.end - 1, insert: ` {{ ${svc}.${PROBE} }}` }])]]); }
        if (!overrides) record('M5', comp, 'skip', 'template not editable');
        else {
          const res = await classifyWith(overrides);
          const hit = res.reasons.some((r) => r.rule === 'R4-service-state' && r.detail.startsWith(`${svc}.`) && r.detail.includes(PROBE));
          if (!hit && res.tpl && !res.tpl.reads.some((r) => r.name === svc)) record('M5', comp, 'skip', `field name ${svc} is shadowed by a template reference or variable`);
          else record('M5', comp, hit ? 'pass' : 'fail', hit ? svc : `no R4 for ${svc}.${PROBE}; rules: ${rulesOf(res).join(',') || '-'}${res.verdict === 'unknown' ? ' (unknown: ' + (res.reasons[0] || {}).detail + ')' : ''}`);
        }
      }
    }
    // pair candidates (need a full repo classification each)
    if (OPS.has('M6')) {
      for (const el of baseline.tpl.elements) {
        if (!el.tag || el.structural) continue;
        const kids = selectorToClasses.get(el.tag) || [];
        if (kids.length !== 1 || kids[0] === comp.class) continue;
        const input = el.inputs.find((i) => i.root && i.path === i.root && fields[i.root] && fields[i.root].kind === 'plain');
        if (input) { pairCandidates.M6.push({ comp, text, bodyStart, field: input.root, child: kids[0], input: input.name }); break; }
      }
    }
    if (OPS.has('M8')) {
      const q = Object.entries(fields).find(([, f]) => f.queryTarget && compClasses.has(f.queryTarget) && f.queryTarget !== comp.class);
      if (q) pairCandidates.M8.push({ comp, text, bodyStart, field: q[0], signal: q[1].kind === 'query', target: q[1].queryTarget });
    }
  }
  return { root, scan, classIndex, pairCandidates };
}

async function runPairs(repoCtx, fullName, results, counts, budget) {
  const record = (op, comp, status, detail) => { counts[op] ??= { pass: 0, fail: 0, skip: 0 }; counts[op][status]++; results.push({ repo: fullName, op, file: comp.file, line: comp.line, class: comp.class, status, detail }); };
  const { root, scan, classIndex, pairCandidates } = repoCtx;
  for (const cand of pairCandidates.M6.slice(0, budget.M6)) {
    const { comp, text, bodyStart, field, child, input } = cand;
    const overrides = new Map([[comp.file, splice(text, [{ pos: bodyStart, insert: ` ${PROBE}() { this.${field}.push(1 as any); }` }])]]);
    const out = await classifyRepo(root, scan, { overrides, classIndex });
    const parent = out.find((r) => r.class === comp.class && r.file === comp.file && r.line === comp.line);
    const childRes = out.filter((r) => r.class === child);
    const hit = childRes.some((r) => r.reasons.some((x) => x.rule === 'R2-input-mutated-by-parent' && x.detail.startsWith(`${comp.class} mutates ${field}`)));
    const noted = childRes.some((r) => r.notes.some((n) => n.note === 'input-mutated-by-parent-not-read-inside' && String(n.detail).startsWith(`${comp.class} mutates ${field}`)));
    if (hit) record('M6', comp, 'pass', `${field} -> ${child}`);
    else if (noted) record('M6', comp, 'skip', `child ${child} does not look inside [${input}] (noted by the tool)`);
    else if (parent && parent.notes.some((n) => n.note === 'mutation-after-reassignment')) record('M6', comp, 'skip', 'probe sits after a reassignment of the field');
    else if (!parent || !parent.children.resolved.includes(child)) record('M6', comp, 'skip', `child ${child} not resolved from <${cand.comp.selector}> (scope or ambiguity)`);
    else record('M6', comp, 'fail', `no R2 on ${child} for ${field} bound to [${input}]`);
    budget.M6--;
  }
  for (const cand of pairCandidates.M8.slice(0, budget.M8)) {
    const { comp, text, bodyStart, field, signal, target } = cand;
    const targetComp = scan.components.find((c) => c.class === target && !c.is_test);
    const targetBase = targetComp ? await new RepoClassifier(root, scan, { classIndex }).classify(targetComp) : null;
    const member = targetBase && targetBase.reads ? targetBase.reads.candidates[0] : null;
    if (!member) { record('M8', comp, 'skip', `${target} renders no plain field to write`); budget.M8--; continue; }
    const overrides = new Map([[comp.file, splice(text, [{ pos: bodyStart, insert: ` ${PROBE}() { this.${field}${signal ? '()' : ''}.${member} = null as any; }` }])]]);
    const out = await classifyRepo(root, scan, { overrides, classIndex });
    const hit = out.filter((r) => r.class === target).some((r) => r.reasons.some((x) => x.rule === 'R2-viewchild-write' && x.detail.startsWith(`${comp.class} writes`)));
    record('M8', comp, hit ? 'pass' : 'fail', hit ? `${field}.${member} -> ${target}` : `no R2-viewchild-write on ${target} via ${field}.${member}`);
    budget.M8--;
  }
}

async function run() {
  const scanDir = args.scan || (await latestDir('data/scan'));
  const date = new Date().toISOString().slice(0, 10);
  const OUT = path.resolve('data/flip', date);
  await fs.mkdir(OUT, { recursive: true });
  let sample = JSON.parse(await fs.readFile(path.join('data/sample', path.basename(scanDir), 'sample.json'), 'utf8'));
  if (args.only) sample = sample.filter((r) => r.full_name === args.only);
  const results = [];
  const counts = {};
  const repoCtxs = [];
  for (const r of sample) {
    const t0 = Date.now();
    try {
      const ctx = await runRepo(r.full_name, scanDir, results, counts);
      if (ctx) repoCtxs.push({ fullName: r.full_name, ctx });
    } catch (e) { log(`ERR ${r.full_name}: ${e.stack || e}`); continue; }
    log(`${r.full_name}: ${Object.entries(counts).map(([k, v]) => `${k} ${v.pass}/${v.pass + v.fail}`).join(' ')} (${Date.now() - t0}ms)`);
  }
  // pair operations on a random sample across repos
  const allPairs = { M6: [], M8: [] };
  for (const { fullName, ctx } of repoCtxs) for (const op of ['M6', 'M8']) for (const c of ctx.pairCandidates[op]) allPairs[op].push({ fullName, ctx, c });
  for (const op of ['M6', 'M8']) {
    const picked = sampleOf(allPairs[op], PAIR_SAMPLE);
    log(`${op}: ${allPairs[op].length} candidates, running ${picked.length}`);
    for (const p of picked) {
      const single = { ...p.ctx, pairCandidates: { M6: op === 'M6' ? [p.c] : [], M8: op === 'M8' ? [p.c] : [] } };
      try { await runPairs(single, p.fullName, results, counts, { M6: 1, M8: 1 }); } catch (e) { log(`ERR pair ${p.fullName} ${p.c.comp.class}: ${e.message}`); }
    }
  }
  await fs.writeFile(path.join(OUT, 'results.jsonl'), results.map((r) => JSON.stringify(r)).join('\n') + '\n');
  const L = [`# Flip checks (${date})`, '', `Scan: ${scanDir}. Each row: an in-memory edit with a known expected effect on the verdict. Fail = the parser did not see the edit's effect on a real code shape.`, '', '| Op | Attempted | Pass | Fail | Skipped |', '|---|---|---|---|---|'];
  for (const [op, c] of Object.entries(counts).sort()) L.push(`| ${op} | ${c.pass + c.fail} | ${c.pass} | ${c.fail} | ${c.skip} |`);
  L.push('', '## Failures (up to 40 per op)', '');
  for (const op of Object.keys(counts).sort()) {
    const fails = results.filter((r) => r.op === op && r.status === 'fail');
    if (!fails.length) continue;
    L.push(`### ${op} (${fails.length})`, '');
    for (const f of fails.slice(0, 40)) L.push(`- ${f.repo} ${f.file}:${f.line} ${f.class}: ${f.detail}`);
    L.push('');
  }
  L.push('## Skips by reason', '');
  const skipReasons = {};
  for (const r of results.filter((r) => r.status === 'skip')) { const k = `${r.op}: ${r.detail.replace(/\d+/g, 'N').replace(/<.*?>/g, '<sel>').replace(/child \S+/, 'child X')}`; skipReasons[k] = (skipReasons[k] || 0) + 1; }
  for (const [k, v] of Object.entries(skipReasons).sort((a, b) => b[1] - a[1])) L.push(`- ${k}: ${v}`);
  await fs.writeFile(path.join(OUT, 'summary.md'), L.join('\n') + '\n');
  log(`done → ${OUT}`);
  process.stderr.write(L.slice(0, 20).join('\n') + '\n');
}

run().catch((e) => { log(`fatal: ${e.stack || e}`); process.exit(1); });
