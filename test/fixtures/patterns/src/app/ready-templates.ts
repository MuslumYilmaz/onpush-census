// @expect AsyncPipeComponent ready -- the async pipe marks the view (docs: "marked for check ... or by AsyncPipe")
// @expect LibraryChildOnlyComponent ready -- renders only a known-OnPush library element
// @expect NgIfElseTemplateComponent ready -- the ng-template goes to ngIf's else, not to a child component
// @expect NgForLocalsComponent ready notes=none -- loop variables are locals, not unknown members
// @expect ChildImmutableComponent ready -- its parent replaces the bound array instead of mutating it
// @expect ParentReassignsArrayComponent ready -- reassigning a bound array gives the child a new reference (docs: "compares ... with Object.is")
// @expect InheritsSyncBaseComponent ready -- the base class writes only synchronously
// @expect CreateComponentSetInputComponent ready -- setInput on a ComponentRef marks the created component
// @expect TemplateUrlReadyComponent ready -- external template file read from disk
import { Component, Input, ViewContainerRef, inject } from '@angular/core';
import { NgFor, NgIf, AsyncPipe } from '@angular/common';
import { BaseSync, DataService } from './shared';

@Component({ selector: 'app-async-pipe', imports: [AsyncPipe], template: `@for (i of items$ | async; track i) { <li>{{ i }}</li> }` })
export class AsyncPipeComponent {
  private data = inject(DataService);
  items$ = this.data.items$;
}

@Component({ selector: 'app-library-child', template: `<mat-icon>home</mat-icon><mat-card>{{ title }}</mat-card>` })
export class LibraryChildOnlyComponent { title = 't'; }

@Component({ selector: 'app-ngif-else', imports: [NgIf], template: `<div *ngIf="show; else other">yes</div><ng-template #other>no</ng-template>` })
export class NgIfElseTemplateComponent { show = true; }

@Component({ selector: 'app-ngfor-locals', imports: [NgFor], template: `<li *ngFor="let item of items; let i = index; trackBy: trackById">{{ i }} {{ item.name }}</li>` })
export class NgForLocalsComponent {
  items = [{ id: 1, name: 'a' }];
  trackById(_: number, item: { id: number }) { return item.id; }
}

@Component({ selector: 'app-child-immutable', template: `{{ rows.length }}` })
export class ChildImmutableComponent { @Input() rows: string[] = []; }

@Component({ selector: 'app-parent-reassigns', imports: [ChildImmutableComponent], template: `<app-child-immutable [rows]="rows"></app-child-immutable><button (click)="add()">add</button>` })
export class ParentReassignsArrayComponent {
  rows: string[] = [];
  add() { this.rows = [...this.rows, 'x']; }
}

@Component({ selector: 'app-inherits-sync', template: `{{ caption }}<button (click)="setCaption('b')">c</button>` })
export class InheritsSyncBaseComponent extends BaseSync {}

@Component({ selector: 'app-create-set-input', template: `<ng-container #host></ng-container>` })
export class CreateComponentSetInputComponent {
  private vcr = inject(ViewContainerRef);
  open() { const ref = this.vcr.createComponent(ChildImmutableComponent); ref.setInput('rows', ['a']); }
}

@Component({ selector: 'app-template-url-ready', templateUrl: './template-url-ready.html' })
export class TemplateUrlReadyComponent { label = 'file'; }
