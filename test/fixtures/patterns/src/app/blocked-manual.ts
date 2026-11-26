// @expect DetachComponent probable rule=R6-detached-view -- detach() takes the view out of the tree; a component that then drives its own checks behaves the same under OnPush, so this is a review item
// @expect ReattachComponent probable rule=R6-detached-view -- reattach() is the other half of a detached view; review
// @expect AppRefTickComponent blocked rule=R6-manual-cd -- ApplicationRef.tick() from component code
import { Component, ApplicationRef, ChangeDetectorRef, inject } from '@angular/core';

@Component({ selector: 'app-detach', template: `{{ x }}` })
export class DetachComponent { x = 1; constructor(private cdr: ChangeDetectorRef) {} ngOnInit() { this.cdr.detach(); } }

@Component({ selector: 'app-reattach', template: `{{ x }}` })
export class ReattachComponent { x = 1; constructor(private cdr: ChangeDetectorRef) {} show() { this.cdr.reattach(); } }

@Component({ selector: 'app-tick', template: `{{ x }}` })
export class AppRefTickComponent { x = 1; private app = inject(ApplicationRef); refresh() { this.app.tick(); } }
