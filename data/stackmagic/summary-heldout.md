# Comparison with stackmagic/angular-onpush-analyzer (2026-11-19)

Analyzer commit c74c9a0 (MIT), run on 184 sample workspaces (angular.json + a simple @angular/core version are required; Nx-only repos are skipped). Common components: 23302 (15942 not already OnPush). Their labels: blocked = an async-assignment or input-mutation warning; probable = only service-state-in-template; clean = no warning. Their async-assignment warning is suppressed for the whole component when markForCheck/detectChanges appears anywhere in the class.

## Verdict cross-table (components not already OnPush)

| ours \ theirs | blocked | probable | clean |
|---|---|---|---|
| ready | 223 | 61 | 9599 |
| probable | 58 | 183 | 506 |
| blocked | 3518 | 94 | 1626 |
| unknown | 5 | 1 | 68 |

Blocked-vs-not agreement between the two tools: 13936/15942 (87.4%).

## Rule level

Our R1 (async write of a rendered field): 5010 components; their async-assignment: 3521; both: 3409.
Our R2 (parent mutates a bound object the child shows): 267; their input-mutation: 389.
Our R4 (service state): 1565; their service-state-in-template: 568.

## Against the adjudicated reading sample

115 sampled components the analyzer also saw (split adjudications excluded). Reference = the final label (both readers agreed with our tool, or the adjudicators' label).

| tool | precision of "blocked" | recall of "blocked" | precision of "not blocked" |
|---|---|---|---|
| onpush-census (ours) | 28/29 (96.6%) | 28/30 (93.3%) | 84/86 (97.7%) |
| angular-onpush-analyzer | 18/22 (81.8%) | 18/30 (60.0%) | 81/93 (87.1%) |

