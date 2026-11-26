import { Component } from '@angular/core';
import { AsyncComponent } from './async';
import { ReadyComponent } from './ready';
@Component({ selector: 'app-host', imports: [AsyncComponent, ReadyComponent], template: `<app-async></app-async><app-ready [title]="'t'"></app-ready>` })
export class HostComponent {}
