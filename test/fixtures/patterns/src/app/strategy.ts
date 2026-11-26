// @expect OnPushAlreadyComponent onpush -- already OnPush; not classified
// @expect OnPushWithSubscribeComponent onpush -- already OnPush; whatever it does is the author's responsibility
// @expect EagerStampedReadyComponent ready -- the v22 migration stamp; the component itself is ready
// @expect EagerStampedBlockedComponent blocked rule=R1-async-write -- the v22 migration stamp over a subscribe write
// @expect DefaultStampedReadyComponent ready -- the pre-v22 explicit Default strategy
import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { DataService } from './shared';

@Component({ selector: 'app-onpush', template: `{{ y }}`, changeDetection: ChangeDetectionStrategy.OnPush })
export class OnPushAlreadyComponent { y = 1; }

@Component({ selector: 'app-onpush-subscribe', template: `{{ items.length }}`, changeDetection: ChangeDetectionStrategy.OnPush })
export class OnPushWithSubscribeComponent {
  items: string[] = [];
  private data = inject(DataService);
  ngOnInit() { this.data.items$.subscribe((v) => { this.items = v; }); }
}

@Component({ selector: 'app-eager-ready', template: `{{ y }}`, changeDetection: ChangeDetectionStrategy.Eager })
export class EagerStampedReadyComponent { y = 1; }

@Component({ selector: 'app-eager-blocked', template: `{{ items.length }}`, changeDetection: ChangeDetectionStrategy.Eager })
export class EagerStampedBlockedComponent {
  items: string[] = [];
  private data = inject(DataService);
  ngOnInit() { this.data.items$.subscribe((v) => { this.items = v; }); }
}

@Component({ selector: 'app-default-ready', template: `{{ y }}`, changeDetection: ChangeDetectionStrategy.Default })
export class DefaultStampedReadyComponent { y = 1; }
