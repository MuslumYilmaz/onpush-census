import { Component } from '@angular/core';
import { BaseList } from './base-list';
@Component({ selector: 'app-inherits', template: `{{ entries.length }}` })
export class InheritsComponent extends BaseList {}
