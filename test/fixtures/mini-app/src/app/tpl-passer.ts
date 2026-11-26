import { Component } from '@angular/core';
@Component({ selector: 'app-tpl-passer', template: `<ng-template #row let-r>{{ r }}</ng-template><app-child [rows]="[]" [tpl]="row"></app-child>` })
export class TplPasserComponent {}
