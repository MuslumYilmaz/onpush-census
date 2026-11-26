# Comparison with stackmagic/angular-onpush-analyzer (2026-11-19)

Analyzer commit c74c9a0 (MIT), run on 184 sample workspaces (angular.json + a simple @angular/core version are required; Nx-only repos are skipped). Common components: 23302 (15942 not already OnPush). Their labels: blocked = an async-assignment or input-mutation warning; probable = only service-state-in-template; clean = no warning. Their async-assignment warning is suppressed for the whole component when markForCheck/detectChanges appears anywhere in the class.

## Verdict cross-table (components not already OnPush)

| ours \ theirs | blocked | probable | clean |
|---|---|---|---|
| ready | 233 | 61 | 9674 |
| probable | 60 | 183 | 524 |
| blocked | 3505 | 94 | 1532 |
| unknown | 6 | 1 | 69 |

Blocked-vs-not agreement between the two tools: 14017/15942 (87.9%).

## Rule level

Our R1 (async write of a rendered field): 4903 components; their async-assignment: 3521; both: 3398.
Our R2 (parent mutates a bound object the child shows): 267; their input-mutation: 389.
Our R4 (service state): 1559; their service-state-in-template: 568.

## Against the adjudicated reading sample

225 sampled components the analyzer also saw (split adjudications excluded). Reference = the final label (both readers agreed with our tool, or the adjudicators' label).

| tool | precision of "blocked" | recall of "blocked" | precision of "not blocked" |
|---|---|---|---|
| onpush-census (ours) | 54/57 (94.7%) | 54/59 (91.5%) | 163/168 (97.0%) |
| angular-onpush-analyzer | 39/45 (86.7%) | 39/59 (66.1%) | 160/180 (88.9%) |

