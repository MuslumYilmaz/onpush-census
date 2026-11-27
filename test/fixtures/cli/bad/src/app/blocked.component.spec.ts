import { Component } from '@angular/core';

// A test host with the same problem; only judged with --include-tests.
@Component({
  selector: 'app-spec-host',
  template: `<p>{{ value }}</p>`,
})
export class SpecHostComponent {
  value = 0;

  constructor() {
    Promise.resolve(1).then((v) => {
      this.value = v;
    });
  }
}
