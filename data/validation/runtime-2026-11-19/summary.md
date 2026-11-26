# Runtime check on one app (layer 5), 2026-11-19

App: FrontendAtlas frontend (Angular 21.2, zone.js 0.16), the author's own codebase, 175 non-test components, 65 already OnPush. `tool-verdicts.json` is the tool's output for it (84 ready, 26 blocked, 25 of them by their own code).

Method: a separate git worktree of the app; `onpush-flip.mjs` adds `changeDetection: ChangeDetectionStrategy.OnPush` to the components in `flipped-components.txt`; `onpush-runtime.spec.ts` runs the same Playwright tests against the unchanged build (`ONPUSH_FLIPPED` unset) and the flipped build (`ONPUSH_FLIPPED=1`). API calls are mocked with `page.route`; no backend runs. A "stale" check waits two seconds after the asynchronous write with no interaction, then triggers one template event inside the component.

| Component | Tool verdict | Asynchronous write | Unchanged build | OnPush build |
|---|---|---|---|---|
| ForgotPasswordComponent | blocked | `success = true` in a subscribe callback | success message rendered | stale for 2 s, rendered after typing in the email field |
| LoginComponent | blocked | `error`/`loading` in the subscribe error callback (500 response) | error rendered | stale for 2 s, rendered after typing in the email field |
| CvLinterComponent | blocked | `report` assigned in a `setTimeout` after the analysis | report rendered | stale for 2 s, rendered after a click on the mode switch |
| ShowcasePageComponent | blocked | `heroQuestionCount` in a subscribe callback after the first check | mocked count (7,777) rendered | stale for 2 s, rendered after a click on a demo tab |
| CompanyIndexComponent | blocked (flag) | `companies` from `route.data` in `ngOnInit` (synchronous first emission) | list rendered | list rendered |
| CodingListComponent | blocked (flag) | route data written in a `tap` inside an async-piped stream | list rendered | list rendered |
| 8 ready components (header, coding filter panel, tech/kind tabs, company detail, daily heatmap, essential questions, company plan form and page) | ready | n/a | 49/50 existing e2e tests (one header mobile-menu test flaked, passed on rerun) | 50/50 existing e2e tests |

Specs used for the ready components: `filtering`, `header.mobile`, `core-flows`, `routing-and-access`, `company-plan-flow`, `essential.mobile-layout`.

Finding: with a mocked 401 the login page repainted on its own under OnPush; with a 500 it stayed stale. The 401 path calls `form.setErrors(...)`. In Angular 21 reactive forms, a control's status, pristine, touched and submitted state are signals (`statusReactive`, `pristineReactive`, `touchedReactive`, `submittedReactive` in `@angular/forms`), and the forms directives' host bindings read them, so a status change marks any view that binds the form. A control's value is not a signal. The tool does not model this; it is a refinement for the next version.

Reproduce: in a worktree of the app, `node onpush-flip.mjs <frontend root> $(cat flipped-components.txt)`, start the dev server (`PLAYWRIGHT_PORT=4310 npm run start:e2e -- --port 4310`), then `PLAYWRIGHT_PORT=4310 ONPUSH_FLIPPED=1 npx playwright test e2e/onpush-runtime.spec.ts`; run without `ONPUSH_FLIPPED` on the unchanged tree for the baseline.
