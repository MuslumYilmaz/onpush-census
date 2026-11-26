// @expect SubscribeMarkForCheckComponent ready -- plain write in subscribe followed by markForCheck (docs: "marked for check, for example with ChangeDetectorRef.markForCheck")
// @expect AwaitMarkForCheckComponent ready -- write after await followed by markForCheck in the same method
// @expect TapMarkForCheckComponent ready -- write inside tap() followed by markForCheck
// @expect PromiseThenMarkForCheckComponent ready -- write in .then followed by markForCheck
// @expect SubscribeSideEffectOnlyComponent ready -- the subscribe callback writes nothing on the component
// @expect SubscribeCallsMethodUnrenderedComponent ready -- the method called from subscribe writes a field the template never reads
// @expect OutputEmitInTimerComponent ready -- emitting an output from a timer is not a field write
// @expect SubscribeObserverMarkForCheckComponent ready -- observer object form with markForCheck in next
import { Component, ChangeDetectorRef, EventEmitter, Output, inject } from '@angular/core';
import { tap } from 'rxjs';
import { ApiService, DataService } from './shared';

@Component({ selector: 'app-subscribe-mfc', template: `{{ value }}` })
export class SubscribeMarkForCheckComponent {
  value = '';
  private data = inject(DataService);
  constructor(private cdr: ChangeDetectorRef) {}
  ngOnInit() { this.data.items$.subscribe((v) => { this.value = v.join(','); this.cdr.markForCheck(); }); }
}

@Component({ selector: 'app-await-mfc', template: `{{ rows.length }}` })
export class AwaitMarkForCheckComponent {
  rows: string[] = [];
  constructor(private api: ApiService, private cdr: ChangeDetectorRef) {}
  async load() { const v = await this.api.fetch(); this.rows = v; this.cdr.markForCheck(); }
}

@Component({ selector: 'app-tap-mfc', template: `{{ x }}` })
export class TapMarkForCheckComponent {
  x = 0;
  private data = inject(DataService);
  constructor(private cdr: ChangeDetectorRef) {}
  ngOnInit() { this.data.items$.pipe(tap((v) => { this.x = v.length; this.cdr.markForCheck(); })).subscribe(); }
}

@Component({ selector: 'app-then-mfc', template: `{{ rows.length }}` })
export class PromiseThenMarkForCheckComponent {
  rows: string[] = [];
  constructor(private api: ApiService, private cdr: ChangeDetectorRef) {}
  ngOnInit() { this.api.fetch().then((v) => { this.rows = v; this.cdr.markForCheck(); }); }
}

@Component({ selector: 'app-subscribe-side-effect', template: `{{ label }}` })
export class SubscribeSideEffectOnlyComponent {
  label = 'fixed';
  private data = inject(DataService);
  ngOnInit() { this.data.items$.subscribe((v) => this.data.store(v)); }
}

@Component({ selector: 'app-subscribe-unrendered-method', template: `{{ label }}` })
export class SubscribeCallsMethodUnrenderedComponent {
  label = 'fixed';
  private lastSeen: string[] = [];
  private data = inject(DataService);
  ngOnInit() { this.data.items$.subscribe((v) => this.track(v)); }
  private track(v: string[]) { this.lastSeen = v; }
}

@Component({ selector: 'app-output-timer', template: `<p>waiting</p>` })
export class OutputEmitInTimerComponent {
  @Output() done = new EventEmitter<boolean>();
  ngOnInit() { setTimeout(() => this.done.emit(true), 50); }
}

@Component({ selector: 'app-observer-mfc', template: `{{ value }}` })
export class SubscribeObserverMarkForCheckComponent {
  value = '';
  private data = inject(DataService);
  constructor(private cdr: ChangeDetectorRef) {}
  ngOnInit() { this.data.items$.subscribe({ next: (v) => { this.value = v[0]; this.cdr.markForCheck(); }, error: () => {} }); }
}
