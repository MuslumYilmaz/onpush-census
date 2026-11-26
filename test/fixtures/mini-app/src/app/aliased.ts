import { Component } from '@angular/core';
import { BaseList as Base } from './base-list';
@Component({ selector: 'app-aliased', template: `{{ entries.length }}` })
export class AliasedComponent extends Base {}
