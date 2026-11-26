// @expect SignalsOnlyComponent ready -- signal, computed and input reads; template re-renders on signal change (docs: "A signal read in the template ... changes")
// @expect SubscribeSetsSignalComponent ready -- the subscribe callback writes a signal, which marks the view
// @expect ToSignalComponent ready -- toSignal turns the stream into a signal
// @expect ModelSignalInTimerComponent ready -- model() write from a timer is a signal write
// @expect EffectSetsSignalComponent ready -- effect writes a signal, not a plain field
// @expect ServiceSignalCallComponent ready -- the template calls a service signal; signal reads are tracked
// @expect AfterNextRenderMarkForCheckComponent ready -- plain write in afterNextRender followed by markForCheck
import { Component, ChangeDetectorRef, afterNextRender, computed, effect, inject, input, model, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { DataService } from './shared';

@Component({ selector: 'app-signals-only', template: `<p>{{ title() }} {{ total() }}</p><button (click)="bump()">+</button>` })
export class SignalsOnlyComponent {
  title = input.required<string>();
  count = signal(0);
  total = computed(() => this.count() * 2);
  bump() { this.count.update((c) => c + 1); }
}

@Component({ selector: 'app-subscribe-sets-signal', template: `@for (i of items(); track i) { <li>{{ i }}</li> }` })
export class SubscribeSetsSignalComponent {
  items = signal<string[]>([]);
  private data = inject(DataService);
  ngOnInit() { this.data.items$.subscribe((v) => this.items.set(v)); }
}

@Component({ selector: 'app-to-signal', template: `{{ rows()?.length }}` })
export class ToSignalComponent {
  private data = inject(DataService);
  rows = toSignal(this.data.items$, { initialValue: [] as string[] });
}

@Component({ selector: 'app-model-timer', template: `{{ value() }}` })
export class ModelSignalInTimerComponent {
  value = model(0);
  ngOnInit() { setTimeout(() => this.value.set(1), 100); }
}

@Component({ selector: 'app-effect-signal', template: `{{ derived() }}` })
export class EffectSetsSignalComponent {
  count = signal(1);
  derived = signal(0);
  constructor() { effect(() => { this.derived.set(this.count() * 2); }); }
}

@Component({ selector: 'app-service-signal-call', template: `{{ data.total() }}` })
export class ServiceSignalCallComponent { data = inject(DataService); }

@Component({ selector: 'app-after-next-render', template: `<div #box>{{ height }}</div>` })
export class AfterNextRenderMarkForCheckComponent {
  height = 0;
  constructor(private cdr: ChangeDetectorRef) {
    afterNextRender(() => { this.height = 42; this.cdr.markForCheck(); });
  }
}
