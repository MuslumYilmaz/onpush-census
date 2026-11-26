// @expect ChildOfMutatorComponent blocked rule=R2-input-mutated-by-parent -- its parent pushes into the bound array (docs edge case: "Modifying object references")
// @expect ParentMutatesArrayComponent blocked rule=R3-child-blocked -- ready itself; its child cannot work
// @expect ChildOfObjectMutatorComponent blocked rule=R2-input-mutated-by-parent -- parent writes user.name while binding [user]="user"
// @expect ParentMutatesObjectPropComponent blocked rule=R3-child-blocked -- ready itself; its child cannot work
// @expect ChildOfAssignComponent blocked rule=R2-input-mutated-by-parent -- parent uses Object.assign on the bound object
// @expect ParentObjectAssignComponent blocked rule=R3-child-blocked -- ready itself; its child cannot work
// @expect DynamicTargetComponent blocked rule=R5-instance-assignment -- a creator writes ref.instance.data from a subscribe callback, long after creation (docs edge case: "Modifying input properties in TypeScript code")
// @expect InstanceAssignerComponent ready -- the creator itself renders nothing async
// @expect SyncDynamicTargetComponent ready -- its creator writes ref.instance.data right after createComponent, which the new view's first check renders
// @expect SyncInstanceAssignerComponent ready -- the creator itself renders nothing async
// @expect MarkedDynamicTargetComponent ready -- its creator writes the instance asynchronously but marks the created view for check
// @expect MarkedInstanceAssignerComponent ready -- the creator itself renders nothing async
// @expect ParentOfBlockedChildComponent blocked rule=R3-child-blocked -- ready itself; renders a blocked child
// @expect ViewChildTargetComponent blocked rule=R2-viewchild-write -- its parent writes into it through @ViewChild (docs edge case: "Modifying input properties in TypeScript code")
// @expect ViewChildWriterComponent blocked rule=R3-child-blocked -- ready itself; its child cannot work
// @expect SignalQueryTargetComponent blocked rule=R2-viewchild-write -- its parent writes into it through viewChild()
// @expect InheritedQueryTargetComponent blocked rule=R2-viewchild-write -- the @ViewChild field is declared in a base class; the subclass writes through it
// @expect InheritedQueryWriterComponent blocked rule=R3-child-blocked -- ready itself; its child cannot work
// @expect SignalQueryWriterComponent blocked rule=R3-child-blocked -- ready itself; its child cannot work
import { Component, Input, ViewChild, ViewContainerRef, inject, viewChild } from '@angular/core';
import { SubscribeWriteComponent } from './blocked-async';
import { DataService } from './shared';

@Component({ selector: 'app-child-of-mutator', template: `{{ rows.length }}` })
export class ChildOfMutatorComponent { @Input() rows: string[] = []; }

@Component({ selector: 'app-parent-mutates-array', imports: [ChildOfMutatorComponent], template: `<app-child-of-mutator [rows]="rows"></app-child-of-mutator><button (click)="add()">add</button>` })
export class ParentMutatesArrayComponent {
  rows: string[] = [];
  add() { this.rows.push('x'); }
}

@Component({ selector: 'app-child-of-object-mutator', template: `{{ user.name }}` })
export class ChildOfObjectMutatorComponent { @Input() user = { name: '' }; }

@Component({ selector: 'app-parent-mutates-object', imports: [ChildOfObjectMutatorComponent], template: `<app-child-of-object-mutator [user]="user"></app-child-of-object-mutator><button (click)="rename()">r</button>` })
export class ParentMutatesObjectPropComponent {
  user = { name: 'a' };
  rename() { this.user.name = 'b'; }
}

@Component({ selector: 'app-child-of-assign', template: `{{ cfg.size }}` })
export class ChildOfAssignComponent { @Input() cfg = { size: 1 }; }

@Component({ selector: 'app-parent-assign', imports: [ChildOfAssignComponent], template: `<app-child-of-assign [cfg]="cfg"></app-child-of-assign><button (click)="grow()">g</button>` })
export class ParentObjectAssignComponent {
  cfg = { size: 1 };
  grow() { Object.assign(this.cfg, { size: 2 }); }
}

@Component({ selector: 'app-dynamic-target', template: `{{ data }}` })
export class DynamicTargetComponent { data = 0; }

@Component({ selector: 'app-instance-assigner', template: `<ng-container #host></ng-container>` })
export class InstanceAssignerComponent {
  private vcr = inject(ViewContainerRef);
  private data = inject(DataService);
  open() { const ref = this.vcr.createComponent(DynamicTargetComponent); this.data.items$.subscribe((v) => { ref.instance.data = v.length; }); }
}

@Component({ selector: 'app-sync-dynamic-target', template: `{{ data }}` })
export class SyncDynamicTargetComponent { data = 0; }

@Component({ selector: 'app-sync-instance-assigner', template: `<ng-container #host></ng-container>` })
export class SyncInstanceAssignerComponent {
  private vcr = inject(ViewContainerRef);
  open() { const ref = this.vcr.createComponent(SyncDynamicTargetComponent); ref.instance.data = 1; }
}

@Component({ selector: 'app-marked-dynamic-target', template: `{{ data }}` })
export class MarkedDynamicTargetComponent { data = 0; }

@Component({ selector: 'app-marked-instance-assigner', template: `<ng-container #host></ng-container>` })
export class MarkedInstanceAssignerComponent {
  private vcr = inject(ViewContainerRef);
  private data = inject(DataService);
  open() { const ref = this.vcr.createComponent(MarkedDynamicTargetComponent); this.data.items$.subscribe((v) => { ref.instance.data = v.length; ref.changeDetectorRef.markForCheck(); }); }
}

@Component({ selector: 'app-parent-of-blocked', imports: [SubscribeWriteComponent], template: `<app-subscribe-write></app-subscribe-write>` })
export class ParentOfBlockedChildComponent {}

@Component({ selector: 'app-viewchild-target', template: `{{ page }}` })
export class ViewChildTargetComponent { @Input() page = 0; }

@Component({ selector: 'app-viewchild-writer', imports: [ViewChildTargetComponent], template: `<app-viewchild-target></app-viewchild-target><button (click)="reset()">reset</button>` })
export class ViewChildWriterComponent {
  @ViewChild(ViewChildTargetComponent) target!: ViewChildTargetComponent;
  reset() { this.target.page = 0; }
}

@Component({ selector: 'app-signal-query-target', template: `{{ page }}` })
export class SignalQueryTargetComponent { @Input() page = 0; }

@Component({ selector: 'app-signal-query-writer', imports: [SignalQueryTargetComponent], template: `<app-signal-query-target></app-signal-query-target><button (click)="reset()">reset</button>` })
export class SignalQueryWriterComponent {
  target = viewChild.required(SignalQueryTargetComponent);
  reset() { this.target().page = 0; }
}

@Component({ selector: 'app-inherited-query-target', template: `{{ page }}` })
export class InheritedQueryTargetComponent { @Input() page = 0; }

export abstract class BaseWithQuery {
  @ViewChild(InheritedQueryTargetComponent) target!: InheritedQueryTargetComponent;
}

@Component({ selector: 'app-inherited-query-writer', imports: [InheritedQueryTargetComponent], template: `<app-inherited-query-target></app-inherited-query-target><button (click)="reset()">reset</button>` })
export class InheritedQueryWriterComponent extends BaseWithQuery {
  reset() { this.target.page = 0; }
}
