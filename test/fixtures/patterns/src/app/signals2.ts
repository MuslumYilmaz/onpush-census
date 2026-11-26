// @expect EffectFromInputComponent ready notes=effect-driven-by-rendered-signals -- the effect reads only the user input signal; the input change marks this view and the effect runs before the template
// @expect EffectFromTemplateSignalComponent ready notes=effect-driven-by-rendered-signals -- the effect reads only count, which the template reads; a count change refreshes this view and runs the effect first
// @expect EffectFromServiceSignalComponent blocked rule=R1-async-write -- the effect reads a service signal the template never reads; it can run without this view being refreshed
// @expect EffectViaMethodFromInputComponent ready notes=effect-driven-by-rendered-signals -- the method the effect calls writes the field; the effect depends only on the title input
// @expect AliasedServiceSignalComponent ready -- announcement aliases the service's signal; set() in a timer is a signal write
// @expect SignalSetBoundToChildParentComponent ready -- settings.tileset.set() replaces the signal's value; nothing is mutated in place
// @expect ChildOfSignalSetParentComponent ready -- its input receives the signal's new value through the binding
// @expect MapSetInSubscribeComponent blocked rule=R1-async-write -- a two-argument Map.set in a subscribe callback mutates the rendered map
// @expect SignalBumpViaMethodComponent ready notes=signal-written-in-same-callback -- the callback calls bump(), which updates a signal the template reads through selectedCount()
// @expect SignalFormWriteComponent ready -- form() from @angular/forms/signals is signal-backed; value.set() is a signal write
import { Component, Input, effect, inject, input, signal } from '@angular/core';
import { form } from '@angular/forms/signals';
import { DataService, SettingsService, StateService } from './shared';

@Component({ selector: 'app-effect-from-input', template: `{{ label }}` })
export class EffectFromInputComponent {
  user = input.required<{ name: string }>();
  label = '';
  constructor() { effect(() => { this.label = this.user().name; }); }
}

@Component({ selector: 'app-effect-from-template-signal', template: `{{ count() }} {{ double }}` })
export class EffectFromTemplateSignalComponent {
  count = signal(0);
  double = 0;
  constructor() { effect(() => { this.double = this.count() * 2; }); }
}

@Component({ selector: 'app-effect-from-service-signal', template: `{{ plain }}` })
export class EffectFromServiceSignalComponent {
  plain = 0;
  private state = inject(StateService);
  constructor() { effect(() => { this.plain = this.state.counter(); }); }
}

@Component({ selector: 'app-effect-via-method', template: `{{ caption }}` })
export class EffectViaMethodFromInputComponent {
  title = input('');
  caption = '';
  constructor() { effect(() => { this.apply(this.title()); }); }
  private apply(t: string) { this.caption = t.toUpperCase(); }
}

@Component({ selector: 'app-aliased-service-signal', template: `{{ announcement() }}` })
export class AliasedServiceSignalComponent {
  announcement = inject(StateService).announcement;
  ngOnInit() { setTimeout(() => { this.announcement.set('ready'); }); }
}

@Component({ selector: 'app-child-of-signal-set', template: `{{ tileset }}` })
export class ChildOfSignalSetParentComponent { @Input() tileset = ''; }

@Component({ selector: 'app-signal-set-parent', imports: [ChildOfSignalSetParentComponent], template: `<app-child-of-signal-set [tileset]="settings.tileset()"></app-child-of-signal-set><button (click)="pick('b')">b</button>` })
export class SignalSetBoundToChildParentComponent {
  settings = inject(SettingsService);
  pick(t: string) { this.settings.tileset.set(t); }
}

@Component({ selector: 'app-map-set', template: `{{ cache.size }}` })
export class MapSetInSubscribeComponent {
  cache = new Map<string, string>();
  private data = inject(DataService);
  ngOnInit() { this.data.items$.subscribe((v) => { this.cache.set('k', v[0]); }); }
}

@Component({ selector: 'app-signal-bump', template: `{{ selectedCount() }}` })
export class SignalBumpViaMethodComponent {
  rows: string[] = [];
  private version = signal(0);
  private data = inject(DataService);
  selectedCount() { return this.version() > 0 ? this.rows.length : 0; }
  ngOnInit() { this.data.items$.subscribe((v) => { this.rows = v; this.bump(); }); }
  private bump() { this.version.update((n) => n + 1); }
}

@Component({ selector: 'app-signal-form', template: `{{ f.name().value() }}` })
export class SignalFormWriteComponent {
  model = signal({ name: '' });
  f = form(this.model);
  private data = inject(DataService);
  ngOnInit() { this.data.items$.subscribe((v) => { this.f.name().value.set(v[0]); }); }
}
