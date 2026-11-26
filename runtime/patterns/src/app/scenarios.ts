// Runtime proof for the patterns of the OnPush readiness report. Each scenario has an Eager and an OnPush variant of the
// same class, and where the report names a fix, a Fixed variant (OnPush plus the fix). A test clicks "start", waits for the
// asynchronous write, reads the value, then clicks "poke" (a plain template event) and reads it again.
import {
  AfterContentInit, AfterViewInit, ApplicationRef, ChangeDetectionStrategy, ChangeDetectorRef, Component, Directive, Input, ViewChild,
  Type, ViewContainerRef, computed, effect, forwardRef, inject, signal,
} from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { ControlValueAccessor, FormBuilder, FormControl, NG_VALUE_ACCESSOR, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable, tap } from 'rxjs';
import { DataService } from './data.service';

const E = ChangeDetectionStrategy.Eager;
const O = ChangeDetectionStrategy.OnPush;

@Directive()
abstract class Base {
  protected data = inject(DataService);
  protected cdr = inject(ChangeDetectorRef);
  count = 0;
  poke() {}
  abstract start(): void;
}

// 1. field written in a subscribe callback
@Directive()
abstract class P1 extends Base { start() { this.data.items$().subscribe((v) => { this.count = v.length; this.after(); }); } after() {} }
@Component({ selector: 'p1-eager', changeDetection: E, template: `<button data-testid="p1-eager-start" (click)="start()">start</button> <button data-testid="p1-eager-poke" (click)="poke()">poke</button> <span data-testid="p1-eager-value">{{ count }}</span>` }) export class P1Eager extends P1 {}
@Component({ selector: 'p1-onpush', changeDetection: O, template: `<button data-testid="p1-onpush-start" (click)="start()">start</button> <button data-testid="p1-onpush-poke" (click)="poke()">poke</button> <span data-testid="p1-onpush-value">{{ count }}</span>` }) export class P1OnPush extends P1 {}
@Component({ selector: 'p1-fixed', changeDetection: O, template: `<button data-testid="p1-fixed-start" (click)="start()">start</button> <button data-testid="p1-fixed-poke" (click)="poke()">poke</button> <span data-testid="p1-fixed-value">{{ count }}</span>` }) export class P1Fixed extends P1 { override after() { this.cdr.markForCheck(); } }

// 2. field written inside an RxJS operator; fixed = the same tap inside a stream the async pipe consumes
@Directive()
abstract class P2 extends Base { start() { this.data.items$().pipe(tap((v) => { this.count = v.length; })).subscribe(); } }
@Component({ selector: 'p2-eager', changeDetection: E, template: `<button data-testid="p2-eager-start" (click)="start()">start</button> <button data-testid="p2-eager-poke" (click)="poke()">poke</button> <span data-testid="p2-eager-value">{{ count }}</span>` }) export class P2Eager extends P2 {}
@Component({ selector: 'p2-onpush', changeDetection: O, template: `<button data-testid="p2-onpush-start" (click)="start()">start</button> <button data-testid="p2-onpush-poke" (click)="poke()">poke</button> <span data-testid="p2-onpush-value">{{ count }}</span>` }) export class P2OnPush extends P2 {}
@Component({ selector: 'p2-fixed', changeDetection: O, imports: [AsyncPipe], template: `<button data-testid="p2-fixed-start" (click)="start()">start</button> <button data-testid="p2-fixed-poke" (click)="poke()">poke</button> <span data-testid="p2-fixed-value">{{ count }}{{ vm$ | async }}</span>` })
export class P2Fixed extends Base { vm$: Observable<string[]> | null = null; start() { this.vm$ = this.data.items$().pipe(tap((v) => { this.count = v.length; })); } }

// 3. field written after an await; fixed = a signal
@Directive()
abstract class P3 extends Base { async start() { const v = await this.data.fetch(); this.count = v.length; } }
@Component({ selector: 'p3-eager', changeDetection: E, template: `<button data-testid="p3-eager-start" (click)="start()">start</button> <button data-testid="p3-eager-poke" (click)="poke()">poke</button> <span data-testid="p3-eager-value">{{ count }}</span>` }) export class P3Eager extends P3 {}
@Component({ selector: 'p3-onpush', changeDetection: O, template: `<button data-testid="p3-onpush-start" (click)="start()">start</button> <button data-testid="p3-onpush-poke" (click)="poke()">poke</button> <span data-testid="p3-onpush-value">{{ count }}</span>` }) export class P3OnPush extends P3 {}
@Component({ selector: 'p3-fixed', changeDetection: O, template: `<button data-testid="p3-fixed-start" (click)="start()">start</button> <button data-testid="p3-fixed-poke" (click)="poke()">poke</button> <span data-testid="p3-fixed-value">{{ n() }}</span>` })
export class P3Fixed extends Base { n = signal(0); async start() { const v = await this.data.fetch(); this.n.set(v.length); } }

// 4. field written in a .then callback
@Directive()
abstract class P4 extends Base { start() { this.data.fetch().then((v) => { this.count = v.length; this.after(); }); } after() {} }
@Component({ selector: 'p4-eager', changeDetection: E, template: `<button data-testid="p4-eager-start" (click)="start()">start</button> <button data-testid="p4-eager-poke" (click)="poke()">poke</button> <span data-testid="p4-eager-value">{{ count }}</span>` }) export class P4Eager extends P4 {}
@Component({ selector: 'p4-onpush', changeDetection: O, template: `<button data-testid="p4-onpush-start" (click)="start()">start</button> <button data-testid="p4-onpush-poke" (click)="poke()">poke</button> <span data-testid="p4-onpush-value">{{ count }}</span>` }) export class P4OnPush extends P4 {}
@Component({ selector: 'p4-fixed', changeDetection: O, template: `<button data-testid="p4-fixed-start" (click)="start()">start</button> <button data-testid="p4-fixed-poke" (click)="poke()">poke</button> <span data-testid="p4-fixed-value">{{ count }}</span>` }) export class P4Fixed extends P4 { override after() { this.cdr.markForCheck(); } }

// 5. parent mutates an object it binds to a child (the child is OnPush in every variant; the parent's strategy is the variable)
@Component({ selector: 'p5-child-eager', changeDetection: E, template: '{{ rows.length }}' }) export class P5ChildEager { @Input() rows: string[] = []; }
@Component({ selector: 'p5-child-onpush', changeDetection: O, template: '{{ rows.length }}' }) export class P5ChildOnPush { @Input() rows: string[] = []; }
@Directive()
abstract class P5 { rows: string[] = []; poke() {} start() { this.rows.push('x'); } }
@Component({ selector: 'p5-eager', changeDetection: E, imports: [P5ChildEager], template: `<button data-testid="p5-eager-start" (click)="start()">start</button> <button data-testid="p5-eager-poke" (click)="poke()">poke</button> <span data-testid="p5-eager-value"><p5-child-eager [rows]="rows" /></span>` }) export class P5Eager extends P5 {}
@Component({ selector: 'p5-onpush', changeDetection: E, imports: [P5ChildOnPush], template: `<button data-testid="p5-onpush-start" (click)="start()">start</button> <button data-testid="p5-onpush-poke" (click)="poke()">poke</button> <span data-testid="p5-onpush-value"><p5-child-onpush [rows]="rows" /></span>` }) export class P5OnPush extends P5 {}
@Component({ selector: 'p5-fixed', changeDetection: E, imports: [P5ChildOnPush], template: `<button data-testid="p5-fixed-start" (click)="start()">start</button> <button data-testid="p5-fixed-poke" (click)="poke()">poke</button> <span data-testid="p5-fixed-value"><p5-child-onpush [rows]="rows" /></span>` }) export class P5Fixed extends P5 { override start() { this.rows = [...this.rows, 'x']; } }

// 7. field written in a timer; fixed = a signal
@Directive()
abstract class P7 extends Base { start() { setTimeout(() => { this.count = 3; }, this.data.delay); } }
@Component({ selector: 'p7-eager', changeDetection: E, template: `<button data-testid="p7-eager-start" (click)="start()">start</button> <button data-testid="p7-eager-poke" (click)="poke()">poke</button> <span data-testid="p7-eager-value">{{ count }}</span>` }) export class P7Eager extends P7 {}
@Component({ selector: 'p7-onpush', changeDetection: O, template: `<button data-testid="p7-onpush-start" (click)="start()">start</button> <button data-testid="p7-onpush-poke" (click)="poke()">poke</button> <span data-testid="p7-onpush-value">{{ count }}</span>` }) export class P7OnPush extends P7 {}
@Component({ selector: 'p7-fixed', changeDetection: O, template: `<button data-testid="p7-fixed-start" (click)="start()">start</button> <button data-testid="p7-fixed-poke" (click)="poke()">poke</button> <span data-testid="p7-fixed-value">{{ n() }}</span>` })
export class P7Fixed extends Base { n = signal(0); start() { setTimeout(() => { this.n.set(3); }, this.data.delay); } }

// 8. effect writing a plain field, where the effect's only dependency is a signal the template does not read
@Directive()
abstract class P8 extends Base {
  src = signal(0); plain = 0;
  constructor() { super(); effect(() => { this.plain = this.src() * 2; }); }
  start() { setTimeout(() => { this.src.set(2); }, this.data.delay); }
}
@Component({ selector: 'p8-eager', changeDetection: E, template: `<button data-testid="p8-eager-start" (click)="start()">start</button> <button data-testid="p8-eager-poke" (click)="poke()">poke</button> <span data-testid="p8-eager-value">{{ plain }}</span>` }) export class P8Eager extends P8 {}
@Component({ selector: 'p8-onpush', changeDetection: O, template: `<button data-testid="p8-onpush-start" (click)="start()">start</button> <button data-testid="p8-onpush-poke" (click)="poke()">poke</button> <span data-testid="p8-onpush-value">{{ plain }}</span>` }) export class P8OnPush extends P8 {}
// 8b. the same effect, but the template also reads the dependency: the signal change refreshes the view and the effect runs first
@Component({ selector: 'p8-fixed', changeDetection: O, template: `<button data-testid="p8-fixed-start" (click)="start()">start</button> <button data-testid="p8-fixed-poke" (click)="poke()">poke</button> <span data-testid="p8-fixed-value">{{ plain }}<i hidden>{{ src() }}</i></span>` }) export class P8Fixed extends P8 {}

// 9. writeValue() in a ControlValueAccessor (the accessor is OnPush in every variant; the parent sets the control later)
@Component({ selector: 'p9-cva-eager', changeDetection: E, template: '{{ value }}', providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => P9CvaEager), multi: true }] })
export class P9CvaEager implements ControlValueAccessor { value = ''; writeValue(v: string) { this.value = v ?? ''; } registerOnChange() {} registerOnTouched() {} }
@Component({ selector: 'p9-cva', changeDetection: O, template: '{{ value }}', providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => P9Cva), multi: true }] })
export class P9Cva implements ControlValueAccessor { value = ''; writeValue(v: string) { this.value = v ?? ''; } registerOnChange() {} registerOnTouched() {} }
@Component({ selector: 'p9-cva-fixed', changeDetection: O, template: '{{ value }}', providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => P9CvaFixed), multi: true }] })
export class P9CvaFixed implements ControlValueAccessor { private cdr = inject(ChangeDetectorRef); value = ''; writeValue(v: string) { this.value = v ?? ''; this.cdr.markForCheck(); } registerOnChange() {} registerOnTouched() {} }
@Directive()
abstract class P9 { protected data = inject(DataService); ctrl = new FormControl(''); poke() {} start() { setTimeout(() => this.ctrl.setValue('hello'), this.data.delay); } }
@Component({ selector: 'p9-eager', changeDetection: E, imports: [ReactiveFormsModule, P9CvaEager], template: `<button data-testid="p9-eager-start" (click)="start()">start</button> <button data-testid="p9-eager-poke" (click)="poke()">poke</button> <span data-testid="p9-eager-value"><p9-cva-eager [formControl]="ctrl" /></span>` }) export class P9Eager extends P9 {}
@Component({ selector: 'p9-onpush', changeDetection: E, imports: [ReactiveFormsModule, P9Cva], template: `<button data-testid="p9-onpush-start" (click)="start()">start</button> <button data-testid="p9-onpush-poke" (click)="poke()">poke</button> <span data-testid="p9-onpush-value"><p9-cva [formControl]="ctrl" /></span>` }) export class P9OnPush extends P9 {}
@Component({ selector: 'p9-fixed', changeDetection: E, imports: [ReactiveFormsModule, P9CvaFixed], template: `<button data-testid="p9-fixed-start" (click)="start()">start</button> <button data-testid="p9-fixed-poke" (click)="poke()">poke</button> <span data-testid="p9-fixed-value"><p9-cva-fixed [formControl]="ctrl" /></span>` }) export class P9Fixed extends P9 {}

// 10. the observable an async pipe reads is assigned in ngAfterViewInit, after the first check
@Directive()
abstract class P10 extends Base implements AfterViewInit { items$: Observable<string[]> | null = null; ngAfterViewInit() { this.items$ = this.data.items$(); this.after(); } after() {} start() {} }
@Component({ selector: 'p10-eager', changeDetection: E, imports: [AsyncPipe], template: `<button data-testid="p10-eager-start" (click)="start()">start</button> <button data-testid="p10-eager-poke" (click)="poke()">poke</button> <span data-testid="p10-eager-value">{{ (items$ | async)?.length ?? 0 }}</span>` }) export class P10Eager extends P10 {}
@Component({ selector: 'p10-onpush', changeDetection: O, imports: [AsyncPipe], template: `<button data-testid="p10-onpush-start" (click)="start()">start</button> <button data-testid="p10-onpush-poke" (click)="poke()">poke</button> <span data-testid="p10-onpush-value">{{ (items$ | async)?.length ?? 0 }}</span>` }) export class P10OnPush extends P10 {}
@Component({ selector: 'p10-fixed', changeDetection: O, imports: [AsyncPipe], template: `<button data-testid="p10-fixed-start" (click)="start()">start</button> <button data-testid="p10-fixed-poke" (click)="poke()">poke</button> <span data-testid="p10-fixed-value">{{ (items() | async)?.length ?? 0 }}</span>` }) export class P10Fixed extends Base implements AfterViewInit { items = signal<Observable<string[]> | null>(null); ngAfterViewInit() { this.items.set(this.data.items$()); } start() {} }
// 10b. markForCheck() inside ngAfterViewInit is not a fix: the hook runs inside the ancestors' refresh, and each ancestor clears its own dirty bit when its refresh ends, so the next pass never reaches this view
@Component({ selector: 'p10b-onpush', changeDetection: O, imports: [AsyncPipe], template: `<button data-testid="p10b-onpush-start" (click)="start()">start</button> <button data-testid="p10b-onpush-poke" (click)="poke()">poke</button> <span data-testid="p10b-onpush-value">{{ (items$ | async)?.length ?? 0 }}</span>` }) export class P10bOnPush extends P10 { override after() { this.cdr.markForCheck(); } }
// 10c. a write in ngAfterContentInit lands before this view's first check, so it is rendered
@Directive()
abstract class P10c extends Base implements AfterContentInit { ngAfterContentInit() { this.count = 3; } start() {} }
@Component({ selector: 'p10c-eager', changeDetection: E, template: `<button data-testid="p10c-eager-start" (click)="start()">start</button> <button data-testid="p10c-eager-poke" (click)="poke()">poke</button> <span data-testid="p10c-eager-value">{{ count }}</span>` }) export class P10cEager extends P10c {}
@Component({ selector: 'p10c-onpush', changeDetection: O, template: `<button data-testid="p10c-onpush-start" (click)="start()">start</button> <button data-testid="p10c-onpush-poke" (click)="poke()">poke</button> <span data-testid="p10c-onpush-value">{{ count }}</span>` }) export class P10cOnPush extends P10c {}

// 11. a listener added by hand, fired from a timer
@Directive()
abstract class P11 extends Base {
  constructor() { super(); window.addEventListener(this.eventName(), () => { this.count = 3; this.after(); }); }
  abstract eventName(): string; after() {}
  start() { setTimeout(() => window.dispatchEvent(new Event(this.eventName())), this.data.delay); }
}
@Component({ selector: 'p11-eager', changeDetection: E, template: `<button data-testid="p11-eager-start" (click)="start()">start</button> <button data-testid="p11-eager-poke" (click)="poke()">poke</button> <span data-testid="p11-eager-value">{{ count }}</span>` }) export class P11Eager extends P11 { eventName() { return 'p11-eager'; } }
@Component({ selector: 'p11-onpush', changeDetection: O, template: `<button data-testid="p11-onpush-start" (click)="start()">start</button> <button data-testid="p11-onpush-poke" (click)="poke()">poke</button> <span data-testid="p11-onpush-value">{{ count }}</span>` }) export class P11OnPush extends P11 { eventName() { return 'p11-onpush'; } }
@Component({ selector: 'p11-fixed', changeDetection: O, template: `<button data-testid="p11-fixed-start" (click)="start()">start</button> <button data-testid="p11-fixed-poke" (click)="poke()">poke</button> <span data-testid="p11-fixed-value">{{ count }}</span>` }) export class P11Fixed extends P11 { eventName() { return 'p11-fixed'; } override after() { this.cdr.markForCheck(); } }

// 12. a parent writes into a child through a view query, later (the child is OnPush in every variant)
@Component({ selector: 'p12-child-eager', changeDetection: E, template: '{{ page }}' }) export class P12ChildEager { page = 0; }
@Component({ selector: 'p12-child', changeDetection: O, template: '{{ page }}' }) export class P12Child { page = 0; private cdr = inject(ChangeDetectorRef); setPage(p: number) { this.page = p; this.cdr.markForCheck(); } }
@Directive()
abstract class P12 { protected data = inject(DataService); abstract child: { page: number }; poke() {} start() { setTimeout(() => { this.child.page = 2; }, this.data.delay); } }
@Component({ selector: 'p12-eager', changeDetection: E, imports: [P12ChildEager], template: `<button data-testid="p12-eager-start" (click)="start()">start</button> <button data-testid="p12-eager-poke" (click)="poke()">poke</button> <span data-testid="p12-eager-value"><p12-child-eager /></span>` }) export class P12Eager extends P12 { @ViewChild(P12ChildEager) child!: P12ChildEager; }
@Component({ selector: 'p12-onpush', changeDetection: E, imports: [P12Child], template: `<button data-testid="p12-onpush-start" (click)="start()">start</button> <button data-testid="p12-onpush-poke" (click)="poke()">poke</button> <span data-testid="p12-onpush-value"><p12-child /></span>` }) export class P12OnPush extends P12 { @ViewChild(P12Child) child!: P12Child; }
@Component({ selector: 'p12-fixed', changeDetection: E, imports: [P12Child], template: `<button data-testid="p12-fixed-start" (click)="start()">start</button> <button data-testid="p12-fixed-poke" (click)="poke()">poke</button> <span data-testid="p12-fixed-value"><p12-child /></span>` }) export class P12Fixed extends P12 { @ViewChild(P12Child) child!: P12Child; override start() { setTimeout(() => { this.child.setPage(2); }, this.data.delay); } }

// 13. componentRef.instance written after creation (the created component is OnPush in every variant); fixed = setInput
@Component({ selector: 'p13-dyn-eager', changeDetection: E, template: '{{ data }}' }) export class P13DynEager { @Input() data = ''; }
@Component({ selector: 'p13-dyn', changeDetection: O, template: '{{ data }}' }) export class P13Dyn { @Input() data = ''; }
@Directive()
abstract class P13 { protected dataSvc = inject(DataService); @ViewChild('host', { read: ViewContainerRef }) host!: ViewContainerRef; poke() {} abstract start(): void; }
@Component({ selector: 'p13-eager', changeDetection: E, template: `<button data-testid="p13-eager-start" (click)="start()">start</button> <button data-testid="p13-eager-poke" (click)="poke()">poke</button> <span data-testid="p13-eager-value"><ng-container #host /></span>` }) export class P13Eager extends P13 { start() { const ref = this.host.createComponent(P13DynEager); setTimeout(() => { ref.instance.data = 'late'; }, this.dataSvc.delay); } }
@Component({ selector: 'p13-onpush', changeDetection: E, template: `<button data-testid="p13-onpush-start" (click)="start()">start</button> <button data-testid="p13-onpush-poke" (click)="poke()">poke</button> <span data-testid="p13-onpush-value"><ng-container #host /></span>` }) export class P13OnPush extends P13 { start() { const ref = this.host.createComponent(P13Dyn); setTimeout(() => { ref.instance.data = 'late'; }, this.dataSvc.delay); } }
@Component({ selector: 'p13-fixed', changeDetection: E, template: `<button data-testid="p13-fixed-start" (click)="start()">start</button> <button data-testid="p13-fixed-poke" (click)="poke()">poke</button> <span data-testid="p13-fixed-value"><ng-container #host /></span>` }) export class P13Fixed extends P13 { start() { const ref = this.host.createComponent(P13Dyn); setTimeout(() => { ref.setInput('data', 'late'); }, this.dataSvc.delay); } }

// 14. ApplicationRef.tick() after a write in a timer
@Directive()
abstract class P14 extends Base { private app = inject(ApplicationRef); start() { setTimeout(() => { this.count = 3; this.after(); this.app.tick(); }, this.data.delay); } after() {} }
@Component({ selector: 'p14-eager', changeDetection: E, template: `<button data-testid="p14-eager-start" (click)="start()">start</button> <button data-testid="p14-eager-poke" (click)="poke()">poke</button> <span data-testid="p14-eager-value">{{ count }}</span>` }) export class P14Eager extends P14 {}
@Component({ selector: 'p14-onpush', changeDetection: O, template: `<button data-testid="p14-onpush-start" (click)="start()">start</button> <button data-testid="p14-onpush-poke" (click)="poke()">poke</button> <span data-testid="p14-onpush-value">{{ count }}</span>` }) export class P14OnPush extends P14 {}
@Component({ selector: 'p14-fixed', changeDetection: O, template: `<button data-testid="p14-fixed-start" (click)="start()">start</button> <button data-testid="p14-fixed-poke" (click)="poke()">poke</button> <span data-testid="p14-fixed-value">{{ count }}</span>` }) export class P14Fixed extends P14 { override after() { this.cdr.markForCheck(); } }

// 15. not counted: a form mutation when the template reads only the form's status (a signal since Angular 19); 15b reads the value
@Directive()
abstract class P15 extends Base { private fb = inject(FormBuilder); form = this.fb.group({ name: ['', Validators.required] }); start() { setTimeout(() => this.form.patchValue({ name: 'x' }), this.data.delay); } }
@Component({ selector: 'p15-eager', changeDetection: E, imports: [ReactiveFormsModule], template: `<form [formGroup]="form"><input formControlName="name"></form> <button data-testid="p15-eager-start" (click)="start()">start</button> <button data-testid="p15-eager-poke" (click)="poke()">poke</button> <span data-testid="p15-eager-value">{{ form.invalid }}</span>` }) export class P15Eager extends P15 {}
@Component({ selector: 'p15-onpush', changeDetection: O, imports: [ReactiveFormsModule], template: `<form [formGroup]="form"><input formControlName="name"></form> <button data-testid="p15-onpush-start" (click)="start()">start</button> <button data-testid="p15-onpush-poke" (click)="poke()">poke</button> <span data-testid="p15-onpush-value">{{ form.invalid }}</span>` }) export class P15OnPush extends P15 {}
// 15c. the status getters are untracked reads (`untracked(this.statusReactive)`); only the form directives' host bindings subscribe to the status signal, so a view with no form directive is not refreshed
@Component({ selector: 'p15c-onpush', changeDetection: O, imports: [ReactiveFormsModule], template: `<button data-testid="p15c-onpush-start" (click)="start()">start</button> <button data-testid="p15c-onpush-poke" (click)="poke()">poke</button> <span data-testid="p15c-onpush-value">{{ form.invalid }}</span>` }) export class P15cOnPush extends P15 {}
@Component({ selector: 'p15b-onpush', changeDetection: O, imports: [ReactiveFormsModule], template: `<button data-testid="p15b-onpush-start" (click)="start()">start</button> <button data-testid="p15b-onpush-poke" (click)="poke()">poke</button> <span data-testid="p15b-onpush-value">{{ form.value.name }}</span>` }) export class P15bOnPush extends P15 {}

// 16. not counted: a signal the template reads is set in the same callback as the plain write
@Directive()
abstract class P16 extends Base { vm = signal<string[]>([]); start() { this.data.items$().subscribe((v) => { this.count = v.length; this.vm.set(v); }); } }
@Component({ selector: 'p16-onpush', changeDetection: O, template: `<button data-testid="p16-onpush-start" (click)="start()">start</button> <button data-testid="p16-onpush-poke" (click)="poke()">poke</button> <span data-testid="p16-onpush-value">{{ count }}<i hidden>{{ vm().length }}</i></span>` }) export class P16OnPush extends P16 {}

export interface Scenario {
  id: string;
  title: string;
  expectStale: boolean;
  hasFixed: boolean;
  poke?: boolean;
  noStart?: boolean;
  onlyOnPush?: boolean;
}

export const SCENARIOS: Scenario[] = [
  { id: 'p1', title: '1. field written in a subscribe callback', expectStale: true, hasFixed: true },
  { id: 'p2', title: '2. field written inside an RxJS operator', expectStale: true, hasFixed: true },
  { id: 'p3', title: '3. field written after an await', expectStale: true, hasFixed: true },
  { id: 'p4', title: '4. field written in a .then callback', expectStale: true, hasFixed: true },
  { id: 'p5', title: '5. parent mutates an object bound to a child', expectStale: true, hasFixed: true, poke: false },
  { id: 'p7', title: '7. field written in a timer', expectStale: true, hasFixed: true },
  { id: 'p8', title: '8. effect writing a plain field', expectStale: true, hasFixed: true },
  { id: 'p9', title: '9. writeValue() in a ControlValueAccessor', expectStale: true, hasFixed: true, poke: false },
  { id: 'p10', title: '10. async-piped observable assigned in ngAfterViewInit', expectStale: true, hasFixed: true, noStart: true },
  { id: 'p10b', title: '10b. markForCheck() inside ngAfterViewInit (not a fix)', expectStale: true, hasFixed: false, noStart: true, onlyOnPush: true },
  { id: 'p10c', title: '10c. not counted: field written in ngAfterContentInit', expectStale: false, hasFixed: false, noStart: true },
  { id: 'p11', title: '11. hand-added listener', expectStale: true, hasFixed: true },
  { id: 'p12', title: '12. write into a child through a view query', expectStale: true, hasFixed: true, poke: false },
  { id: 'p13', title: '13. componentRef.instance written after creation', expectStale: true, hasFixed: true, poke: false },
  { id: 'p14', title: '14. ApplicationRef.tick() after a write', expectStale: true, hasFixed: true },
  { id: 'p15', title: '15. not counted: form status read next to [formGroup] (a signal since Angular 19)', expectStale: false, hasFixed: false },
  { id: 'p15b', title: '15b. form value read, no form directive in the view', expectStale: true, hasFixed: false, onlyOnPush: true },
  { id: 'p15c', title: '15c. form status read, no form directive in the view', expectStale: true, hasFixed: false, onlyOnPush: true },
  { id: 'p16', title: '16. not counted: signal set in the same callback', expectStale: false, hasFixed: false, onlyOnPush: true },
];

// Explicit lookup for the host page (class names are not relied on at runtime).
export const REGISTRY: Record<string, Type<unknown>> = {
  p1eager: P1Eager,
  p1onpush: P1OnPush,
  p1fixed: P1Fixed,
  p2eager: P2Eager,
  p2onpush: P2OnPush,
  p2fixed: P2Fixed,
  p3eager: P3Eager,
  p3onpush: P3OnPush,
  p3fixed: P3Fixed,
  p4eager: P4Eager,
  p4onpush: P4OnPush,
  p4fixed: P4Fixed,
  p5eager: P5Eager,
  p5onpush: P5OnPush,
  p5fixed: P5Fixed,
  p7eager: P7Eager,
  p7onpush: P7OnPush,
  p7fixed: P7Fixed,
  p8eager: P8Eager,
  p8onpush: P8OnPush,
  p8fixed: P8Fixed,
  p9eager: P9Eager,
  p9onpush: P9OnPush,
  p9fixed: P9Fixed,
  p10eager: P10Eager,
  p10onpush: P10OnPush,
  p10fixed: P10Fixed,
  p10bonpush: P10bOnPush,
  p10ceager: P10cEager,
  p10conpush: P10cOnPush,
  p11eager: P11Eager,
  p11onpush: P11OnPush,
  p11fixed: P11Fixed,
  p12eager: P12Eager,
  p12onpush: P12OnPush,
  p12fixed: P12Fixed,
  p13eager: P13Eager,
  p13onpush: P13OnPush,
  p13fixed: P13Fixed,
  p14eager: P14Eager,
  p14onpush: P14OnPush,
  p14fixed: P14Fixed,
  p15eager: P15Eager,
  p15onpush: P15OnPush,
  p15conpush: P15cOnPush,
  p15bonpush: P15bOnPush,
  p16onpush: P16OnPush,
};
