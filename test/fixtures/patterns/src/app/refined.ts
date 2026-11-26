// Patterns added after the first blind reading of 299 real components (2026-11-18): each one is a shape the readers judged
// differently from the tool, settled against the Angular documentation.
// @expect OverlayDetachComponent ready -- overlayRef.detach() is a CDK overlay call, not ChangeDetectorRef.detach()
// @expect OwnTickMethodComponent ready -- a component method named tick() is not ApplicationRef.tick(); the timer writes a signal
// @expect ShallowInputChildComponent ready -- its template only tests the input for null; the parent's in-place push cannot change that
// @expect ParentPushShallowComponent ready -- pushes into a bound array from a click handler; the child does not look inside
// @expect UnreadInputChildComponent ready -- the input is used in code only, never in the template
// @expect ParentMutatesUnreadComponent ready -- mutates a bound object the child never renders
// @expect MatTableDataSourceWriteComponent ready -- the CDK table subscribes to the data source and marks itself for check
// @expect PipeTapAsyncComponent ready -- the tap() write happens inside the stream the async pipe consumes; the pipe marks the view on that emission
// @expect SubscribeWritesPlainAndSignalComponent ready -- the same callback writes a template-read signal, which refreshes the view
// @expect CallbackMarksAfterMethodComponent ready -- the callback calls markForCheck after the method that writes
// @expect MethodReferencePassedComponent ready -- load.bind(this) hands the method to a child; the template never evaluates it
// @expect ViewChildUnreadTargetComponent ready -- its parent writes a field this template does not show
// @expect ViewChildUnreadWriterComponent ready -- writes an unrendered field of a queried child
// @expect ServiceReadonlyFieldComponent ready -- readonly service field: a constant
// @expect ServiceReadonlySignalComponent ready -- service exposes a read-only signal through asReadonly()
// @expect ServiceMethodReadingSignalComponent ready -- the service method reads a signal, which the template evaluation tracks
// @expect ServiceMethodUsingHttpComponent ready -- the service method only uses an injected client; no service state
// @expect ServiceCtorAssignedFieldComponent ready -- a literal-initialized service field written only in its constructor is configuration, not changing state
// @expect AfterViewInitMarkedComponent blocked rule=R1-async-write -- markForCheck() inside ngAfterViewInit is lost: the hook runs inside the ancestors' refresh, and each ancestor clears its own dirty bit when its refresh ends (runtime/patterns, scenario 10b)
// @expect InheritsViaAliasPathComponent blocked rule=R1-async-write -- base class imported through a path alias is resolved by its unique name
// @expect ModalTargetComponent blocked rule=R5-instance-assignment -- a modal opener writes componentInstance.rows from a subscribe callback
// @expect ModalInstanceAsyncWriterComponent ready -- the opener itself renders nothing async
// @expect FormPatchInSubscribeComponent ready notes=form-status-signal -- form.patchValue in a subscribe callback changes form.valid, which the template reads; since Angular 19 a control's status is a signal, so the status change marks the view (confirmed at runtime, see data/validation/runtime-2026-11-19)
// @expect CvaWriteValueComponent blocked rule=R1-async-write -- writeValue() is called by the forms API outside this component's events
// @expect CvaWriteValueMarkedComponent ready -- writeValue() marks the view
// @expect AliasMutationInSubscribeComponent blocked rule=R1-async-write -- a local alias of rows[0] is mutated in a subscribe callback
// @expect ForEachAliasMutationComponent blocked rule=R1-async-write -- forEach callback parameter aliases the rendered rows; mutated in a timer
// @expect ChildOfAliasMutatorComponent blocked rule=R2-input-mutated-by-parent -- the parent mutates the bound theme through a local alias
// @expect ParentAliasMutatorComponent blocked rule=R3-child-blocked -- ready itself; its child cannot work
// @expect AfterViewInitWriteComponent blocked rule=R1-async-write -- the async-piped observable is reassigned in ngAfterViewInit, after the first check; OnPush never checks again
// @expect AfterViewInitMarkedLaterComponent ready -- the mark comes from a timer callback that runs after the first check, so the next pass reaches the view
// @expect AfterContentInitWriteComponent ready -- ngAfterContentInit runs before this view's first check, which renders the write (runtime/patterns, scenario 10c)
// @expect FormPatchStatusUnboundComponent blocked rule=R1-async-write -- the template reads form.valid but holds no form directive; the status getters are untracked reads, and only a form directive's host binding subscribes to the status signal (runtime/patterns, scenario 15c)
// @expect QueryStateGetterComponent probable rule=R4-query-state -- the template shows a child's state read through @ViewChild
// @expect AsyncPusherParentComponent blocked rule=R3-child-blocked -- ready itself (its template only hands the reference on), but the child it mutates cannot work
// @expect ChildOfAsyncPusherComponent blocked rule=R2-input-mutated-by-parent -- it reads inside the array its parent mutates in place
// @expect ConditionalSignalWriteComponent blocked rule=R1-async-write -- the plain write and the signal write sit in different branches; the signal may never be set (3d-print-log-ui natural experiment)
// @expect ThisPrefixedReadComponent blocked rule=R1-async-write -- `{{ this.count }}` reads the component like `{{ count }}`; the timer write counts
// @expect ViewChildCallTargetComponent blocked rule=R2-viewchild-call -- its parent calls open() through @ViewChild; open() writes the rendered `visible` without marking the view
// @expect ViewChildCallerComponent blocked rule=R3-child-blocked -- ready itself; the child it drives cannot work
// @expect ViewChildCallMarkedTargetComponent ready -- open() marks the view
// @expect ViewChildMarkedCallerComponent ready -- the child it drives marks itself
// @expect NgStyleMutationComponent blocked rule=R1-async-write -- [ngStyle] looks inside the object the subscribe callback mutates
// @expect DataSourceDeepReadComponent blocked rule=R1-async-write -- the template shows dataSource.data.length, which the subscribe write changes
// @expect ValueChangesSubscribeComponent probable rule=R4-form-stream -- valueChanges fires inside this template's input events for user edits, but also for programmatic changes
// @expect MapBeforeNextAsyncComponent ready -- the map() write lands right before the subject emits into the async pipe
// @expect ChildOfFreshMutatorComponent ready -- the parent mutates a list it has just replaced in the same handler; the child gets the new reference
// @expect FreshObjectMutatorComponent ready -- replaces and fills the list in one click handler
// @expect ChildOfSubpathMutatorComponent ready -- shows map.name while the parent changes map.stats.favorites
// @expect SubpathMutatorParentComponent ready -- changes a sub-path the child never shows
// @expect ChildOfSubpathReaderComponent blocked rule=R2-input-mutated-by-parent -- shows map.stats.favorites, which the parent changes in place
// @expect SubpathReaderParentComponent blocked rule=R3-child-blocked -- ready itself; its child cannot work
// @expect ChildOfPrimitiveBindingComponent ready -- receives a boolean; form.disable() hands it a new value through the parent's binding
// @expect PrimitiveBindingParentComponent ready -- binds form.disabled, a primitive
// @expect FormGroupBindingOnlyComponent ready -- patchValue in a subscribe callback; the template only binds [formGroup], whose inputs the forms API updates itself
import { Component, ChangeDetectorRef, Input, ViewChild, ViewContainerRef, inject, signal, AfterContentInit, AfterViewInit } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { FormControl, FormGroup } from '@angular/forms';
import { MatTableDataSource } from '@angular/material/table';
import { BehaviorSubject, Observable, map, tap } from 'rxjs';
import { BaseAsync } from '@app/shared';
import { DataService, IconService, OverlayService, PlatformService, SearchService, ShareService, UserService } from './shared';
import { ChildImmutableComponent } from './ready-templates';

@Component({ selector: 'app-overlay-detach', template: `{{ x }}` })
export class OverlayDetachComponent {
  x = 1;
  private overlays = inject(OverlayService);
  private data = inject(DataService);
  ngOnInit() { this.data.items$.subscribe(() => { this.overlays.overlayRef.detach(); }); }
}

@Component({ selector: 'app-own-tick', template: `{{ count() }}` })
export class OwnTickMethodComponent {
  count = signal(0);
  ngOnInit() { setInterval(() => this.tick(), 1000); }
  tick() { this.count.update((c) => c + 1); }
}

@Component({ selector: 'app-shallow-input-child', template: `@if (!data) { <p>empty</p> }` })
export class ShallowInputChildComponent { @Input() data: string[] | null = null; }

@Component({ selector: 'app-parent-push-shallow', imports: [ShallowInputChildComponent], template: `<app-shallow-input-child [data]="rows"></app-shallow-input-child><button (click)="add()">add</button>` })
export class ParentPushShallowComponent {
  rows: string[] = [];
  add() { this.rows.push('x'); }
}

@Component({ selector: 'app-unread-input-child', template: `<canvas></canvas>` })
export class UnreadInputChildComponent {
  @Input() data: string[] = [];
  ngOnChanges() { console.log(this.data.length); }
}

@Component({ selector: 'app-parent-mutates-unread', imports: [UnreadInputChildComponent], template: `<app-unread-input-child [data]="rows"></app-unread-input-child><button (click)="add()">add</button>` })
export class ParentMutatesUnreadComponent {
  rows: string[] = [];
  add() { this.rows.push('x'); }
}

@Component({ selector: 'app-datasource-write', template: `<table mat-table [dataSource]="dataSource"></table>` })
export class MatTableDataSourceWriteComponent {
  dataSource = new MatTableDataSource<string>([]);
  private data = inject(DataService);
  ngOnInit() { this.data.items$.subscribe((v) => { this.dataSource.data = v; }); }
}

@Component({ selector: 'app-pipe-tap-async', imports: [AsyncPipe], template: `{{ count }} @for (i of items$ | async; track i) { {{ i }} }` })
export class PipeTapAsyncComponent {
  count = 0;
  private data = inject(DataService);
  items$ = this.data.items$.pipe(tap((v) => { this.count = v.length; }));
}

@Component({ selector: 'app-plain-and-signal', template: `{{ label }} {{ count() }}` })
export class SubscribeWritesPlainAndSignalComponent {
  label = '';
  count = signal(0);
  private data = inject(DataService);
  ngOnInit() { this.data.items$.subscribe((v) => { this.label = v[0]; this.count.set(v.length); }); }
}

@Component({ selector: 'app-callback-marks', template: `{{ items.length }}` })
export class CallbackMarksAfterMethodComponent {
  items: string[] = [];
  private data = inject(DataService);
  constructor(private cdr: ChangeDetectorRef) {}
  ngOnInit() { this.data.items$.subscribe((v) => { this.apply(v); this.cdr.markForCheck(); }); }
  private apply(v: string[]) { this.items = v; }
}

@Component({ selector: 'app-method-reference', imports: [ChildImmutableComponent], template: `<app-child-immutable [rows]="[]" [loader]="load.bind(this)"></app-child-immutable>` })
export class MethodReferencePassedComponent {
  private rows: string[] = [];
  private data = inject(DataService);
  ngOnInit() { this.data.items$.subscribe((v) => { this.rows = v; }); }
  load() { return this.rows; }
}

@Component({ selector: 'app-viewchild-unread-target', template: `{{ page }}` })
export class ViewChildUnreadTargetComponent { page = 0; cache: string[] = []; }

@Component({ selector: 'app-viewchild-unread-writer', imports: [ViewChildUnreadTargetComponent], template: `<app-viewchild-unread-target></app-viewchild-unread-target><button (click)="reset()">r</button>` })
export class ViewChildUnreadWriterComponent {
  @ViewChild(ViewChildUnreadTargetComponent) target!: ViewChildUnreadTargetComponent;
  reset() { this.target.cache = []; }
}

@Component({ selector: 'app-service-readonly-field', template: `{{ icons.home }}` })
export class ServiceReadonlyFieldComponent { icons = inject(IconService); }

@Component({ selector: 'app-service-readonly-signal', template: `{{ share.choice() }}` })
export class ServiceReadonlySignalComponent { share = inject(ShareService); }

@Component({ selector: 'app-service-method-signal', template: `{{ users.isAdmin() }}` })
export class ServiceMethodReadingSignalComponent { users = inject(UserService); }

@Component({ selector: 'app-service-method-http', imports: [AsyncPipe], template: `{{ (search.search('q') | async)?.length }} {{ search.search('x') }}` })
export class ServiceMethodUsingHttpComponent { search = inject(SearchService); }

@Component({ selector: 'app-service-ctor-field', template: `{{ platform.device }}` })
export class ServiceCtorAssignedFieldComponent { platform = inject(PlatformService); }

@Component({ selector: 'app-after-view-marked', template: `{{ height }}` })
export class AfterViewInitMarkedComponent implements AfterViewInit {
  height = 0;
  constructor(private cdr: ChangeDetectorRef) {}
  ngAfterViewInit() { this.height = 10; this.cdr.markForCheck(); }
}

@Component({ selector: 'app-inherits-alias-path', template: `{{ entries.length }}` })
export class InheritsViaAliasPathComponent extends BaseAsync {}

@Component({ selector: 'app-modal-target', template: `{{ rows.length }}` })
export class ModalTargetComponent { rows: string[] = []; }

@Component({ selector: 'app-modal-opener', template: `<button (click)="open()">open</button>` })
export class ModalInstanceAsyncWriterComponent {
  private modal: any = inject(ViewContainerRef);
  private data = inject(DataService);
  open() { const m = this.modal.open(ModalTargetComponent); this.data.items$.subscribe((v) => { m.componentInstance.rows = v; }); }
}

@Component({ selector: 'app-form-patch', template: `<form [formGroup]="form"><input formControlName="name"></form><button [disabled]="!form.valid">save</button>` })
export class FormPatchInSubscribeComponent {
  form = new FormGroup({ name: new FormControl('') });
  private data = inject(DataService);
  ngOnInit() { this.data.items$.subscribe((v) => { this.form.patchValue({ name: v[0] }); }); }
}

@Component({ selector: 'app-cva', template: `{{ value }}` })
export class CvaWriteValueComponent {
  value = '';
  writeValue(v: string) { this.value = v; }
  registerOnChange() {}
  registerOnTouched() {}
}

@Component({ selector: 'app-cva-marked', template: `{{ value }}` })
export class CvaWriteValueMarkedComponent {
  value = '';
  constructor(private cdr: ChangeDetectorRef) {}
  writeValue(v: string) { this.value = v; this.cdr.markForCheck(); }
  registerOnChange() {}
  registerOnTouched() {}
}

@Component({ selector: 'app-alias-subscribe', template: `{{ rows[0].name }}` })
export class AliasMutationInSubscribeComponent {
  rows = [{ name: '' }];
  private data = inject(DataService);
  ngOnInit() { this.data.items$.subscribe((v) => { const first = this.rows[0]; first.name = v[0]; }); }
}

@Component({ selector: 'app-foreach-alias', template: `@for (r of rows; track r) { {{ r.done }} }` })
export class ForEachAliasMutationComponent {
  rows = [{ done: false }];
  ngOnInit() { setTimeout(() => this.rows.forEach((r) => { r.done = true; })); }
}

@Component({ selector: 'app-child-of-alias-mutator', template: `{{ theme.name }}` })
export class ChildOfAliasMutatorComponent { @Input() theme = { id: 1, name: '' }; }

@Component({ selector: 'app-parent-alias-mutator', imports: [ChildOfAliasMutatorComponent], template: `<app-child-of-alias-mutator [theme]="themes[0]"></app-child-of-alias-mutator><button (click)="rename()">r</button>` })
export class ParentAliasMutatorComponent {
  themes = [{ id: 1, name: 'a' }];
  rename() { const t = this.themes.find((x) => x.id === 1); if (t) t.name = 'b'; }
}

@Component({ selector: 'app-after-view-write', imports: [AsyncPipe], template: `@for (i of items$ | async; track i) { {{ i }} }` })
export class AfterViewInitWriteComponent implements AfterViewInit {
  items$: Observable<string[]> | null = null;
  private data = inject(DataService);
  ngAfterViewInit() { this.items$ = this.data.items$; }
}

@Component({ selector: 'app-query-state-getter', imports: [ViewChildUnreadTargetComponent], template: `<app-viewchild-unread-target></app-viewchild-unread-target><button [disabled]="!canExport">x</button>` })
export class QueryStateGetterComponent {
  @ViewChild(ViewChildUnreadTargetComponent) grid?: ViewChildUnreadTargetComponent;
  get canExport() { return this.grid?.page === 1; }
}

@Component({ selector: 'app-child-of-async-pusher', template: `{{ rows.length }}` })
export class ChildOfAsyncPusherComponent { @Input() rows: string[] = []; }

@Component({ selector: 'app-async-pusher-parent', imports: [ChildOfAsyncPusherComponent], template: `<app-child-of-async-pusher [rows]="items"></app-child-of-async-pusher>` })
export class AsyncPusherParentComponent {
  items: string[] = [];
  private data = inject(DataService);
  ngOnInit() { this.data.items$.subscribe((v) => { this.items.push(...v); }); }
}

@Component({ selector: 'app-form-binding-only', template: `<form [formGroup]="form"><input formControlName="name" /></form>` })
export class FormGroupBindingOnlyComponent {
  form = new FormGroup({ name: new FormControl('') });
  private data = inject(DataService);
  ngOnInit() { this.data.items$.subscribe((v) => { this.form.patchValue({ name: v[0] }); }); }
}

@Component({ selector: 'app-conditional-signal', template: `{{ searchText }} {{ page() }}` })
export class ConditionalSignalWriteComponent {
  searchText = '';
  page = signal(1);
  private data = inject(DataService);
  ngOnInit() { this.data.items$.subscribe((v) => { if (v.length) { this.searchText = v[0]; } if (v.length > 1) { this.page.set(v.length); } }); }
}

@Component({ selector: 'app-this-prefixed', template: `{{ this.count }}` })
export class ThisPrefixedReadComponent {
  count = 0;
  ngOnInit() { setTimeout(() => { this.count++; }); }
}

@Component({ selector: 'app-viewchild-call-target', template: `@if (visible) { <p>open</p> }` })
export class ViewChildCallTargetComponent {
  visible = false;
  open() { this.visible = true; }
}

@Component({ selector: 'app-viewchild-caller', imports: [ViewChildCallTargetComponent], template: `<app-viewchild-call-target></app-viewchild-call-target><button (click)="edit()">edit</button>` })
export class ViewChildCallerComponent {
  @ViewChild(ViewChildCallTargetComponent) drawer!: ViewChildCallTargetComponent;
  edit() { this.drawer.open(); }
}

@Component({ selector: 'app-viewchild-call-marked-target', template: `@if (visible) { <p>open</p> }` })
export class ViewChildCallMarkedTargetComponent {
  visible = false;
  constructor(private cdr: ChangeDetectorRef) {}
  open() { this.visible = true; this.cdr.markForCheck(); }
}

@Component({ selector: 'app-viewchild-marked-caller', imports: [ViewChildCallMarkedTargetComponent], template: `<app-viewchild-call-marked-target></app-viewchild-call-marked-target><button (click)="edit()">edit</button>` })
export class ViewChildMarkedCallerComponent {
  @ViewChild(ViewChildCallMarkedTargetComponent) drawer!: ViewChildCallMarkedTargetComponent;
  edit() { this.drawer.open(); }
}

@Component({ selector: 'app-ngstyle-mutation', template: `<div [ngStyle]="style"></div>` })
export class NgStyleMutationComponent {
  style: Record<string, string> = { visibility: 'hidden' };
  private data = inject(DataService);
  ngOnInit() { this.data.items$.subscribe(() => { this.style.visibility = 'visible'; }); }
}

@Component({ selector: 'app-datasource-deep', template: `<table mat-table [dataSource]="dataSource"></table> {{ dataSource.data.length }}` })
export class DataSourceDeepReadComponent {
  dataSource = new MatTableDataSource<string>([]);
  private data = inject(DataService);
  ngOnInit() { this.data.items$.subscribe((v) => { this.dataSource.data = v; }); }
}

@Component({ selector: 'app-value-changes', template: `<form [formGroup]="form"><input formControlName="name" /></form> {{ dirtyLabel }}` })
export class ValueChangesSubscribeComponent {
  form = new FormGroup({ name: new FormControl('') });
  dirtyLabel = '';
  ngOnInit() { this.form.valueChanges.subscribe((v) => { this.dirtyLabel = v.name ? 'edited' : ''; }); }
}

@Component({ selector: 'app-map-before-next', imports: [AsyncPipe], template: `{{ total }} @for (p of pages$ | async; track p) { {{ p }} }` })
export class MapBeforeNextAsyncComponent {
  total = 0;
  pages$ = new BehaviorSubject<string[]>([]);
  private data = inject(DataService);
  ngOnInit() { this.data.items$.pipe(map((v) => { this.total = v.length; return v; })).subscribe((v) => this.pages$.next(v)); }
}

@Component({ selector: 'app-child-of-fresh-mutator', template: `{{ rows.length }}` })
export class ChildOfFreshMutatorComponent { @Input() rows: string[] = []; }

@Component({ selector: 'app-fresh-mutator', imports: [ChildOfFreshMutatorComponent], template: `<app-child-of-fresh-mutator [rows]="items"></app-child-of-fresh-mutator><button (click)="reset()">r</button>` })
export class FreshObjectMutatorComponent {
  items: string[] = [];
  reset() { this.items = []; this.items.push('a'); }
}

@Component({ selector: 'app-child-of-subpath-mutator', template: `{{ map.name }}` })
export class ChildOfSubpathMutatorComponent { @Input() map = { name: '', stats: { favorites: 0 } }; }

@Component({ selector: 'app-subpath-mutator-parent', imports: [ChildOfSubpathMutatorComponent], template: `<app-child-of-subpath-mutator [map]="map"></app-child-of-subpath-mutator><button (click)="fav()">f</button>` })
export class SubpathMutatorParentComponent {
  map = { name: 'a', stats: { favorites: 0 } };
  fav() { this.map.stats.favorites++; }
}

@Component({ selector: 'app-child-of-subpath-reader', template: `{{ map.stats.favorites }}` })
export class ChildOfSubpathReaderComponent { @Input() map = { name: '', stats: { favorites: 0 } }; }

@Component({ selector: 'app-subpath-reader-parent', imports: [ChildOfSubpathReaderComponent], template: `<app-child-of-subpath-reader [map]="map"></app-child-of-subpath-reader><button (click)="fav()">f</button>` })
export class SubpathReaderParentComponent {
  map = { name: 'a', stats: { favorites: 0 } };
  fav() { this.map.stats.favorites++; }
}

@Component({ selector: 'app-child-of-primitive', template: `{{ saving }}` })
export class ChildOfPrimitiveBindingComponent { @Input() saving = false; }

@Component({ selector: 'app-primitive-binding-parent', imports: [ChildOfPrimitiveBindingComponent], template: `<app-child-of-primitive [saving]="form.disabled"></app-child-of-primitive><button (click)="lock()">l</button>` })
export class PrimitiveBindingParentComponent {
  form = new FormGroup({ name: new FormControl('') });
  lock() { this.form.disable(); }
}

@Component({ selector: 'app-after-view-marked-later', template: `{{ height }}` })
export class AfterViewInitMarkedLaterComponent implements AfterViewInit {
  height = 0;
  constructor(private cdr: ChangeDetectorRef) {}
  ngAfterViewInit() { this.height = 10; setTimeout(() => this.cdr.markForCheck()); }
}

@Component({ selector: 'app-after-content-write', template: `{{ label }}` })
export class AfterContentInitWriteComponent implements AfterContentInit {
  label = '';
  ngAfterContentInit() { this.label = 'ready'; }
}

@Component({ selector: 'app-form-patch-unbound', template: `<button [disabled]="!form.valid">save</button>` })
export class FormPatchStatusUnboundComponent {
  form = new FormGroup({ name: new FormControl('') });
  private data = inject(DataService);
  ngOnInit() { this.data.items$.subscribe((v) => { this.form.patchValue({ name: v[0] }); }); }
}
