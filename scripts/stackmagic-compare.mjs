#!/usr/bin/env node
// Step 10: run stackmagic/angular-onpush-analyzer (tools/angular-onpush-analyzer, MIT) over the sample's workspaces and
// compare its warnings with this tool's verdicts, on all common components and on the adjudicated reading sample.
//   node scripts/stackmagic-compare.mjs [--run] [--analysis=data/analysis/2026-11-16] [--pack=data/validation/sample-2026-11-18]
import fs from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';

const args = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k, v ?? true]; }));
const log = (m) => process.stderr.write(`[${new Date().toISOString().slice(11, 19)}] ${m}\n`);
const ANALYZER = path.resolve('tools/angular-onpush-analyzer/dist/main.js');
const OUT = path.resolve('data/stackmagic');
const analysisDir = args.analysis || path.join('data/analysis', (await fs.readdir('data/analysis')).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort().at(-1));
const roots = JSON.parse(await fs.readFile('data/stackmagic-roots.json', 'utf8'));

function run(cmd, cmdArgs, timeoutMs = 10 * 60_000) {
  return new Promise((resolve) => {
    const child = spawn(cmd, cmdArgs, { stdio: ['ignore', 'pipe', 'pipe'] });
    let out = ''; let err = '';
    child.stdout.on('data', (d) => (out += d)); child.stderr.on('data', (d) => (err += d));
    const timer = setTimeout(() => child.kill('SIGKILL'), timeoutMs);
    child.on('close', (code) => { clearTimeout(timer); resolve({ code, out, err }); });
    child.on('error', (e) => { clearTimeout(timer); resolve({ code: -1, out, err: String(e) }); });
  });
}

const slug = (repo, root) => `${repo.replace('/', '__')}__${root === '.' ? 'root' : root.replace(/[\/\\]/g, '_')}`;
if (args.run) {
  await fs.mkdir(OUT, { recursive: true });
  const status = [];
  for (const r of roots) {
    for (const root of r.roots) {
      const dir = path.join(OUT, slug(r.repo, root));
      const ws = path.resolve('data/clones', r.repo.replace('/', '__'), root);
      try { await fs.access(path.join(dir, 'report.json')); status.push({ repo: r.repo, root, ok: true, resumed: true }); continue; } catch {}
      const t0 = Date.now();
      const res = await run('node', [ANALYZER, ws, '--out', dir]);
      const ok = res.code === 0;
      status.push({ repo: r.repo, root, ok, seconds: Math.round((Date.now() - t0) / 1000), error: ok ? null : (res.err || res.out).replaceAll(process.cwd() + path.sep, '').trim().slice(-300) });
      log(`${ok ? 'ok ' : 'ERR'} ${r.repo} [${root}] ${Math.round((Date.now() - t0) / 1000)}s${ok ? '' : ' ' + (res.err || res.out).trim().slice(-160).replace(/\n/g, ' ')}`);
    }
  }
  await fs.writeFile(path.join(OUT, 'status.json'), JSON.stringify(status, null, 1));
  log(`runs: ${status.filter((s) => s.ok).length} ok, ${status.filter((s) => !s.ok).length} failed`);
}

// ---- compare
const theirs = new Map(); // repo -> Map<file#class, {cd, warnings}>
for (const r of roots) for (const root of r.roots) {
  let rep; try { rep = JSON.parse(await fs.readFile(path.join(OUT, slug(r.repo, root), 'report.json'), 'utf8')); } catch { continue; }
  const m = theirs.get(r.repo) || new Map();
  for (const c of rep.components) {
    const file = root === '.' ? c.file : path.posix.join(root, c.file);
    const kinds = new Set((c.warnings || []).map((w) => w.kind));
    m.set(`${file}#${c.name}`, { cd: c.changeDetection, kinds, label: kinds.has('async-assignment') || kinds.has('input-mutation') ? 'blocked' : kinds.has('service-state-in-template') ? 'probable' : 'clean' });
  }
  theirs.set(r.repo, m);
}
const ours = new Map();
for (const f of await fs.readdir(path.join(analysisDir, 'repos'))) {
  const d = JSON.parse(await fs.readFile(path.join(analysisDir, 'repos', f), 'utf8'));
  ours.set(d.full_name, d);
}
const pairs = [];
for (const [repo, m] of theirs) {
  const d = ours.get(repo); if (!d) continue;
  for (const c of d.results) {
    const t = m.get(`${c.file}#${c.class}`);
    if (!t) continue;
    pairs.push({ repo, file: c.file, class: c.class, ours: c.own_verdict === 'onpush' ? 'onpush' : c.own_verdict, ours_rules: [...new Set(c.reasons.map((x) => x.rule))], theirs: t.label, their_kinds: [...t.kinds], their_cd: t.cd, main: d.main, indep: !d.eager_only && d.angular_major >= 22 });
  }
}
const L = [`# Comparison with stackmagic/angular-onpush-analyzer (${new Date().toISOString().slice(0, 10)})`, '', `Analyzer commit c74c9a0 (MIT), run on ${theirs.size} sample workspaces (angular.json + a simple @angular/core version are required; Nx-only repos are skipped). Common components: ${pairs.length} (${pairs.filter((p) => p.ours !== 'onpush').length} not already OnPush). Their labels: blocked = an async-assignment or input-mutation warning; probable = only service-state-in-template; clean = no warning. Their async-assignment warning is suppressed for the whole component when markForCheck/detectChanges appears anywhere in the class.`, ''];
const cl = pairs.filter((p) => p.ours !== 'onpush');
const cross = {};
for (const p of cl) { (cross[p.ours] ??= {})[p.theirs] = ((cross[p.ours] ??= {})[p.theirs] || 0) + 1; }
L.push('## Verdict cross-table (components not already OnPush)', '', '| ours \\ theirs | blocked | probable | clean |', '|---|---|---|---|');
for (const v of ['ready', 'probable', 'blocked', 'unknown']) if (cross[v]) L.push(`| ${v} | ${cross[v].blocked || 0} | ${cross[v].probable || 0} | ${cross[v].clean || 0} |`);
const agreeB = cl.filter((p) => (p.ours === 'blocked') === (p.theirs === 'blocked')).length;
L.push('', `Blocked-vs-not agreement between the two tools: ${agreeB}/${cl.length} (${(100 * agreeB / cl.length).toFixed(1)}%).`, '');
// rule-level
const r1 = cl.filter((p) => p.ours_rules.includes('R1-async-write')); const aa = cl.filter((p) => p.their_kinds.includes('async-assignment'));
L.push('## Rule level', '', `Our R1 (async write of a rendered field): ${r1.length} components; their async-assignment: ${aa.length}; both: ${cl.filter((p) => p.ours_rules.includes('R1-async-write') && p.their_kinds.includes('async-assignment')).length}.`, `Our R2 (parent mutates a bound object the child shows): ${cl.filter((p) => p.ours_rules.includes('R2-input-mutated-by-parent')).length}; their input-mutation: ${cl.filter((p) => p.their_kinds.includes('input-mutation')).length}.`, `Our R4 (service state): ${cl.filter((p) => p.ours_rules.some((r) => r.startsWith('R4'))).length}; their service-state-in-template: ${cl.filter((p) => p.their_kinds.includes('service-state-in-template')).length}.`, '');
// against the adjudicated sample
const pack = args.pack || 'data/validation/sample-2026-11-18';
let key = null; let adj = {};
try { key = JSON.parse(await fs.readFile(path.join(pack, 'key.json'), 'utf8')); const csv = await fs.readFile(path.join(pack, 'adjudication', 'results.csv'), 'utf8'); for (const line of csv.split('\n').slice(1)) { const cells = line.split(','); if (cells.length > 6) adj[cells[0]] = cells[cells.length - 4]; } } catch {}
if (key) {
  // final label: undisputed = tool's own verdict; disputed = adjudicated label (from results.csv's `adjudicated` column)
  const csv = await fs.readFile(path.join(pack, 'adjudication', 'results.csv'), 'utf8');
  const header = csv.split('\n')[0].split(',');
  const ai = header.indexOf('adjudicated');
  adj = {};
  for (const line of csv.split('\n').slice(1)) { if (!line) continue; const cells = line.split(','); adj[cells[0]] = cells[ai]; }
  const rows = [];
  for (const [id, k] of Object.entries(key)) {
    const final = adj[id] || (k.tool.own_verdict === 'onpush' ? 'ready' : k.tool.own_verdict);
    const t = theirs.get(k.repo)?.get(`${k.file}#${k.class}`);
    if (!t || final === 'split') continue;
    rows.push({ id, final, ours: k.tool.own_verdict, theirs: t.label });
  }
  const prec = (lab, pick) => { const sel = rows.filter(pick); const ok = sel.filter((r) => r.final === lab).length; return `${ok}/${sel.length} (${sel.length ? (100 * ok / sel.length).toFixed(1) : '-'}%)`; };
  const rec = (lab, pick) => { const sel = rows.filter((r) => r.final === lab); const ok = sel.filter(pick).length; return `${ok}/${sel.length} (${sel.length ? (100 * ok / sel.length).toFixed(1) : '-'}%)`; };
  L.push('## Against the adjudicated reading sample', '', `${rows.length} sampled components the analyzer also saw (split adjudications excluded). Reference = the final label (both readers agreed with our tool, or the adjudicators' label).`, '', '| tool | precision of "blocked" | recall of "blocked" | precision of "not blocked" |', '|---|---|---|---|');
  L.push(`| onpush-census (ours) | ${prec('blocked', (r) => r.ours === 'blocked')} | ${rec('blocked', (r) => r.ours === 'blocked')} | ${(() => { const sel = rows.filter((r) => r.ours !== 'blocked'); const ok = sel.filter((r) => r.final !== 'blocked').length; return `${ok}/${sel.length} (${(100 * ok / sel.length).toFixed(1)}%)`; })()} |`);
  L.push(`| angular-onpush-analyzer | ${prec('blocked', (r) => r.theirs === 'blocked')} | ${rec('blocked', (r) => r.theirs === 'blocked')} | ${(() => { const sel = rows.filter((r) => r.theirs !== 'blocked'); const ok = sel.filter((r) => r.final !== 'blocked').length; return `${ok}/${sel.length} (${(100 * ok / sel.length).toFixed(1)}%)`; })()} |`);
  L.push('');
  await fs.writeFile(path.join(OUT, 'sample-comparison.csv'), ['id,final,ours,theirs', ...rows.map((r) => [r.id, r.final, r.ours, r.theirs].join(','))].join('\n') + '\n');
}
await fs.writeFile(path.join(OUT, 'comparison.csv'), ['repo,file,class,ours,ours_rules,theirs,their_kinds,their_cd,main,indep', ...pairs.map((p) => [p.repo, p.file, p.class, p.ours, p.ours_rules.join('|'), p.theirs, p.their_kinds.join('|'), p.their_cd, p.main, p.indep].join(','))].join('\n') + '\n');
await fs.writeFile(path.join(OUT, 'summary.md'), L.join('\n') + '\n');
process.stdout.write(L.join('\n') + '\n');
