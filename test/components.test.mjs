import test from 'node:test';
import assert from 'node:assert/strict';
import { parseFile } from '../scripts/lib/components.mjs';

const parse = (text, file = 'src/app/x.component.ts') => parseFile(file, text);
const only = (text, file) => { const r = parse(text, file); assert.equal(r.components.length, 1, 'exactly one component'); return r.components[0]; };

test('explicit OnPush with templateUrl', () => {
  const c = only(`import { Component, ChangeDetectionStrategy } from '@angular/core';
@Component({ selector: 'app-a', templateUrl: './a.html', changeDetection: ChangeDetectionStrategy.OnPush })
export class A {}`);
  assert.equal(c.strategy, 'OnPush');
  assert.equal(c.selector, 'app-a');
  assert.equal(c.template, 'url');
  assert.equal(c.template_file, 'src/app/a.html');
  assert.equal(c.standalone, null);
  assert.equal(c.is_test, false);
});

test('explicit Eager with inline template and standalone false', () => {
  const c = only(`import { Component, ChangeDetectionStrategy } from '@angular/core';
@Component({ selector: 'app-b', standalone: false, template: \`<p>{{ x }}</p>\`, changeDetection: ChangeDetectionStrategy.Eager })
export class B { x = 1; }`);
  assert.equal(c.strategy, 'Eager');
  assert.equal(c.template, 'inline');
  assert.equal(c.template_length, 14);
  assert.equal(c.standalone, false);
});

test('deprecated Default is kept apart from Eager', () => {
  const c = only(`@Component({ changeDetection: ChangeDetectionStrategy.Default, template: '' }) class C {}`);
  assert.equal(c.strategy, 'Default');
});

test('no changeDetection property is unspecified', () => {
  const c = only(`@Component({ selector: 'app-d', template: '' }) export class D {}`);
  assert.equal(c.strategy, 'unspecified');
});

test('strategy from a variable, a shorthand or a spread is unknown, never guessed', () => {
  assert.equal(only(`const s = ChangeDetectionStrategy.OnPush; @Component({ changeDetection: s, template: '' }) class E {}`).strategy, 'unknown');
  assert.equal(only(`const changeDetection = ChangeDetectionStrategy.OnPush; @Component({ changeDetection, template: '' }) class F {}`).strategy, 'unknown');
  assert.equal(only(`const base = {}; @Component({ ...base, template: '' }) class G {}`).strategy, 'unknown');
  assert.equal(only(`const base = {}; @Component({ ...base, changeDetection: ChangeDetectionStrategy.OnPush, template: '' }) class H {}`).strategy, 'OnPush');
});

test('spec files and testing folders are test components', () => {
  assert.equal(only(`@Component({ template: '' }) class Host {}`, 'src/app/a.component.spec.ts').is_test, true);
  assert.equal(only(`@Component({ template: '' }) class Host {}`, 'src/testing/host.ts').is_test, true);
  assert.equal(only(`@Component({ template: '' }) class Real {}`, 'src/app/feature/real.ts').is_test, false);
});

test('a component declared inside a function is flagged', () => {
  const c = only(`function make() { @Component({ template: '' }) class Inner {} return Inner; }`);
  assert.equal(c.in_function, true);
});

test('directives, pipes and modules are counted but not listed as components', () => {
  const r = parse(`@Directive({ selector: '[x]' }) class Dx {} @Pipe({ name: 'p' }) class Px {} @NgModule({}) class Mx {} @Injectable() class Sx {}`);
  assert.equal(r.components.length, 0);
  assert.deepEqual([r.directives, r.pipes, r.modules, r.injectables], [1, 1, 1, 1]);
});

test('aliased core import still counts as a component', () => {
  const c = only(`import { Component as Cmp } from '@angular/core'; @Cmp({ selector: 'app-z', template: '' }) class Z {}`);
  assert.equal(c.selector, 'app-z');
});

test('host listeners and imports are counted; text counts match parsed strategies', () => {
  const r = parse(`@Component({ selector: 'a', template: '', imports: [X, Y], host: { '(click)': 'go()', '[class.x]': 'x' }, changeDetection: ChangeDetectionStrategy.Eager }) class A {}
const unrelated = ChangeDetectionStrategy.Eager;`);
  assert.equal(r.components[0].host_listeners, 1);
  assert.equal(r.components[0].imports, 2);
  assert.equal(r.text_counts.Eager, 2);
});

test('signal and subscribe usage inside the class body is detected', () => {
  const c = only(`@Component({ template: '' }) class A { count = signal(0); name = input.required<string>(); ngOnInit() { this.s.obs$.subscribe((v) => { this.v = v; }); } }`);
  assert.equal(c.uses.signal, true);
  assert.equal(c.uses.signal_input, true);
  assert.equal(c.uses.subscribe, true);
  assert.equal(c.uses.mark_for_check, false);
});
