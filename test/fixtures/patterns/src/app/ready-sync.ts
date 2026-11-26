// @expect EventHandlerWritesComponent ready -- writes happen in template event handlers (docs: "Angular handles an event ... in the subtree's root component")
// @expect SyncInitComponent ready -- fields set synchronously in the constructor and ngOnInit, before the first check
// @expect DecoratorInputComponent ready -- @Input properties and an input setter; set by the parent's template binding
// @expect StaticTemplateComponent ready -- no bindings at all
// @expect SyncCallbacksComponent ready -- forEach/map/filter callbacks run synchronously inside the click handler
// @expect GetterOverSyncFieldComponent ready -- getter over a field written only in an event handler
// @expect HostListenerComponent ready -- @HostListener is an event (docs list @HostListener among the events that mark the subtree)
// @expect TimerWritesUnrenderedFieldComponent ready -- the timer writes a field the template never reads
// @expect ZoneRunInHandlerComponent ready -- zone.run inside a click handler is synchronous
// @expect NgOnChangesWriteComponent ready -- ngOnChanges runs while the parent checks this component
// @expect ArrowPropertyHandlerComponent ready -- arrow-function property used as the click handler
// @expect LocalHelperCalledSyncComponent ready -- a local arrow function that is only called directly inside the handler
// @expect NewPromiseExecutorSyncComponent ready -- the Promise executor body runs synchronously; no callback inside it writes
// @expect SetterInputComponent ready -- @Input setter copies into a field during the parent's binding update
// @expect GetterPassedAsValueComponent ready -- this.rows (a getter) handed to startWith is a value, not a callback; the setter stays synchronous
import { Component, HostListener, Input, NgZone, inject } from '@angular/core';
import { startWith } from 'rxjs';
import { DataService } from './shared';

@Component({ selector: 'app-event-writes', template: `<button (click)="count = count + 1">{{ count }}</button><button (click)="reset()">{{ label }}</button>` })
export class EventHandlerWritesComponent {
  count = 0;
  label = 'x';
  reset() { this.count = 0; this.label = 'reset'; }
}

@Component({ selector: 'app-sync-init', template: `{{ a }} {{ b }}` })
export class SyncInitComponent {
  a = '';
  b = 0;
  constructor() { this.a = 'ctor'; }
  ngOnInit() { this.b = 1; }
}

@Component({ selector: 'app-decorator-input', template: `{{ title }} {{ inner }}` })
export class DecoratorInputComponent {
  @Input() title = '';
  inner = '';
  @Input() set value(v: string) { this.inner = v.trim(); }
}

@Component({ selector: 'app-static', template: `<p>Hello</p>` })
export class StaticTemplateComponent {}

@Component({ selector: 'app-sync-callbacks', template: `{{ total }} {{ names.length }}<button (click)="recompute()">go</button>` })
export class SyncCallbacksComponent {
  items = [{ n: 'a', v: 1 }];
  total = 0;
  names: string[] = [];
  recompute() {
    this.total = 0;
    this.items.forEach((i) => { this.total += i.v; });
    this.names = this.items.filter((i) => i.v > 0).map((i) => i.n);
  }
}

@Component({ selector: 'app-getter-sync', template: `{{ label }}<button (click)="rename('b')">r</button>` })
export class GetterOverSyncFieldComponent {
  private name = 'a';
  get label() { return this.name.toUpperCase(); }
  rename(v: string) { this.name = v; }
}

@Component({ selector: 'app-host-listener', template: `{{ width }}` })
export class HostListenerComponent {
  width = 0;
  @HostListener('window:resize') onResize() { this.width = window.innerWidth; }
}

@Component({ selector: 'app-timer-unrendered', template: `{{ shown }}` })
export class TimerWritesUnrenderedFieldComponent {
  shown = 'static';
  private internalTick = 0;
  ngOnInit() { setTimeout(() => { this.internalTick++; }, 10); }
}

@Component({ selector: 'app-zone-run-handler', template: `{{ x }}<button (click)="go()">go</button>` })
export class ZoneRunInHandlerComponent {
  x = 0;
  constructor(private zone: NgZone) {}
  go() { this.zone.run(() => { this.x = 1; }); }
}

@Component({ selector: 'app-ng-on-changes', template: `{{ label }}` })
export class NgOnChangesWriteComponent {
  @Input() value = 0;
  label = '';
  ngOnChanges() { this.label = `v${this.value}`; }
}

@Component({ selector: 'app-arrow-handler', template: `<button (click)="onClick()">{{ x }}</button>` })
export class ArrowPropertyHandlerComponent {
  x = 0;
  onClick = () => { this.x++; };
}

@Component({ selector: 'app-local-helper', template: `{{ x }}<button (click)="go()">go</button>` })
export class LocalHelperCalledSyncComponent {
  x = 0;
  go() {
    const apply = (v: number) => { this.x = v; };
    apply(1);
    apply(2);
  }
}

@Component({ selector: 'app-new-promise-sync', template: `{{ started }}` })
export class NewPromiseExecutorSyncComponent {
  started = false;
  ngOnInit() {
    const p = new Promise<void>((resolve) => { this.started = true; resolve(); });
    void p;
  }
}

@Component({ selector: 'app-setter-input', template: `{{ shown }}` })
export class SetterInputComponent {
  shown = '';
  @Input() set text(v: string) { this.shown = v ?? ''; }
}

@Component({ selector: 'app-getter-value', template: `{{ rows.length }}` })
export class GetterPassedAsValueComponent {
  private _rows: string[] = [];
  private data = inject(DataService);
  get rows() { return this._rows; }
  set rows(v: string[]) { this._rows = v; }
  stream$ = this.data.items$.pipe(startWith(this.rows));
}
