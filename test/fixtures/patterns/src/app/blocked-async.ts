// @expect SubscribeWriteComponent blocked rule=R1-async-write -- plain field written in a subscribe callback; nothing marks the view
// @expect TimerWriteComponent blocked rule=R1-async-write -- setTimeout callback writes a rendered field
// @expect IntervalWriteComponent blocked rule=R1-async-write -- setInterval increments a rendered field
// @expect PromiseThenWriteComponent blocked rule=R1-async-write -- .then callback writes a rendered field
// @expect AfterAwaitWriteComponent blocked rule=R1-async-write -- write after await runs in a microtask, outside any event
// @expect ForAwaitMutateComponent blocked rule=R1-async-write -- for await loop body mutates a rendered array
// @expect RxjsTapWriteComponent blocked rule=R1-async-write -- tap() operator callback writes a rendered field
// @expect AddEventListenerWriteComponent blocked rule=R1-async-write -- a DOM listener added by hand is not an Angular event binding
// @expect OnloadListenerWriteComponent blocked rule=R1-async-write -- img.onload assignment is a listener
// @expect EffectWritesPlainFieldComponent blocked rule=R1-async-write -- an effect writing a plain field does not mark the view (docs: avoid using effects for propagation of state changes)
// @expect WebSocketOnMessageComponent blocked rule=R1-async-write -- socket onmessage listener writes a rendered field
// @expect SubscribeViaMethodCallComponent blocked rule=R1-async-write -- the method called from subscribe writes the rendered field
// @expect SubscribeMethodRefComponent blocked rule=R1-async-write -- method passed by reference to subscribe writes the rendered field
// @expect ZoneRunInsideTimerComponent blocked rule=R1-async-write -- zone.run does not mark an OnPush view; the timer context stays
// @expect QueueMicrotaskWriteComponent blocked rule=R1-async-write -- queueMicrotask callback writes a rendered field
// @expect RequestAnimationFrameWriteComponent blocked rule=R1-async-write -- rAF callback writes a rendered field
// @expect IntervalObservableComponent blocked rule=R1-async-write -- interval() subscription increments a rendered field
// @expect AfterAwaitMutateComponent blocked rule=R1-async-write -- array push after await
// @expect GetterOverAsyncFieldComponent blocked rule=R1-async-write -- the template reads a getter whose field is written in subscribe
// @expect TemplateCallsMethodReadingAsyncFieldComponent blocked rule=R1-async-write -- the template calls a method that reads a field written in a timer
// @expect StoredCallbackPassedToApiComponent blocked rule=R1-async-write -- a callback handed to an unknown API is treated as asynchronous (conservative policy)
// @expect UnknownCallbackWriteComponent blocked rule=R1-async-write flag=unknown-callback -- an inline callback to an unknown API is treated as asynchronous and counted in the sensitivity figure
// @expect FromEventSubscribeComponent blocked rule=R1-async-write -- fromEvent subscription writes a rendered field
// @expect SubscribeInConstructorComponent blocked rule=R1-async-write -- subscribe in the constructor
// @expect NestedSubscribeInForEachComponent blocked rule=R1-async-write -- subscribe nested in a synchronous forEach still runs later
// @expect AsyncArrowPropertyAfterAwaitComponent blocked rule=R1-async-write -- async arrow property writes after await
// @expect TakeUntilSubscribeComponent blocked rule=R1-async-write -- pipe(takeUntil) then subscribe writing a rendered field
// @expect StoreSelectSubscribeComponent blocked rule=R1-async-write -- store.select(...).subscribe writing a rendered field
// @expect NestedPathWriteInSubscribeComponent blocked rule=R1-async-write -- subscribe writes state.items while the template reads state.items.length
// @expect ElementAccessWriteInTimerComponent blocked rule=R1-async-write -- timer writes flags['a'] while the template reads flags
// @expect DestructuringAfterAwaitComponent blocked rule=R1-async-write -- array destructuring assignment to this.a and this.b after await
// @expect ObjectDestructuringInSubscribeComponent blocked rule=R1-async-write -- object destructuring assignment into this.name inside subscribe
// @expect ObserverNextWriteComponent blocked rule=R1-async-write -- observer object form; next writes a rendered field
// @expect PromiseAllThenComponent blocked rule=R1-async-write -- Promise.all(...).then writes rendered fields
// @expect AsyncIifeComponent blocked rule=R1-async-write -- async IIFE writes after await
// @expect ChainedAssignmentInSubscribeComponent blocked rule=R1-async-write -- chained assignment inside subscribe
// @expect AssignAwaitDirectComponent blocked rule=R1-async-write -- this.rows = await ...: the write happens after the await resolves
// @expect AwaitInArgumentComponent blocked rule=R1-async-write -- the await sits inside the right-hand side
import { Component, NgZone, effect, inject, signal } from '@angular/core';
import { fromEvent, interval, takeUntil, tap, Subject } from 'rxjs';
import { ApiService, DataService } from './shared';

@Component({ selector: 'app-subscribe-write', template: `{{ items.length }}` })
export class SubscribeWriteComponent {
  items: string[] = [];
  private data = inject(DataService);
  ngOnInit() { this.data.items$.subscribe((v) => { this.items = v; }); }
}

@Component({ selector: 'app-timer-write', template: `{{ ready }}` })
export class TimerWriteComponent {
  ready = false;
  ngOnInit() { setTimeout(() => { this.ready = true; }, 100); }
}

@Component({ selector: 'app-interval-write', template: `{{ seconds }}` })
export class IntervalWriteComponent {
  seconds = 0;
  ngOnInit() { setInterval(() => this.seconds++, 1000); }
}

@Component({ selector: 'app-then-write', template: `{{ rows.length }}` })
export class PromiseThenWriteComponent {
  rows: string[] = [];
  constructor(private api: ApiService) {}
  ngOnInit() { this.api.fetch().then((v) => { this.rows = v; }); }
}

@Component({ selector: 'app-after-await', template: `{{ rows.length }}` })
export class AfterAwaitWriteComponent {
  rows: string[] = [];
  constructor(private api: ApiService) {}
  async ngOnInit() { const v = await this.api.fetch(); this.rows = v; }
}

@Component({ selector: 'app-for-await', template: `{{ rows.length }}` })
export class ForAwaitMutateComponent {
  rows: string[] = [];
  async load(src: AsyncIterable<string>) { for await (const x of src) { this.rows.push(x); } }
}

@Component({ selector: 'app-tap-write', template: `{{ x }}` })
export class RxjsTapWriteComponent {
  x = 0;
  private data = inject(DataService);
  ngOnInit() { this.data.items$.pipe(tap((v) => { this.x = v.length; })).subscribe(); }
}

@Component({ selector: 'app-add-listener', template: `{{ width }}` })
export class AddEventListenerWriteComponent {
  width = 0;
  ngOnInit() { window.addEventListener('resize', () => { this.width = window.innerWidth; }); }
}

@Component({ selector: 'app-onload', template: `{{ loaded }}` })
export class OnloadListenerWriteComponent {
  loaded = false;
  ngOnInit() { const img = new Image(); img.onload = () => { this.loaded = true; }; img.src = 'x.png'; }
}

@Component({ selector: 'app-effect-plain', template: `{{ plain }}` })
export class EffectWritesPlainFieldComponent {
  count = signal(1);
  plain = 0;
  constructor() { effect(() => { this.plain = this.count() * 2; }); }
}

@Component({ selector: 'app-ws', template: `{{ last }}` })
export class WebSocketOnMessageComponent {
  last = '';
  ngOnInit() { const ws = new WebSocket('wss://x'); ws.onmessage = (e) => { this.last = e.data; }; }
}

@Component({ selector: 'app-subscribe-via-method', template: `{{ items.length }}` })
export class SubscribeViaMethodCallComponent {
  items: string[] = [];
  private data = inject(DataService);
  ngOnInit() { this.data.items$.subscribe((v) => this.apply(v)); }
  private apply(v: string[]) { this.items = v; }
}

@Component({ selector: 'app-subscribe-method-ref', template: `{{ items.length }}` })
export class SubscribeMethodRefComponent {
  items: string[] = [];
  private data = inject(DataService);
  ngOnInit() { this.data.items$.subscribe(this.apply.bind(this)); }
  private apply(v: string[]) { this.items = v; }
}

@Component({ selector: 'app-zone-run-timer', template: `{{ x }}` })
export class ZoneRunInsideTimerComponent {
  x = 0;
  constructor(private zone: NgZone) {}
  ngOnInit() { setTimeout(() => this.zone.run(() => { this.x = 1; })); }
}

@Component({ selector: 'app-microtask', template: `{{ x }}` })
export class QueueMicrotaskWriteComponent {
  x = 0;
  ngOnInit() { queueMicrotask(() => { this.x = 1; }); }
}

@Component({ selector: 'app-raf', template: `{{ frame }}` })
export class RequestAnimationFrameWriteComponent {
  frame = 0;
  ngOnInit() { requestAnimationFrame(() => { this.frame++; }); }
}

@Component({ selector: 'app-interval-observable', template: `{{ tick }}` })
export class IntervalObservableComponent {
  tick = 0;
  ngOnInit() { interval(1000).subscribe(() => this.tick++); }
}

@Component({ selector: 'app-after-await-mutate', template: `{{ list.length }}` })
export class AfterAwaitMutateComponent {
  list: string[] = [];
  constructor(private api: ApiService) {}
  async more() { const v = await this.api.fetch(); this.list.push(...v); }
}

@Component({ selector: 'app-getter-async', template: `{{ summary }}` })
export class GetterOverAsyncFieldComponent {
  private rows: string[] = [];
  private data = inject(DataService);
  get summary() { return `${this.rows.length} rows`; }
  ngOnInit() { this.data.items$.subscribe((v) => { this.rows = v; }); }
}

@Component({ selector: 'app-method-async', template: `{{ fmt() }}` })
export class TemplateCallsMethodReadingAsyncFieldComponent {
  private x = 0;
  fmt() { return `${this.x}`; }
  ngOnInit() { setTimeout(() => { this.x = 1; }); }
}

@Component({ selector: 'app-stored-callback', template: `{{ x }}` })
export class StoredCallbackPassedToApiComponent {
  x = 0;
  private data = inject(DataService);
  ngOnInit() { const cb = (v: string[]) => { this.x = v.length; }; this.data.load(cb); }
}

@Component({ selector: 'app-unknown-callback', template: `{{ x }}` })
export class UnknownCallbackWriteComponent {
  x = 0;
  private data = inject(DataService);
  ngOnInit() { this.data.load((v) => { this.x = v.length; }); }
}

@Component({ selector: 'app-from-event', template: `{{ clicks }}` })
export class FromEventSubscribeComponent {
  clicks = 0;
  ngOnInit() { fromEvent(document, 'click').subscribe(() => { this.clicks++; }); }
}

@Component({ selector: 'app-subscribe-ctor', template: `{{ items.length }}` })
export class SubscribeInConstructorComponent {
  items: string[] = [];
  constructor(data: DataService) { data.items$.subscribe((v) => { this.items = v; }); }
}

@Component({ selector: 'app-nested-subscribe', template: `{{ map | json }}` })
export class NestedSubscribeInForEachComponent {
  map: Record<string, string> = {};
  private data = inject(DataService);
  ngOnInit() { ['a', 'b'].forEach((id) => this.data.get(id).subscribe((v) => { this.map[id] = v; })); }
}

@Component({ selector: 'app-async-arrow-prop', template: `{{ rows.length }}` })
export class AsyncArrowPropertyAfterAwaitComponent {
  rows: string[] = [];
  private api = inject(ApiService);
  load = async () => { const v = await this.api.fetch(); this.rows = v; };
}

@Component({ selector: 'app-take-until', template: `{{ items.length }}` })
export class TakeUntilSubscribeComponent {
  items: string[] = [];
  private destroy$ = new Subject<void>();
  private data = inject(DataService);
  ngOnInit() { this.data.items$.pipe(takeUntil(this.destroy$)).subscribe((v) => { this.items = v; }); }
}

@Component({ selector: 'app-store-select', template: `{{ items.length }}` })
export class StoreSelectSubscribeComponent {
  items: string[] = [];
  constructor(private store: any) {}
  ngOnInit() { this.store.select('items').subscribe((v: string[]) => { this.items = v; }); }
}

@Component({ selector: 'app-nested-path', template: `{{ state.items.length }}` })
export class NestedPathWriteInSubscribeComponent {
  state = { items: [] as string[] };
  private data = inject(DataService);
  ngOnInit() { this.data.items$.subscribe((v) => { this.state.items = v; }); }
}

@Component({ selector: 'app-element-access', template: `{{ flags['a'] }}` })
export class ElementAccessWriteInTimerComponent {
  flags: Record<string, boolean> = {};
  ngOnInit() { setTimeout(() => { this.flags['a'] = true; }); }
}

@Component({ selector: 'app-destructuring', template: `{{ a }} {{ b }}` })
export class DestructuringAfterAwaitComponent {
  a: string[] = [];
  b: string[] = [];
  private api = inject(ApiService);
  async ngOnInit() { [this.a, this.b] = await Promise.all([this.api.fetch(), this.api.fetch()]); }
}

@Component({ selector: 'app-object-destructuring', template: `{{ name }}` })
export class ObjectDestructuringInSubscribeComponent {
  name = '';
  private data = inject(DataService);
  ngOnInit() { this.data.items$.subscribe((v) => { ({ 0: this.name } = v); }); }
}

@Component({ selector: 'app-observer-next', template: `{{ value }}` })
export class ObserverNextWriteComponent {
  value = '';
  private data = inject(DataService);
  ngOnInit() { this.data.items$.subscribe({ next: (v) => { this.value = v[0]; } }); }
}

@Component({ selector: 'app-promise-all', template: `{{ a.length }} {{ b.length }}` })
export class PromiseAllThenComponent {
  a: string[] = [];
  b: string[] = [];
  private api = inject(ApiService);
  ngOnInit() { Promise.all([this.api.fetch(), this.api.fetch()]).then(([a, b]) => { this.a = a; this.b = b; }); }
}

@Component({ selector: 'app-async-iife', template: `{{ rows.length }}` })
export class AsyncIifeComponent {
  rows: string[] = [];
  private api = inject(ApiService);
  ngOnInit() { (async () => { const v = await this.api.fetch(); this.rows = v; })(); }
}

@Component({ selector: 'app-chained', template: `{{ a }} {{ b }}` })
export class ChainedAssignmentInSubscribeComponent {
  a = '';
  b = '';
  private data = inject(DataService);
  ngOnInit() { this.data.items$.subscribe((v) => { this.a = this.b = v[0]; }); }
}

@Component({ selector: 'app-assign-await', template: `{{ rows.length }}` })
export class AssignAwaitDirectComponent {
  rows: string[] = [];
  private api = inject(ApiService);
  async ngOnInit() { this.rows = await this.api.fetch(); }
}

@Component({ selector: 'app-await-in-arg', template: `{{ count }}` })
export class AwaitInArgumentComponent {
  count = 0;
  private api = inject(ApiService);
  async ngOnInit() { this.count = this.size(await this.api.fetch()); }
  private size(v: string[]) { return v.length; }
}
