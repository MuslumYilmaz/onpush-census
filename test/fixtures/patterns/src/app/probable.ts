// @expect ServiceStateReadComponent probable rule=R4-service-state -- template reads mutable service state; nothing marks the view when the service changes it
// @expect DetectChangesAfterViewInitComponent probable rule=R6-detect-changes -- detectChanges works under OnPush but signals hand-rolled change detection; review by hand
// @expect TemplateRefToComponentInputComponent probable rule=R6-template-moved -- a template declared here renders inside another component's view
// @expect ParentOfProbableChildComponent probable rule=R3-child-probable -- ready itself, renders a probable child
// @expect SubscribeThenDetectChangesComponent probable rule=R6-detect-changes -- the write is followed by detectChanges, which refreshes the view but is manual change detection
// @expect ServiceStateViaGetterComponent probable rule=R4-service-state -- the getter reads service state; same dependency as a direct template read
// @expect ServiceObservableAsyncPipeComponent ready -- svc.items$ | async: the async pipe marks the view
// @expect GetterObservableAsyncPipeComponent ready -- a getter returning a service observable, consumed through the async pipe
// @expect DialogDataTokenComponent ready -- inject(DIALOG_DATA) hands over data once; not mutable service state
// @expect CtorInjectTokenComponent ready -- @Inject(MAT_DIALOG_DATA) in the constructor, same reasoning
// @expect ChildOfTokenMutatorComponent blocked rule=R2-input-mutated-by-parent -- the dialog mutates the injected data object it binds to this child
// @expect TokenDataMutatorComponent blocked rule=R3-child-blocked -- ready itself; its child cannot work
// @expect TokenWrittenInSubscribeComponent blocked rule=R1-async-write -- injected token data written in a subscribe callback while the template reads it
// @expect MixedServiceReadsComponent probable rule=R4-service-state -- svc.items$ | async is safe, but svc.current next to it is a plain state read
// @expect GetterServiceCallComponent ready -- the getter calls data.count, an arrow function on the service that reads no service state
// @expect ServiceStatefulMethodCallComponent probable rule=R4-service-state -- data.size() reads the service's own list; same dependency as a plain state read
// @expect ServicePureMethodCallComponent ready -- data.upper(x) touches no service state
// @expect ExternalServiceCallComponent ready notes=service-call-external -- translate.instant() belongs to a library class we cannot see; trusted and noted
import { Component, ChangeDetectorRef, Inject, Input, inject } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { DIALOG_DATA } from '@angular/cdk/dialog';
import { MAT_DIALOG_DATA } from '@angular/material/dialog';
import { TranslateService } from '@ngx-translate/core';
import { DataService } from './shared';
import { ChildImmutableComponent } from './ready-templates';
import { ChildOfAssignComponent } from './blocked-parent';

@Component({ selector: 'app-service-state', template: `{{ data.current }}` })
export class ServiceStateReadComponent { data = inject(DataService); }

@Component({ selector: 'app-detect-changes', template: `{{ z }}` })
export class DetectChangesAfterViewInitComponent {
  z = 1;
  constructor(private cdr: ChangeDetectorRef) {}
  ngAfterViewInit() { this.z = 2; this.cdr.detectChanges(); }
}

@Component({ selector: 'app-tpl-to-input', imports: [ChildImmutableComponent], template: `<ng-template #row let-r>{{ r }}</ng-template><app-child-immutable [rows]="[]" [rowTemplate]="row"></app-child-immutable>` })
export class TemplateRefToComponentInputComponent {}

@Component({ selector: 'app-parent-of-probable', imports: [ServiceStateReadComponent], template: `<app-service-state></app-service-state>` })
export class ParentOfProbableChildComponent {}

@Component({ selector: 'app-subscribe-detect', template: `{{ value }}` })
export class SubscribeThenDetectChangesComponent {
  value = '';
  private data = inject(DataService);
  constructor(private cdr: ChangeDetectorRef) {}
  ngOnInit() { this.data.items$.subscribe((v) => { this.value = v[0]; this.cdr.detectChanges(); }); }
}

@Component({ selector: 'app-service-getter', template: `{{ count }}` })
export class ServiceStateViaGetterComponent {
  private data = inject(DataService);
  get count() { return this.data.current; }
}

@Component({ selector: 'app-service-async-pipe', imports: [AsyncPipe], template: `@for (i of data.items$ | async; track i) { {{ i }} }` })
export class ServiceObservableAsyncPipeComponent { data = inject(DataService); }

@Component({ selector: 'app-getter-async-pipe', imports: [AsyncPipe], template: `{{ (items$ | async)?.length }}` })
export class GetterObservableAsyncPipeComponent {
  private data = inject(DataService);
  get items$() { return this.data.items$; }
}

@Component({ selector: 'app-dialog-data', template: `{{ data.title }}` })
export class DialogDataTokenComponent { data = inject(DIALOG_DATA) as { title: string }; }

@Component({ selector: 'app-ctor-token', template: `{{ data.title }}` })
export class CtorInjectTokenComponent { constructor(@Inject(MAT_DIALOG_DATA) public data: { title: string }) {} }

@Component({ selector: 'app-getter-service-call', template: `{{ count }}` })
export class GetterServiceCallComponent {
  private data = inject(DataService);
  get count() { return this.data.count(); }
}

@Component({ selector: 'app-child-of-token-mutator', template: `{{ cfg.size }}` })
export class ChildOfTokenMutatorComponent { @Input() cfg = { size: 1 }; }

@Component({ selector: 'app-token-mutator', imports: [ChildOfTokenMutatorComponent], template: `<app-child-of-token-mutator [cfg]="data"></app-child-of-token-mutator><button (click)="grow()">g</button>` })
export class TokenDataMutatorComponent {
  constructor(@Inject(MAT_DIALOG_DATA) public data: { size: number }) {}
  grow() { this.data.size = 2; }
}

@Component({ selector: 'app-token-subscribe', template: `{{ data.title }}` })
export class TokenWrittenInSubscribeComponent {
  data = inject(DIALOG_DATA) as { title: string };
  private svc = inject(DataService);
  ngOnInit() { this.svc.items$.subscribe((v) => { this.data.title = v[0]; }); }
}

@Component({ selector: 'app-mixed-service-reads', imports: [AsyncPipe], template: `{{ (data.items$ | async)?.length }} {{ data.current }}` })
export class MixedServiceReadsComponent { data = inject(DataService); }

@Component({ selector: 'app-service-stateful-call', template: `{{ data.size() }}` })
export class ServiceStatefulMethodCallComponent { data = inject(DataService); }

@Component({ selector: 'app-service-pure-call', template: `{{ data.upper(name) }}` })
export class ServicePureMethodCallComponent { data = inject(DataService); name = 'a'; }

@Component({ selector: 'app-external-service-call', template: `{{ translate.instant('TITLE') }}` })
export class ExternalServiceCallComponent { translate = inject(TranslateService); }
