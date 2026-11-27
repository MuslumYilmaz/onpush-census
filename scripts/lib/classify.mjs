// Readiness classification for one repository: joins the component inventory with
// the template analysis and the class analysis, resolves children by selector with
// Angular's SelectorMatcher, applies the six rules and propagates child readiness
// from leaves to roots. Every verdict carries evidence (file, line, snippet, rule).
import fs from 'node:fs/promises';
import path from 'node:path';
import ts from 'typescript';
import * as ng from '@angular/compiler';
import { analyzeTemplate } from './template.mjs';
import { analyzeClass, findClass, parseSource } from './classinfo.mjs';
import { makeSkip } from './inventory.mjs';

export const ASYNC_KINDS = new Set(['subscribe', 'timer', 'promise', 'listener', 'effect', 'rxjs-operator', 'observable-ctor', 'observer', 'stored-callback', 'unknown-callback', 'after-await', 'cva-callback', 'after-view-hook']);
// A table data source handed to a CDK/Material table: the table subscribes to it and marks itself for check, so writes to
// its `data`/`filter`/`sort` do not need this component's view to be refreshed.
const DATASOURCE_RE = /DataSource\b/;
const DATASOURCE_MEMBERS = new Set(['data', 'filter', 'sort', 'paginator', 'filterPredicate', 'sortingDataAccessor', 'sortData']);
const isDataSource = (f) => !!f && (DATASOURCE_RE.test(f.type || '') || DATASOURCE_RE.test(f.newOf || ''));
// Reactive forms. Since Angular 19 a control's status, pristine, touched and submitted state are signals that the forms directives
// and any template reading them consume, so a mutation that changes only those is rendered; a value read is not a signal.
const isFormField = (f) => !!f && (/\b(Form(Group|Control|Array|Record)|UntypedForm)/.test(f.type || '') || /Form(Group|Control|Array|Record)/.test(f.newOf || '') || /(^|\.)(group|control|array|record)$/.test(f.init || ''));
const FORM_MUTATOR_OP = /^\.(patchValue|setValue|reset|enable|disable|markAs\w+|markAllAsTouched|updateValueAndValidity|setErrors|addControl|removeControl|setControl|insert|removeAt|addValidators|setValidators|removeValidators|clearValidators|addAsyncValidators|setAsyncValidators)\(\)$/;
const FORM_STATUS_MEMBERS = new Set(['valid', 'invalid', 'status', 'pristine', 'dirty', 'touched', 'untouched', 'errors', 'pending', 'enabled', 'disabled', 'submitted']);
const FORM_STATUS_CALLS = new Set(['hasError', 'getError']);
function formReadsAreStatusOnly(tpl, flat, field) {
  const recs = tpl.reads.filter((r) => r.name === field);
  if (!recs.length) return false;
  const members = new Set(recs.flatMap((r) => r.members)); const calls = new Set(recs.flatMap((r) => r.memberCalls));
  if (!members.size && !calls.size) return false;
  if (![...members].every((m) => FORM_STATUS_MEMBERS.has(m)) || ![...calls].every((c) => FORM_STATUS_CALLS.has(c))) return false;
  // a getter or method the template evaluates may read the form's value: stay conservative
  const evaluated = tpl.reads.filter((r) => flat.methods[r.name] && (r.called || flat.methods[r.name].kind === 'getter')).map((r) => r.name);
  const seen = new Set();
  const touches = (name) => { if (seen.has(name)) return false; seen.add(name); const m = flat.methods[name]; if (!m) return false; if (m.reads.includes(field) || (m.memberReads && Object.hasOwn(m.memberReads, field))) return true; return m.calls.some(touches); };
  return !evaluated.some(touches);
}
// The status getters are untracked reads (`untracked(this.statusReactive)`); the subscribers of the status signal are the
// form directives' host bindings (NgControlStatus/NgControlStatusGroup), so a status change refreshes a view only when that
// view holds a form directive bound to the form or one of its controls.
const FORM_DIRECTIVE_INPUTS = new Set(['formGroup', 'formControl', 'ngModel']);
const FORM_DIRECTIVE_ATTRS = new Set(['formControlName', 'formGroupName', 'formArrayName', 'ngModelGroup']);
function formDirectiveInView(tpl, field) {
  return (tpl.elements || []).some((el) => el.inputs.some((i) => FORM_DIRECTIVE_INPUTS.has(i.name) && i.root === field) || Object.keys(el.attrs).some((a) => FORM_DIRECTIVE_ATTRS.has(a)));
}
const SAFE_KINDS = new Set(['signal', 'input', 'query', 'output', 'constant']);
const LIB_ONPUSH_RE = /^(mat-|cdk-|nz-|tui-|ion-)/;

function decoratorObject(classNode) {
  const decorators = ts.canHaveDecorators(classNode) ? ts.getDecorators(classNode) || [] : [];
  for (const d of decorators) {
    const e = d.expression;
    if (!ts.isCallExpression(e)) continue;
    const name = ts.isIdentifier(e.expression) ? e.expression.text : ts.isPropertyAccessExpression(e.expression) ? e.expression.name.text : '';
    if (name === 'Component' || name === 'Cmp') { const a = e.arguments[0]; if (a && ts.isObjectLiteralExpression(a)) return a; }
  }
  return null;
}

function inlineTemplate(classNode) {
  const obj = decoratorObject(classNode);
  if (!obj) return null;
  for (const p of obj.properties) {
    if (!ts.isPropertyAssignment(p)) continue;
    const key = ts.isIdentifier(p.name) || ts.isStringLiteral(p.name) ? p.name.text : null;
    if (key !== 'template') continue;
    const init = p.initializer;
    if (ts.isStringLiteral(init) || ts.isNoSubstitutionTemplateLiteral(init)) return { text: init.text };
    return { text: null, dynamic: true };
  }
  return null;
}

// For a non-relative import specifier (path alias, barrel): the candidate file sharing the most path segments with it; a
// single candidate wins by uniqueness; several equally good candidates stay unresolved.
function bestBySegments(candidates, specifier) {
  if (!candidates.length) return null;
  if (candidates.length === 1) return candidates[0];
  const segs = specifier.split('/').filter((s) => s && !s.startsWith('@') && s !== 'src' && s !== 'lib' && s !== 'app');
  const scored = candidates.map((f) => [f, segs.filter((s) => f.split('/').includes(s)).length]);
  const best = Math.max(...scored.map((x) => x[1]));
  const top = scored.filter((x) => x[1] === best).map((x) => x[0]);
  return top.length === 1 ? top[0] : null;
}

export class RepoClassifier {
  constructor(root, scanRecord, { overrides = null, classIndex = null, classifyOnPush = false, exclude = [] } = {}) {
    this.root = root;
    this.skip = makeSkip(root, exclude); // directories left out of the class index, same rule as the inventory walk
    this.scan = scanRecord;
    this.classifyOnPush = classifyOnPush; // natural experiments: judge components that already declare OnPush as if they had not
    this.overrides = overrides; // Map<relative path, text>: in-memory replacements for files (used by the flip tests)
    this.sources = new Map(); // file -> SourceFile
    this.classInfos = new Map(); // file#class -> info
    this.classIndex = classIndex; // className -> [file]; a prebuilt index can be shared between classifiers
  }

  async source(rel) {
    if (this.sources.has(rel)) return this.sources.get(rel);
    let sf = null;
    try { sf = parseSource(rel, this.overrides?.has(rel) ? this.overrides.get(rel) : await fs.readFile(path.join(this.root, rel), 'utf8')); } catch {}
    this.sources.set(rel, sf);
    return sf;
  }

  async buildClassIndex() {
    if (this.classIndex) return this.classIndex;
    const index = new Map();
    const walk = async (dir) => {
      for (const e of await fs.readdir(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (this.skip(p, e.name)) continue;
        if (e.isDirectory()) await walk(p);
        else if (e.name.endsWith('.ts') && !e.name.endsWith('.d.ts')) {
          const text = await fs.readFile(p, 'utf8');
          for (const m of text.matchAll(/\bclass\s+([A-Za-z_$][\w$]*)/g)) { const list = index.get(m[1]) || []; list.push(path.relative(this.root, p).replace(/\\/g, '/')); index.set(m[1], list); }
        }
      }
    };
    await walk(this.root);
    this.classIndex = index;
    return index;
  }

  // The import binding a local identifier comes from: { name: exported name, from: module specifier }.
  async importOf(rel, local) {
    const sf = await this.source(rel);
    if (!sf) return null;
    for (const st of sf.statements) {
      if (!ts.isImportDeclaration(st) || !ts.isStringLiteral(st.moduleSpecifier)) continue;
      const named = st.importClause?.namedBindings;
      if (named && ts.isNamedImports(named)) for (const el of named.elements) if (el.name.text === local) return { name: (el.propertyName || el.name).text, from: st.moduleSpecifier.text };
      if (st.importClause?.name?.text === local) return { name: local, from: st.moduleSpecifier.text };
    }
    return null;
  }

  async classInfo(rel, className, line) {
    const key = `${rel}#${className}#${line || ''}`;
    if (this.classInfos.has(key)) return this.classInfos.get(key);
    const sf = await this.source(rel);
    const node = sf ? findClass(sf, className, line) : null;
    const info = node ? { ...analyzeClass(node, sf), file: rel, node, sf } : null;
    this.classInfos.set(key, info);
    return info;
  }

  // Merges base-class members (fields, methods, writes) into a flattened view.
  async flattened(rel, className, line) {
    const own = await this.classInfo(rel, className, line);
    if (!own) return null;
    const flat = { fields: { ...own.fields }, methods: { ...own.methods }, inputAliases: { ...own.inputAliases }, writes: own.writes.map((w) => ({ ...w, file: rel })), memberWrites: own.memberWrites.map((w) => ({ ...w, file: rel })), memberMethodCalls: own.memberMethodCalls.map((w) => ({ ...w, file: rel })), queryWrites: [], manualCd: own.manualCd.map((m) => ({ ...m, file: rel })), instanceAssignments: own.instanceAssignments, createComponentCalls: own.createComponentCalls, bases: [], baseUnresolved: false };
    let base = own.extends;
    let fromFile = rel;
    const seen = new Set([className]);
    for (let depth = 0; base && depth < 6; depth++) {
      const local = base.replace(/<.*$/, '').split('.').pop();
      if (seen.has(`${fromFile}#${local}`)) break;
      seen.add(`${fromFile}#${local}`);
      const imp = await this.importOf(fromFile, local);
      const name = imp ? imp.name : local;
      const index = await this.buildClassIndex();
      let candidates = (index.get(name) || []);
      let preferred = null;
      if (imp && imp.from.startsWith('.')) {
        const target = path.posix.normalize(path.posix.join(path.posix.dirname(fromFile), imp.from));
        preferred = candidates.find((f) => f === `${target}.ts` || f === `${target}/index.ts` || f === target) || candidates.find((f) => f.startsWith(target));
      }
      if (!preferred && imp) { const tail = imp.from.split('/').filter(Boolean).slice(-2); preferred = candidates.find((f) => tail.every((t) => f.includes(t))) || candidates.find((f) => f.includes(tail.at(-1))); }
      if (!preferred && imp && !imp.from.startsWith('.')) preferred = bestBySegments(candidates, imp.from);
      if (!preferred) preferred = candidates.find((f) => path.dirname(f) === path.dirname(fromFile)) || (imp && !imp.from.startsWith('.') ? null : candidates[0]);
      if (!preferred) { flat.baseUnresolved = name; break; }
      const bi = await this.classInfo(preferred, name, null);
      if (!bi) { flat.baseUnresolved = name; break; }
      flat.bases.push({ name, file: preferred });
      for (const [k, v] of Object.entries(bi.fields)) if (!(k in flat.fields)) flat.fields[k] = v;
      for (const [k, v] of Object.entries(bi.inputAliases || {})) if (!(k in flat.inputAliases)) flat.inputAliases[k] = v;
      for (const [k, v] of Object.entries(bi.methods)) if (!(k in flat.methods)) flat.methods[k] = v;
      flat.writes.push(...bi.writes.map((w) => ({ ...w, file: preferred, inherited: name })));
      flat.memberWrites.push(...bi.memberWrites.map((w) => ({ ...w, file: preferred, inherited: name })));
      flat.memberMethodCalls.push(...bi.memberMethodCalls.map((w) => ({ ...w, file: preferred, inherited: name })));
      flat.manualCd.push(...bi.manualCd.map((m) => ({ ...m, file: preferred, inherited: name })));
      base = bi.extends;
      fromFile = preferred;
    }
    // Writes into a queried child component (this.child.page = 0, this.child().page = 0, this.child.items.push(x)), the query
    // field possibly declared in a base class.
    for (const w of flat.memberWrites) {
      const f = flat.fields[w.field];
      if (!f || !f.queryTarget) continue;
      const segs = w.path.split('.');
      const rest = segs[1] === '()' ? segs.slice(2) : segs.slice(1);
      if (rest.length) flat.queryWrites.push({ ...w, target: f.queryTarget });
    }
    return flat;
  }

  async templateFor(comp, info) {
    if (comp.template === 'url') {
      if (this.overrides?.has(comp.template_file)) return { text: this.overrides.get(comp.template_file) };
      if (comp.template_missing) return { text: null, reason: 'template-absent' };
      try { return { text: await fs.readFile(path.join(this.root, comp.template_file), 'utf8') }; } catch { return { text: null, reason: 'template-unreadable' }; }
    }
    if (comp.template === 'inline') {
      const t = info ? inlineTemplate(info.node) : null;
      return t && t.text !== null ? { text: t.text } : { text: null, reason: 'template-dynamic' };
    }
    if (comp.template === 'dynamic') return { text: null, reason: 'template-dynamic' };
    return { text: '', reason: 'no-template' };
  }

  // The class declaring an injected service, when it lives in the repository: { file, info } or null.
  async serviceInfo(fromFile, typeName) {
    if (!typeName) return null;
    const key = `svc:${fromFile}#${typeName}`;
    if (this.classInfos.has(key)) return this.classInfos.get(key);
    let result = null;
    const imp = await this.importOf(fromFile, typeName);
    const name = imp ? imp.name : typeName;
    const index = await this.buildClassIndex();
    const candidates = index.get(name) || [];
    let preferred = null;
    if (imp && imp.from.startsWith('.')) {
      const target = path.posix.normalize(path.posix.join(path.posix.dirname(fromFile), imp.from));
      preferred = candidates.find((f) => f === `${target}.ts` || f === `${target}/index.ts`) || candidates.find((f) => f.startsWith(target));
    }
    if (!preferred && imp && !imp.from.startsWith('.')) { const tail = imp.from.split('/').filter(Boolean).slice(-2); preferred = candidates.find((f) => tail.every((t) => f.includes(t))) || bestBySegments(candidates, imp.from); }
    if (!preferred && !imp) preferred = candidates.find((f) => path.dirname(f) === path.dirname(fromFile)) || (candidates.length === 1 ? candidates[0] : null);
    if (preferred) { const info = await this.classInfo(preferred, name, null); if (info) result = { file: preferred, info }; }
    this.classInfos.set(key, result);
    return result;
  }

  // What a member called on a service is: 'signal' (tracked by the template), 'pure' (a method that reads no instance
  // state), 'stateful' (a getter, a plain field, or a method reading instance state) or 'unresolved' (class not in the repo).
  serviceMemberKind(svc, member, visited = new Set()) {
    if (!svc) return 'unresolved';
    const info = svc.info;
    const f = info.fields[member];
    const m = info.methods[member];
    const writtenLater = (name) => info.writes.some((w) => w.field === name && w.context.method !== 'constructor');
    if (f) {
      if (f.kind === 'signal') return 'signal';
      if (f.kind === 'constant' || f.kind === 'token') return 'constant';
      if (f.kind === 'injected') return 'pure';
      if (f.kind === 'observable') return 'observable';
      if (f.kind === 'arrow-method') return this.serviceMethodKind(svc, info.methods[member], visited);
      // plain field: constant when nothing in the service writes it after construction and nothing outside can (readonly or
      // private) or it holds a literal; a public object assigned in the constructor may still be mutated from outside
      if (writtenLater(member)) return 'stateful';
      return f.readonly || f.private || f.literal ? 'constant' : 'stateful';
    }
    if (m) return this.serviceMethodKind(svc, m, visited);
    return info.extends ? 'unresolved' : 'stateful';
  }
  // A service method is stateful when it reads a plain/observable field that changes after construction (or calls one that does);
  // reads of signals are tracked by the template, reads of injected services are someone else's state.
  serviceMethodKind(svc, m, visited) {
    if (!m) return 'stateful';
    if (visited.has(m.name)) return 'pure';
    visited.add(m.name);
    for (const r of m.reads) {
      const k = this.serviceMemberKind(svc, r, visited);
      if (k === 'stateful' || k === 'observable' || k === 'unresolved') return 'stateful';
    }
    for (const c of m.calls) { const k = this.serviceMemberKind(svc, c, visited); if (k === 'stateful' || k === 'unresolved') return 'stateful'; }
    return 'pure';
  }

  // Fields read while rendering, expanded through methods and getters.
  renderReads(tpl, flat) {
    const result = { candidates: new Map(), service: new Map(), queryState: new Map(), unknown: new Set(), safe: new Set() };
    const visited = new Set();
    const consider = (name, viaMember, viaCalled) => {
      const f = flat.fields[name];
      const m = flat.methods[name];
      if (f) {
        // a queried child component's members read while rendering: that child's state, which changes on its own schedule
        if ((f.kind === 'query' || f.kind === 'query-decorator') && viaMember?.members?.length && f.queryTarget) { result.queryState.set(name, { members: viaMember.members, target: f.queryTarget }); return; }
        if (SAFE_KINDS.has(f.kind)) { result.safe.add(name); return; }
        if (f.kind === 'observable') { if (viaMember?.asyncPipe) { result.safe.add(name); return; } result.candidates.set(name, f); return; }
        if (f.kind === 'injected') {
          // members read on the service; those consumed through the async pipe (directly or via a getter the pipe wraps) are safe
          const cur = result.service.get(name) || { members: [], calls: [], asyncMembers: [] };
          const members = viaMember?.members || [];
          const merge = (a, b) => [...new Set([...a, ...b])];
          const asyncMembers = Array.isArray(viaMember?.asyncMembers) ? viaMember.asyncMembers : viaMember?.asyncPipe ? members : [];
          result.service.set(name, { members: merge(cur.members, members), calls: merge(cur.calls, viaMember?.memberCalls || []), asyncMembers: merge(cur.asyncMembers, asyncMembers) });
          return;
        }
        // a method referenced as a value (handed to a child, bound as a callback) is not evaluated while rendering
        if (f.kind === 'arrow-method') { if (viaCalled) expand(name, !!viaMember?.asyncPipe); else result.safe.add(name); return; }
        result.candidates.set(name, f);
        return;
      }
      if (m) { if (viaCalled || m.kind === 'getter') expand(name, !!viaMember?.asyncPipe); else result.safe.add(name); return; }
      result.unknown.add(name);
    };
    // Reads made by a method or getter the template evaluates; `asyncPipe` is true when the template wraps its result in the async pipe.
    const expand = (methodName, asyncPipe = false) => {
      const key = `${methodName}${asyncPipe ? '|async' : ''}`;
      if (visited.has(key)) return;
      visited.add(key);
      const m = flat.methods[methodName];
      if (!m) return;
      const own = (o, k) => (o && Object.hasOwn(o, k) ? o[k] : []);
      for (const r of m.reads) consider(r, { members: own(m.memberReads, r), memberCalls: own(m.memberCalls, r), asyncPipe }, false);
      for (const c of m.calls) consider(c, { asyncPipe }, true);
    };
    for (const r of tpl.reads) consider(r.name, r, r.called);
    return result;
  }

  async classify(comp) {
    const out = { class: comp.class, file: comp.file, line: comp.line, selector: comp.selector, strategy: comp.strategy, verdict: null, reasons: [], notes: [], children: { resolved: [], ambiguous: [], library_onpush: 0, library_unknown: 0 }, reads: null, decided_by_unknown_callback: false };
    if (comp.strategy === 'OnPush' && !this.classifyOnPush) { out.verdict = 'onpush'; return out; }
    if (comp.strategy === 'unknown') { out.verdict = 'unknown'; out.reasons.push({ rule: 'metadata', detail: comp.strategy_raw }); return out; }
    const info = await this.classInfo(comp.file, comp.class, comp.line);
    if (!info) { out.verdict = 'unknown'; out.reasons.push({ rule: 'class-not-found', detail: comp.class }); return out; }
    const flat = await this.flattened(comp.file, comp.class, comp.line);
    // A field initialised from a service member (this.state.announcement, inject(State).announcement) takes that member's kind when it is a signal.
    for (const [name, f] of Object.entries(flat.fields)) {
      if (f.kind !== 'plain' || !f.aliasOf || f.aliasOf.path.length !== 1) continue;
      const typeName = f.aliasOf.injectedType || flat.fields[f.aliasOf.field]?.injectedType;
      if (!typeName) continue;
      const svc = await this.serviceInfo(comp.file, typeName);
      if (svc && this.serviceMemberKind(svc, f.aliasOf.path[0]) === 'signal') flat.fields[name] = { ...f, kind: 'signal', aliasedSignal: true };
    }
    const t = await this.templateFor(comp, info);
    if (t.text === null) { out.verdict = 'unknown'; out.reasons.push({ rule: t.reason, detail: comp.template_file || null }); out.flat = flat; return out; }
    const tpl = analyzeTemplate(t.text, comp.template_file || `${comp.file}#inline`);
    out.tpl = tpl;
    out.flat = flat;
    if (tpl.errors.length) { out.verdict = 'unknown'; out.reasons.push({ rule: 'template-parse-error', detail: tpl.errors[0] }); return out; }
    const reads = this.renderReads(tpl, flat);
    out.reads = { candidates: [...reads.candidates.keys()], service: [...reads.service.keys()], unknown: [...reads.unknown], safe: [...reads.safe], query_state: [...reads.queryState.keys()] };
    out.injected_types = Object.fromEntries([...reads.service.keys()].map((n) => [n, flat.fields[n]?.injectedType || null]).filter(([, t]) => t));
    // Rule 6: manual change detection and templates moved to other views
    // detach()/reattach() take the view out of the normal traversal; a component that then drives its own detectChanges()
    // behaves the same under OnPush, so that is a review item (probable). ApplicationRef.tick() from component code does not
    // mark an OnPush view, so a component relying on it to repaint an asynchronous write is blocked.
    for (const m of flat.manualCd) out.reasons.push({ rule: m.kind === 'detectChanges' ? 'R6-detect-changes' : (m.kind === 'detach' || m.kind === 'reattach') ? 'R6-detached-view' : 'R6-manual-cd', detail: m.kind, file: m.file, line: m.line, snippet: m.snippet, inherited: m.inherited || null });
    // Rule 1: template-read fields written in asynchronous contexts without markForCheck
    const asyncPipedFields = new Set(tpl.reads.filter((r) => r.asyncPipe).map((r) => r.name));
    // An observable consumed through the async pipe is safe for emissions, but reassigning the field itself after the first
    // check hands the pipe nothing: the new stream is only picked up by the next check.
    const r1Fields = new Map([...reads.candidates].map(([k, v]) => [k, { f: v, assignOnly: false }]));
    for (const name of reads.safe) { const f = flat.fields[name]; if (f && f.kind === 'observable' && asyncPipedFields.has(name)) r1Fields.set(name, { f, assignOnly: true }); }
    for (const [field, { assignOnly }] of r1Fields) {
      for (const w of flat.writes) {
        if (w.field !== field) continue;
        if (assignOnly && w.access !== 'assign') continue;
        const viaForm = w.context.kind === 'form-stream' || /^form-stream/.test(w.context.asyncVia || '');
        if (viaForm) { if (!w.neutralized) out.reasons.push({ rule: 'R4-form-stream', detail: `${field} written in a valueChanges/statusChanges subscription${w.context.asyncVia ? ' (through a method)' : ''}`, file: w.file, line: w.line, snippet: w.snippet, inherited: w.inherited || null }); continue; }
        const async = ASYNC_KINDS.has(w.context.kind) || !!w.context.asyncVia;
        if (!async || w.neutralized) continue;
        if (w.afterFreshAssign) { out.notes.push({ note: 'mutation-after-reassignment', detail: `${w.path} (${w.context.kind}); the same function just assigned ${field}`, line: w.line }); continue; }
        // An in-place change (push, patchValue, nested assignment) stays invisible to a template that only binds the reference:
        // the DOM behind [formGroup] is updated by the forms API, the CDK table subscribes to its data source itself, and a
        // child receiving the same reference is rule 2's concern.
        if (w.access === 'mutate' && !readsInside({ tpl, flat, reads: out.reads }, field)) { out.notes.push({ note: isDataSource(flat.fields[field]) ? 'datasource-write' : 'mutation-not-rendered-inside', detail: `${w.path} (${w.context.kind}); the template only binds ${field}`, line: w.line }); continue; }
        if (w.access === 'mutate' && FORM_MUTATOR_OP.test(w.op || '') && isFormField(flat.fields[field]) && (comp.angular_major ?? 22) >= 19 && formReadsAreStatusOnly(tpl, flat, field) && formDirectiveInView(tpl, field)) { out.notes.push({ note: 'form-status-signal', detail: `${w.path} (${w.context.kind}); the template reads only the form's status, a signal since Angular 19, next to a form directive that subscribes to it`, line: w.line }); continue; }
        const piped = w.context.pipeField && (asyncPipedFields.has(w.context.pipeField) || (w.context.pipeField.startsWith('next:') && asyncPipedFields.has(w.context.pipeField.slice(5))));
        if (piped) { out.notes.push({ note: 'write-inside-async-piped-stream', detail: `${w.path} in ${w.context.pipeField}`, line: w.line }); continue; }
        if (w.context.subjectNexts && w.context.subjectNexts.some((x) => asyncPipedFields.has(x))) { out.notes.push({ note: 'write-inside-async-piped-stream', detail: `${w.path} before ${w.context.subjectNexts.join(', ')}.next()`, line: w.line }); continue; }
        if (w.context.signalWrites && w.context.signalWrites.some((s) => reads.safe.has(s))) { out.notes.push({ note: 'signal-written-in-same-callback', detail: `${w.path} with ${w.context.signalWrites.join(', ')}`, line: w.line }); continue; }
        // An effect whose every dependency is an input signal or a signal this template reads runs during this view's own refresh
        // (the dependency change marks the view) and before the template executes, so the plain write is rendered.
        const viaEffect = w.context.kind === 'effect' || /^effect/.test(w.context.asyncVia || '');
        if (viaEffect && w.context.effectDeps && w.context.effectDeps.length && !w.context.effectExternal && w.context.effectDeps.every((d) => flat.fields[d] && (flat.fields[d].kind === 'input' || (flat.fields[d].kind === 'signal' && reads.safe.has(d))))) { out.notes.push({ note: 'effect-driven-by-rendered-signals', detail: `${w.path}; the effect depends only on ${w.context.effectDeps.join(', ')}`, line: w.line }); continue; }
        const kind = w.context.asyncVia ? `${w.context.kind} via ${w.context.asyncVia}` : w.context.kind;
        if (w.context.kind === 'unknown-callback' || /unknown-callback/.test(w.context.asyncVia || '')) out.decided_by_unknown_callback = true;
        out.reasons.push({ rule: 'R1-async-write', detail: `${field} written in ${kind}${w.context.callee ? ` (${w.context.callee})` : ''}`, file: w.file, line: w.line, snippet: w.snippet, inherited: w.inherited || null });
      }
    }
    // Rule 4: service state read from the template. Plain members count; called members count when the service class is in
    // the repository and the member is a getter, a field or a method reading instance state; signal calls and pure methods
    // never count; calls on services from libraries are trusted and noted.
    for (const [svc, m] of reads.service) {
      const svcInfo = await this.serviceInfo(comp.file, flat.fields[svc]?.injectedType);
      const stateful = [];
      const externalCalls = [];
      for (const x of m.members) {
        if (m.asyncMembers.includes(x)) continue;
        const called = m.calls.includes(x);
        const k = this.serviceMemberKind(svcInfo, x);
        if (k === 'signal' || k === 'constant' || k === 'pure') continue;
        if (k === 'unresolved') { if (called) externalCalls.push(`${x}()`); else stateful.push(x); continue; } // a library service: calls are trusted, state reads count
        stateful.push(called ? `${x}()` : x);
      }
      if (stateful.length) out.reasons.push({ rule: 'R4-service-state', detail: `${svc}.${stateful.join(', ')}` });
      if (externalCalls.length) out.notes.push({ note: 'service-call-external', detail: `${svc}.${externalCalls.join(', ')}` });
    }
    // Rule 4, query form: the template shows a child component's state read through a view query
    for (const [q, qs] of reads.queryState) out.reasons.push({ rule: 'R4-query-state', detail: `${q}.${qs.members.join(', ')} (${qs.target})` });
    if (reads.unknown.size && flat.baseUnresolved) out.reasons.push({ rule: 'unknown-member', detail: `${[...reads.unknown].slice(0, 5).join(', ')} (base ${flat.baseUnresolved} not found)` });
    else if (reads.unknown.size) out.notes.push({ note: 'unknown-member', detail: [...reads.unknown].slice(0, 5).join(', ') });
    return out;
  }
}


// A parent-side mutation reaches the child only when it changes the inside of the bound value:
// a deeper path under the bound path, or a mutating call (push, splice, set...) on the bound path itself.
// Reassigning the bound path (`this.user.name = x` bound as [name]="user.name") hands the child a new value.
export function mutationAffectsBinding(boundPath, write) {
  const w = write.path.split('.').filter((s) => s !== '()');
  if (w.length < boundPath.length) return false;
  // a bound element ([]) matches any member; a write through an unknown member ([]) does not match a named bound member
  for (let i = 0; i < boundPath.length; i++) if (boundPath[i] !== w[i] && boundPath[i] !== '[]') return false;
  if (w.length > boundPath.length) return true;
  return !/^(=|\+=|-=|\*=|\/=|\?\?=|\|\|=|&&=|\+\+)$/.test(write.op);
}

const out_reasons = (res) => res.reasons;

// Does this component's template look inside `field` (member access, index, iteration, pipe, argument), directly or
// through a getter or method it evaluates?
function readsInside(res, field) {
  if (!res.tpl) return true; // no template analysis: stay conservative
  if (res.tpl.reads.some((r) => r.name === field && r.deep)) return true;
  const flat = res.flat;
  if (!flat) return false;
  const evaluated = res.tpl.reads.filter((r) => flat.methods[r.name] && (r.called || flat.methods[r.name].kind === 'getter')).map((r) => r.name);
  const seen = new Set();
  const visit = (name) => {
    if (seen.has(name)) return false;
    seen.add(name);
    const m = flat.methods[name];
    if (!m) return false;
    if (m.reads.includes(field) || (m.memberReads && Object.hasOwn(m.memberReads, field))) return true;
    return m.calls.some(visit);
  };
  return evaluated.some(visit);
}

// Does the child's template show `member` of input `field`, or look at the input as a whole (iteration, index, pipe, argument)?
function readsMemberOf(res, field, member) {
  if (!res.tpl) return true;
  if (!member || member === '[]') return readsInside(res, field);
  const recs = res.tpl.reads.filter((r) => r.name === field);
  if (recs.some((r) => r.members.includes(member))) return true;
  if (recs.some((r) => r.deep && !r.members.length)) return true;
  const flat = res.flat;
  if (!flat) return false;
  const evaluated = res.tpl.reads.filter((r) => flat.methods[r.name] && (r.called || flat.methods[r.name].kind === 'getter')).map((r) => r.name);
  const seen = new Set();
  const visit = (name) => {
    if (seen.has(name)) return false;
    seen.add(name);
    const m = flat.methods[name];
    if (!m) return false;
    const mr = m.memberReads && Object.hasOwn(m.memberReads, field) ? m.memberReads[field] : null;
    if (mr ? mr.includes(member) : m.reads.includes(field)) return true;
    return m.calls.some(visit);
  };
  return evaluated.some(visit);
}

// A rendered field that `method` of this component (or a method it calls) writes synchronously; 'marked' when the chain
// marks the view itself; null when nothing rendered is written.
function methodWritesRendered(res, method) {
  if (!res.flat || !res.tpl) return null;
  const seen = new Set();
  const visit = (name) => {
    if (seen.has(name)) return null;
    seen.add(name);
    const m = res.flat.methods[name];
    if (!m) return null;
    if (m.hasCdCall) return 'marked';
    for (const w of res.flat.writes) if (w.context.method === name && w.context.kind === 'method' && (rendersMember(res, w.field) || (res.reads && res.reads.candidates.includes(w.field)))) return w.field;
    for (const c of m.calls) { const r = visit(c); if (r) return r; }
    return null;
  };
  return visit(method);
}

// Does this component's template show `member` (read directly, through a getter/method, or through a setter that writes a rendered field)?
function rendersMember(res, member) {
  if (!res.tpl || !res.flat) return true;
  if (!member) return false;
  const names = new Set(res.tpl.reads.map((r) => r.name));
  if (names.has(member) || readsInside(res, member)) return true;
  const setter = res.flat.methods[`set ${member}`];
  if (setter) { const written = res.flat.writes.filter((w) => w.context.method === `set ${member}`).map((w) => w.field); return written.some((f) => names.has(f) || readsInside(res, f) || (res.reads && res.reads.candidates.includes(f))); }
  return false;
}

function elementSelector(el) {
  const s = new ng.CssSelector();
  if (el.tag) s.setElement(el.tag);
  for (const [name, value] of Object.entries(el.attrs)) {
    if (name === 'class') for (const c of String(value || '').split(/\s+/).filter(Boolean)) s.addClassName(c);
    else s.addAttribute(name, value);
  }
  for (const i of el.inputs) s.addAttribute(i.name, '');
  for (const o of el.outputs) s.addAttribute(o, '');
  return s;
}

export async function classifyRepo(root, scanRecord, opts = {}) {
  const rc = new RepoClassifier(root, scanRecord, opts);
  const comps = opts.includeTests ? scanRecord.components.slice() : scanRecord.components.filter((c) => !c.is_test);
  const byId = new Map();
  comps.forEach((c, i) => { c.id = i; byId.set(i, c); });
  const byClassName = new Map();
  for (const c of comps) { const l = byClassName.get(c.class) || []; l.push(c.id); byClassName.set(c.class, l); }
  const matcher = new ng.SelectorMatcher();
  for (const c of comps) {
    if (!c.selector || c.selector === 'dynamic') continue;
    try { matcher.addSelectables(ng.CssSelector.parse(c.selector), c.id); } catch { /* invalid selector */ }
  }
  const results = new Map();
  for (const c of comps) results.set(c.id, await rc.classify(c));
  // children + parent-side rules (R2, R5)
  const parentMutations = new Map(); // child id -> evidence list
  const instanceBlocked = new Map();
  for (const c of comps) {
    const res = results.get(c.id);
    const scope = Array.isArray(c.imports_names) && !c.imports_names.some((n) => n === '...' || n === '?') ? new Set(c.imports_names.flatMap((n) => byClassName.get(n) || [])) : null;
    const scopeComplete = scope && c.imports_names.every((n) => byClassName.has(n));
    if (res.tpl) {
      for (const el of res.tpl.elements) {
        let candidates = [];
        if (el.componentName && byClassName.has(el.componentName)) candidates = byClassName.get(el.componentName).slice();
        else if (el.tag || Object.keys(el.attrs).length || el.inputs.length) {
          const matched = new Set();
          try { matcher.match(elementSelector(el), (_sel, id) => matched.add(id)); } catch {}
          candidates = [...matched];
        }
        candidates = candidates.filter((id) => id !== c.id);
        if (scope && candidates.length) { const inScope = candidates.filter((id) => scope.has(id)); if (inScope.length) candidates = inScope; else if (scopeComplete) candidates = []; }
        const refInputs = el.inputs.filter((i) => i.templateRef && !/^(ngIfElse|ngIfThen|ngTemplateOutlet|ngComponentOutlet|ngSwitchCase|cdkPortalOutlet)$/.test(i.name));
        if (refInputs.length && !el.structural && (candidates.length === 1 || (el.tag && el.tag.includes('-')))) {
          for (const i of refInputs) out_reasons(res).push({ rule: 'R6-template-moved', detail: `#${i.root} -> <${el.tag} [${i.name}]>` });
        }
        if (candidates.length === 1) {
          const childId = candidates[0];
          if (!res.children.resolved.includes(childId)) res.children.resolved.push(childId);
          // Rule 2: parent mutates an object or array it binds to a child input, and the child's template looks inside that input
          if (res.flat) for (const i of el.inputs) {
            if (!i.root || !res.flat.fields[i.root] || SAFE_KINDS.has(res.flat.fields[i.root].kind)) continue;
            const bound = (i.path || i.root).split('.').filter((seg) => seg !== '()');
            const allMuts = res.flat.writes.filter((w) => w.field === i.root && w.access === 'mutate' && !w.afterFreshAssign && mutationAffectsBinding(bound, w));
            if (!allMuts.length) continue;
            const child = results.get(childId);
            const fieldName = child.flat?.inputAliases?.[i.name] || i.name;
            // only mutations along a path the child's template shows: `map.stats.favorites++` does not matter to a child showing map.name
            const muts = allMuts.filter((w) => readsMemberOf(child, fieldName, w.path.split('.').filter((s) => s !== '()').slice(bound.length)[0]));
            if (!muts.length) { child.notes.push({ note: 'input-mutated-by-parent-not-read-inside', detail: `${c.class} mutates ${allMuts[0].path} bound to [${i.name}]; this template does not look at that inside ${fieldName}` }); continue; }
            for (const w of muts) { const l = parentMutations.get(childId) || []; l.push({ rule: 'R2-input-mutated-by-parent', detail: `${c.class} mutates ${w.path} bound to [${i.name}]="${i.path || i.root}"`, file: w.file, line: w.line, snippet: w.snippet }); parentMutations.set(childId, l); }
          }
        } else if (candidates.length > 1) res.children.ambiguous.push({ tag: el.tag, candidates: candidates.map((id) => byId.get(id).class) });
        else if (el.tag && el.tag.includes('-') && !el.structural) { if (LIB_ONPUSH_RE.test(el.tag)) res.children.library_onpush++; else res.children.library_unknown++; }
      }
    }
    // Rule 2, code form: the parent writes into a queried child component's fields (docs: "Modifying input properties in TypeScript code"),
    // and the child renders what was written (directly, or through a setter that feeds a rendered field)
    if (res.flat) for (const qw of res.flat.queryWrites) for (const id of byClassName.get(qw.target) || []) {
      if (id === c.id) continue;
      const target = results.get(id);
      const segs = qw.path.split('.');
      const member = segs[1] === '()' ? segs[2] : segs[1];
      if (!rendersMember(target, member)) { target.notes.push({ note: 'viewchild-write-not-rendered', detail: `${c.class} writes ${qw.path}; this template does not show ${member}` }); continue; }
      const l = parentMutations.get(id) || [];
      l.push({ rule: 'R2-viewchild-write', detail: `${c.class} writes ${qw.path} through a view/content query of ${qw.target}`, file: qw.file, line: qw.line, snippet: qw.snippet });
      parentMutations.set(id, l);
    }
    // Rule 2, call form: the parent calls a method on a queried child component from its own code; if that method writes what the
    // child renders without marking the view, the child stays stale (the event, if any, happened in the parent)
    if (res.flat) for (const mc of res.flat.memberMethodCalls) {
      const f = res.flat.fields[mc.field];
      if (!f || !f.queryTarget) continue;
      for (const id of byClassName.get(f.queryTarget) || []) {
        if (id === c.id) continue;
        const target = results.get(id);
        const written = methodWritesRendered(target, mc.method);
        if (!written) continue;
        if (written === 'marked') { target.notes.push({ note: 'viewchild-call-marked', detail: `${c.class} calls ${mc.field}.${mc.method}(), which marks the view` }); continue; }
        const l = parentMutations.get(id) || [];
        if (!l.some((x) => x.rule === 'R2-viewchild-call' && x.line === mc.line && x.file === (mc.file || c.file))) l.push({ rule: 'R2-viewchild-call', detail: `${c.class} calls ${mc.field}.${mc.method}() through a view/content query of ${f.queryTarget}; ${mc.method} writes ${written}`, file: mc.file || c.file, line: mc.line, snippet: mc.snippet });
        parentMutations.set(id, l);
      }
    }
    // Rule 5: ComponentRef.instance assignments after createComponent(X) / modal.open(X): a write right after creation is rendered
    // by the new view's first check; a later or asynchronous write is not, unless the creator marks the created view.
    if (res.flat && res.flat.instanceAssignments.length) {
      const created = res.flat.createComponentCalls.map((cc) => cc.className).filter(Boolean);
      const targets = created.flatMap((n) => byClassName.get(n) || []);
      for (const ia of res.flat.instanceAssignments) {
        const async = ASYNC_KINDS.has(ia.context) || !!ia.asyncVia;
        if (ia.neutralized || (ia.sameFunctionAsCreation && !async)) { res.notes.push({ note: 'instance-assignment-at-creation', detail: ia.snippet, line: ia.line }); continue; }
        if (targets.length) for (const id of targets) { const l = instanceBlocked.get(id) || []; l.push({ rule: 'R5-instance-assignment', detail: `${c.class} assigns ${ia.target} (${ia.context})`, file: c.file, line: ia.line, snippet: ia.snippet }); instanceBlocked.set(id, l); }
        else res.notes.push({ note: 'instance-assignment-unresolved', detail: ia.snippet, line: ia.line });
      }
    }
  }
  for (const [id, l] of parentMutations) results.get(id).reasons.push(...l);
  for (const [id, l] of instanceBlocked) results.get(id).reasons.push(...l);
  // own verdicts
  const rank = { ready: 0, probable: 1, unknown: 2, blocked: 3 };
  for (const res of results.values()) {
    if (res.verdict === 'onpush') continue;
    const rules = res.reasons.map((r) => r.rule);
    if (rules.some((r) => /^(R1|R2|R5|R6-manual)/.test(r))) res.verdict = 'blocked';
    else if (rules.some((r) => /^(unknown-member|template-|class-not-found|metadata|no-template)/.test(r)) || res.verdict === 'unknown') res.verdict = 'unknown';
    else if (rules.some((r) => r.startsWith('R4') || r === 'R6-template-moved' || r === 'R6-detect-changes' || r === 'R6-detached-view')) res.verdict = 'probable';
    else res.verdict = 'ready';
    res.own_verdict = res.verdict;
  }
  // Rule 3: propagate from children, leaf to root, until stable
  for (let iter = 0; iter < 25; iter++) {
    let changed = false;
    for (const res of results.values()) {
      if (res.own_verdict === undefined) continue;
      let v = res.own_verdict;
      const childReasons = [];
      for (const childId of res.children.resolved) {
        const child = results.get(childId);
        const cv = child.verdict === 'onpush' ? 'ready' : child.verdict;
        if (rank[cv] > rank[v]) { v = cv; }
        if (cv === 'blocked') childReasons.push({ rule: 'R3-child-blocked', detail: child.class });
        else if (cv === 'unknown') childReasons.push({ rule: 'R3-child-unknown', detail: child.class });
        else if (cv === 'probable') childReasons.push({ rule: 'R3-child-probable', detail: child.class });
      }
      if (res.children.ambiguous.length && rank.unknown > rank[v]) { v = 'unknown'; childReasons.push({ rule: 'R3-child-ambiguous', detail: res.children.ambiguous.map((a) => a.tag).join(', ') }); }
      if (v !== res.verdict) { res.verdict = v; changed = true; }
      res.child_reasons = childReasons;
    }
    if (!changed) break;
  }
  const output = comps.map((c) => {
    const r = results.get(c.id);
    return {
      class: c.class, file: c.file, line: c.line, selector: c.selector, strategy: c.strategy, angular_major: c.angular_major,
      verdict: r.verdict, own_verdict: r.own_verdict ?? r.verdict, reasons: r.reasons, child_reasons: r.child_reasons || [], notes: r.notes, injected_types: r.injected_types || {},
      children: { resolved: r.children.resolved.map((id) => byId.get(id).class), ambiguous: r.children.ambiguous, library_onpush: r.children.library_onpush, library_unknown: r.children.library_unknown },
      is_leaf: r.children.resolved.length === 0 && r.children.ambiguous.length === 0,
      reads: r.reads, decided_by_unknown_callback: r.decided_by_unknown_callback, bases: r.flat ? r.flat.bases.map((b) => b.name) : [], base_files: r.flat ? r.flat.bases.map((b) => b.file) : [], base_unresolved: r.flat ? r.flat.baseUnresolved || null : null,
    };
  });
  return output;
}
