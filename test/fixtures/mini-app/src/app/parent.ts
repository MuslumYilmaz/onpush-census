import { Component } from '@angular/core';
import { ChildComponent } from './child';
@Component({ selector: 'app-parent', imports: [ChildComponent], template: `<app-child [rows]="rows"></app-child><button (click)="add()">add</button>` })
export class ParentComponent {
  rows: string[] = [];
  add() { this.rows.push('x'); }
}
