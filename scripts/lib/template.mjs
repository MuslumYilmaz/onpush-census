// Template analysis with Angular's own parser (@angular/compiler): which component
// members a template reads while rendering, which event handlers it calls, which
// elements it renders (for child matching) and which template references it hands
// to inputs. No regex over template code.
import * as ng from '@angular/compiler';

const BUILTIN_LOCALS = new Set(['$event', '$any', '$index', '$first', '$last', '$even', '$odd', '$count', 'this']);
// `x` and `this.x` both read the component instance (ThisReceiver is not an ImplicitReceiver in Angular 22)
const isImplicit = (r) => r instanceof ng.ImplicitReceiver || (ng.ThisReceiver && r instanceof ng.ThisReceiver);
// Directive inputs that look inside the bound object or iterate it: a mutation inside shows up there
const DEEP_INPUTS = /^(ngStyle|ngClass|class|style|ngForOf|ngForTrackBy|ngPlural|ngSwitch)$/;

export function parse(templateText, templateUrl = 'inline.html') {
  const res = ng.parseTemplate(templateText, templateUrl, { preserveWhitespaces: false, leadingTriviaChars: [] });
  return { nodes: res.nodes || [], errors: (res.errors || []).map((e) => String(e.msg || e.message || e).slice(0, 200)) };
}

function* astChildren(node) {
  for (const [k, v] of Object.entries(node)) {
    if (k === 'sourceSpan' || k === 'span' || k === 'nameSpan' || k === 'argumentSpan' || k === 'receiver') continue;
    if (v instanceof ng.AST) yield v;
    else if (Array.isArray(v)) for (const x of v) if (x instanceof ng.AST) yield x;
  }
}

// The member chain of an expression rooted at the component instance: {name, path}.
export function rootOf(node) {
  const path = [];
  let cur = node;
  while (cur) {
    if (cur instanceof ng.ASTWithSource) { cur = cur.ast; continue; }
    if (ng.ParenthesizedExpression && cur instanceof ng.ParenthesizedExpression) { cur = cur.expression; continue; }
    if (cur instanceof ng.PropertyRead || cur instanceof ng.SafePropertyRead) { path.unshift(cur.name); cur = cur.receiver; continue; }
    if (cur instanceof ng.KeyedRead || cur instanceof ng.SafeKeyedRead) { path.unshift('[]'); cur = cur.receiver; continue; }
    if (cur instanceof ng.Call || cur instanceof ng.SafeCall) { path.unshift('()'); cur = cur.receiver; continue; }
    if (cur instanceof ng.NonNullAssert) { cur = cur.expression; continue; }
    if (isImplicit(cur)) return path.length ? { name: path[0], path } : null;
    return null;
  }
  return null;
}

function record(out, ctx, name, info) {
  if (ctx.locals.has(name) || BUILTIN_LOCALS.has(name)) return;
  const r = out.reads.get(name) || { name, count: 0, called: false, asyncPipe: false, deep: false, members: new Set(), memberCalls: new Set(), asyncMembers: new Set() };
  r.count++;
  // deep: the template looks inside the value (member, index, call, iteration, pipe, argument) rather than at the reference itself
  if (info.deep) r.deep = true;
  if (info.called) r.called = true;
  if (ctx.asyncPipe) r.asyncPipe = true;
  if (info.member) r.members.add(info.member);
  if (info.member && info.memberCalled) r.memberCalls.add(info.member);
  if (info.member && ctx.asyncPipe) r.asyncMembers.add(info.member);
  out.reads.set(name, r);
}

function walkExpr(node, ctx, out) {
  if (!(node instanceof ng.AST)) return;
  if (node instanceof ng.ASTWithSource) return walkExpr(node.ast, ctx, out);
  if (node instanceof ng.BindingPipe) {
    out.pipes.add(node.name);
    walkExpr(node.exp, { ...ctx, asyncPipe: ctx.asyncPipe || node.name === 'async', calledNode: null, memberOf: null, deepCtx: true }, out);
    for (const a of node.args) walkExpr(a, { ...ctx, calledNode: null, memberOf: null, deepCtx: true }, out);
    return;
  }
  if (node instanceof ng.PropertyRead || node instanceof ng.SafePropertyRead) {
    if (isImplicit(node.receiver)) {
      record(out, ctx, node.name, { called: ctx.calledNode === node, member: ctx.memberOf === node ? ctx.memberName : null, memberCalled: ctx.memberOf === node ? ctx.memberCalled : false, deep: ctx.memberOf === node || ctx.calledNode === node || !!ctx.deepCtx });
      return;
    }
    walkExpr(node.receiver, { ...ctx, memberOf: node.receiver, memberName: node.name, memberCalled: ctx.calledNode === node, calledNode: null }, out);
    return;
  }
  if (node instanceof ng.Call || node instanceof ng.SafeCall) {
    walkExpr(node.receiver, { ...ctx, calledNode: node.receiver, memberOf: null }, out);
    for (const a of node.args) walkExpr(a, { ...ctx, calledNode: null, memberOf: null, deepCtx: true }, out);
    return;
  }
  if (node instanceof ng.KeyedRead || node instanceof ng.SafeKeyedRead) {
    walkExpr(node.receiver, { ...ctx, calledNode: null, memberOf: null, deepCtx: true }, out);
    walkExpr(node.key, { ...ctx, calledNode: null, memberOf: null }, out);
    return;
  }
  for (const child of astChildren(node)) walkExpr(child, { ...ctx, calledNode: null, memberOf: null }, out);
}

function walkEvent(ast, ctx, out) {
  if (!(ast instanceof ng.AST)) return;
  if (ast instanceof ng.ASTWithSource) return walkEvent(ast.ast, ctx, out);
  if (ast instanceof ng.Call || ast instanceof ng.SafeCall) {
    const r = rootOf(ast.receiver);
    if (r && !ctx.locals.has(r.name) && !BUILTIN_LOCALS.has(r.name)) out.handlers.add(r.path.join('.'));
    for (const a of ast.args) walkEvent(a, ctx, out);
    return;
  }
  if (ast instanceof ng.Binary && /^(=|\+=|-=|\*=|\/=|\?\?=|\|\|=|&&=)$/.test(ast.operation)) {
    const r = rootOf(ast.left);
    if (r && !ctx.locals.has(r.name) && !BUILTIN_LOCALS.has(r.name)) out.eventWrites.add(r.name);
    walkEvent(ast.right, ctx, out);
    return;
  }
  if (ng.PropertyWrite && ast instanceof ng.PropertyWrite) {
    if (isImplicit(ast.receiver) && !ctx.locals.has(ast.name)) out.eventWrites.add(ast.name);
    walkEvent(ast.value, ctx, out);
    return;
  }
  for (const c of astChildren(ast)) walkEvent(c, ctx, out);
  if (ast.receiver instanceof ng.AST) walkEvent(ast.receiver, ctx, out);
}


// @switch: Angular 22 groups cases (`groups`, each with `cases` expressions and `children`); older versions have `cases`.
function switchCases(n) {
  if (Array.isArray(n.cases)) return n.cases.map((c) => ({ expressions: c.expression ? [c.expression] : [], children: c.children || [] }));
  if (Array.isArray(n.groups)) return n.groups.map((g) => ({ expressions: (g.cases || []).map((c) => (c && c.expression) || c).filter((x) => x instanceof ng.AST), children: g.children || [] }));
  return [];
}

function collectTemplateRefs(nodes, set) {
  for (const n of nodes) {
    if (n instanceof ng.TmplAstTemplate) for (const r of n.references || []) set.add(r.name);
    for (const key of ['children']) if (Array.isArray(n[key])) collectTemplateRefs(n[key], set);
    if (n instanceof ng.TmplAstIfBlock) for (const b of n.branches) collectTemplateRefs(b.children, set);
    if (n instanceof ng.TmplAstForLoopBlock) { collectTemplateRefs(n.children, set); if (n.empty) collectTemplateRefs(n.empty.children, set); }
    if (n instanceof ng.TmplAstSwitchBlock) for (const c of switchCases(n)) collectTemplateRefs(c.children, set);
    if (n instanceof ng.TmplAstDeferredBlock) for (const k of ['placeholder', 'loading', 'error']) if (n[k]) collectTemplateRefs(n[k].children, set);
  }
}

function elementRecord(n, ctx, out, extra = {}) {
  const el = { tag: null, componentName: null, attrs: {}, inputs: [], outputs: [], refs: [], directives: [], ...extra };
  if (n instanceof ng.TmplAstElement) el.tag = n.name;
  else if (ng.TmplAstComponent && n instanceof ng.TmplAstComponent) { el.tag = n.tagName || null; el.componentName = n.componentName; }
  else if (n instanceof ng.TmplAstTemplate) el.tag = n.tagName || 'ng-template';
  for (const a of n.attributes || []) el.attrs[a.name] = a.value;
  const boundInput = (i) => {
    const root = rootOf(i.value);
    const rec = { name: i.name, root: root ? root.name : null, path: root ? root.path.join('.') : null };
    if (root && ctx.templateRefs.has(root.name) && root.path.length === 1) { rec.templateRef = true; out.templateRefsPassed.push({ tag: el.tag, input: i.name, ref: root.name }); }
    el.inputs.push(rec);
    walkExpr(i.value, DEEP_INPUTS.test(i.name) ? { ...ctx, deepCtx: true } : ctx, out);
  };
  // A structural directive (*ngFor, *ngIf) wraps its element in a Template node that carries hoisted copies of the
  // element's attributes, inputs and outputs for directive matching. The inner element owns them, so skip the copies.
  const hoisted = n instanceof ng.TmplAstTemplate && n.tagName && n.tagName !== 'ng-template';
  if (!hoisted) for (const i of n.inputs || []) boundInput(i);
  if (n instanceof ng.TmplAstTemplate) for (const a of n.templateAttrs || []) { if (a instanceof ng.TmplAstBoundAttribute) boundInput(a); else el.attrs[a.name] = a.value; }
  if (!hoisted) for (const o of n.outputs || []) { el.outputs.push(o.name); out.events++; walkEvent(o.handler, ctx, out); }
  for (const r of n.references || []) el.refs.push(r.name);
  if (hoisted) { el.hoisted = true; for (const a of n.attributes || []) delete el.attrs[a.name]; }
  for (const d of hoisted ? [] : n.directives || []) {
    el.directives.push(d.name);
    for (const i of d.inputs || []) boundInput(i);
    for (const o of d.outputs || []) { el.outputs.push(o.name); out.events++; walkEvent(o.handler, ctx, out); }
  }
  out.elements.push(el);
  return el;
}

function walkNodes(nodes, ctx, out) {
  const locals = new Set(ctx.locals);
  for (const n of nodes) if (n instanceof ng.TmplAstLetDeclaration) locals.add(n.name);
  const c = { ...ctx, locals };
  for (const n of nodes) walkNode(n, c, out);
}

function walkNode(n, ctx, out) {
  if (n instanceof ng.TmplAstText || n instanceof ng.TmplAstContent) return;
  if (n instanceof ng.TmplAstBoundText) { out.boundTexts++; return walkExpr(n.value, ctx, out); }
  if (n instanceof ng.TmplAstLetDeclaration) return walkExpr(n.value, ctx, out);
  if (n instanceof ng.TmplAstTemplate) {
    elementRecord(n, ctx, out, { structural: true });
    const locals = new Set(ctx.locals);
    for (const v of n.variables || []) locals.add(v.name);
    return walkNodes(n.children, { ...ctx, locals }, out);
  }
  if (n instanceof ng.TmplAstElement || (ng.TmplAstComponent && n instanceof ng.TmplAstComponent)) {
    elementRecord(n, ctx, out);
    return walkNodes(n.children, ctx, out);
  }
  if (n instanceof ng.TmplAstIfBlock) {
    for (const b of n.branches) {
      if (b.expression) walkExpr(b.expression, ctx, out);
      const locals = new Set(ctx.locals);
      if (b.expressionAlias) locals.add(b.expressionAlias.name);
      walkNodes(b.children, { ...ctx, locals }, out);
    }
    return;
  }
  if (n instanceof ng.TmplAstForLoopBlock) {
    walkExpr(n.expression, { ...ctx, deepCtx: true }, out);
    const locals = new Set(ctx.locals);
    locals.add(n.item.name);
    const cv = n.contextVariables;
    for (const v of Array.isArray(cv) ? cv : Object.values(cv || {})) if (v && v.name) locals.add(v.name);
    if (n.trackBy) walkExpr(n.trackBy, { ...ctx, locals }, out);
    walkNodes(n.children, { ...ctx, locals }, out);
    if (n.empty) walkNodes(n.empty.children, ctx, out);
    return;
  }
  if (n instanceof ng.TmplAstSwitchBlock) {
    walkExpr(n.expression, ctx, out);
    for (const c of switchCases(n)) { for (const e of c.expressions) walkExpr(e, ctx, out); walkNodes(c.children, ctx, out); }
    return;
  }
  if (n instanceof ng.TmplAstDeferredBlock) {
    walkNodes(n.children, ctx, out);
    for (const k of ['placeholder', 'loading', 'error']) if (n[k]) walkNodes(n[k].children, ctx, out);
    for (const group of [n.triggers, n.prefetchTriggers, n.hydrateTriggers]) for (const t of Object.values(group || {})) if (t && t.value instanceof ng.AST) walkExpr(t.value, ctx, out);
    return;
  }
  if (n instanceof ng.TmplAstIcu) {
    for (const v of Object.values(n.vars || {})) if (v && v.value) walkExpr(v.value, ctx, out);
    for (const p of Object.values(n.placeholders || {})) if (p && p.value) walkExpr(p.value, ctx, out);
    return;
  }
  if (Array.isArray(n.children)) walkNodes(n.children, ctx, out);
}

export function analyzeTemplate(templateText, templateUrl = 'inline.html') {
  const { nodes, errors } = parse(templateText, templateUrl);
  const out = { errors, reads: new Map(), handlers: new Set(), eventWrites: new Set(), pipes: new Set(), elements: [], templateRefsPassed: [], boundTexts: 0, events: 0 };
  const templateRefs = new Set();
  collectTemplateRefs(nodes, templateRefs);
  const allRefs = new Set();
  (function refs(list) { for (const n of list) { for (const r of n.references || []) allRefs.add(r.name); for (const k of ['children']) if (Array.isArray(n[k])) refs(n[k]); if (n instanceof ng.TmplAstIfBlock) for (const b of n.branches) refs(b.children); if (n instanceof ng.TmplAstForLoopBlock) { refs(n.children); if (n.empty) refs(n.empty.children); } if (n instanceof ng.TmplAstSwitchBlock) for (const c of switchCases(n)) refs(c.children); if (n instanceof ng.TmplAstDeferredBlock) for (const k of ['placeholder', 'loading', 'error']) if (n[k]) refs(n[k].children); } })(nodes);
  walkNodes(nodes, { locals: allRefs, templateRefs, asyncPipe: false }, out);
  return {
    errors,
    reads: [...out.reads.values()].map((r) => ({ ...r, members: [...r.members], memberCalls: [...r.memberCalls], asyncMembers: [...r.asyncMembers] })),
    handlers: [...out.handlers],
    eventWrites: [...out.eventWrites],
    pipes: [...out.pipes],
    elements: out.elements,
    templateRefsPassed: out.templateRefsPassed,
    boundTexts: out.boundTexts,
    events: out.events,
  };
}
