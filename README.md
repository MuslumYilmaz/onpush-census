# onpush-census

Is this Angular workspace ready for `ChangeDetectionStrategy.OnPush`? `onpush-census` reads every component and gives each one a verdict; every verdict other than ready comes with the lines of code behind it. It is a static reading: nothing in your project is executed.

```
npx onpush-census ./path/to/workspace
npx onpush-census . --fail-on blocked        # CI gate: exit code 1 when a component is blocked
npx onpush-census . --json --out onpush.json
```

Angular 22 made OnPush the default and stamped `ChangeDetectionStrategy.Eager` on every component that had no strategy. This tool tells you which of those components would keep working if the stamp came off, which would break, and why. It was built for a census of 31,531 components in 225 open-source Angular apps; the study, its data and its validation are described in [the report](https://frontendatlas.com/research/angular-onpush-readiness).

## What the verdicts mean

Under OnPush, Angular re-renders a component's template only when an input binding receives a new value, an event handler runs in the component or a descendant, something marks the view (`markForCheck`, the async pipe), or a signal read by the template changes. Against those four triggers each component gets one of four verdicts:

| Verdict | Meaning |
|---|---|
| **ready** | Every change the template can show arrives through one of the four triggers. |
| **probable** | The template depends on something that may change without a trigger, but the code alone cannot settle it: service state read by the template, `detectChanges()`, writes inside `valueChanges` subscriptions, a template handed to another component, a child's state read through a view query. Worth a look, not a blocker. |
| **blocked** | The template shows data that can change through a path no trigger covers. |
| **unknown** | The code needed to decide is not there: dynamic template, missing template file, a library base class whose members the template uses, a template that does not parse. |

A component already on OnPush is reported as such and not judged. Children propagate upward: a container whose child is blocked is reported blocked too, with the child named, so you can read the "own" verdict and the final verdict separately in the JSON output.

## Command line

```
npx onpush-census [path] [options]
```

| Option | Effect |
|---|---|
| `--format <fmt>` | `text` (default) is the report shown above; `json` carries every component with its reasons; `sarif` is SARIF 2.1.0 for code-scanning tools, with blocked as error, probable as warning and unknown as note. `--json` is short for `--format json`. |
| `--out <file>` | Write the output to a file instead of stdout. |
| `--fail-on <verdicts>` | Exit with code 1 when any component has one of the listed verdicts, comma-separated from `blocked`, `probable` and `unknown`. Without it the exit code is always 0. |
| `--exclude <dir>` | Skip a directory: a name matched at any depth (`vendor`) or a path from the root (`src/legacy`). Repeatable. `node_modules`, `dist`, `coverage`, `.angular` and the other usual output folders are always skipped. |
| `--major <n>` | The Angular major version, when `package.json` does not name `@angular/core`. |
| `--include-tests` | Also judge components declared in test files (`*.spec.ts`, `test/`, `e2e/` and the like). |
| `--classify-onpush` | Judge components that already declare OnPush as if they did not. |
| `--version`, `--help` | Print the version or the usage. |

Exit codes: 0 done, 1 a verdict listed in `--fail-on` occurred, 2 wrong usage. Nothing in the workspace is executed or written; the only output is the report.

## GitHub Action

The same reading in CI, on every pull request. Blocked components fail the job (configurable), the full report goes to the job summary, and a SARIF file goes to code scanning so each blocked component shows up as an alert on its line.

```yaml
name: OnPush readiness
on: [pull_request]
permissions:
  contents: read
  security-events: write   # only for the SARIF upload; drop it with upload-sarif: 'false'
jobs:
  onpush:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: MuslumYilmaz/onpush-census@v1
        with:
          path: .            # the folder with angular.json or package.json
          fail-on: blocked   # blocked, probable, unknown; empty = report only
```

| Input | Default | Effect |
|---|---|---|
| `path` | `.` | Workspace directory to read. |
| `fail-on` | `blocked` | Verdicts that fail the job, comma-separated. Empty reports only. |
| `exclude` | | Directories to skip, comma-separated or one per line (`--exclude`). |
| `include-tests` | `false` | Also judge components in test files. |
| `major` | | Angular major when `package.json` does not name `@angular/core`. |
| `version` | `0.2` | onpush-census version or range to run from npm. |
| `sarif-file` | `onpush-census.sarif` | Where the SARIF report is written. |
| `upload-sarif` | `true` | Upload the report to code scanning (needs `security-events: write`; the upload never fails the job). |
| `node-version` | `22` | Node.js to set up; empty keeps the runner's Node. |

Outputs: `components`, `onpush`, `ready`, `probable`, `blocked`, `unknown`, `gated`, `exit-code` and `sarif-file`, for a follow-up step that comments on the pull request or tracks the numbers over time. SARIF paths are relative to `path`, so code-scanning alerts resolve when the workspace is the repository root.

Say that the workspace is checked, and link readers to the method:

```markdown
[![OnPush readiness checked with onpush-census](https://img.shields.io/badge/OnPush%20readiness-checked%20with%20onpush--census-dd0031)](https://frontendatlas.com/research/angular-onpush-readiness)
```

## MegaLinter plugin

[MegaLinter](https://megalinter.io/) can run onpush-census as an external plugin. Add the descriptor to `.mega-linter.yml`:

```yaml
PLUGINS:
  - https://raw.githubusercontent.com/MuslumYilmaz/onpush-census/main/mega-linter-plugin-onpush-census/onpush-census.megalinter-descriptor.yml
```

The linter key is `ANGULAR_ONPUSH_CENSUS`. It runs on workspaces that hold an `angular.json` or `nx.json`, installs the pinned onpush-census version when MegaLinter starts, fails the run on blocked components (`ANGULAR_ONPUSH_CENSUS_ARGUMENTS: ["--fail-on", "blocked,probable"]` to tighten it), skips the directories MegaLinter excludes and writes SARIF when `SARIF_REPORTER: true`.

## The rules

1. **Asynchronous write.** A field the template reads is written inside a `subscribe`, `then`, timer, `requestAnimationFrame`, event listener, `effect`, RxJS operator callback, after an `await`, in a ControlValueAccessor hook or in an after-view hook (`ngAfterViewInit`, `ngAfterViewChecked`, `ngAfterContentChecked`; `ngAfterContentInit` runs before the first check), and nothing in that callback (or the chain that called it) marks the view. Inside an after-view hook only a `detectChanges()` or a mark from a later callback counts: the hook runs while the ancestors are still refreshing, and each clears its own dirty bit when its refresh ends. Since Angular 19 a reactive control's status is a signal, so a form mutation is not counted when the template reads only status members and holds a form directive bound to that form, whose host binding is what subscribes to the status. Not counted: writes that land in a stream the async pipe consumes; writes next to a signal the template reads (inline or through a method called in the same block); writes in an `effect` that depends only on the component's input signals and on signals the template reads, since such an effect runs inside the view's own refresh before the template. A one-argument `set()` is a signal write, not a mutation; a field that aliases a service's signal is a signal; `form()` from `@angular/forms/signals`, `resource()` and friends are signals.
2. **Parent mutation.** A parent mutates an object or array it binds to a child's input, in place, and the child's template looks inside that object. Also: writing into a child through `@ViewChild`/`viewChild()`, or calling a child method that writes what the child renders without marking it.
3. **Child propagation.** A component is no readier than its children.
4. **Service and child state.** The template (directly or through a getter or method) reads mutable state of an injected service, or a child's state through a view query. Signal reads, pure methods and constants do not count; methods on library services are trusted and noted.
5. **Instance writes.** `componentRef.instance.x = …` after `createComponent`/`open`, asynchronously or later; a write right after creation is rendered by the new view's first check and does not count.
6. **Manual change detection.** `ApplicationRef.tick()` from component code → blocked (it does not mark an OnPush view); `detach()`, `reattach()` and `detectChanges()` → probable (a component that drives its own checks behaves the same under OnPush, but deserves a look).

The 200 small components in [`test/fixtures/patterns`](test/fixtures/patterns/README.md) document every pattern the rules handle, each with the verdict the Angular documentation implies and the reason; `npm test` requires the tool to reproduce all of them.

## How much to trust it

Four independent checks, all reproducible from this repository:

- **Known answers.** 203 documented patterns, 203/203.
- **Metamorphic edits.** 61,477 in-memory edits of real components with a known expected effect on the verdict (`scripts/flip.mjs`); 61,454 produced the expected change, and the 23 exceptions are mark-removal edits where another mark or a signal write still covered the write, a limit of the edit's expectation, not of the parser.
- **Blind reading.** Real components from the census were read, without access to the tool, by two independent model-based readers (Claude Opus 5.5 and Sonnet 5.5) and disputes were adjudicated by fresh sessions (`data/validation/`); a third reader from a second vendor (OpenAI's `gpt-6-luna` through the Codex CLI, `scripts/validation-run-codex.sh`, no API key needed) read the held-out 148 and the third probe after the adjudications were sealed and agreed with the blind-adjudicated labels on blocked-or-not for 95.9% of the items. On the 299-item sample the tool was tuned on, "ready" verdicts were confirmed in 89% of cases and contradicted in 1.1%, "blocked" verdicts in 87%. On a held-out sample of 148 components whose disagreements were never used to change the tool, 90% of "ready" and 88% of "blocked" verdicts were confirmed, and 2.6% of "ready" verdicts were overturned. Three probes of components already running as OnPush that the tool had flagged (29, 14 and 11 items) exposed seven blind spots on signal-based code, all fixed; on the third probe, drawn after the last fix, the readers confirmed 7 of 11 surviving flags. Disputes were adjudicated twice, with and without the tool's evidence shown; blind, the held-out "ready" and "blocked" confirmations read 90% and 83%. The only hand labeling is the author's own: the 19 items of the sealed kit in `data/validation/spot-check-2026-11-20/`, all agreeing with the tool (`answers-author-2026-11-22.csv`), which is the author checking the author's rules, not an independent audit. Each reader's answers are published with a permalink to every component at its pinned commit; the prompts are not, because 22 of the 129 repositories they quote have no license GitHub recognizes (see License). With the clones in place (`node scripts/clone.mjs`), `npm run spot-check` builds a fresh sealed 20-component kit for labeling a slice by hand.
- **One app run under OnPush.** On the author's own Angular 21 app, four blocked components flipped to OnPush showed the stale view and repainted on the next event, while two synchronous-emission cases and eight ready components behaved unchanged, 50/50 existing e2e tests (`data/validation/runtime-2026-11-19/`).
- **Patterns run under OnPush.** Nineteen scenario components in a fresh Angular 22 app (`runtime/patterns/`), each as Eager, OnPush and OnPush plus the named fix, 47 Playwright checks: every pattern behaved as the rules say, and the run corrected three rules (`markForCheck()` inside `ngAfterViewInit` is lost; `ngAfterContentInit` writes are rendered; the form-status signal needs a form directive in the view), see `data/validation/runtime-patterns-2026-11-20/summary.md`.
- **Real fixes.** 38 projects that moved to OnPush and later fixed a stale view (`data/validation/natural/`): at the commit before each fix, the tool had flagged 35 of the 38 components.

Two things a static reading cannot see: an object whose identity flows through an event payload and is mutated later, and domain objects mutated outside the component. Both showed up once in the blind-read sample.

## Reproduce the census

```
npm ci
npm test
node scripts/census.mjs          # GitHub search → candidate repos (needs gh auth)
node scripts/freeze.mjs          # filters, exclusions, pinned commits → data/sample/<date>/
node scripts/clone.mjs           # sparse clones at the pinned commits
node scripts/scan.mjs            # component inventory
node scripts/analyze.mjs         # verdicts → data/analysis/<date>/
```

`data/sample/2026-11-16/sample.json` holds the 225 repositories and the commits the published numbers come from.

Scores and report numbers rebuild from the published data. For each reading pack run `node scripts/validation-score.mjs <pack>`, then `node scripts/validation-adjudication-score.mjs <pack>` and, where the pack has a blind round, the same with `ADJ_DIR=adjudication-blind`; the last two append the adjudication tables to the pack's `score.md`, which the first rewrites. `node scripts/report-charts.mjs` rebuilds `report/numbers.json`, `report/numbers.md` and the charts; it reads the clones for the zone.js check.

To run the pattern suite: `cd runtime/patterns && npm ci && npx playwright install chromium`, `npx ng serve --port 4320` (Node 24.15+), then `PORT=4320 npx playwright test`.

## License

MIT. Author: Müslim Yılmaz.

The MIT license covers the code in this repository and the data the tool and its readers produced. It does not cover third-party code:

- The prompts of the sealed spot-check kit (`data/validation/spot-check-2026-11-20/items/`) quote code from twelve open-source repositories. Those excerpts stay under their own licenses (MIT, Apache-2.0, GPL-3.0, AGPL-3.0), listed with the pinned commit of each in that folder's README.
- No other reading prompt is redistributed, because 22 of the 129 repositories the reading packs quote have no license GitHub recognizes. Each pack's `manifest.csv` links every component at its pinned commit instead.
