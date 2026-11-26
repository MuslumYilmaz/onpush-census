import { Component, Input } from '@angular/core';
@Component({ selector: 'app-child', template: `{{ rows.length }}` })
export class ChildComponent { @Input() rows: string[] = []; }
