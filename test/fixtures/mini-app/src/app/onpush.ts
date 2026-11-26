import { Component, ChangeDetectionStrategy } from '@angular/core';
@Component({ selector: 'app-onpush', template: `{{ y }}`, changeDetection: ChangeDetectionStrategy.OnPush })
export class OnPushComponent { y = 1; }
