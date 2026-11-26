# Pattern-level runtime proof (2026-11-20)

Each breaking pattern the report names was written as one small component class in a fresh Angular 22.3 app
(`runtime/patterns/`, zone.js, `provideZoneChangeDetection`) in up to three variants of the same class: `Eager`
(`ChangeDetectionStrategy.Eager`), `OnPush`, and `Fixed` (OnPush plus the fix the report names). A Playwright test clicks
`start`, waits 900 ms (every asynchronous source in the app answers after 250 ms), reads the rendered value, and for the
OnPush variant clicks `poke` (a plain template event on the component) and reads again. Scenarios that write during the
first check have no `start`; the test clicks `nudge`, a template event outside every scenario, instead.

Run: `cd runtime/patterns && npm ci && npx playwright install chromium && npx ng serve --port 4320` in one terminal
(Angular CLI 22 needs Node 24.15+), then `PORT=4320 npx playwright test` in another. Results: `results.json` here
(47 of 47 passed, Chromium, macOS, 2026-11-20).

| # | Scenario | Eager | OnPush | OnPush + fix |
|---|---|---|---|---|
| 1 | field written in a `subscribe` callback | fresh | stale, fresh after poke | `markForCheck()` after the write: fresh |
| 2 | field written inside an RxJS operator (`tap`) | fresh | stale, fresh after poke | `markForCheck()`: fresh |
| 3 | field written after an `await` | fresh | stale, fresh after poke | `markForCheck()`: fresh |
| 4 | field written in a `.then` callback | fresh | stale, fresh after poke | `markForCheck()`: fresh |
| 5 | parent mutates an object bound to a child input | fresh | stale | new object: fresh |
| 7 | field written in a timer | fresh | stale, fresh after poke | `markForCheck()`: fresh |
| 8 | `effect` writing a plain field | fresh | stale, fresh after poke | the field as a `computed`: fresh |
| 9 | `writeValue()` in a ControlValueAccessor | fresh | stale | `markForCheck()` in `writeValue`: fresh |
| 10 | async-piped observable assigned in `ngAfterViewInit` | fresh after any event | stale, fresh after poke | the field as a signal: fresh |
| 10b | `markForCheck()` inside `ngAfterViewInit` | | stale, fresh after poke | not a fix (see below) |
| 10c | plain field written in `ngAfterContentInit` | fresh | fresh | not counted |
| 11 | hand-added listener (`addEventListener`) | fresh | stale, fresh after poke | `markForCheck()`: fresh |
| 12 | write into a child through a view query | fresh | stale | child's `markForCheck()`: fresh |
| 13 | `componentRef.instance` written after creation | fresh | stale | `changeDetectorRef.markForCheck()` on the ref: fresh |
| 14 | `ApplicationRef.tick()` after a write | fresh | stale, fresh after poke | `markForCheck()` instead: fresh |
| 15 | form status read (`form.invalid`) next to `[formGroup]`, `patchValue` in a timer | fresh | fresh | not counted (status is a signal since Angular 19) |
| 15b | form value read, no form directive in the view | | stale, fresh after poke | counted |
| 15c | form status read, no form directive in the view | | stale, fresh after poke | counted |
| 16 | plain field written next to a signal `set()` the template reads | | fresh | not counted |

(Scenario 6 of the report, a write in `ngAfterViewChecked`, shares the mechanism of 10 and is not built separately.)

## What the run corrected in the tool

1. **`markForCheck()` inside `ngAfterViewInit` is not a fix (10b).** The hook runs inside the ancestors' refresh;
   `markViewDirty` sets only the `Dirty` bit while views are refreshing, and every ancestor clears its own `Dirty` bit
   when its refresh ends (`refreshView`, `lView[FLAGS] &= ~(Dirty | FirstLViewPass)`). The component view stays dirty
   behind a parent that is not, and the next pass never reaches it (`detectChangesInView` descends into an OnPush view
   only when it is dirty or `CheckAlways`). A mark from a later callback (`setTimeout`, `afterNextRender`), a
   `detectChanges()` in the hook, or a signal work. The tool no longer accepts a synchronous `markForCheck()` in the
   hook body, or in a helper the hook calls synchronously, as cover (`cdInHook`).
2. **A write in `ngAfterContentInit` is rendered (10c).** Content hooks run before the component's own view is
   refreshed in the same pass. The tool no longer treats `ngAfterContentInit` as an after-view hook.
3. **The form status getters are untracked reads (15, 15c).** `AbstractControl.status` returns
   `untracked(this.statusReactive)`; the subscribers of the status signal are the host bindings of `NgControlStatus` and
   `NgControlStatusGroup` (`isValid()` reads `control._status()`), which live on elements carrying `[formGroup]`,
   `[formControl]`, `formControlName`, `formGroupName`, `formArrayName`, `ngModel` or `ngModelGroup`. A status change
   therefore refreshes a view only when that view holds such a directive. The `form-status-signal` note now requires one;
   a template that reads `form.valid` with the form rendered elsewhere stays counted.

Everything else behaved as the rules say. Source: `runtime/patterns/src/app/scenarios.ts` (one class per row),
`runtime/patterns/e2e/patterns.spec.ts` (the assertions).
