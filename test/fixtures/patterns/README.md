# Pattern suite

200 components whose verdict follows from the Angular documentation on OnPush (the four conditions under which an OnPush component is checked, and the two documented edge cases). `node --test test/patterns.test.mjs` requires the tool to reproduce every one of them. Each component's file carries its `@expect` line.

## Ready: every change the template can show arrives through an OnPush trigger (99)

| Component | Rule that must fire | Why |
|---|---|---|
| `InstanceAssignerComponent` (src/app/blocked-parent.ts) |  | the creator itself renders nothing async |
| `SyncDynamicTargetComponent` (src/app/blocked-parent.ts) |  | its creator writes ref.instance.data right after createComponent, which the new view's first check renders |
| `SyncInstanceAssignerComponent` (src/app/blocked-parent.ts) |  | the creator itself renders nothing async |
| `MarkedDynamicTargetComponent` (src/app/blocked-parent.ts) |  | its creator writes the instance asynchronously but marks the created view for check |
| `MarkedInstanceAssignerComponent` (src/app/blocked-parent.ts) |  | the creator itself renders nothing async |
| `ServiceObservableAsyncPipeComponent` (src/app/probable.ts) |  | svc.items$ / async: the async pipe marks the view |
| `GetterObservableAsyncPipeComponent` (src/app/probable.ts) |  | a getter returning a service observable, consumed through the async pipe |
| `DialogDataTokenComponent` (src/app/probable.ts) |  | inject(DIALOG_DATA) hands over data once; not mutable service state |
| `CtorInjectTokenComponent` (src/app/probable.ts) |  | @Inject(MAT_DIALOG_DATA) in the constructor, same reasoning |
| `GetterServiceCallComponent` (src/app/probable.ts) |  | the getter calls data.count, an arrow function on the service that reads no service state |
| `ServicePureMethodCallComponent` (src/app/probable.ts) |  | data.upper(x) touches no service state |
| `ExternalServiceCallComponent` (src/app/probable.ts) |  | translate.instant() belongs to a library class we cannot see; trusted and noted |
| `SubscribeMarkForCheckComponent` (src/app/ready-neutralized.ts) |  | plain write in subscribe followed by markForCheck (docs: "marked for check, for example with ChangeDetectorRef.markForCheck") |
| `AwaitMarkForCheckComponent` (src/app/ready-neutralized.ts) |  | write after await followed by markForCheck in the same method |
| `TapMarkForCheckComponent` (src/app/ready-neutralized.ts) |  | write inside tap() followed by markForCheck |
| `PromiseThenMarkForCheckComponent` (src/app/ready-neutralized.ts) |  | write in .then followed by markForCheck |
| `SubscribeSideEffectOnlyComponent` (src/app/ready-neutralized.ts) |  | the subscribe callback writes nothing on the component |
| `SubscribeCallsMethodUnrenderedComponent` (src/app/ready-neutralized.ts) |  | the method called from subscribe writes a field the template never reads |
| `OutputEmitInTimerComponent` (src/app/ready-neutralized.ts) |  | emitting an output from a timer is not a field write |
| `SubscribeObserverMarkForCheckComponent` (src/app/ready-neutralized.ts) |  | observer object form with markForCheck in next |
| `SignalsOnlyComponent` (src/app/ready-signals.ts) |  | signal, computed and input reads; template re-renders on signal change (docs: "A signal read in the template ... changes") |
| `SubscribeSetsSignalComponent` (src/app/ready-signals.ts) |  | the subscribe callback writes a signal, which marks the view |
| `ToSignalComponent` (src/app/ready-signals.ts) |  | toSignal turns the stream into a signal |
| `ModelSignalInTimerComponent` (src/app/ready-signals.ts) |  | model() write from a timer is a signal write |
| `EffectSetsSignalComponent` (src/app/ready-signals.ts) |  | effect writes a signal, not a plain field |
| `ServiceSignalCallComponent` (src/app/ready-signals.ts) |  | the template calls a service signal; signal reads are tracked |
| `AfterNextRenderMarkForCheckComponent` (src/app/ready-signals.ts) |  | plain write in afterNextRender followed by markForCheck |
| `EventHandlerWritesComponent` (src/app/ready-sync.ts) |  | writes happen in template event handlers (docs: "Angular handles an event ... in the subtree's root component") |
| `SyncInitComponent` (src/app/ready-sync.ts) |  | fields set synchronously in the constructor and ngOnInit, before the first check |
| `DecoratorInputComponent` (src/app/ready-sync.ts) |  | @Input properties and an input setter; set by the parent's template binding |
| `StaticTemplateComponent` (src/app/ready-sync.ts) |  | no bindings at all |
| `SyncCallbacksComponent` (src/app/ready-sync.ts) |  | forEach/map/filter callbacks run synchronously inside the click handler |
| `GetterOverSyncFieldComponent` (src/app/ready-sync.ts) |  | getter over a field written only in an event handler |
| `HostListenerComponent` (src/app/ready-sync.ts) |  | @HostListener is an event (docs list @HostListener among the events that mark the subtree) |
| `TimerWritesUnrenderedFieldComponent` (src/app/ready-sync.ts) |  | the timer writes a field the template never reads |
| `ZoneRunInHandlerComponent` (src/app/ready-sync.ts) |  | zone.run inside a click handler is synchronous |
| `NgOnChangesWriteComponent` (src/app/ready-sync.ts) |  | ngOnChanges runs while the parent checks this component |
| `ArrowPropertyHandlerComponent` (src/app/ready-sync.ts) |  | arrow-function property used as the click handler |
| `LocalHelperCalledSyncComponent` (src/app/ready-sync.ts) |  | a local arrow function that is only called directly inside the handler |
| `NewPromiseExecutorSyncComponent` (src/app/ready-sync.ts) |  | the Promise executor body runs synchronously; no callback inside it writes |
| `SetterInputComponent` (src/app/ready-sync.ts) |  | @Input setter copies into a field during the parent's binding update |
| `GetterPassedAsValueComponent` (src/app/ready-sync.ts) |  | this.rows (a getter) handed to startWith is a value, not a callback; the setter stays synchronous |
| `AsyncPipeComponent` (src/app/ready-templates.ts) |  | the async pipe marks the view (docs: "marked for check ... or by AsyncPipe") |
| `LibraryChildOnlyComponent` (src/app/ready-templates.ts) |  | renders only a known-OnPush library element |
| `NgIfElseTemplateComponent` (src/app/ready-templates.ts) |  | the ng-template goes to ngIf's else, not to a child component |
| `NgForLocalsComponent` (src/app/ready-templates.ts) |  | loop variables are locals, not unknown members |
| `ChildImmutableComponent` (src/app/ready-templates.ts) |  | its parent replaces the bound array instead of mutating it |
| `ParentReassignsArrayComponent` (src/app/ready-templates.ts) |  | reassigning a bound array gives the child a new reference (docs: "compares ... with Object.is") |
| `InheritsSyncBaseComponent` (src/app/ready-templates.ts) |  | the base class writes only synchronously |
| `CreateComponentSetInputComponent` (src/app/ready-templates.ts) |  | setInput on a ComponentRef marks the created component |
| `TemplateUrlReadyComponent` (src/app/ready-templates.ts) |  | external template file read from disk |
| `OverlayDetachComponent` (src/app/refined.ts) |  | overlayRef.detach() is a CDK overlay call, not ChangeDetectorRef.detach() |
| `OwnTickMethodComponent` (src/app/refined.ts) |  | a component method named tick() is not ApplicationRef.tick(); the timer writes a signal |
| `ShallowInputChildComponent` (src/app/refined.ts) |  | its template only tests the input for null; the parent's in-place push cannot change that |
| `ParentPushShallowComponent` (src/app/refined.ts) |  | pushes into a bound array from a click handler; the child does not look inside |
| `UnreadInputChildComponent` (src/app/refined.ts) |  | the input is used in code only, never in the template |
| `ParentMutatesUnreadComponent` (src/app/refined.ts) |  | mutates a bound object the child never renders |
| `MatTableDataSourceWriteComponent` (src/app/refined.ts) |  | the CDK table subscribes to the data source and marks itself for check |
| `PipeTapAsyncComponent` (src/app/refined.ts) |  | the tap() write happens inside the stream the async pipe consumes; the pipe marks the view on that emission |
| `SubscribeWritesPlainAndSignalComponent` (src/app/refined.ts) |  | the same callback writes a template-read signal, which refreshes the view |
| `CallbackMarksAfterMethodComponent` (src/app/refined.ts) |  | the callback calls markForCheck after the method that writes |
| `MethodReferencePassedComponent` (src/app/refined.ts) |  | load.bind(this) hands the method to a child; the template never evaluates it |
| `ViewChildUnreadTargetComponent` (src/app/refined.ts) |  | its parent writes a field this template does not show |
| `ViewChildUnreadWriterComponent` (src/app/refined.ts) |  | writes an unrendered field of a queried child |
| `ServiceReadonlyFieldComponent` (src/app/refined.ts) |  | readonly service field: a constant |
| `ServiceReadonlySignalComponent` (src/app/refined.ts) |  | service exposes a read-only signal through asReadonly() |
| `ServiceMethodReadingSignalComponent` (src/app/refined.ts) |  | the service method reads a signal, which the template evaluation tracks |
| `ServiceMethodUsingHttpComponent` (src/app/refined.ts) |  | the service method only uses an injected client; no service state |
| `ServiceCtorAssignedFieldComponent` (src/app/refined.ts) |  | a literal-initialized service field written only in its constructor is configuration, not changing state |
| `AfterViewInitMarkedComponent` (src/app/refined.ts) |  | the after-view write is followed by markForCheck |
| `ModalInstanceAsyncWriterComponent` (src/app/refined.ts) |  | the opener itself renders nothing async |
| `FormPatchInSubscribeComponent` (src/app/refined.ts) |  | form.patchValue in a subscribe callback changes form.valid, which the template reads; since Angular 19 a control's status is a signal, so the status change marks the view (confirmed at runtime, see data/validation/runtime-2026-11-19) |
| `CvaWriteValueMarkedComponent` (src/app/refined.ts) |  | writeValue() marks the view |
| `ViewChildCallMarkedTargetComponent` (src/app/refined.ts) |  | open() marks the view |
| `ViewChildMarkedCallerComponent` (src/app/refined.ts) |  | the child it drives marks itself |
| `MapBeforeNextAsyncComponent` (src/app/refined.ts) |  | the map() write lands right before the subject emits into the async pipe |
| `ChildOfFreshMutatorComponent` (src/app/refined.ts) |  | the parent mutates a list it has just replaced in the same handler; the child gets the new reference |
| `FreshObjectMutatorComponent` (src/app/refined.ts) |  | replaces and fills the list in one click handler |
| `ChildOfSubpathMutatorComponent` (src/app/refined.ts) |  | shows map.name while the parent changes map.stats.favorites |
| `SubpathMutatorParentComponent` (src/app/refined.ts) |  | changes a sub-path the child never shows |
| `ChildOfPrimitiveBindingComponent` (src/app/refined.ts) |  | receives a boolean; form.disable() hands it a new value through the parent's binding |
| `PrimitiveBindingParentComponent` (src/app/refined.ts) |  | binds form.disabled, a primitive |
| `FormGroupBindingOnlyComponent` (src/app/refined.ts) |  | patchValue in a subscribe callback; the template only binds [formGroup], whose inputs the forms API updates itself |
| `EffectFromInputComponent` (src/app/signals2.ts) |  | the effect reads only the user input signal; the input change marks this view and the effect runs before the template |
| `EffectFromTemplateSignalComponent` (src/app/signals2.ts) |  | the effect reads only count, which the template reads; a count change refreshes this view and runs the effect first |
| `EffectViaMethodFromInputComponent` (src/app/signals2.ts) |  | the method the effect calls writes the field; the effect depends only on the title input |
| `AliasedServiceSignalComponent` (src/app/signals2.ts) |  | announcement aliases the service's signal; set() in a timer is a signal write |
| `SignalSetBoundToChildParentComponent` (src/app/signals2.ts) |  | settings.tileset.set() replaces the signal's value; nothing is mutated in place |
| `ChildOfSignalSetParentComponent` (src/app/signals2.ts) |  | its input receives the signal's new value through the binding |
| `SignalBumpViaMethodComponent` (src/app/signals2.ts) |  | the callback calls bump(), which updates a signal the template reads through selectedCount() |
| `SignalFormWriteComponent` (src/app/signals2.ts) |  | form() from @angular/forms/signals is signal-backed; value.set() is a signal write |
| `SignalSetInOuterBlockComponent` (src/app/signals3.ts) |  | the callback sets vm, a signal the template reads, in the statement list that encloses the plain write |
| `MarkViaHelperComponent` (src/app/signals3.ts) |  | the callback calls finish(), which marks the view |
| `MarkViaHelperAfterAwaitComponent` (src/app/signals3.ts) |  | the method called after the await marks the view |
| `FormStatusReadComponent` (src/app/signals3.ts) |  | the template reads only form.invalid; status is a signal since Angular 19 |
| `EagerStampedReadyComponent` (src/app/strategy.ts) |  | the v22 migration stamp; the component itself is ready |
| `DefaultStampedReadyComponent` (src/app/strategy.ts) |  | the pre-v22 explicit Default strategy |
| `DupAComponent` (src/app/unknown.ts) |  | plain component with a shared selector |
| `DupBComponent` (src/app/unknown.ts) |  | plain component with the same selector |

## Probable: review by hand (12)

| Component | Rule that must fire | Why |
|---|---|---|
| `DetachComponent` (src/app/blocked-manual.ts) | R6-detached-view | detach() takes the view out of the tree; a component that then drives its own checks behaves the same under OnPush, so this is a review item |
| `ReattachComponent` (src/app/blocked-manual.ts) | R6-detached-view | reattach() is the other half of a detached view; review |
| `ServiceStateReadComponent` (src/app/probable.ts) | R4-service-state | template reads mutable service state; nothing marks the view when the service changes it |
| `DetectChangesAfterViewInitComponent` (src/app/probable.ts) | R6-detect-changes | detectChanges works under OnPush but signals hand-rolled change detection; review by hand |
| `TemplateRefToComponentInputComponent` (src/app/probable.ts) | R6-template-moved | a template declared here renders inside another component's view |
| `ParentOfProbableChildComponent` (src/app/probable.ts) | R3-child-probable | ready itself, renders a probable child |
| `SubscribeThenDetectChangesComponent` (src/app/probable.ts) | R6-detect-changes | the write is followed by detectChanges, which refreshes the view but is manual change detection |
| `ServiceStateViaGetterComponent` (src/app/probable.ts) | R4-service-state | the getter reads service state; same dependency as a direct template read |
| `MixedServiceReadsComponent` (src/app/probable.ts) | R4-service-state | svc.items$ / async is safe, but svc.current next to it is a plain state read |
| `ServiceStatefulMethodCallComponent` (src/app/probable.ts) | R4-service-state | data.size() reads the service's own list; same dependency as a plain state read |
| `QueryStateGetterComponent` (src/app/refined.ts) | R4-query-state | the template shows a child's state read through @ViewChild |
| `ValueChangesSubscribeComponent` (src/app/refined.ts) | R4-form-stream | valueChanges fires inside this template's input events for user edits, but also for programmatic changes |

## Blocked: a change path no trigger covers (81)

| Component | Rule that must fire | Why |
|---|---|---|
| `SubscribeWriteComponent` (src/app/blocked-async.ts) | R1-async-write | plain field written in a subscribe callback; nothing marks the view |
| `TimerWriteComponent` (src/app/blocked-async.ts) | R1-async-write | setTimeout callback writes a rendered field |
| `IntervalWriteComponent` (src/app/blocked-async.ts) | R1-async-write | setInterval increments a rendered field |
| `PromiseThenWriteComponent` (src/app/blocked-async.ts) | R1-async-write | .then callback writes a rendered field |
| `AfterAwaitWriteComponent` (src/app/blocked-async.ts) | R1-async-write | write after await runs in a microtask, outside any event |
| `ForAwaitMutateComponent` (src/app/blocked-async.ts) | R1-async-write | for await loop body mutates a rendered array |
| `RxjsTapWriteComponent` (src/app/blocked-async.ts) | R1-async-write | tap() operator callback writes a rendered field |
| `AddEventListenerWriteComponent` (src/app/blocked-async.ts) | R1-async-write | a DOM listener added by hand is not an Angular event binding |
| `OnloadListenerWriteComponent` (src/app/blocked-async.ts) | R1-async-write | img.onload assignment is a listener |
| `EffectWritesPlainFieldComponent` (src/app/blocked-async.ts) | R1-async-write | an effect writing a plain field does not mark the view (docs: avoid using effects for propagation of state changes) |
| `WebSocketOnMessageComponent` (src/app/blocked-async.ts) | R1-async-write | socket onmessage listener writes a rendered field |
| `SubscribeViaMethodCallComponent` (src/app/blocked-async.ts) | R1-async-write | the method called from subscribe writes the rendered field |
| `SubscribeMethodRefComponent` (src/app/blocked-async.ts) | R1-async-write | method passed by reference to subscribe writes the rendered field |
| `ZoneRunInsideTimerComponent` (src/app/blocked-async.ts) | R1-async-write | zone.run does not mark an OnPush view; the timer context stays |
| `QueueMicrotaskWriteComponent` (src/app/blocked-async.ts) | R1-async-write | queueMicrotask callback writes a rendered field |
| `RequestAnimationFrameWriteComponent` (src/app/blocked-async.ts) | R1-async-write | rAF callback writes a rendered field |
| `IntervalObservableComponent` (src/app/blocked-async.ts) | R1-async-write | interval() subscription increments a rendered field |
| `AfterAwaitMutateComponent` (src/app/blocked-async.ts) | R1-async-write | array push after await |
| `GetterOverAsyncFieldComponent` (src/app/blocked-async.ts) | R1-async-write | the template reads a getter whose field is written in subscribe |
| `TemplateCallsMethodReadingAsyncFieldComponent` (src/app/blocked-async.ts) | R1-async-write | the template calls a method that reads a field written in a timer |
| `StoredCallbackPassedToApiComponent` (src/app/blocked-async.ts) | R1-async-write | a callback handed to an unknown API is treated as asynchronous (conservative policy) |
| `UnknownCallbackWriteComponent` (src/app/blocked-async.ts) | R1-async-write | an inline callback to an unknown API is treated as asynchronous and counted in the sensitivity figure |
| `FromEventSubscribeComponent` (src/app/blocked-async.ts) | R1-async-write | fromEvent subscription writes a rendered field |
| `SubscribeInConstructorComponent` (src/app/blocked-async.ts) | R1-async-write | subscribe in the constructor |
| `NestedSubscribeInForEachComponent` (src/app/blocked-async.ts) | R1-async-write | subscribe nested in a synchronous forEach still runs later |
| `AsyncArrowPropertyAfterAwaitComponent` (src/app/blocked-async.ts) | R1-async-write | async arrow property writes after await |
| `TakeUntilSubscribeComponent` (src/app/blocked-async.ts) | R1-async-write | pipe(takeUntil) then subscribe writing a rendered field |
| `StoreSelectSubscribeComponent` (src/app/blocked-async.ts) | R1-async-write | store.select(...).subscribe writing a rendered field |
| `NestedPathWriteInSubscribeComponent` (src/app/blocked-async.ts) | R1-async-write | subscribe writes state.items while the template reads state.items.length |
| `ElementAccessWriteInTimerComponent` (src/app/blocked-async.ts) | R1-async-write | timer writes flags['a'] while the template reads flags |
| `DestructuringAfterAwaitComponent` (src/app/blocked-async.ts) | R1-async-write | array destructuring assignment to this.a and this.b after await |
| `ObjectDestructuringInSubscribeComponent` (src/app/blocked-async.ts) | R1-async-write | object destructuring assignment into this.name inside subscribe |
| `ObserverNextWriteComponent` (src/app/blocked-async.ts) | R1-async-write | observer object form; next writes a rendered field |
| `PromiseAllThenComponent` (src/app/blocked-async.ts) | R1-async-write | Promise.all(...).then writes rendered fields |
| `AsyncIifeComponent` (src/app/blocked-async.ts) | R1-async-write | async IIFE writes after await |
| `ChainedAssignmentInSubscribeComponent` (src/app/blocked-async.ts) | R1-async-write | chained assignment inside subscribe |
| `AssignAwaitDirectComponent` (src/app/blocked-async.ts) | R1-async-write | this.rows = await ...: the write happens after the await resolves |
| `AwaitInArgumentComponent` (src/app/blocked-async.ts) | R1-async-write | the await sits inside the right-hand side |
| `InheritsAsyncBaseComponent` (src/app/blocked-inherit.ts) | R1-async-write | the base class subscribes and writes the rendered field |
| `InheritsAsyncBaseAliasComponent` (src/app/blocked-inherit.ts) | R1-async-write | same base class imported under an alias |
| `AppRefTickComponent` (src/app/blocked-manual.ts) | R6-manual-cd | ApplicationRef.tick() from component code |
| `ChildOfMutatorComponent` (src/app/blocked-parent.ts) | R2-input-mutated-by-parent | its parent pushes into the bound array (docs edge case: "Modifying object references") |
| `ParentMutatesArrayComponent` (src/app/blocked-parent.ts) | R3-child-blocked | ready itself; its child cannot work |
| `ChildOfObjectMutatorComponent` (src/app/blocked-parent.ts) | R2-input-mutated-by-parent | parent writes user.name while binding [user]="user" |
| `ParentMutatesObjectPropComponent` (src/app/blocked-parent.ts) | R3-child-blocked | ready itself; its child cannot work |
| `ChildOfAssignComponent` (src/app/blocked-parent.ts) | R2-input-mutated-by-parent | parent uses Object.assign on the bound object |
| `ParentObjectAssignComponent` (src/app/blocked-parent.ts) | R3-child-blocked | ready itself; its child cannot work |
| `DynamicTargetComponent` (src/app/blocked-parent.ts) | R5-instance-assignment | a creator writes ref.instance.data from a subscribe callback, long after creation (docs edge case: "Modifying input properties in TypeScript code") |
| `ParentOfBlockedChildComponent` (src/app/blocked-parent.ts) | R3-child-blocked | ready itself; renders a blocked child |
| `ViewChildTargetComponent` (src/app/blocked-parent.ts) | R2-viewchild-write | its parent writes into it through @ViewChild (docs edge case: "Modifying input properties in TypeScript code") |
| `ViewChildWriterComponent` (src/app/blocked-parent.ts) | R3-child-blocked | ready itself; its child cannot work |
| `SignalQueryTargetComponent` (src/app/blocked-parent.ts) | R2-viewchild-write | its parent writes into it through viewChild() |
| `InheritedQueryTargetComponent` (src/app/blocked-parent.ts) | R2-viewchild-write | the @ViewChild field is declared in a base class; the subclass writes through it |
| `InheritedQueryWriterComponent` (src/app/blocked-parent.ts) | R3-child-blocked | ready itself; its child cannot work |
| `SignalQueryWriterComponent` (src/app/blocked-parent.ts) | R3-child-blocked | ready itself; its child cannot work |
| `ChildOfTokenMutatorComponent` (src/app/probable.ts) | R2-input-mutated-by-parent | the dialog mutates the injected data object it binds to this child |
| `TokenDataMutatorComponent` (src/app/probable.ts) | R3-child-blocked | ready itself; its child cannot work |
| `TokenWrittenInSubscribeComponent` (src/app/probable.ts) | R1-async-write | injected token data written in a subscribe callback while the template reads it |
| `InheritsViaAliasPathComponent` (src/app/refined.ts) | R1-async-write | base class imported through a path alias is resolved by its unique name |
| `ModalTargetComponent` (src/app/refined.ts) | R5-instance-assignment | a modal opener writes componentInstance.rows from a subscribe callback |
| `CvaWriteValueComponent` (src/app/refined.ts) | R1-async-write | writeValue() is called by the forms API outside this component's events |
| `AliasMutationInSubscribeComponent` (src/app/refined.ts) | R1-async-write | a local alias of rows[0] is mutated in a subscribe callback |
| `ForEachAliasMutationComponent` (src/app/refined.ts) | R1-async-write | forEach callback parameter aliases the rendered rows; mutated in a timer |
| `ChildOfAliasMutatorComponent` (src/app/refined.ts) | R2-input-mutated-by-parent | the parent mutates the bound theme through a local alias |
| `ParentAliasMutatorComponent` (src/app/refined.ts) | R3-child-blocked | ready itself; its child cannot work |
| `AfterViewInitWriteComponent` (src/app/refined.ts) | R1-async-write | the async-piped observable is reassigned in ngAfterViewInit, after the first check; OnPush never checks again |
| `AsyncPusherParentComponent` (src/app/refined.ts) | R3-child-blocked | ready itself (its template only hands the reference on), but the child it mutates cannot work |
| `ChildOfAsyncPusherComponent` (src/app/refined.ts) | R2-input-mutated-by-parent | it reads inside the array its parent mutates in place |
| `ConditionalSignalWriteComponent` (src/app/refined.ts) | R1-async-write | the plain write and the signal write sit in different branches; the signal may never be set (3d-print-log-ui natural experiment) |
| `ThisPrefixedReadComponent` (src/app/refined.ts) | R1-async-write | `{{ this.count }}` reads the component like `{{ count }}`; the timer write counts |
| `ViewChildCallTargetComponent` (src/app/refined.ts) | R2-viewchild-call | its parent calls open() through @ViewChild; open() writes the rendered `visible` without marking the view |
| `ViewChildCallerComponent` (src/app/refined.ts) | R3-child-blocked | ready itself; the child it drives cannot work |
| `NgStyleMutationComponent` (src/app/refined.ts) | R1-async-write | [ngStyle] looks inside the object the subscribe callback mutates |
| `DataSourceDeepReadComponent` (src/app/refined.ts) | R1-async-write | the template shows dataSource.data.length, which the subscribe write changes |
| `ChildOfSubpathReaderComponent` (src/app/refined.ts) | R2-input-mutated-by-parent | shows map.stats.favorites, which the parent changes in place |
| `SubpathReaderParentComponent` (src/app/refined.ts) | R3-child-blocked | ready itself; its child cannot work |
| `EffectFromServiceSignalComponent` (src/app/signals2.ts) | R1-async-write | the effect reads a service signal the template never reads; it can run without this view being refreshed |
| `MapSetInSubscribeComponent` (src/app/signals2.ts) | R1-async-write | a two-argument Map.set in a subscribe callback mutates the rendered map |
| `SignalSetInNestedBranchComponent` (src/app/signals3.ts) | R1-async-write | the signal write sits in a branch the plain write does not depend on; it may never run |
| `FormValueReadComponent` (src/app/signals3.ts) | R1-async-write | the template shows form.value.name; a control's value is not a signal |
| `EagerStampedBlockedComponent` (src/app/strategy.ts) | R1-async-write | the v22 migration stamp over a subscribe write |

## Unknown: the code needed to decide is not available (6)

| Component | Rule that must fire | Why |
|---|---|---|
| `DynamicTemplateComponent` (src/app/unknown.ts) | template-dynamic | the template is a variable; nothing to analyze |
| `MissingTemplateFileComponent` (src/app/unknown.ts) | template-absent | templateUrl points to a file that is not in the tree |
| `ExternalBaseUnknownMemberComponent` (src/app/unknown.ts) | unknown-member | the template reads a member declared in a library base class we cannot see |
| `ParentOfAmbiguousComponent` (src/app/unknown.ts) | R3-child-ambiguous | two in-repo components match the child element |
| `NonLiteralMetadataComponent` (src/app/unknown.ts) | metadata | component metadata is not an object literal |
| `TemplateParseErrorComponent` (src/app/unknown.ts) | template-parse-error | the template does not parse |

## Already OnPush (2)

| Component | Rule that must fire | Why |
|---|---|---|
| `OnPushAlreadyComponent` (src/app/strategy.ts) |  | already OnPush; not classified |
| `OnPushWithSubscribeComponent` (src/app/strategy.ts) |  | already OnPush; whatever it does is the author's responsibility |

