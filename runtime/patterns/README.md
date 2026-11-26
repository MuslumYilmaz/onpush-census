# OnPush patterns at runtime

A fresh Angular 22 app that renders each breaking pattern of the OnPush readiness report as one component class in up to
three variants (Eager, OnPush, OnPush plus the named fix), and a Playwright suite that checks which variant goes stale.
The scenario list and results are summarised in `../../data/validation/runtime-patterns-2026-11-20/summary.md`.

```sh
npm ci
npx playwright install chromium
npx ng serve --port 4320 --host 127.0.0.1    # Angular CLI 22 needs Node 24.15+
PORT=4320 npx playwright test                 # in another terminal; results in e2e/results.json
```

`src/app/scenarios.ts` holds the classes (shared base per scenario, decorated `@Directive()`), `src/app/app.ts` renders
them through `NgComponentOutlet`, `e2e/patterns.spec.ts` holds the assertions.
