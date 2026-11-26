// @expect DynamicTemplateComponent unknown rule=template-dynamic -- the template is a variable; nothing to analyze
// @expect MissingTemplateFileComponent unknown rule=template-absent -- templateUrl points to a file that is not in the tree
// @expect ExternalBaseUnknownMemberComponent unknown rule=unknown-member -- the template reads a member declared in a library base class we cannot see
// @expect DupAComponent ready -- plain component with a shared selector
// @expect DupBComponent ready -- plain component with the same selector
// @expect ParentOfAmbiguousComponent unknown rule=R3-child-ambiguous -- two in-repo components match the child element
// @expect NonLiteralMetadataComponent unknown rule=metadata -- component metadata is not an object literal
// @expect TemplateParseErrorComponent unknown rule=template-parse-error -- the template does not parse
import { Component } from '@angular/core';
import { FieldType } from '@ngx-formly/core';
import { META, TEMPLATE_CONST } from './shared';

@Component({ selector: 'app-dynamic-template', template: TEMPLATE_CONST })
export class DynamicTemplateComponent {}

@Component({ selector: 'app-missing-template', templateUrl: './nowhere.html' })
export class MissingTemplateFileComponent {}

@Component({ selector: 'app-formly-field', template: `{{ to.label }} {{ own }}` })
export class ExternalBaseUnknownMemberComponent extends FieldType { own = 1; }

@Component({ selector: 'app-dup', template: `A` })
export class DupAComponent {}

@Component({ selector: 'app-dup', template: `B` })
export class DupBComponent {}

@Component({ selector: 'app-parent-of-ambiguous', template: `<app-dup></app-dup>` })
export class ParentOfAmbiguousComponent {}

@Component(META)
export class NonLiteralMetadataComponent {}

@Component({ selector: 'app-parse-error', template: `{{ 1 + }}` })
export class TemplateParseErrorComponent {}
