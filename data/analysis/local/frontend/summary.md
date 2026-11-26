# Readiness (frontend)

## All sampled repos with 30+ components

1 repos, 171 non-test components, 61 already OnPush, 110 classified.

| Verdict | Final | Share | Own (before child propagation) | Share |
|---|---|---|---|---|
| ready | 80 | 72.7% | 81 | 73.6% |
| probable | 1 | 0.9% | 1 | 0.9% |
| blocked | 29 | 26.4% | 28 | 25.5% |
| unknown | 0 | 0.0% | 0 | 0.0% |
| leaf components (no in-repo children) | 35 | 31.8% | ready among leaves: 27 | 77.1% |

## Angular 22 components, repos found independently of the Eager code search

0 repos, 0 non-test components, 0 already OnPush, 0 classified.

| Verdict | Final | Share | Own (before child propagation) | Share |
|---|---|---|---|---|
| ready | 0 | - | 0 | - |
| probable | 0 | - | 0 | - |
| blocked | 0 | - | 0 | - |
| unknown | 0 | - | 0 | - |
| leaf components (no in-repo children) | 0 | - | ready among leaves: 0 | - |

## Angular 22 components, all sources

0 repos, 0 non-test components, 0 already OnPush, 0 classified.

| Verdict | Final | Share | Own (before child propagation) | Share |
|---|---|---|---|---|
| ready | 0 | - | 0 | - |
| probable | 0 | - | 0 | - |
| blocked | 0 | - | 0 | - |
| unknown | 0 | - | 0 | - |
| leaf components (no in-repo children) | 0 | - | ready among leaves: 0 | - |

## Angular 17-21 components

1 repos, 171 non-test components, 61 already OnPush, 110 classified.

| Verdict | Final | Share | Own (before child propagation) | Share |
|---|---|---|---|---|
| ready | 80 | 72.7% | 81 | 73.6% |
| probable | 1 | 0.9% | 1 | 0.9% |
| blocked | 29 | 26.4% | 28 | 25.5% |
| unknown | 0 | 0.0% | 0 | 0.0% |
| leaf components (no in-repo children) | 35 | 31.8% | ready among leaves: 27 | 77.1% |

## Why components are blocked (own verdict, main repos; a component can have several reasons)

| Rule | Components |
|---|---|
| R1-async-write | 28 |
| R4-service-state | 3 |

## R1 contexts (which asynchronous context wrote a rendered field)

| Context | Occurrences |
|---|---|
| method via subscribe:call | 49 |
| subscribe | 47 |
| after-await | 32 |
| method via timer:call | 26 |
| method via rxjs-operator:call | 23 |
| rxjs-operator | 10 |
| promise | 9 |
| unknown-callback | 7 |
| timer | 4 |
| method via listener:ref | 4 |
| method via promise:call | 4 |
| method via effect:call | 3 |
| effect | 2 |
| stored-callback | 1 |

## Why components are unknown (own verdict)

| Reason | Components |
|---|---|

## Sensitivity and coverage

| Measure | Value |
|---|---|
| Blocked verdicts that rest on an unclassified callback (treated as asynchronous) | 1 |
| Components with inherited members from an unresolved base class | 0 |
| Components with ambiguous child selectors | 0 |
| Components rendering unknown third-party elements | 48 |
| Components rendering known-OnPush library elements (mat-, cdk-, nz-, tui-, ion-) | 0 |

## Per app

Median share of components that are ready or already OnPush: 82.5%; median share ready among the non-OnPush ones: 72.7%.

| Repo | Major | Components | OnPush | Ready | Probable | Blocked | Unknown |
|---|---|---|---|---|---|---|---|
| frontend | 21 | 171 | 61 | 80 | 1 | 29 | 0 |
