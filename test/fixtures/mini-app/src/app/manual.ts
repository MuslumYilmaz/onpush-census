import { Component, ChangeDetectorRef } from '@angular/core';
@Component({ selector: 'app-manual', template: `{{ x }}` })
export class ManualComponent { x = 1; constructor(private cdr: ChangeDetectorRef) {} ngOnInit() { this.cdr.detach(); } }
