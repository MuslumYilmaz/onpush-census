// @expect SignalSetInOuterBlockComponent ready notes=signal-written-in-same-callback -- the callback sets vm, a signal the template reads, in the statement list that encloses the plain write
// @expect SignalSetInNestedBranchComponent blocked rule=R1-async-write -- the signal write sits in a branch the plain write does not depend on; it may never run
// @expect MarkViaHelperComponent ready -- the callback calls finish(), which marks the view
// @expect MarkViaHelperAfterAwaitComponent ready -- the method called after the await marks the view
// @expect FormStatusReadComponent ready notes=form-status-signal -- the template reads only form.invalid; status is a signal since Angular 19
// @expect FormValueReadComponent blocked rule=R1-async-write -- the template shows form.value.name; a control's value is not a signal
import { ChangeDetectorRef, Component, inject, signal } from '@angular/core';
import { FormBuilder, FormControl, FormGroup } from '@angular/forms';
import { ApiService, DataService } from './shared';

@Component({ selector: 'app-signal-outer', template: `{{ vm()?.title }} {{ rows.length }}` })
export class SignalSetInOuterBlockComponent {
  vm = signal<{ title: string } | null>(null);
  rows: string[] = [];
  private data = inject(DataService);
  ngOnInit() { this.data.items$.subscribe((v) => { this.vm.set({ title: v[0] }); if (v.length > 1) { this.rows = v.slice(1); } }); }
}

@Component({ selector: 'app-signal-nested', template: `{{ vm()?.title }} {{ rows.length }}` })
export class SignalSetInNestedBranchComponent {
  vm = signal<{ title: string } | null>(null);
  rows: string[] = [];
  private data = inject(DataService);
  ngOnInit() { this.data.items$.subscribe((v) => { if (v.length > 5) { this.vm.set({ title: v[0] }); } this.rows = v; }); }
}

@Component({ selector: 'app-mark-helper', template: `{{ rows.length }}` })
export class MarkViaHelperComponent {
  rows: string[] = [];
  private data = inject(DataService);
  private cdr = inject(ChangeDetectorRef);
  ngOnInit() { this.data.items$.subscribe((v) => { this.rows = v; this.finish(); }); }
  private finish() { this.cdr.markForCheck(); }
}

@Component({ selector: 'app-mark-helper-await', template: `{{ rows.length }}` })
export class MarkViaHelperAfterAwaitComponent {
  rows: string[] = [];
  private api = inject(ApiService);
  private cdr = inject(ChangeDetectorRef);
  async load() { const v = await this.api.fetch(); this.rows = v; this.done(); }
  private done() { this.cdr.markForCheck(); }
}

@Component({ selector: 'app-form-status', template: `<form [formGroup]="form"><button [disabled]="form.invalid">Save</button></form>` })
export class FormStatusReadComponent {
  private fb = inject(FormBuilder);
  form = this.fb.group({ name: [''] });
  private data = inject(DataService);
  ngOnInit() { this.data.items$.subscribe((v) => { this.form.patchValue({ name: v[0] }); }); }
}

@Component({ selector: 'app-form-value', template: `<form [formGroup]="form">{{ form.value.name }}</form>` })
export class FormValueReadComponent {
  form = new FormGroup({ name: new FormControl('') });
  private data = inject(DataService);
  ngOnInit() { this.data.items$.subscribe((v) => { this.form.patchValue({ name: v[0] }); }); }
}
