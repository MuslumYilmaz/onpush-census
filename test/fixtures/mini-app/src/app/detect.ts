import { Component, ChangeDetectorRef } from '@angular/core';
@Component({ selector: 'app-detect', template: `{{ z }}` })
export class DetectComponent { z = 1; constructor(private cdr: ChangeDetectorRef) {} ngAfterViewInit() { this.cdr.detectChanges(); } }
