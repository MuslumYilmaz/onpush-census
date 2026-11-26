import { Component, Type } from '@angular/core';
import { NgComponentOutlet } from '@angular/common';
import * as S from './scenarios';


@Component({
  selector: 'app-root',
  imports: [NgComponentOutlet],
  template: `
    <h1>OnPush patterns at runtime</h1>
    <p><button data-testid="nudge" (click)="nudges = nudges + 1">nudge: an event outside every scenario ({{ nudges }})</button></p>
    <p>Each row: the same component class as Eager, as OnPush, and as OnPush with the fix the report names. Click start, wait, then poke.</p>
    @for (s of scenarios; track s.id) {
      <section>
        <h2>{{ s.title }}</h2>
        <div class="row">
          @if (!s.onlyOnPush) { <div><b>Eager</b><br><ng-container *ngComponentOutlet="variant(s.id, 'eager')" /></div> }
          <div><b>OnPush</b><br><ng-container *ngComponentOutlet="variant(s.id, 'onpush')" /></div>
          @if (s.hasFixed) { <div><b>OnPush, fixed</b><br><ng-container *ngComponentOutlet="variant(s.id, 'fixed')" /></div> }
        </div>
      </section>
    }
  `,
  styles: `section { margin: 1rem 0; border-top: 1px solid #ccc; } .row { display: flex; gap: 2rem; } .row > div { min-width: 16rem; }`,
})
export class App {
  scenarios = S.SCENARIOS;
  nudges = 0;
  variant(id: string, kind: 'eager' | 'onpush' | 'fixed'): Type<unknown> | null {
    return S.REGISTRY[`${id}${kind}`] ?? null;
  }
}
