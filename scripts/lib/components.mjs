// Component inventory: finds every @Component class in a TypeScript file with the
// TypeScript compiler API (no regex over code) and records its metadata.
import ts from 'typescript';
import path from 'node:path';

export const TEST_FILE = /\.(spec|test|stories|cy|e2e-spec)\.ts$|[-_.]test-utils\.ts$|(^|\/)(e2e|cypress|playwright|__tests__|__mocks__|test|tests|testing|test-framework|mocks|fixtures)\//;
const CORE_DECORATORS = new Set(['Component', 'Directive', 'Pipe', 'Injectable', 'NgModule']);

function stringValue(node) {
  return ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) ? node.text : null;
}

function coreAliases(sf) {
  // Maps local names to the @angular/core export they come from, so `import { Component as Cmp }` still counts.
  const map = new Map();
  for (const st of sf.statements) {
    if (!ts.isImportDeclaration(st) || !ts.isStringLiteral(st.moduleSpecifier) || st.moduleSpecifier.text !== '@angular/core') continue;
    const named = st.importClause?.namedBindings;
    if (named && ts.isNamedImports(named)) for (const el of named.elements) map.set(el.name.text, (el.propertyName || el.name).text);
  }
  return map;
}

function decoratorName(d, aliases) {
  const call = d.expression;
  if (!ts.isCallExpression(call)) return null;
  const e = call.expression;
  const local = ts.isIdentifier(e) ? e.text : ts.isPropertyAccessExpression(e) ? e.name.text : null;
  if (!local) return null;
  return { name: aliases.get(local) || local, call };
}

function componentFrom(cls, call, sf, rel, isTest) {
  const line = sf.getLineAndCharacterOfPosition(cls.getStart(sf)).line + 1;
  const c = {
    class: cls.name?.text || '(anonymous)', file: rel, line, is_test: isTest, in_function: false,
    strategy: 'unspecified', strategy_raw: null, selector: null, template: 'none', template_file: null, template_length: 0,
    standalone: null, imports: null, host_listeners: 0, has_spread: false,
  };
  for (let p = cls.parent; p; p = p.parent) if (ts.isFunctionLike(p)) { c.in_function = true; break; }
  const arg = call.arguments[0];
  if (!arg) return finish(c, cls, sf);
  if (!ts.isObjectLiteralExpression(arg)) { c.strategy = 'unknown'; c.strategy_raw = 'non-literal metadata'; return finish(c, cls, sf); }
  for (const prop of arg.properties) {
    if (ts.isSpreadAssignment(prop)) { c.has_spread = true; continue; }
    if (ts.isShorthandPropertyAssignment(prop)) { if (prop.name.text === 'changeDetection') { c.strategy = 'unknown'; c.strategy_raw = 'shorthand'; } continue; }
    if (!ts.isPropertyAssignment(prop)) continue;
    const key = ts.isIdentifier(prop.name) || ts.isStringLiteral(prop.name) ? prop.name.text : null;
    const init = prop.initializer;
    switch (key) {
      case 'changeDetection': {
        if (ts.isPropertyAccessExpression(init) && ts.isIdentifier(init.expression) && init.expression.text === 'ChangeDetectionStrategy') {
          const s = init.name.text;
          c.strategy = ['OnPush', 'Eager', 'Default'].includes(s) ? s : 'unknown';
          c.strategy_raw = init.getText(sf);
        } else { c.strategy = 'unknown'; c.strategy_raw = init.getText(sf).slice(0, 80); }
        break;
      }
      case 'selector': c.selector = stringValue(init) ?? 'dynamic'; break;
      case 'template': { const v = stringValue(init); if (v !== null) { c.template = 'inline'; c.template_length = v.length; } else c.template = 'dynamic'; break; }
      case 'templateUrl': { const v = stringValue(init); if (v !== null) { c.template = 'url'; c.template_file = path.posix.join(path.posix.dirname(rel), v); } else c.template = 'dynamic'; break; }
      case 'standalone': c.standalone = init.kind === ts.SyntaxKind.TrueKeyword ? true : init.kind === ts.SyntaxKind.FalseKeyword ? false : null; break;
      case 'imports': c.imports = ts.isArrayLiteralExpression(init) ? init.elements.length : -1; c.imports_names = ts.isArrayLiteralExpression(init) ? init.elements.map((e) => (ts.isIdentifier(e) ? e.text : ts.isSpreadElement(e) ? '...' : e.getText(sf).slice(0, 40))) : ['?']; break;
      case 'host': if (ts.isObjectLiteralExpression(init)) c.host_listeners = init.properties.filter((p) => ts.isPropertyAssignment(p) && ts.isStringLiteral(p.name) && p.name.text.startsWith('(')).length; break;
      default: break;
    }
  }
  if (c.has_spread && c.strategy === 'unspecified') { c.strategy = 'unknown'; c.strategy_raw = 'spread metadata'; }
  return finish(c, cls, sf);
}

function finish(c, cls, sf) {
  const text = cls.getText(sf);
  c.uses = {
    signal: /\b(signal|computed|linkedSignal)\s*(<[^>]*>)?\s*\(/.test(text),
    signal_input: /\b(input|model)(\.required)?\s*(<[^>]*>)?\s*\(/.test(text),
    to_signal: /\btoSignal\s*(<[^>]*>)?\s*\(/.test(text),
    decorator_input: /@Input\s*\(/.test(text),
    inject_fn: /\binject\s*(<[^>]*>)?\s*\(/.test(text),
    subscribe: /\.subscribe\s*\(/.test(text),
    mark_for_check: /\.markForCheck\s*\(/.test(text),
    detect_changes: /\.detectChanges\s*\(/.test(text),
    detach: /\.detach\s*\(/.test(text),
    timers: /\bset(Timeout|Interval)\s*\(/.test(text),
    async_await: /\bawait\b/.test(text),
  };
  return c;
}

export function parseFile(filePath, text, { repoRoot = '' } = {}) {
  const rel = (repoRoot ? path.relative(repoRoot, filePath) : filePath).replace(/\\/g, '/');
  const sf = ts.createSourceFile(filePath, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const aliases = coreAliases(sf);
  const isTest = TEST_FILE.test(rel);
  const out = {
    file: rel, is_test: isTest, components: [], directives: 0, pipes: 0, injectables: 0, modules: 0,
    text_counts: {
      Eager: (text.match(/ChangeDetectionStrategy\s*\.\s*Eager\b/g) || []).length,
      OnPush: (text.match(/ChangeDetectionStrategy\s*\.\s*OnPush\b/g) || []).length,
      Default: (text.match(/ChangeDetectionStrategy\s*\.\s*Default\b/g) || []).length,
      Component: (text.match(/@Component\s*\(/g) || []).length,
    },
    zoneless: /provide(Experimental)?ZonelessChangeDetection\s*\(/.test(text),
  };
  const visit = (node) => {
    if (ts.isClassDeclaration(node) || ts.isClassExpression(node)) {
      const decorators = ts.canHaveDecorators(node) ? ts.getDecorators(node) || [] : [];
      for (const d of decorators) {
        const dn = decoratorName(d, aliases);
        if (!dn || !CORE_DECORATORS.has(dn.name)) continue;
        if (dn.name === 'Component') out.components.push(componentFrom(node, dn.call, sf, rel, isTest));
        else if (dn.name === 'Directive') out.directives++;
        else if (dn.name === 'Pipe') out.pipes++;
        else if (dn.name === 'Injectable') out.injectables++;
        else if (dn.name === 'NgModule') out.modules++;
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return out;
}
