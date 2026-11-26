# Readiness (mini-app)

## All sampled repos with 30+ components

1 repos, 11 non-test components, 1 already OnPush, 10 classified.

| Verdict | Final | Share | Own (before child propagation) | Share |
|---|---|---|---|---|
| ready | 2 | 20.0% | 4 | 40.0% |
| probable | 1 | 10.0% | 1 | 10.0% |
| blocked | 7 | 70.0% | 5 | 50.0% |
| unknown | 0 | 0.0% | 0 | 0.0% |
| leaf components (no in-repo children) | 7 | 70.0% | ready among leaves: 2 | 28.6% |

## Angular 22 components, repos found independently of the Eager code search

1 repos, 11 non-test components, 1 already OnPush, 10 classified.

| Verdict | Final | Share | Own (before child propagation) | Share |
|---|---|---|---|---|
| ready | 2 | 20.0% | 4 | 40.0% |
| probable | 1 | 10.0% | 1 | 10.0% |
| blocked | 7 | 70.0% | 5 | 50.0% |
| unknown | 0 | 0.0% | 0 | 0.0% |
| leaf components (no in-repo children) | 7 | 70.0% | ready among leaves: 2 | 28.6% |

## Angular 22 components, all sources

1 repos, 11 non-test components, 1 already OnPush, 10 classified.

| Verdict | Final | Share | Own (before child propagation) | Share |
|---|---|---|---|---|
| ready | 2 | 20.0% | 4 | 40.0% |
| probable | 1 | 10.0% | 1 | 10.0% |
| blocked | 7 | 70.0% | 5 | 50.0% |
| unknown | 0 | 0.0% | 0 | 0.0% |
| leaf components (no in-repo children) | 7 | 70.0% | ready among leaves: 2 | 28.6% |

## Angular 17-21 components

0 repos, 0 non-test components, 0 already OnPush, 0 classified.

| Verdict | Final | Share | Own (before child propagation) | Share |
|---|---|---|---|---|
| ready | 0 | - | 0 | - |
| probable | 0 | - | 0 | - |
| blocked | 0 | - | 0 | - |
| unknown | 0 | - | 0 | - |
| leaf components (no in-repo children) | 0 | - | ready among leaves: 0 | - |

## Why components are blocked (own verdict, main repos; a component can have several reasons)

| Rule | Components |
|---|---|
| R1-async-write | 2 |
| R2-input-mutated-by-parent | 1 |
| R6-manual-cd | 1 |
| R6-template-moved | 1 |

## R1 contexts (which asynchronous context wrote a rendered field)

| Context | Occurrences |
|---|---|
| subscribe | 2 |

## Why components are unknown (own verdict)

| Reason | Components |
|---|---|

## Sensitivity and coverage

| Measure | Value |
|---|---|
| Blocked verdicts that rest on an unclassified callback (treated as asynchronous) | 0 |
| Components with inherited members from an unresolved base class | 0 |
| Components with ambiguous child selectors | 0 |
| Components rendering unknown third-party elements | 0 |
| Components rendering known-OnPush library elements (mat-, cdk-, nz-, tui-, ion-) | 0 |

## Per app

Median share of components that are ready or already OnPush: 27.3%; median share ready among the non-OnPush ones: 20.0%.

| Repo | Major | Components | OnPush | Ready | Probable | Blocked | Unknown |
|---|---|---|---|---|---|---|---|
| mini-app | 22 | 11 | 1 | 2 | 1 | 7 | 0 |
