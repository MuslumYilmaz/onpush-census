// Class analysis with the TypeScript compiler API: how a component's members are
// declared (signal, input, injected, plain...), where they are written and in which
// execution context (sync method, subscribe callback, timer, promise, after await...),
// plus manual change-detection calls and ComponentRef.instance assignments.
import ts from 'typescript';

const SIGNAL_INITS = new Set(['signal', 'computed', 'linkedSignal', 'toSignal', 'resource', 'rxResource', 'httpResource']);
// `form()` from @angular/forms/signals builds a signal-backed field tree; the name is too generic to trust without the import.
const SIGNAL_FORMS_CACHE = new WeakMap();
function signalFormsImported(sf) {
  if (SIGNAL_FORMS_CACHE.has(sf)) return SIGNAL_FORMS_CACHE.get(sf);
  const v = sf.statements.some((st) => ts.isImportDeclaration(st) && ts.isStringLiteral(st.moduleSpecifier) && st.moduleSpecifier.text === '@angular/forms/signals');
  SIGNAL_FORMS_CACHE.set(sf, v);
  return v;
}
const INPUT_INITS = new Set(['input', 'input.required', 'model', 'model.required']);
const QUERY_INITS = new Set(['viewChild', 'viewChild.required', 'viewChildren', 'contentChild', 'contentChild.required', 'contentChildren']);
const OUTPUT_INITS = new Set(['output', 'outputFromObservable']);
const MUTATORS = new Set(['push', 'pop', 'shift', 'unshift', 'splice', 'sort', 'reverse', 'fill', 'copyWithin', 'set', 'delete', 'clear', 'add']);
// Reactive-forms calls that change the control's state in place (value, validity, enabled state); the zoneless guide asks
// for a change-detection notification when a template depends on reactive forms state.
const FORM_MUTATORS = new Set(['patchValue', 'setValue', 'reset', 'enable', 'disable', 'markAsTouched', 'markAsUntouched', 'markAsDirty', 'markAsPristine', 'markAllAsTouched', 'updateValueAndValidity', 'setErrors', 'addControl', 'removeControl', 'setControl', 'insert', 'removeAt', 'addValidators', 'setValidators', 'removeValidators', 'clearValidators', 'addAsyncValidators', 'setAsyncValidators']);
// Methods that return an element (or the same elements) of a collection: a local assigned from them aliases the collection's content.
const ELEMENT_GETTERS = new Set(['find', 'findLast', 'at', 'get', 'pop', 'shift']);
const SAME_ELEMENTS = new Set(['filter', 'slice', 'sort', 'reverse', 'concat', 'flat', 'toSorted', 'toReversed', 'values']);
const ITERATION_CALLBACKS = new Set(['forEach', 'map', 'filter', 'find', 'findLast', 'findIndex', 'some', 'every', 'flatMap', 'reduce', 'reduceRight', 'sort', 'toSorted']);
const CVA_METHODS = new Set(['writeValue', 'setDisabledState']);
// Lifecycle hooks that run after the view was checked: a write there is rendered only by the next check, which OnPush does not schedule.
// Hooks that run after this view was checked (ngAfterContentInit runs before the first check, so its writes are rendered by it;
// confirmed at runtime, runtime/patterns scenario 10c).
const AFTER_VIEW_HOOKS = new Set(['ngAfterViewInit', 'ngAfterViewChecked', 'ngAfterContentChecked']);
const CREATION_METHODS = new Set(['createComponent', 'open', 'create', 'attach']);
// Reactive-forms streams fire inside the form-control input events of this template when the user types; programmatic
// changes from elsewhere can also fire them, so writes in their subscriptions are "probable", not blocked.
const FORM_STREAM = /\b(valueChanges|statusChanges)\b/;
const SYNC_METHOD_CALLBACKS = new Set(['forEach', 'map', 'filter', 'reduce', 'reduceRight', 'find', 'findIndex', 'findLast', 'findLastIndex', 'some', 'every', 'flatMap', 'sort', 'toSorted', 'replace', 'replaceAll', 'from', 'run', 'runTask', 'runGuarded', 'update', 'mutate', 'runOutsideAngular']);
const SYNC_BARE_CALLBACKS = new Set(['untracked', 'runInInjectionContext', 'computed', 'linkedSignal', 'toSignal', 'toObservable', 'assertInInjectionContext', 'structuredClone']);
const RXJS_OPERATORS = new Set(['tap', 'map', 'switchMap', 'mergeMap', 'concatMap', 'exhaustMap', 'filter', 'finalize', 'catchError', 'takeUntil', 'takeWhile', 'startWith', 'scan', 'withLatestFrom', 'combineLatestWith', 'delay', 'debounceTime', 'distinctUntilChanged', 'first', 'take', 'skip', 'retry', 'retryWhen', 'share', 'shareReplay', 'pluck', 'mapTo', 'concatMapTo', 'switchMapTo', 'mergeMapTo', 'tapResponse', 'defaultIfEmpty', 'throttleTime', 'auditTime', 'sampleTime', 'timeout', 'expand', 'bufferTime', 'groupBy', 'partition', 'pairwise', 'repeat']);
const EFFECT_CALLEES = new Set(['effect', 'afterRenderEffect', 'afterRender', 'afterNextRender', 'afterEveryRender']);
const TIMER_RE = /^(?:(?:window|globalThis|self)\.)?(setTimeout|setInterval|requestAnimationFrame|requestIdleCallback|queueMicrotask|setImmediate)$/;
const MANUAL_CD = new Set(['detach', 'reattach', 'detectChanges', 'tick', 'checkNoChanges']);
// Receivers that are change detectors: a ChangeDetectorRef/ApplicationRef/ViewRef field, a ComponentRef's changeDetectorRef
// or hostView, or a conventionally named reference. `overlayRef.detach()` and a component's own `tick()` are not.
const CD_RECEIVER_NAME = /(^|\.)(_?cdr?|_?cdRef|_?changeDetector(Ref)?|_?appRef|_?applicationRef|_?viewRef|changeDetectorRef|hostView)$/i;
const CD_TYPE = /\b(ChangeDetectorRef|ApplicationRef|ViewRef|EmbeddedViewRef)\b/;
// Injection tokens written in SCREAMING_CASE (DIALOG_DATA, MAT_DIALOG_DATA, API_URL, DOCUMENT) hold configuration or data
// handed over once, not a service whose state changes behind the template's back. Such a field ('token') is treated like a
// plain field: no R4, but writes into it still count for R1 and R2.
const CONSTANT_TOKEN = /^[A-Z][A-Z0-9_]*$/;

// The token of a constructor parameter's @Inject(TOKEN) decorator, when it is a plain identifier.
function injectTokenOf(param) {
  const ds = ts.canHaveDecorators(param) ? ts.getDecorators(param) || [] : [];
  for (const d of ds) { const e = d.expression; if (ts.isCallExpression(e) && nameOf(unwrap(e.expression)) === 'Inject' && e.arguments[0] && ts.isIdentifier(unwrap(e.arguments[0]))) return unwrap(e.arguments[0]).text; }
  return null;
}

const isAssignOp = (k) => k >= ts.SyntaxKind.FirstAssignment && k <= ts.SyntaxKind.LastAssignment;
const nameOf = (n) => (n && (ts.isIdentifier(n) || ts.isStringLiteral(n) || ts.isPrivateIdentifier(n)) ? n.text : null);

function unwrap(e) {
  while (e && (ts.isParenthesizedExpression(e) || ts.isAsExpression(e) || ts.isTypeAssertionExpression(e) || ts.isNonNullExpression(e) || ts.isSatisfiesExpression?.(e))) e = e.expression;
  return e;
}

function calleeName(call) {
  const e = unwrap(call.expression);
  if (ts.isIdentifier(e)) return e.text;
  if (ts.isPropertyAccessExpression(e)) {
    const inner = unwrap(e.expression);
    if (ts.isIdentifier(inner)) return `${inner.text}.${e.name.text}`;
    return `.${e.name.text}`;
  }
  return null;
}

// Path of a this-rooted member access: this.a.b[c] -> ['a', 'b', '[]']; null when not rooted at this.
function thisPath(expr) {
  const path = [];
  let e = unwrap(expr);
  while (e) {
    if (ts.isPropertyAccessExpression(e)) { path.unshift(e.name.text); e = unwrap(e.expression); continue; }
    if (ts.isElementAccessExpression(e)) { path.unshift('[]'); e = unwrap(e.expression); continue; }
    if (e.kind === ts.SyntaxKind.ThisKeyword) return path.length ? path : null;
    return null;
  }
  return null;
}

// Like thisPath, but a call on the chain becomes a '()' segment: this.q().page -> ['q', '()', 'page'].
function thisPathWithCalls(expr) {
  const path = [];
  let e = unwrap(expr);
  while (e) {
    if (ts.isPropertyAccessExpression(e)) { path.unshift(e.name.text); e = unwrap(e.expression); continue; }
    if (ts.isElementAccessExpression(e)) { path.unshift('[]'); e = unwrap(e.expression); continue; }
    if (ts.isCallExpression(e)) { path.unshift('()'); e = unwrap(e.expression); continue; }
    if (e.kind === ts.SyntaxKind.ThisKeyword) return path.length ? path : null;
    return null;
  }
  return null;
}

// Assignment targets, including those inside destructuring patterns: [this.a, this.b] = ..., ({ x: this.x } = obj).
function assignmentTargets(left) {
  const e = unwrap(left);
  if (ts.isBinaryExpression(e) && e.operatorToken.kind === ts.SyntaxKind.EqualsToken) return assignmentTargets(e.left);
  if (ts.isArrayLiteralExpression(e)) return e.elements.flatMap((el) => (ts.isOmittedExpression(el) ? [] : ts.isSpreadElement(el) ? assignmentTargets(el.expression) : assignmentTargets(el)));
  if (ts.isObjectLiteralExpression(e)) return e.properties.flatMap((pr) => (ts.isPropertyAssignment(pr) ? assignmentTargets(pr.initializer) : ts.isSpreadAssignment(pr) ? assignmentTargets(pr.expression) : []));
  return [e];
}

// The component class a view or content query points at: @ViewChild(X) / viewChild(X) -> 'X'; null for string selectors.
function queryTargetOf(member) {
  const ds = ts.canHaveDecorators(member) ? ts.getDecorators(member) || [] : [];
  for (const d of ds) {
    const e = d.expression;
    if (ts.isCallExpression(e) && /^(ViewChild|ViewChildren|ContentChild|ContentChildren)$/.test(nameOf(unwrap(e.expression)) || '') && e.arguments[0] && ts.isIdentifier(unwrap(e.arguments[0]))) return unwrap(e.arguments[0]).text;
  }
  const init = member.initializer ? unwrap(member.initializer) : null;
  if (init && ts.isCallExpression(init) && init.arguments[0] && ts.isIdentifier(unwrap(init.arguments[0]))) return unwrap(init.arguments[0]).text;
  return null;
}

// A local function value (`const apply = () => {...}`) whose every other use inside the enclosing function is a direct
// call runs synchronously right there; one that is passed, returned or stored may run later.
function onlyCalledDirectly(decl) {
  if (!ts.isIdentifier(decl.name)) return false;
  const name = decl.name.text;
  let scope = decl.parent;
  while (scope && !isFunctionBoundary(scope) && !ts.isSourceFile(scope)) scope = scope.parent;
  if (!scope) return false;
  let uses = 0;
  let calls = 0;
  const visit = (n) => {
    if (ts.isIdentifier(n) && n.text === name && n !== decl.name) {
      const par = n.parent;
      const isPropertyName = (ts.isPropertyAccessExpression(par) && par.name === n) || (ts.isPropertyAssignment(par) && par.name === n) || ts.isShorthandPropertyAssignment(par);
      if (!isPropertyName) { uses++; if (ts.isCallExpression(par) && par.expression === n) calls++; }
    }
    ts.forEachChild(n, visit);
  };
  visit(scope);
  return uses > 0 && uses === calls;
}

function initCallee(init) {
  const e = unwrap(init);
  if (!e || !ts.isCallExpression(e)) return null;
  const c = unwrap(e.expression);
  if (ts.isIdentifier(c)) return c.text;
  if (ts.isPropertyAccessExpression(c) && ts.isIdentifier(unwrap(c.expression))) return `${unwrap(c.expression).text}.${c.name.text}`;
  if (ts.isPropertyAccessExpression(c)) return `.${c.name.text}`;
  return null;
}
const isSignalInit = (callee) => !!callee && (SIGNAL_INITS.has(callee) || /(^|\.)(asReadonly|selectSignal|toSignal|computed|linkedSignal|signal)$/.test(callee));

function decoratorNames(node) {
  const ds = ts.canHaveDecorators(node) ? ts.getDecorators(node) || [] : [];
  return ds.map((d) => { const e = d.expression; return ts.isCallExpression(e) ? nameOf(unwrap(e.expression)) || unwrap(e.expression).getText() : e.getText(); });
}

function fieldKind(member, sf) {
  const decos = decoratorNames(member);
  const init = member.initializer;
  const callee = init ? initCallee(init) : null;
  const typeText = member.type ? member.type.getText(sf) : '';
  if (decos.includes('Input')) return 'input-decorator';
  if (decos.includes('Output')) return 'output';
  if (decos.some((d) => /^(ViewChild|ViewChildren|ContentChild|ContentChildren)$/.test(d))) return 'query-decorator';
  if (callee) {
    if (isSignalInit(callee)) return 'signal';
    if (callee === 'form' && signalFormsImported(sf)) return 'signal';
    if (INPUT_INITS.has(callee)) return 'input';
    if (QUERY_INITS.has(callee)) return 'query';
    if (OUTPUT_INITS.has(callee)) return 'output';
    if (callee === 'inject') { const a = unwrap(init).arguments?.[0]; return a && ts.isIdentifier(a) && CONSTANT_TOKEN.test(a.text) ? 'token' : 'injected'; }
  }
  if (init && ts.isNewExpression(unwrap(init)) && /EventEmitter/.test(unwrap(init).expression.getText(sf))) return 'output';
  if (/\b(Signal|WritableSignal|InputSignal|ModelSignal)\b/.test(typeText)) return 'signal';
  if (/\b(Observable|Subject|BehaviorSubject|ReplaySubject|AsyncSubject)\b/.test(typeText)) return 'observable';
  if (init && ts.isNewExpression(unwrap(init)) && /Subject|Observable/.test(unwrap(init).expression.getText(sf))) return 'observable';
  if (init && ts.isArrowFunction(unwrap(init))) return 'arrow-method';
  const mods = ts.canHaveModifiers(member) ? ts.getModifiers(member) || [] : [];
  if (mods.some((m) => m.kind === ts.SyntaxKind.ReadonlyKeyword) && init && (ts.isLiteralExpression(unwrap(init)) || unwrap(init).kind === ts.SyntaxKind.TrueKeyword || unwrap(init).kind === ts.SyntaxKind.FalseKeyword)) return 'constant';
  return 'plain';
}

function isFunctionBoundary(n) {
  return ts.isArrowFunction(n) || ts.isFunctionExpression(n) || ts.isFunctionDeclaration(n) || ts.isMethodDeclaration(n) || ts.isGetAccessorDeclaration(n) || ts.isSetAccessorDeclaration(n) || ts.isConstructorDeclaration(n);
}

// Classifies the callback passed to `call` (callee text) as sync/transparent or an async kind.
function classifyCallee(call, sf) {
  const name = calleeName(call);
  if (!name) return { kind: 'unknown-callback', callee: call.expression.getText(sf).slice(0, 60) };
  const last = name.includes('.') ? name.slice(name.lastIndexOf('.') + 1) : name;
  const bare = !name.includes('.');
  if (last === 'subscribe') return { kind: 'subscribe', callee: name };
  if (TIMER_RE.test(name)) return { kind: 'timer', callee: name };
  if (/^(then|catch|finally)$/.test(last) && !bare) return { kind: 'promise', callee: name };
  if (/^(addEventListener|removeEventListener|on|once|addListener|onmessage)$/.test(last) && !bare) return { kind: 'listener', callee: name };
  if (bare && EFFECT_CALLEES.has(name)) return { kind: 'effect', callee: name };
  if (bare && RXJS_OPERATORS.has(name)) return { kind: 'rxjs-operator', callee: name };
  if (bare && SYNC_BARE_CALLBACKS.has(name)) return { kind: 'sync', callee: name };
  if (!bare && SYNC_METHOD_CALLBACKS.has(last)) return { kind: 'sync', callee: name };
  if (bare && /^(fromEvent|timer|interval|defer|of|from|combineLatest|forkJoin|merge|zip)$/.test(name)) return { kind: 'sync', callee: name };
  return { kind: 'unknown-callback', callee: name };
}

// Walks up from a node to find the execution context of a write.
function contextOf(node, classNode, sf) {
  let cur = node.parent;
  let fnBody = null;
  while (cur && cur !== classNode) {
    if (ts.isArrowFunction(cur) || ts.isFunctionExpression(cur)) {
      const fn = cur;
      const p = fn.parent;
      let holder = p;
      if (ts.isParenthesizedExpression(holder)) {
        if (ts.isCallExpression(holder.parent) && holder.parent.expression === holder) { cur = holder.parent.parent; continue; } // IIFE: runs right away
        holder = holder.parent;
      }
      if (ts.isPropertyAssignment(holder) || ts.isShorthandPropertyAssignment(holder) || ts.isMethodDeclaration(holder)) {
        const literal = holder.parent;
        if (ts.isObjectLiteralExpression(literal) && ts.isCallExpression(literal.parent) && literal.parent.arguments.includes(literal)) holder = literal.parent; // { next: () => {} } passed to a call
        else return { kind: 'stored-callback', callee: `{ ${nameOf(holder.name) || '?'}: fn }`, fnNode: fn, holder };
      }
      if (ts.isCallExpression(holder) && holder.arguments.includes(fn) || (ts.isCallExpression(holder) && holder.arguments.some((a) => a === p || a === p?.parent))) {
        const c = classifyCallee(holder, sf);
        if (c.kind === 'sync') { cur = holder.parent; continue; }
        if (c.kind === 'subscribe' && FORM_STREAM.test(holder.expression.getText(sf))) return { ...c, kind: 'form-stream', fnNode: fn, holder };
        if (c.kind === 'rxjs-operator') return { ...c, fnNode: fn, holder, pipeField: pipeFieldOf(holder, sf) };
        return { ...c, fnNode: fn, holder };
      }
      if (ts.isNewExpression(holder) && holder.arguments?.some((a) => a === fn || a === p)) {
        const n = holder.expression.getText(sf);
        if (/(^|\.)Promise$/.test(n)) { cur = holder.parent; continue; } // the executor runs synchronously; callbacks inside it are classified on their own
        return { kind: /Promise/.test(n) ? 'promise' : /Observable/.test(n) ? 'observable-ctor' : /Observer$/.test(n) ? 'observer' : 'unknown-callback', callee: `new ${n}`, fnNode: fn, holder };
      }
      if (ts.isBinaryExpression(p) && p.right === fn && isAssignOp(p.operatorToken.kind)) {
        const left = p.left.getText(sf);
        if (/\.on[a-z]+$/.test(left)) return { kind: 'listener', callee: left, fnNode: fn, holder: p };
        return { kind: 'stored-callback', callee: left, fnNode: fn, holder: p };
      }
      if (ts.isPropertyDeclaration(p)) return { kind: 'method', method: nameOf(p.name), fnNode: fn, arrowProp: true };
      if (ts.isVariableDeclaration(p)) {
        if (onlyCalledDirectly(p)) { cur = p.parent; continue; } // local helper invoked right here
        return { kind: 'stored-callback', callee: nameOf(p.name) || '?', fnNode: fn, holder: p };
      }
      if (ts.isReturnStatement(p) || ts.isArrayLiteralExpression(p) || ts.isConditionalExpression(p)) return { kind: 'stored-callback', callee: 'returned', fnNode: fn, holder: p };
      return { kind: 'unknown-callback', callee: ts.SyntaxKind[p.kind], fnNode: fn, holder: p };
    }
    if (ts.isFunctionDeclaration(cur)) { cur = cur.parent; continue; }
    if (ts.isMethodDeclaration(cur) || ts.isGetAccessorDeclaration(cur) || ts.isSetAccessorDeclaration(cur) || ts.isConstructorDeclaration(cur)) {
      return { kind: 'method', method: ts.isConstructorDeclaration(cur) ? 'constructor' : ts.isSetAccessorDeclaration(cur) ? `set ${nameOf(cur.name)}` : nameOf(cur.name) || '?', fnNode: cur };
    }
    cur = cur.parent;
  }
  return { kind: 'class-body' };
}

// For an operator call inside `.pipe(...)`: the this-field (or property) the piped observable is assigned to, if any.
// `items$ = src.pipe(tap(...))` -> 'items$'; `this.items$ = ...pipe(...)` -> 'items$'; `get items$() { return ...pipe(...) }` -> 'items$'.
function pipeFieldOf(operatorCall, sf) {
  let cur = operatorCall.parent;
  while (cur) {
    if (ts.isCallExpression(cur) && ts.isPropertyAccessExpression(cur.expression) && cur.expression.name.text === 'pipe') {
      let p = cur.parent;
      while (p && (ts.isParenthesizedExpression(p) || ts.isAsExpression(p) || ts.isNonNullExpression(p) || (ts.isCallExpression(p) && ts.isPropertyAccessExpression(p.expression) && p.expression.name.text === 'pipe'))) p = p.parent;
      if (p && ts.isPropertyDeclaration(p)) return nameOf(p.name);
      if (p && ts.isBinaryExpression(p) && p.operatorToken.kind === ts.SyntaxKind.EqualsToken) { const tp = thisPath(p.left); return tp && tp.length === 1 ? tp[0] : null; }
      if (p && ts.isReturnStatement(p)) { let g = p.parent; while (g && !isFunctionBoundary(g)) g = g.parent; return g && ts.isGetAccessorDeclaration(g) ? nameOf(g.name) : null; }
      // `src.pipe(map(...)).subscribe((v) => this.pages$.next(v))`: the write in the operator lands right before the subject emits
      if (p && ts.isPropertyAccessExpression(p) && p.name.text === 'subscribe' && ts.isCallExpression(p.parent)) { const m = p.parent.arguments.map((a) => a.getText(sf)).join(' ').match(/this\.([A-Za-z_$][\w$]*)\.next\(/); if (m) return `next:${m[1]}`; }
      return null;
    }
    if (ts.isClassDeclaration(cur)) return null;
    cur = cur.parent;
  }
  return null;
}

// @Input('alias') x / x = input(..., { alias: 'alias' }) -> 'alias'
function inputAliasOf(member, sf) {
  const ds = ts.canHaveDecorators(member) ? ts.getDecorators(member) || [] : [];
  for (const d of ds) { const e = d.expression; if (ts.isCallExpression(e) && nameOf(unwrap(e.expression)) === 'Input') { const a = e.arguments[0] && unwrap(e.arguments[0]); if (a && ts.isStringLiteral(a)) return a.text; if (a && ts.isObjectLiteralExpression(a)) for (const pr of a.properties) if (ts.isPropertyAssignment(pr) && nameOf(pr.name) === 'alias' && ts.isStringLiteral(unwrap(pr.initializer))) return unwrap(pr.initializer).text; } }
  const init = member.initializer ? unwrap(member.initializer) : null;
  if (init && ts.isCallExpression(init)) { for (const a of init.arguments) { const u = unwrap(a); if (ts.isObjectLiteralExpression(u)) for (const pr of u.properties) if (ts.isPropertyAssignment(pr) && nameOf(pr.name) === 'alias' && ts.isStringLiteral(unwrap(pr.initializer))) return unwrap(pr.initializer).text; } }
  return null;
}

function enclosingFunction(node, classNode) {
  let cur = node.parent;
  while (cur && cur !== classNode) { if (isFunctionBoundary(cur)) return cur; cur = cur.parent; }
  return null;
}

function awaitBefore(fn, pos) {
  if (!fn || !fn.body) return false;
  const mods = ts.canHaveModifiers(fn) ? ts.getModifiers(fn) || [] : [];
  if (!mods.some((m) => m.kind === ts.SyntaxKind.AsyncKeyword)) return false;
  let found = false;
  const visit = (n) => {
    if (found) return;
    if (n !== fn && isFunctionBoundary(n)) return;
    if ((ts.isAwaitExpression(n) || (ts.isForOfStatement(n) && n.awaitModifier)) && n.getStart() < pos) { found = true; return; }
    ts.forEachChild(n, visit);
  };
  visit(fn.body);
  return found;
}

function containsCdCall(node, sf) {
  return /\.(markForCheck|detectChanges)\s*\(/.test(node.getText(sf));
}

export function analyzeClass(classNode, sf) {
  const info = { className: classNode.name?.text || '(anonymous)', extends: null, fields: {}, methods: {}, writes: [], memberWrites: [], memberMethodCalls: [], manualCd: [], instanceAssignments: [], createComponentCalls: [], hostListeners: [], inputAliases: {} };
  const aliasMaps = new Map(); // function node -> Map<local name, this-rooted path>
  for (const h of classNode.heritageClauses || []) if (h.token === ts.SyntaxKind.ExtendsKeyword && h.types[0]) info.extends = h.types[0].expression.getText(sf);
  const line = (n) => sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;
  for (const m of classNode.members) {
    if (ts.isPropertyDeclaration(m)) {
      const name = nameOf(m.name); if (!name) continue;
      const mods = ts.canHaveModifiers(m) ? ts.getModifiers(m) || [] : [];
      if (mods.some((x) => x.kind === ts.SyntaxKind.StaticKeyword)) continue;
      const kind = fieldKind(m, sf);
      info.fields[name] = { kind, line: line(m), decorators: decoratorNames(m), init: m.initializer ? initCallee(m.initializer) : null, type: m.type ? m.type.getText(sf).slice(0, 60) : null };
      // A field that merely aliases a member of a service (this.state.announcement, inject(State).announcement): the classifier
      // resolves the service and takes the member's kind when it is a signal.
      if (m.initializer && ts.isPropertyAccessExpression(unwrap(m.initializer))) {
        const ini = unwrap(m.initializer); const tp = thisPath(ini);
        if (tp && tp.length >= 2) info.fields[name].aliasOf = { field: tp[0], path: tp.slice(1) };
        else { const root = unwrap(ini.expression); if (ts.isCallExpression(root) && nameOf(unwrap(root.expression)) === 'inject' && root.arguments[0] && ts.isIdentifier(unwrap(root.arguments[0]))) info.fields[name].aliasOf = { injectedType: unwrap(root.arguments[0]).text, path: [ini.name.text] }; }
      }
      if (m.initializer && ts.isNewExpression(unwrap(m.initializer))) info.fields[name].newOf = unwrap(m.initializer).expression.getText(sf).slice(0, 60);
      info.fields[name].readonly = mods.some((x) => x.kind === ts.SyntaxKind.ReadonlyKeyword);
      info.fields[name].private = mods.some((x) => x.kind === ts.SyntaxKind.PrivateKeyword) || ts.isPrivateIdentifier(m.name);
      info.fields[name].literal = !!m.initializer && (ts.isLiteralExpression(unwrap(m.initializer)) || [ts.SyntaxKind.TrueKeyword, ts.SyntaxKind.FalseKeyword, ts.SyntaxKind.NullKeyword].includes(unwrap(m.initializer).kind));
      if (kind === 'query' || kind === 'query-decorator') info.fields[name].queryTarget = queryTargetOf(m);
      const alias = inputAliasOf(m, sf);
      if (alias) info.inputAliases[alias] = name;
      if (kind === 'injected') { const a = unwrap(m.initializer).arguments?.[0]; info.fields[name].injectedType = a && ts.isIdentifier(unwrap(a)) ? unwrap(a).text : m.type && ts.isTypeReferenceNode(m.type) ? m.type.typeName.getText(sf) : null; }
      if (kind === 'arrow-method') info.methods[name] = methodInfo(name, unwrap(m.initializer), sf, classNode, 'arrow-prop');
    } else if (ts.isConstructorDeclaration(m)) {
      for (const p of m.parameters) {
        const mods = ts.canHaveModifiers(p) ? ts.getModifiers(p) || [] : [];
        const name = nameOf(p.name);
        if (name && mods.length) { const tok = injectTokenOf(p); info.fields[name] = { kind: tok && CONSTANT_TOKEN.test(tok) ? 'token' : 'injected', line: line(p), decorators: decoratorNames(p), init: null, type: p.type ? p.type.getText(sf).slice(0, 60) : null, ctorParam: true, token: tok, injectedType: p.type && ts.isTypeReferenceNode(p.type) ? p.type.typeName.getText(sf) : tok }; }
      }
      info.methods.constructor = methodInfo('constructor', m, sf, classNode, 'constructor');
    } else if (ts.isMethodDeclaration(m) || ts.isGetAccessorDeclaration(m) || ts.isSetAccessorDeclaration(m)) {
      const name = nameOf(m.name); if (!name) continue;
      const kind = ts.isGetAccessorDeclaration(m) ? 'getter' : ts.isSetAccessorDeclaration(m) ? 'setter' : 'method';
      const key = kind === 'setter' ? `set ${name}` : name;
      info.methods[key] = methodInfo(name, m, sf, classNode, kind);
      if (decoratorNames(m).includes('HostListener')) info.hostListeners.push(name);
    }
  }
  // markForCheck()/detectChanges() in `node` itself, or in a method of this class that `node` calls synchronously (one level).
  const cdDeep = (node, depth = 0) => {
    if (!node) return false;
    if (containsCdCall(node, sf)) return true;
    if (depth > 1) return false;
    let found = false;
    const v = (x) => {
      if (found) return;
      if (x !== node && isFunctionBoundary(x)) return;
      if (ts.isCallExpression(x)) { const tp = thisPath(x.expression); const mn = tp && tp.length === 1 ? info.methods[tp[0]]?.node : null; if (mn && cdDeep(mn.body || mn, depth + 1)) { found = true; return; } }
      ts.forEachChild(x, v);
    };
    v(node);
    return found;
  };
  for (const m of Object.values(info.methods)) m.hasCdCallDeep = m.hasCdCall || (m.node ? cdDeep(m.node.body || m.node) : false);
  // Cover for a write in an after-view hook. The hook runs inside the ancestors' refresh, and each ancestor clears its own
  // dirty bit when its refresh ends, so a markForCheck() in the hook body never reaches the next pass (runtime/patterns,
  // scenario 10b). What does reach the view: detectChanges() in the hook body, which refreshes it on the spot, or a mark
  // from a callback that runs later.
  const cdInHook = (node, depth = 0) => {
    if (!node || depth > 1) return false;
    let found = false;
    const v = (x) => {
      if (found) return;
      if (x !== node && isFunctionBoundary(x)) { if (cdDeep(x.body || x)) found = true; return; }
      if (ts.isCallExpression(x)) {
        if (ts.isPropertyAccessExpression(x.expression) && x.expression.name.text === 'detectChanges') { found = true; return; }
        const tp = thisPath(x.expression); const mn = tp && tp.length === 1 ? info.methods[tp[0]]?.node : null; if (mn && cdInHook(mn.body || mn, depth + 1)) { found = true; return; }
      }
      ts.forEachChild(x, v);
    };
    v(node);
    return found;
  };
  const isSignalLike = (f) => f && ['signal', 'input', 'query', 'output'].includes(f.kind);
  const visit = (n) => {
    if (n !== classNode && (ts.isClassDeclaration(n) || ts.isClassExpression(n))) return;
    if (ts.isBinaryExpression(n) && isAssignOp(n.operatorToken.kind)) for (const t of assignmentTargets(n.left)) recordWrite(t, n, n.operatorToken.getText(sf));
    else if ((ts.isPrefixUnaryExpression(n) || ts.isPostfixUnaryExpression(n)) && (n.operator === ts.SyntaxKind.PlusPlusToken || n.operator === ts.SyntaxKind.MinusMinusToken)) recordWrite(n.operand, n, '++');
    else if (ts.isDeleteExpression(n)) recordWrite(n.expression, n, 'delete', true);
    else if (ts.isCallExpression(n)) {
      const ce = unwrap(n.expression);
      if (ts.isPropertyAccessExpression(ce)) {
        const method = ce.name.text;
        const path = thisPath(ce.expression) || aliasPath(ce.expression, n);
        const callPath = path || thisPathWithCalls(ce.expression);
        const recvPath = thisPathWithCalls(ce.expression);
        if (recvPath && (recvPath.length === 1 || (recvPath.length === 2 && recvPath[1] === '()'))) info.memberMethodCalls.push({ field: recvPath[0], method, line: line(n), snippet: n.getText(sf).replace(/\s+/g, ' ').slice(0, 120) });
        // A one-argument set() is a signal write (Map.set takes two arguments): it refreshes the views that read the signal and mutates nothing in place.
        const signalSet = method === 'set' && n.arguments.length === 1;
        if (!signalSet && (MUTATORS.has(method) || FORM_MUTATORS.has(method)) && callPath && !isSignalLike(info.fields[callPath[0]])) recordMutation(callPath, n, `.${method}()`);
        if (!signalSet && (MUTATORS.has(method) || FORM_MUTATORS.has(method)) && !path && callPath) recordMemberWrite(callPath, n, `.${method}()`);
        if (method === 'assign' && ce.expression.getText(sf) === 'Object' && n.arguments[0]) { const p2 = thisPath(n.arguments[0]) || aliasPath(n.arguments[0], n); if (p2) recordMutation(p2, n, 'Object.assign'); }
        if (MANUAL_CD.has(method) && isCdReceiver(ce.expression, method)) info.manualCd.push({ kind: method, line: line(n), snippet: n.getText(sf).slice(0, 100) });
        if (CREATION_METHODS.has(method) && n.arguments[0]) { const a = unwrap(n.arguments[0]); if (ts.isIdentifier(a) && (method === 'createComponent' || /^[A-Z]/.test(a.text))) info.createComponentCalls.push({ line: line(n), className: a.text, method, snippet: n.getText(sf).slice(0, 100) }); }
      }
    }
    ts.forEachChild(n, visit);
  };
  // Is the receiver of detach()/reattach()/tick()/detectChanges() a change detector (and not, say, an OverlayRef or the component's own tick method)?
  function isCdReceiver(receiver, method) {
    const r = unwrap(receiver);
    const text = r.getText(sf);
    const p = thisPath(r);
    if (p && p.length === 1) { const f = info.fields[p[0]]; if (f && (CD_TYPE.test(f.type || '') || CD_TYPE.test(f.injectedType || ''))) return true; }
    if (CD_RECEIVER_NAME.test(text)) return method !== 'tick' || /app|application/i.test(text);
    return false;
  }
  // The signals an effect depends on, read statically: this.sig() and this.input() calls in the effect body (not inside nested
  // callbacks or untracked()), plus the signals read by methods of this class that the effect calls. Anything else that may
  // carry a signal (a service member call, a nested call chain, a method calling further methods) marks the effect external.
  function effectDepsOf(fnNode, callee) {
    if (callee !== 'effect' || !fnNode) return { effectDeps: [], effectExternal: true };
    const deps = new Set(); let external = false;
    const addMethodReads = (mname) => {
      const m = info.methods[mname]; if (!m) { external = true; return; }
      for (const c of m.calls) { const f = info.fields[c]; if (f && (f.kind === 'signal' || f.kind === 'input')) deps.add(c); else if (info.methods[c]) external = true; }
      if (Object.keys(m.memberCalls || {}).length) external = true;
    };
    const visitD = (x) => {
      if (x !== fnNode && isFunctionBoundary(x)) return;
      if (ts.isCallExpression(x)) {
        const cn = nameOf(unwrap(x.expression));
        if (cn === 'untracked') return;
        const tp = thisPath(x.expression);
        if (tp && tp.length === 1) { const f = info.fields[tp[0]]; if (f && (f.kind === 'signal' || f.kind === 'input')) deps.add(tp[0]); else if (info.methods[tp[0]]) addMethodReads(tp[0]); else external = true; }
        else if (tp && tp.length > 1) external = true;
        else if (/^this\b/.test(x.expression.getText(sf))) external = true;
      }
      ts.forEachChild(x, visitD);
    };
    visitD(fnNode.body || fnNode);
    return { effectDeps: [...deps], effectExternal: external };
  }
  function recordWrite(target, node, op, forceMutate = false) {
    const t = unwrap(target);
    const text = t.getText(sf);
    if (/\.(instance|componentInstance)\s*[.\[]/.test(text)) {
      const fn = enclosingFunction(node, classNode);
      const ctx = contextOf(node, classNode, sf);
      const fnText = fn ? (fn.body || fn).getText(sf) : '';
      info.instanceAssignments.push({ line: line(node), snippet: node.getText(sf).slice(0, 120), target: text.slice(0, 80), context: ctx.kind, method: ctx.method || null, sameFunctionAsCreation: /\.(createComponent|open|create|attach)\s*\(/.test(fnText), neutralized: fn ? cdDeep(fn.body || fn) : false });
    }
    const path = thisPath(t) || aliasPath(t, node);
    if (!path) { recordMemberWrite(thisPathWithCalls(t), node, op); return; }
    const access = forceMutate || path.length > 1 ? 'mutate' : 'assign';
    if (access === 'mutate' && isSignalLike(info.fields[path[0]])) return;
    pushWrite(path, node, op, access);
  }
  function recordMutation(path, node, op) { pushWrite(path, node, op, 'mutate'); }
  // Every write below the first member (this.a.b = 1, this.a().b = 1, this.a.b.push(x)); the classifier matches these against
  // query fields once base classes are merged, since the @ViewChild field may live in a base class.
  function recordMemberWrite(path, node, op) {
    if (!path || path.length < 2) return;
    info.memberWrites.push({ field: path[0], path: path.join('.'), op, line: line(node), snippet: node.getText(sf).replace(/\s+/g, ' ').slice(0, 120) });
  }
  function pushWrite(path, node, op, access) {
    recordMemberWrite(path, node, op);
    const ctx = contextOf(node, classNode, sf);
    const enclosing = enclosingFunction(node, classNode);
    const w = { field: path[0], path: path.join('.'), access, op, line: line(node), snippet: node.getText(sf).replace(/\s+/g, ' ').slice(0, 120), context: { kind: ctx.kind, callee: ctx.callee || null, method: ctx.method || null } };
    // The assignment happens after its right-hand side is evaluated, so an await anywhere before the write's end counts.
    if (ctx.kind === 'method' && awaitBefore(enclosing, node.getEnd())) w.context.kind = 'after-await';
    // ControlValueAccessor hooks are called by the forms API, outside any template event of this component.
    if (ctx.kind === 'method' && ctx.method && CVA_METHODS.has(ctx.method)) w.context.kind = 'cva-callback';
    // After-view hooks run once the view was checked; what they write shows only on the next check.
    if (w.context.kind === 'method' && ctx.method && AFTER_VIEW_HOOKS.has(ctx.method)) w.context.kind = 'after-view-hook';
    if (ctx.pipeField) w.context.pipeField = ctx.pipeField;
    if (ctx.kind === 'effect') Object.assign(w.context, effectDepsOf(ctx.fnNode, ctx.callee));
    // Signals written unconditionally next to this write (same block of the same callback or method) refresh the views that
    // read them, carrying this plain write along; a signal set inside another branch may never run.
    const scopeNode = ctx.fnNode && ctx.kind !== 'method' ? (ctx.fnNode.body || ctx.fnNode) : enclosing ? (enclosing.body || enclosing) : null;
    if (scopeNode) { const blk = blockOf(node, scopeNode); w.context.signalWrites = signalWritesIn(scopeNode, blk); w.context.subjectNexts = subjectNextsIn(scopeNode, blk); }
    w.pos = node.getStart(sf);
    w.fn = enclosing ? enclosing.pos : -1;
    if (ctx.kind !== 'method' && ctx.kind !== 'class-body' && ctx.fnNode) {
      const body = ctx.fnNode.body || ctx.fnNode;
      w.neutralized = cdDeep(body);
      w.context.method = enclosingMethodName(node, classNode);
      if (ctx.kind !== 'after-await' && awaitBefore(ctx.fnNode, node.getEnd())) w.context.after_await_in_callback = true;
    } else if (w.context.kind === 'after-view-hook') {
      w.neutralized = enclosing ? cdInHook(enclosing.body || enclosing) : false;
    } else if (w.context.kind === 'after-await' || w.context.kind === 'cva-callback') {
      w.neutralized = enclosing ? cdDeep(enclosing.body || enclosing) : false;
    } else w.neutralized = false;
    info.writes.push(w);
  }
  // The statement list a node sits in (nearest Block, or the scope itself for an expression body).
  function blockOf(node, scope) {
    let cur = node.parent;
    while (cur && cur !== scope) { if (ts.isBlock(cur) || ts.isCaseClause(cur) || ts.isDefaultClause(cur)) return cur; if (isFunctionBoundary(cur)) return cur; cur = cur.parent; }
    return scope;
  }
  // Names of observable fields (subjects) that receive next() inside `scope`, in statement list `block`.
  function subjectNextsIn(scope, block) {
    const out = new Set();
    const visitN = (x) => {
      if (x !== scope && isFunctionBoundary(x)) return;
      if (ts.isCallExpression(x) && ts.isPropertyAccessExpression(x.expression) && x.expression.name.text === 'next') { const p = thisPath(x.expression.expression); if (p && p.length === 1 && info.fields[p[0]] && info.fields[p[0]].kind === 'observable' && blockOf(x, scope) === block) out.add(p[0]); }
      ts.forEachChild(x, visitN);
    };
    visitN(scope);
    return [...out];
  }
  // Names of signal fields written (set/update) inside `scope` whose statement list is `block` (not in nested functions).
  // A statement list `a` dominates `b` when `b` is `a` or nested inside it: a signal write there always runs when the plain write runs.
  function dominates(a, b, scope) { let cur = b; while (cur) { if (cur === a) return true; if (cur === scope) return false; cur = cur.parent; } return false; }
  function signalWritesIn(scope, block, depth = 0) {
    const out = new Set();
    const visitS = (x) => {
      if (x !== scope && isFunctionBoundary(x)) return;
      if (ts.isCallExpression(x) && ts.isPropertyAccessExpression(x.expression) && /^(set|update)$/.test(x.expression.name.text)) { const p = thisPath(x.expression.expression); if (p && p.length === 1 && info.fields[p[0]] && info.fields[p[0]].kind === 'signal' && dominates(blockOf(x, scope), block, scope)) out.add(p[0]); }
      // a method of this class called in the same block carries its own unconditional signal writes (this.bump() -> version.update())
      if (ts.isCallExpression(x) && depth < 2 && dominates(blockOf(x, scope), block, scope)) { const tp = thisPath(x.expression); const mn = tp && tp.length === 1 ? info.methods[tp[0]]?.node : null; if (mn && (mn.body || mn) !== scope) { const body = mn.body || mn; for (const sname of signalWritesIn(body, body, depth + 1)) out.add(sname); } }
      ts.forEachChild(x, visitS);
    };
    visitS(scope);
    return [...out];
  }
  // A local name that aliases this-rooted content: `const t = this.themes.find(...)`, `this.rows.forEach((r) => ...)`, `for (const x of this.list)`.
  function aliasPath(expr, writeNode) {
    let e = unwrap(expr);
    const rest = [];
    while (e && !ts.isIdentifier(e)) {
      if (ts.isPropertyAccessExpression(e)) { rest.unshift(e.name.text); e = unwrap(e.expression); continue; }
      if (ts.isElementAccessExpression(e)) { rest.unshift('[]'); e = unwrap(e.expression); continue; }
      return null;
    }
    if (!e) return null;
    const base = lookupAlias(e.text, writeNode);
    return base ? [...base, ...rest] : null;
  }
  function lookupAlias(name, node) {
    let cur = node.parent;
    while (cur && cur !== classNode) {
      if (isFunctionBoundary(cur)) { const m = aliasMapFor(cur); if (m.has(name)) return m.get(name); }
      cur = cur.parent;
    }
    return null;
  }
  function aliasMapFor(fn) {
    if (aliasMaps.has(fn)) return aliasMaps.get(fn);
    const map = new Map();
    aliasMaps.set(fn, map);
    // callback parameters of iteration methods on this-rooted collections
    const p = fn.parent;
    const holder = ts.isParenthesizedExpression(p) ? p.parent : p;
    if (ts.isCallExpression(holder) && holder.arguments.includes(ts.isParenthesizedExpression(p) ? p : fn) && ts.isPropertyAccessExpression(holder.expression) && ITERATION_CALLBACKS.has(holder.expression.name.text)) {
      const recv = thisPath(holder.expression.expression) || aliasPath(holder.expression.expression, holder);
      const idx = /^reduce/.test(holder.expression.name.text) ? 1 : 0;
      const param = fn.parameters[idx];
      if (recv && param && ts.isIdentifier(param.name) && !isSignalLike(info.fields[recv[0]])) map.set(param.name.text, [...recv, '[]']);
    }
    const visitA = (x) => {
      if (x !== fn && isFunctionBoundary(x)) return;
      if (ts.isVariableDeclaration(x) && ts.isIdentifier(x.name) && x.initializer) {
        const init = unwrap(x.initializer);
        let path = thisPath(init) || aliasPathNoLookup(init, map);
        if (!path && ts.isCallExpression(init) && ts.isPropertyAccessExpression(init.expression)) {
          const m = init.expression.name.text;
          const recv = thisPath(init.expression.expression) || aliasPathNoLookup(init.expression.expression, map);
          if (recv && ELEMENT_GETTERS.has(m)) path = [...recv, '[]'];
          else if (recv && SAME_ELEMENTS.has(m)) path = recv;
        }
        if (path && !isSignalLike(info.fields[path[0]])) map.set(x.name.text, path);
      }
      if (ts.isForOfStatement(x) && ts.isVariableDeclarationList(x.initializer) && x.initializer.declarations[0] && ts.isIdentifier(x.initializer.declarations[0].name)) {
        const recv = thisPath(x.expression) || aliasPathNoLookup(unwrap(x.expression), map);
        if (recv && !isSignalLike(info.fields[recv[0]])) map.set(x.initializer.declarations[0].name.text, [...recv, '[]']);
      }
      ts.forEachChild(x, visitA);
    };
    if (fn.body) visitA(fn.body);
    return map;
  }
  function aliasPathNoLookup(expr, map) {
    let e = unwrap(expr);
    const rest = [];
    while (e && !ts.isIdentifier(e)) {
      if (ts.isPropertyAccessExpression(e)) { rest.unshift(e.name.text); e = unwrap(e.expression); continue; }
      if (ts.isElementAccessExpression(e)) { rest.unshift('[]'); e = unwrap(e.expression); continue; }
      return null;
    }
    if (!e || !map.has(e.text)) return null;
    return [...map.get(e.text), ...rest];
  }
  function enclosingMethodName(node, cls) {
    let cur = node.parent;
    while (cur && cur !== cls) {
      if (ts.isSetAccessorDeclaration(cur)) return `set ${nameOf(cur.name)}`;
      if (ts.isMethodDeclaration(cur) || ts.isGetAccessorDeclaration(cur)) return nameOf(cur.name);
      if (ts.isConstructorDeclaration(cur)) return 'constructor';
      if (ts.isPropertyDeclaration(cur)) return nameOf(cur.name);
      cur = cur.parent;
    }
    return null;
  }
  ts.forEachChild(classNode, visit);
  // Methods invoked from asynchronous callbacks (by reference or by call) make their writes asynchronous too.
  // name -> { kind, cd }: cd is true only when every asynchronous context reaching the method marks the view itself
  const asyncInvoked = new Map();
  const markAsync = (name, kind, cd, ed) => {
    if (!name) return;
    const isEff = /^effect/.test(kind);
    const cur = asyncInvoked.get(name);
    if (!cur) asyncInvoked.set(name, { kind, cd, deps: new Set(isEff && ed ? ed.effectDeps : []), external: !isEff || !ed || ed.effectExternal });
    else { cur.cd = cur.cd && cd; if (isEff && ed) { for (const d of ed.effectDeps) cur.deps.add(d); cur.external = cur.external || ed.effectExternal; } else cur.external = true; }
  };
  const callbackArgs = (arg) => { // arrow/function arguments, including those nested in an observer object literal { next: () => ... }
    const u = unwrap(arg);
    if (ts.isArrowFunction(u) || ts.isFunctionExpression(u)) return [u];
    if (ts.isObjectLiteralExpression(u)) return u.properties.flatMap((pr) => (ts.isPropertyAssignment(pr) ? callbackArgs(pr.initializer) : ts.isMethodDeclaration(pr) ? [pr] : []));
    return [];
  };
  const refArg = (arg) => { const u = unwrap(arg); return ts.isCallExpression(u) && ts.isPropertyAccessExpression(u.expression) && u.expression.name.text === 'bind' ? unwrap(u.expression.expression) : u; };
  const seedFrom = (fnLike, kind, ed) => {
    const cd = kind === 'after-view-hook' ? cdInHook(fnLike.body || fnLike) : cdDeep(fnLike.body || fnLike);
    const walk = (x) => { if (ts.isCallExpression(x)) { const tp = thisPath(x.expression); if (tp && tp.length === 1 && info.methods[tp[0]]) markAsync(tp[0], `${kind}:call`, cd, ed); } ts.forEachChild(x, walk); };
    walk(fnLike.body || fnLike);
  };
  const visitCalls = (n) => {
    if (n !== classNode && (ts.isClassDeclaration(n) || ts.isClassExpression(n))) return;
    if (ts.isCallExpression(n)) {
      const c = classifyCallee(n, sf);
      const kind = c.kind === 'subscribe' && FORM_STREAM.test(n.expression.getText(sf)) ? 'form-stream' : c.kind;
      if (c.kind !== 'sync' && c.kind !== 'unknown-callback' || (c.kind === 'unknown-callback' && n.arguments.some((a) => callbackArgs(a).length))) {
        for (const a of n.arguments) {
          const refs = ts.isObjectLiteralExpression(unwrap(a)) ? unwrap(a).properties.filter((pr) => ts.isPropertyAssignment(pr)).map((pr) => refArg(pr.initializer)) : [refArg(a)];
          for (const ref of refs) { const p = thisPath(ref); if (p && p.length === 1 && ((info.methods[p[0]] && /^(method|arrow-prop)$/.test(info.methods[p[0]].kind)) || info.fields[p[0]]?.kind === 'arrow-method')) markAsync(p[0], `${kind}:ref`, false); }
          for (const fnLike of callbackArgs(a)) seedFrom(fnLike, kind, c.kind === 'effect' ? effectDepsOf(fnLike, c.callee) : null);
        }
      }
    }
    ts.forEachChild(n, visitCalls);
  };
  ts.forEachChild(classNode, visitCalls);
  // ControlValueAccessor hooks and after-view hooks run outside this component's template events: methods they call do too
  for (const m of classNode.members) if (ts.isMethodDeclaration(m) && m.body && (CVA_METHODS.has(nameOf(m.name) || '') || AFTER_VIEW_HOOKS.has(nameOf(m.name) || ''))) seedFrom(m, CVA_METHODS.has(nameOf(m.name)) ? 'cva-callback' : 'after-view-hook');
  // transitive closure over this-method calls; a method with its own markForCheck covers what it calls
  let changed = true;
  while (changed) {
    changed = false;
    for (const [name, st] of asyncInvoked) for (const callee of info.methods[name]?.calls || []) {
      if (!info.methods[callee]) continue;
      const cd = st.cd || (/^after-view-hook/.test(st.kind) ? !!(info.methods[name].node && cdInHook(info.methods[name].node.body || info.methods[name].node)) : !!info.methods[name].hasCdCallDeep);
      if (!asyncInvoked.has(callee)) { asyncInvoked.set(callee, { kind: st.kind, cd, deps: new Set(st.deps || []), external: st.external !== false }); changed = true; }
      else { const cs = asyncInvoked.get(callee); if (cs.cd && !cd) { cs.cd = false; changed = true; } if (st.external && !cs.external) { cs.external = true; changed = true; } }
    }
  }
  // An in-place change right after the same function assigned a fresh value to the field changes an object nobody has seen yet.
  for (const w of info.writes) if (w.access === 'mutate' && info.writes.some((o) => o !== w && o.field === w.field && o.access === 'assign' && o.fn === w.fn && o.fn !== -1 && o.pos < w.pos && o.context.kind === w.context.kind)) w.afterFreshAssign = true;
  for (const w of info.writes) { delete w.pos; delete w.fn; }
  info.asyncInvoked = Object.fromEntries([...asyncInvoked].map(([k, v]) => [k, v.kind]));
  for (const w of info.writes) if (w.context.kind === 'method' && w.context.method && asyncInvoked.has(w.context.method)) { const st = asyncInvoked.get(w.context.method); w.context.asyncVia = st.kind; if (/^effect/.test(st.kind)) { w.context.effectDeps = [...(st.deps || [])]; w.context.effectExternal = st.external !== false; } if (w.neutralized === false) w.neutralized = st.cd || (!!methodNode(w.context.method) && cdDeep(methodNode(w.context.method).body || methodNode(w.context.method))); }
  function methodNode(name) { return info.methods[name]?.node || null; }
  for (const m of Object.values(info.methods)) delete m.node;
  return info;
}

function methodInfo(name, node, sf, classNode, kind) {
  const reads = new Set();
  const calls = new Set();
  const memberReads = new Map(); // field -> members read on it (this.svc.current)
  const memberCalls = new Map(); // field -> members called on it (this.svc.count())
  const mods = ts.canHaveModifiers(node) ? ts.getModifiers(node) || [] : [];
  const visit = (n) => {
    if (n !== node && (ts.isClassDeclaration(n) || ts.isClassExpression(n))) return;
    if (ts.isPropertyAccessExpression(n) && ts.isPropertyAccessExpression(unwrap(n.expression)) && unwrap(unwrap(n.expression).expression).kind === ts.SyntaxKind.ThisKeyword) {
      const f = unwrap(n.expression).name.text;
      if (!memberReads.has(f)) memberReads.set(f, new Set());
      memberReads.get(f).add(n.name.text);
      if (n.parent && ts.isCallExpression(n.parent) && n.parent.expression === n) { if (!memberCalls.has(f)) memberCalls.set(f, new Set()); memberCalls.get(f).add(n.name.text); }
    }
    if (ts.isPropertyAccessExpression(n) && unwrap(n.expression).kind === ts.SyntaxKind.ThisKeyword) {
      const parent = n.parent;
      const isWriteTarget = parent && ((ts.isBinaryExpression(parent) && parent.left === n && isAssignOp(parent.operatorToken.kind)) || ts.isPrefixUnaryExpression(parent) || ts.isPostfixUnaryExpression(parent));
      if (parent && ts.isCallExpression(parent) && parent.expression === n) calls.add(n.name.text);
      else if (!isWriteTarget) reads.add(n.name.text);
    }
    ts.forEachChild(n, visit);
  };
  if (node.body) visit(node.body);
  const toArrays = (m) => Object.fromEntries([...m].map(([k, v]) => [k, [...v]]));
  return { name, kind, isAsync: mods.some((m) => m.kind === ts.SyntaxKind.AsyncKeyword), reads: [...reads], calls: [...calls], memberReads: toArrays(memberReads), memberCalls: toArrays(memberCalls), hasCdCall: node.body ? containsCdCall(node.body, sf) : false, line: sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1, node };
}

export function findClass(sf, className, line) {
  let found = null;
  const visit = (n) => {
    if (found) return;
    if ((ts.isClassDeclaration(n) || ts.isClassExpression(n)) && (n.name?.text === className) && (!line || sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1 === line)) { found = n; return; }
    ts.forEachChild(n, visit);
  };
  visit(sf);
  if (!found && line) return findClass(sf, className, null);
  return found;
}

export function parseSource(filePath, text) {
  return ts.createSourceFile(filePath, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
}
