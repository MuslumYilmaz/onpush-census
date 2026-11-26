# Report numbers (2026-11-16 snapshot, generated 2026-11-22)

Sample 225 repos; scanned 225; 31,531 non-test components; main sample (30+ components) 185 repos / 30,580 components; 20-29 band 40 repos / 951 components.

Zoneless definitions (main repos): provider call 46, no zone.js dependency 52, either 65; independent v22 either 36 (call only 28).

## all

185 repos, 30,580 components, 10,797 already OnPush (35.3%), 19,783 classified.

| verdict | final | % | own | % |
|---|---|---|---|---|
| ready | 10,556 | 53.4 | 12,590 | 63.6 |
| probable | 1,054 | 5.3 | 1,069 | 5.4 |
| blocked | 7,795 | 39.4 | 5,979 | 30.2 |
| unknown | 378 | 1.9 | 145 | 0.7 |

Leaves: 8,433 (42.6% of classified), ready 75%, blocked 19.6%. Containers: 11,350, ready 37.3% (own 55.2%), blocked 54.1%; blocked only through children 1,816 (23.3% of blocked).

Per app ready-or-OnPush: n 185: min 5%, Q1 47%, median 70%, Q3 97%, max 100%; apps at 80%+: 73; below 50%: 54. Ready among classified: n 170: min 5%, Q1 35%, median 59%, Q3 78%, max 100%.

Cuts (classified): zoneless 65 repos, OnPush 50.9%, ready 75.7% of 4,721; zone.js 120 repos, OnPush 28.2%, ready 46.3% of 15,062. Signals 72.5% (5,390) vs 46.2% (14,393). Subscribe 27.7% (7,918) vs 70.5% (11,865). Await 32.4% (2,618) vs 56.6% (17,165).

| strategy | judged | final ready | probable | blocked | unknown | own ready | own blocked | blocked only via children |
|---|---|---|---|---|---|---|---|---|
| Eager | 11,134 | 46.9% (5,225) | 5.1% | 46.1% (5,136) | 1.8% | 56.4% | 37.6% (4,186) | 950 |
| unspecified | 8,616 | 61.7% (5,317) | 5.5% | 30.7% (2,648) | 2% | 73% | 20.7% (1,787) | 861 |
| Default | 33 | 42.4% (14) | 15.2% | 33.3% (11) | 9.1% | 54.5% | 18.2% (6) | 5 |

Concentration: 185 repos; top 1 3.7%, top 5 15.2%, top 10 25.3% of components (ever-co/ever-gauzy 1130, bitwarden/clients 964, DSpace/dspace-angular 883, openMF/web-app 873, dotCMS/core 789). Own→final transitions: {"ready->blocked":1510,"ready->probable":308,"probable->blocked":298,"ready->unknown":216,"probable->unknown":25,"unknown->blocked":8}.

Blockers (own-blocked 5,979; only R1 among all reasons: 4,088 = 68.4%; only R1 among blocking rules: 5,554 = 92.9%)

| pattern | components | % of blocked |
|---|---|---|
| Field written in a subscribe callback | 3,893 | 65.1 |
| Field written inside an RxJS operator | 915 | 15.3 |
| Field written after an await | 893 | 14.9 |
| Field written in a .then callback | 642 | 10.7 |
| Field written in a timer or animation frame | 413 | 6.9 |
| Callback handed to an unknown API | 339 | 5.7 |
| Parent mutates a bound object in place | 293 | 4.9 |
| writeValue() of a ControlValueAccessor | 242 | 4 |
| effect() writing a plain field | 131 | 2.2 |
| Field written in an after-view hook | 110 | 1.8 |
| Field written in a hand-added event listener | 82 | 1.4 |
| Written or driven through a view query | 76 | 1.3 |
| ComponentRef.instance written after creation | 46 | 0.8 |
| detach(), reattach() or ApplicationRef.tick() | 4 | 0.1 |

Stamps: OnPush 10,797 (35.3%), Eager 11,134 (36.4%), unspecified 8,649 (28.3%); repos no Eager 84, keep 90%+ 53, mixed 48; median Eager share 9%, median OnPush share 5%. Eager-stamped components: ready 46.9%, blocked 46.1% ({"onpush":0,"ready":5225,"probable":572,"blocked":5136,"unknown":201}). Stamp keepers' classified components: 6,587, ready 47.8%, blocked 46.8%; keepers zoneless 4, no-Eager repos zoneless 42.

## v22-independent

56 repos, 8,078 components, 4,424 already OnPush (54.8%), 3,654 classified.

| verdict | final | % | own | % |
|---|---|---|---|---|
| ready | 2,644 | 72.4 | 2,905 | 79.5 |
| probable | 208 | 5.7 | 166 | 4.5 |
| blocked | 791 | 21.6 | 580 | 15.9 |
| unknown | 11 | 0.3 | 3 | 0.1 |

Leaves: 1,623 (44.4% of classified), ready 86.7%, blocked 10%. Containers: 2,031, ready 60.9% (own 73.8%), blocked 30.9%; blocked only through children 211 (26.7% of blocked).

Per app ready-or-OnPush: n 56: min 27%, Q1 74%, median 98%, Q3 100%, max 100%; apps at 80%+: 40; below 50%: 6. Ready among classified: n 43: min 22%, Q1 63%, median 83%, Q3 99%, max 100%.

Cuts (classified): zoneless 36 repos, OnPush 65.9%, ready 84.7% of 1,783; zone.js 20 repos, OnPush 34.3%, ready 60.6% of 1,871. Signals 84% (1,972) vs 58.7% (1,682). Subscribe 46.4% (1,191) vs 84.9% (2,463). Await 64.9% (569) vs 73.7% (3,085).

| strategy | judged | final ready | probable | blocked | unknown | own ready | own blocked | blocked only via children |
|---|---|---|---|---|---|---|---|---|
| Eager | 1,693 | 53.6% (908) | 6.5% | 39.7% (672) | 0.2% | 64.5% | 30.2% (511) | 161 |
| unspecified | 1,960 | 88.6% (1,736) | 5% | 6.1% (119) | 0.4% | 92.5% | 3.5% (69) | 50 |
| Default | 1 | 0% (0) | 0% | 0% (0) | 100% | 0% | 0% (0) | 0 |

Concentration: 56 repos; top 1 6.6%, top 5 25.3%, top 10 43.1% of components (nuclia/frontend 531, cloudfoundry/stratos 475, at2software/talvis 364, Chocobozzz/PeerTube 337, apache/fineract-backoffice-ui 337). Own→final transitions: {"ready->blocked":167,"ready->probable":87,"probable->blocked":44,"ready->unknown":7,"probable->unknown":1}.

Blockers (own-blocked 580; only R1 among all reasons: 407 = 70.2%; only R1 among blocking rules: 539 = 92.9%)

| pattern | components | % of blocked |
|---|---|---|
| Field written in a subscribe callback | 432 | 74.5 |
| Field written inside an RxJS operator | 60 | 10.3 |
| Field written in a .then callback | 53 | 9.1 |
| Field written after an await | 52 | 9 |
| Parent mutates a bound object in place | 35 | 6 |
| Callback handed to an unknown API | 33 | 5.7 |
| Field written in a timer or animation frame | 26 | 4.5 |
| writeValue() of a ControlValueAccessor | 16 | 2.8 |
| effect() writing a plain field | 16 | 2.8 |
| Field written in an after-view hook | 12 | 2.1 |
| Field written in a hand-added event listener | 7 | 1.2 |
| Written or driven through a view query | 3 | 0.5 |
| ComponentRef.instance written after creation | 3 | 0.5 |
| detach(), reattach() or ApplicationRef.tick() | 0 | 0 |

Stamps: OnPush 4,424 (54.8%), Eager 1,693 (21%), unspecified 1,961 (24.3%); repos no Eager 32, keep 90%+ 13, mixed 11; median Eager share 0%, median OnPush share 18%. Eager-stamped components: ready 53.6%, blocked 39.7% ({"onpush":0,"ready":908,"probable":110,"blocked":672,"unknown":3}). Stamp keepers' classified components: 1,444, ready 51.4%, blocked 42.5%; keepers zoneless 2, no-Eager repos zoneless 28.

## v22-eager

76 repos, 13,123 components, 2,367 already OnPush (18%), 10,756 classified.

| verdict | final | % | own | % |
|---|---|---|---|---|
| ready | 5,241 | 48.7 | 6,314 | 58.7 |
| probable | 559 | 5.2 | 593 | 5.5 |
| blocked | 4,721 | 43.9 | 3,776 | 35.1 |
| unknown | 235 | 2.2 | 73 | 0.7 |

Leaves: 4,558 (42.4% of classified), ready 71.4%, blocked 23.1%. Containers: 6,198, ready 32% (own 49.4%), blocked 59.1%; blocked only through children 945 (20% of blocked).

Per app ready-or-OnPush: n 75: min 15%, Q1 36%, median 55%, Q3 73%, max 100%; apps at 80%+: 12; below 50%: 31. Ready among classified: n 75: min 10%, Q1 31%, median 50%, Q3 68%, max 100%.

Cuts (classified): zoneless 15 repos, OnPush 27.3%, ready 70.7% of 2,178; zone.js 61 repos, OnPush 15.3%, ready 43.1% of 8,578. Signals 66.5% (2,691) vs 42.8% (8,065). Subscribe 26.4% (4,787) vs 66.6% (5,969). Await 21.2% (1,229) vs 52.3% (9,527).

| strategy | judged | final ready | probable | blocked | unknown | own ready | own blocked | blocked only via children |
|---|---|---|---|---|---|---|---|---|
| Eager | 9,398 | 45.7% (4,295) | 4.9% | 47.4% (4,455) | 2% | 55% | 39.1% (3,672) | 783 |
| unspecified | 1,358 | 69.7% (946) | 7.3% | 19.6% (266) | 3.5% | 84.5% | 7.7% (104) | 162 |

Concentration: 76 repos; top 1 8.6%, top 5 27.1%, top 10 42.5% of components (ever-co/ever-gauzy 1130, dotCMS/core 789, amerfathullah/MyERP 706, Talent-Catalog/talentcatalog 493, OpenEMS/openems 441). Own→final transitions: {"ready->blocked":774,"probable->blocked":164,"ready->unknown":155,"ready->probable":144,"probable->unknown":14,"unknown->blocked":7}.

Blockers (own-blocked 3,776; only R1 among all reasons: 2,540 = 67.3%; only R1 among blocking rules: 3,528 = 93.4%)

| pattern | components | % of blocked |
|---|---|---|
| Field written in a subscribe callback | 2,386 | 63.2 |
| Field written inside an RxJS operator | 604 | 16 |
| Field written after an await | 555 | 14.7 |
| Field written in a .then callback | 497 | 13.2 |
| Field written in a timer or animation frame | 274 | 7.3 |
| Callback handed to an unknown API | 235 | 6.2 |
| writeValue() of a ControlValueAccessor | 178 | 4.7 |
| Parent mutates a bound object in place | 170 | 4.5 |
| effect() writing a plain field | 92 | 2.4 |
| Field written in an after-view hook | 67 | 1.8 |
| Field written in a hand-added event listener | 48 | 1.3 |
| Written or driven through a view query | 43 | 1.1 |
| ComponentRef.instance written after creation | 28 | 0.7 |
| detach(), reattach() or ApplicationRef.tick() | 3 | 0.1 |

Stamps: OnPush 2,367 (18%), Eager 9,398 (71.6%), unspecified 1,358 (10.3%); repos no Eager 1, keep 90%+ 40, mixed 34; median Eager share 91%, median OnPush share 4%. Eager-stamped components: ready 45.7%, blocked 47.4% ({"onpush":0,"ready":4295,"probable":460,"blocked":4455,"unknown":188}). Stamp keepers' classified components: 5,143, ready 46.7%, blocked 48%; keepers zoneless 2, no-Eager repos zoneless 1.

## v22-all

132 repos, 21,201 components, 6,791 already OnPush (32%), 14,410 classified.

| verdict | final | % | own | % |
|---|---|---|---|---|
| ready | 7,885 | 54.7 | 9,219 | 64 |
| probable | 767 | 5.3 | 759 | 5.3 |
| blocked | 5,512 | 38.3 | 4,356 | 30.2 |
| unknown | 246 | 1.7 | 76 | 0.5 |

Leaves: 6,181 (42.9% of classified), ready 75.4%, blocked 19.7%. Containers: 8,229, ready 39.2% (own 55.4%), blocked 52.2%; blocked only through children 1,156 (21% of blocked).

Per app ready-or-OnPush: n 131: min 15%, Q1 48%, median 68%, Q3 98%, max 100%; apps at 80%+: 52; below 50%: 37. Ready among classified: n 118: min 10%, Q1 39%, median 59%, Q3 83%, max 100%.

Cuts (classified): zoneless 51 repos, OnPush 51.9%, ready 77% of 3,961; zone.js 81 repos, OnPush 19.5%, ready 46.3% of 10,449. Signals 73.9% (4,663) vs 45.6% (9,747). Subscribe 30.4% (5,978) vs 72% (8,432). Await 35% (1,798) vs 57.5% (12,612).

| strategy | judged | final ready | probable | blocked | unknown | own ready | own blocked | blocked only via children |
|---|---|---|---|---|---|---|---|---|
| Eager | 11,091 | 46.9% (5,203) | 5.1% | 46.2% (5,127) | 1.7% | 56.4% | 37.7% (4,183) | 944 |
| unspecified | 3,318 | 80.8% (2,682) | 5.9% | 11.6% (385) | 1.6% | 89.2% | 5.2% (173) | 212 |
| Default | 1 | 0% (0) | 0% | 0% (0) | 100% | 0% | 0% (0) | 0 |

Concentration: 132 repos; top 1 5.3%, top 5 17.2%, top 10 27.7% of components (ever-co/ever-gauzy 1130, dotCMS/core 789, amerfathullah/MyERP 706, nuclia/frontend 531, Talent-Catalog/talentcatalog 493). Own→final transitions: {"ready->blocked":941,"ready->probable":231,"probable->blocked":208,"ready->unknown":162,"probable->unknown":15,"unknown->blocked":7}.

Blockers (own-blocked 4,356; only R1 among all reasons: 2,947 = 67.7%; only R1 among blocking rules: 4,067 = 93.4%)

| pattern | components | % of blocked |
|---|---|---|
| Field written in a subscribe callback | 2,818 | 64.7 |
| Field written inside an RxJS operator | 664 | 15.2 |
| Field written after an await | 607 | 13.9 |
| Field written in a .then callback | 550 | 12.6 |
| Field written in a timer or animation frame | 300 | 6.9 |
| Callback handed to an unknown API | 268 | 6.2 |
| Parent mutates a bound object in place | 205 | 4.7 |
| writeValue() of a ControlValueAccessor | 194 | 4.5 |
| effect() writing a plain field | 108 | 2.5 |
| Field written in an after-view hook | 79 | 1.8 |
| Field written in a hand-added event listener | 55 | 1.3 |
| Written or driven through a view query | 46 | 1.1 |
| ComponentRef.instance written after creation | 31 | 0.7 |
| detach(), reattach() or ApplicationRef.tick() | 3 | 0.1 |

Stamps: OnPush 6,791 (32%), Eager 11,091 (52.3%), unspecified 3,319 (15.7%); repos no Eager 33, keep 90%+ 53, mixed 45; median Eager share 77%, median OnPush share 4%. Eager-stamped components: ready 46.9%, blocked 46.2% ({"onpush":0,"ready":5203,"probable":570,"blocked":5127,"unknown":191}). Stamp keepers' classified components: 6,587, ready 47.8%, blocked 46.8%; keepers zoneless 4, no-Eager repos zoneless 29.

## v17-21

56 repos, 9,379 components, 4,006 already OnPush (42.7%), 5,373 classified.

| verdict | final | % | own | % |
|---|---|---|---|---|
| ready | 2,671 | 49.7 | 3,371 | 62.7 |
| probable | 287 | 5.3 | 310 | 5.8 |
| blocked | 2,283 | 42.5 | 1,623 | 30.2 |
| unknown | 132 | 2.5 | 69 | 1.3 |

Leaves: 2,252 (41.9% of classified), ready 73.8%, blocked 19.3%. Containers: 3,121, ready 32.3% (own 54.7%), blocked 59.2%; blocked only through children 660 (28.9% of blocked).

Per app ready-or-OnPush: n 54: min 5%, Q1 41%, median 73%, Q3 94%, max 100%; apps at 80%+: 21; below 50%: 17. Ready among classified: n 52: min 5%, Q1 34%, median 56%, Q3 71%, max 100%.

Cuts (classified): zoneless 14 repos, OnPush 44.8%, ready 68.9% of 760; zone.js 42 repos, OnPush 42.3%, ready 46.5% of 4,613. Signals 64% (727) vs 47.5% (4,646). Subscribe 19.3% (1,940) vs 66.9% (3,433). Await 26.7% (820) vs 53.9% (4,553).

| strategy | judged | final ready | probable | blocked | unknown | own ready | own blocked | blocked only via children |
|---|---|---|---|---|---|---|---|---|
| Eager | 43 | 51.2% (22) | 4.7% | 20.9% (9) | 23.3% | 60.5% | 7% (3) | 6 |
| unspecified | 5,298 | 49.7% (2,635) | 5.3% | 42.7% (2,263) | 2.3% | 62.8% | 30.5% (1,614) | 649 |
| Default | 32 | 43.8% (14) | 15.6% | 34.4% (11) | 6.3% | 56.3% | 18.8% (6) | 5 |

Concentration: 56 repos; top 1 10.3%, top 5 43.7%, top 10 60.6% of components (bitwarden/clients 964, DSpace/dspace-angular 883, openMF/web-app 873, Minds/front 778, luomus/laji 596). Own→final transitions: {"ready->blocked":569,"probable->blocked":90,"ready->probable":77,"ready->unknown":54,"probable->unknown":10,"unknown->blocked":1}.

Blockers (own-blocked 1,623; only R1 among all reasons: 1,141 = 70.3%; only R1 among blocking rules: 1,487 = 91.6%)

| pattern | components | % of blocked |
|---|---|---|
| Field written in a subscribe callback | 1,075 | 66.2 |
| Field written after an await | 286 | 17.6 |
| Field written inside an RxJS operator | 251 | 15.5 |
| Field written in a timer or animation frame | 113 | 7 |
| Field written in a .then callback | 92 | 5.7 |
| Parent mutates a bound object in place | 88 | 5.4 |
| Callback handed to an unknown API | 71 | 4.4 |
| writeValue() of a ControlValueAccessor | 48 | 3 |
| Field written in an after-view hook | 31 | 1.9 |
| Written or driven through a view query | 30 | 1.8 |
| Field written in a hand-added event listener | 27 | 1.7 |
| effect() writing a plain field | 23 | 1.4 |
| ComponentRef.instance written after creation | 15 | 0.9 |
| detach(), reattach() or ApplicationRef.tick() | 1 | 0.1 |

Stamps: OnPush 4,006 (42.7%), Eager 43 (0.5%), unspecified 5,330 (56.8%); repos no Eager 51, keep 90%+ 0, mixed 3; median Eager share 0%, median OnPush share 9%. Eager-stamped components: ready 51.2%, blocked 20.9% ({"onpush":0,"ready":22,"probable":2,"blocked":9,"unknown":10}). Stamp keepers' classified components: 0, ready null%, blocked null%; keepers zoneless 0, no-Eager repos zoneless 13.

## Validation

Patterns suite: 203. Flip edits: 61,454/61,477 {"M1":{"attempted":15522,"pass":15522,"fail":0,"skipped":0},"M1b":{"attempted":4355,"pass":4355,"fail":0,"skipped":0},"M2":{"attempted":5362,"pass":5362,"fail":0,"skipped":0},"M3":{"attempted":389,"pass":366,"fail":23,"skipped":104},"M4":{"attempted":20543,"pass":20543,"fail":0,"skipped":0},"M5":{"attempted":14938,"pass":14938,"fail":0,"skipped":2},"M6":{"attempted":174,"pass":174,"fail":0,"skipped":126},"M8":{"attempted":194,"pass":194,"fail":0,"skipped":106}}.
Readers: {"opus":{"answered":299,"of":299,"agreement":87,"agreement_n":260,"blocked_vs_not":93,"blocked_vs_not_n":278},"sonnet":{"answered":299,"of":299,"agreement":84.6,"agreement_n":253,"blocked_vs_not":92,"blocked_vs_not_n":275}}; agreement {"n":299,"agreement":92.3,"kappa":0.87}. Items 299 (independent v22: 122), disputed 51; strata {"blocked":92,"ready":150,"probable":45,"unknown":12}.

| tool | n | confirmed | % | adj. ready | probable | blocked | unknown | split |
|---|---|---|---|---|---|---|---|---|
| ready | 180 | 160 | 88.9 (CI 83.5-92.7) | 4 | 5 | 2 | 7 | 6 |
| probable | 30 | 22 | 73.3 (CI 55.6-85.8) | 3 | 2 | 3 | 0 | 2 |
| blocked | 77 | 67 | 87 (CI 77.7-92.8) | 2 | 3 | 3 | 3 | 2 |
| unknown | 12 | 11 | 91.7 (CI 64.6-98.5) | 0 | 0 | 1 | 3 | 0 |

Ready turned blocked: 2/180 = 1.1% (Wilson 95% CI 0.3-4).

### Pack heldout-2026-11-19: 148 items (independent v22: 105); strata {"blocked":44,"ready":75,"probable":23,"unknown":6}; readers {"codex":{"answered":148,"of":148,"agreement":83.8,"agreement_n":124,"blocked_vs_not":92.6,"blocked_vs_not_n":137},"opus":{"answered":148,"of":148,"agreement":89.9,"agreement_n":133,"blocked_vs_not":93.9,"blocked_vs_not_n":139},"sonnet":{"answered":148,"of":148,"agreement":87.8,"agreement_n":130,"blocked_vs_not":93.2,"blocked_vs_not_n":138}}; agreement {"n":148,"agreement":93.2,"kappa":0.89}; disputed 31 (items where any reader disagrees with the tool); adjudicated 20

| tool | n | confirmed | % | adj. ready | probable | blocked | unknown | split |
|---|---|---|---|---|---|---|---|---|
| ready | 78 | 70 | 89.7 (CI 81-94.7) | 1 | 2 | 2 | 2 | 2 |
| probable | 24 | 22 | 91.7 (CI 74.2-97.7) | 1 | 0 | 1 | 0 | 0 |
| blocked | 40 | 35 | 87.5 (CI 73.9-94.5) | 3 | 0 | 2 | 2 | 0 |
| unknown | 6 | 5 | 83.3 (CI 43.6-97) | 0 | 0 | 0 | 1 | 1 |

Ready turned blocked: 2/78 = 2.6% (Wilson 95% CI 0.7-8.9); blocked turned ready 3.

Blind adjudication (no tool evidence shown):

| tool | n | confirmed | % | adj. ready | probable | blocked | unknown | split |
|---|---|---|---|---|---|---|---|---|
| ready | 78 | 70 | 89.7 (CI 81-94.7) | 1 | 3 | 3 | 2 | 0 |
| probable | 24 | 22 | 91.7 (CI 74.2-97.7) | 1 | 0 | 1 | 0 | 0 |
| blocked | 40 | 33 | 82.5 (CI 68-91.3) | 3 | 0 | 0 | 2 | 2 |
| unknown | 6 | 5 | 83.3 (CI 43.6-97) | 0 | 0 | 0 | 1 | 1 |

### Pack unspecified-2026-11-19: 29 items (independent v22: 29); strata {"blocked":29}; readers {"opus":{"answered":29,"of":29,"agreement":69,"agreement_n":20,"blocked_vs_not":69,"blocked_vs_not_n":20},"sonnet":{"answered":29,"of":29,"agreement":48.3,"agreement_n":14,"blocked_vs_not":51.7,"blocked_vs_not_n":15}}; agreement {"n":29,"agreement":75.9,"kappa":0.64}; disputed 15 (items where any reader disagrees with the tool); adjudicated 15

| tool | n | confirmed | % | adj. ready | probable | blocked | unknown | split |
|---|---|---|---|---|---|---|---|---|
| ready | 10 | 8 | 80 (CI 49-94.3) | 0 | 0 | 1 | 0 | 1 |
| probable | 3 | 3 | 100 (CI 43.8-100) | 0 | 1 | 0 | 0 | 0 |
| blocked | 16 | 5 | 31.3 (CI 14.2-55.6) | 4 | 1 | 1 | 3 | 3 |

Ready turned blocked: 1/10 = 10% (Wilson 95% CI 1.8-40.4); blocked turned ready 4.

### Pack unspecified2-2026-11-19: 14 items (independent v22: 14); strata {"blocked":14}; readers {"opus":{"answered":14,"of":14,"agreement":71.4,"agreement_n":10,"blocked_vs_not":71.4,"blocked_vs_not_n":10},"sonnet":{"answered":14,"of":14,"agreement":64.3,"agreement_n":9,"blocked_vs_not":64.3,"blocked_vs_not_n":9}}; agreement {"n":14,"agreement":92.9,"kappa":0.83}; disputed 5 (items where any reader disagrees with the tool); adjudicated 5

| tool | n | confirmed | % | adj. ready | probable | blocked | unknown | split |
|---|---|---|---|---|---|---|---|---|
| ready | 6 | 6 | 100 (CI 61-100) | 0 | 0 | 0 | 0 | 0 |
| blocked | 8 | 3 | 37.5 (CI 13.7-69.4) | 4 | 0 | 0 | 0 | 1 |

Ready turned blocked: 0/6 = 0% (Wilson 95% CI 0-39); blocked turned ready 4.

### Pack unspecified3-2026-11-19: 11 items (independent v22: 11); strata {"blocked":11}; readers {"codex":{"answered":11,"of":11,"agreement":63.6,"agreement_n":7,"blocked_vs_not":63.6,"blocked_vs_not_n":7},"opus":{"answered":11,"of":11,"agreement":63.6,"agreement_n":7,"blocked_vs_not":63.6,"blocked_vs_not_n":7},"sonnet":{"answered":11,"of":11,"agreement":72.7,"agreement_n":8,"blocked_vs_not":72.7,"blocked_vs_not_n":8}}; agreement {"n":11,"agreement":81.8,"kappa":0.61}; disputed 4 (items where any reader disagrees with the tool); adjudicated 4

| tool | n | confirmed | % | adj. ready | probable | blocked | unknown | split |
|---|---|---|---|---|---|---|---|---|
| blocked | 11 | 7 | 63.6 (CI 35.4-84.8) | 3 | 0 | 0 | 0 | 1 |

Ready turned blocked: 0/0 = null% (Wilson 95% CI ); blocked turned ready 3.

Blind adjudication (no tool evidence shown):

| tool | n | confirmed | % | adj. ready | probable | blocked | unknown | split |
|---|---|---|---|---|---|---|---|---|
| blocked | 11 | 7 | 63.6 (CI 35.4-84.8) | 3 | 1 | 0 | 0 | 0 |

Natural experiments: {"predicted":35,"cases":38,"missed":3,"repos":27,"predicted_blocked":30,"predicted_probable":5}. Stackmagic: {"workspaces":184,"common":23302,"common_not_onpush":15942,"agreement":87.9,"agreement_n":14017,"agreement_of":15942,"adjudicated_common":225,"ours":{"precision":[54,57,94.7],"recall":[54,59,91.5],"precision_not_blocked":[163,168,97]},"theirs":{"precision":[39,45,86.7],"recall":[39,59,66.1],"precision_not_blocked":[160,180,88.9]}}.
