import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeClass, findClass, parseSource } from '../scripts/lib/classinfo.mjs';

const analyze = (src) => { const sf = parseSource('x.ts', src); return analyzeClass(findClass(sf, 'C'), sf); };
const writesOf = (info, field) => info.writes.filter((w) => w.field === field);

test('field kinds', () => {
  const info = analyze(`class C {
    count = signal(0); total = computed(() => 1); name = input.required<string>(); value = model(0);
    @Input() legacy = 1; @Output() done = new EventEmitter<void>(); items$: Observable<number>; list: string[] = []; readonly max = 10;
    ref = viewChild('x'); svc = inject(Svc); handler = () => {}; constructor(private http: HttpClient, public store: Store) {}
  }`);
  const k = Object.fromEntries(Object.entries(info.fields).map(([n, f]) => [n, f.kind]));
  assert.deepEqual(k, { count: 'signal', total: 'signal', name: 'input', value: 'input', legacy: 'input-decorator', done: 'output', items$: 'observable', list: 'plain', max: 'constant', ref: 'query', svc: 'injected', handler: 'arrow-method', http: 'injected', store: 'injected' });
});

test('write contexts: method, subscribe, timer, promise, listener, after await, rxjs operator', () => {
  const info = analyze(`class C {
    a = 0; b = 0; c = 0; d = 0; e = 0; f = 0; g = 0;
    ngOnInit() { this.a = 1; this.svc.data$.subscribe((v) => { this.b = v; }); setTimeout(() => this.c++, 10); fetch(u).then(() => { this.d = 2; }); window.addEventListener('resize', () => { this.e = 3; }); }
    async load() { this.f = 1; await this.svc.load(); this.g = 2; }
    stream() { return this.src$.pipe(tap((v) => { this.a = v; })); }
  }`);
  assert.equal(writesOf(info, 'a')[0].context.kind, 'method');
  assert.equal(writesOf(info, 'a')[0].context.method, 'ngOnInit');
  assert.equal(writesOf(info, 'b')[0].context.kind, 'subscribe');
  assert.equal(writesOf(info, 'c')[0].context.kind, 'timer');
  assert.equal(writesOf(info, 'd')[0].context.kind, 'promise');
  assert.equal(writesOf(info, 'e')[0].context.kind, 'listener');
  assert.equal(writesOf(info, 'f')[0].context.kind, 'method');
  assert.equal(writesOf(info, 'g')[0].context.kind, 'after-await');
  assert.equal(writesOf(info, 'a')[1].context.kind, 'rxjs-operator');
});

test('array iteration callbacks are transparent, object-form subscribe is async, markForCheck neutralizes', () => {
  const info = analyze(`class C {
    a = 0; b = 0; c = 0;
    run() { this.items.forEach((i) => { this.a += i; }); this.obs$.subscribe({ next: (v) => { this.b = v; } }); this.src$.subscribe((v) => { this.c = v; this.cdr.markForCheck(); }); }
  }`);
  assert.equal(writesOf(info, 'a')[0].context.kind, 'method');
  assert.equal(writesOf(info, 'b')[0].context.kind, 'subscribe');
  assert.equal(writesOf(info, 'b')[0].neutralized, false);
  assert.equal(writesOf(info, 'c')[0].neutralized, true);
});

test('mutations: push, index assignment, nested property, Object.assign; signal set is not a mutation', () => {
  const info = analyze(`class C {
    list: number[] = []; user = { name: '' }; map = new Map(); count = signal(0);
    go() { this.list.push(1); this.list[0] = 2; this.user.name = 'x'; Object.assign(this.user, { name: 'y' }); this.map.set('k', 1); this.count.set(5); this.list = []; }
  }`);
  const ops = info.writes.map((w) => [w.field, w.access, w.op]);
  assert.deepEqual(ops, [['list', 'mutate', '.push()'], ['list', 'mutate', '='], ['user', 'mutate', '='], ['user', 'mutate', 'Object.assign'], ['map', 'mutate', '.set()'], ['list', 'assign', '=']]);
});

test('methods invoked from async callbacks make their writes async, including by reference', () => {
  const info = analyze(`class C {
    a = 0; b = 0; c = 0;
    ngOnInit() { this.src$.subscribe((v) => this.apply(v)); this.other$.subscribe(this.onOther); this.third$.subscribe(this.onThird.bind(this)); }
    apply(v) { this.a = v; this.deeper(); }
    deeper() { this.b = 1; }
    onOther = (v) => { this.c = v; };
    onThird(v) { this.c = v; }
    onClick() { this.a = 0; }
  }`);
  assert.equal(writesOf(info, 'a')[0].context.asyncVia, 'subscribe:call');
  assert.equal(writesOf(info, 'b')[0].context.asyncVia, 'subscribe:call');
  assert.equal(writesOf(info, 'c')[0].context.kind, 'method');
  assert.equal(writesOf(info, 'c')[0].context.asyncVia, 'subscribe:ref');
  assert.equal(writesOf(info, 'c')[1].context.asyncVia, 'subscribe:ref');
  assert.equal(writesOf(info, 'a')[1].context.asyncVia, undefined);
});

test('manual change detection, createComponent and instance assignments are recorded', () => {
  const info = analyze(`class C {
    open() { const ref = this.vcr.createComponent(DialogComponent); ref.instance.title = 'x'; this.cdr.detach(); this.cdr.detectChanges(); }
  }`);
  assert.deepEqual(info.manualCd.map((m) => m.kind), ['detach', 'detectChanges']);
  assert.equal(info.createComponentCalls[0].className, 'DialogComponent');
  assert.equal(info.instanceAssignments.length, 1);
});

test('method reads and calls are collected for template expansion; getters too', () => {
  const info = analyze(`class C {
    get total() { return this.price * this.qty + this.fees(); }
    fees() { return this.extra; }
    set total(v) { this.price = v; }
  }`);
  assert.deepEqual(info.methods.total.reads.sort(), ['price', 'qty']);
  assert.deepEqual(info.methods.total.calls, ['fees']);
  assert.deepEqual(info.methods.fees.reads, ['extra']);
  assert.equal(info.methods['set total'].kind, 'setter');
});

test('object-literal callbacks are stored callbacks; IIFEs run synchronously; async IIFE after await is async', () => {
  const info = analyze(`class C {
    a = 0; b = 0; c = 0; d = 0;
    setup() { this.options = { onChange: () => { this.a = 1; } }; (() => { this.b = 2; })(); (async () => { await this.load(); this.c = 3; })(); this.src$.subscribe({ next: () => { this.d = 4; } }); }
  }`);
  assert.equal(writesOf(info, 'a')[0].context.kind, 'stored-callback');
  assert.equal(writesOf(info, 'b')[0].context.kind, 'method');
  assert.equal(writesOf(info, 'c')[0].context.kind, 'after-await');
  assert.equal(writesOf(info, 'd')[0].context.kind, 'subscribe');
});
