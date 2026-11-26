// @expect InheritsAsyncBaseComponent blocked rule=R1-async-write -- the base class subscribes and writes the rendered field
// @expect InheritsAsyncBaseAliasComponent blocked rule=R1-async-write -- same base class imported under an alias
import { Component } from '@angular/core';
import { BaseAsync } from './shared';
import { BaseAsync as Base } from './shared';

@Component({ selector: 'app-inherits-async', template: `{{ entries.length }}` })
export class InheritsAsyncBaseComponent extends BaseAsync {}

@Component({ selector: 'app-inherits-async-alias', template: `{{ entries.length }}` })
export class InheritsAsyncBaseAliasComponent extends Base {}
