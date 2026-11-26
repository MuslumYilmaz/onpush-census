import { Component, ChangeDetectorRef } from '@angular/core';
@Component({ selector: 'app-neutralized', template: `{{ value }}` })
export class NeutralizedComponent {
  value = '';
  constructor(private cdr: ChangeDetectorRef, private src: any) {}
  ngOnInit() { this.src.obs$.subscribe((v: string) => { this.value = v; this.cdr.markForCheck(); }); }
}
