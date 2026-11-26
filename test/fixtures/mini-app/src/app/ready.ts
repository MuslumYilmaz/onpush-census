import { Component, input, signal, computed, inject } from '@angular/core';
import { CounterService } from './counter.service';
@Component({ selector: 'app-ready', template: `<p>{{ title() }} {{ total() }} {{ label }}</p><button (click)="bump()">+</button>` })
export class ReadyComponent {
  title = input.required<string>();
  count = signal(0);
  total = computed(() => this.count() * 2);
  label = 'static';
  private svc = inject(CounterService);
  bump() { this.count.update((c) => c + 1); this.label = 'clicked'; }
}
