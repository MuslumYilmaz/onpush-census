import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeTemplate } from '../scripts/lib/template.mjs';

const byName = (r) => Object.fromEntries(r.reads.map((x) => [x.name, x]));

test('reads: plain, member, called signal, async pipe', () => {
  const r = analyzeTemplate(`{{ user.name }} {{ count() }} {{ items$ | async }} {{ svc.items().length }}`);
  const m = byName(r);
  assert.equal(r.errors.length, 0);
  assert.deepEqual(m.user.members, ['name']);
  assert.equal(m.count.called, true);
  assert.equal(m.items$.asyncPipe, true);
  assert.deepEqual(m.svc.members, ['items']);
  assert.deepEqual(m.svc.memberCalls, ['items']);
  assert.deepEqual(r.pipes, ['async']);
});

test('loop and if locals are not component reads', () => {
  const r = analyzeTemplate(`@for (x of list; track x.id) { <li>{{ x.label }} {{ $index }}</li> } @if (user(); as u) { {{ u.name }} } <div *ngFor="let i of items; let idx = index">{{ i }} {{ idx }} {{ total }}</div>`);
  const names = r.reads.map((x) => x.name).sort();
  assert.deepEqual(names, ['items', 'list', 'total', 'user']);
  assert.equal(byName(r).user.called, true);
});

test('@let declarations and template references are locals', () => {
  const r = analyzeTemplate(`@let sum = price * qty; <div #box>{{ sum }} {{ box.offsetWidth }}</div>`);
  assert.deepEqual(r.reads.map((x) => x.name).sort(), ['price', 'qty']);
});

test('elements, inputs, outputs and handlers are recorded', () => {
  const r = analyzeTemplate(`<app-child [data]="data" [class.on]="flag" (done)="onDone($event)" (click)="count = count + 1; log()"></app-child>`);
  const el = r.elements.find((e) => e.tag === 'app-child');
  assert.ok(el);
  assert.deepEqual(el.inputs.map((i) => [i.name, i.root]), [['data', 'data'], ['on', 'flag']]);
  assert.deepEqual(el.outputs.sort(), ['click', 'done']);
  assert.deepEqual(r.handlers.sort(), ['log', 'onDone']);
  assert.deepEqual(r.eventWrites, ['count']);
  // event-handler reads are not render reads
  assert.deepEqual(r.reads.map((x) => x.name).sort(), ['data', 'flag']);
});

test('a template reference handed to an input is detected', () => {
  const r = analyzeTemplate(`<ng-template #tpl let-x>{{ x }}</ng-template><app-host [tpl]="tpl" [other]="value"></app-host>`);
  assert.deepEqual(r.templateRefsPassed, [{ tag: 'app-host', input: 'tpl', ref: 'tpl' }]);
  assert.deepEqual(r.reads.map((x) => x.name), ['value']);
});

test('structural directive inputs are read and the structural element is listed', () => {
  const r = analyzeTemplate(`<div *ngIf="show; else loading">{{ title }}</div><ng-template #loading>...</ng-template>`);
  assert.deepEqual(r.reads.map((x) => x.name).sort(), ['show', 'title']);
  assert.ok(r.elements.some((e) => e.structural && e.inputs.some((i) => i.name === 'ngIf' && i.root === 'show')));
});

test('switch, defer and attribute selectors are covered', () => {
  const r = analyzeTemplate(`@switch (mode) { @case ('a') { <button mat-button cdkDrag [matTooltip]="tip">A</button> } @default { {{ fallback }} } } @defer (on viewport) { <p>{{ deferred }}</p> } @placeholder { x }`);
  assert.deepEqual(r.reads.map((x) => x.name).sort(), ['deferred', 'fallback', 'mode', 'tip']);
  const btn = r.elements.find((e) => e.tag === 'button');
  assert.deepEqual(Object.keys(btn.attrs).sort(), ['cdkDrag', 'mat-button']);
});

test('parse errors are reported, not swallowed', () => {
  const r = analyzeTemplate(`<div [x]="a b c"`);
  assert.ok(r.errors.length > 0);
});

test('bindings on an element with a structural directive are read once, with the loop variable in scope', () => {
  const r = analyzeTemplate(`<select><option *ngFor="let opt of options; trackBy: track" [value]="opt.value" (click)="pick(opt)">{{ opt.label }}</option></select>`);
  assert.deepEqual(r.reads.map((x) => [x.name, x.count]), [['options', 1], ['track', 1]]);
  assert.deepEqual(r.handlers, ['pick']);
  const opt = r.elements.find((e) => e.tag === 'option' && !e.structural);
  assert.deepEqual(opt.inputs.map((i) => [i.name, i.root]), [['value', 'opt']]);
  assert.equal(r.elements.filter((e) => e.tag === 'option').length, 2);
});
