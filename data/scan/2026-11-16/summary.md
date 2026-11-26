# Component inventory (2026-11-16 sample)

Repos scanned: 225 of 225.

| Repos by non-test `@Component` count | Count |
|---|---|
| 30 or more (main sample) | 185 |
| 20-29 (reported, fallback band) | 35 |
| below 20 (dropped, listed below) | 5 |

## Components on Angular 22 (unspecified = OnPush by default)

132 repos, 21201 non-test components. Each component is assigned the Angular major of the nearest package.json, so mixed monorepos are split correctly.

| Strategy | Components | Share |
|---|---|---|
| OnPush | 6791 | 32.0% |
| Eager | 11091 | 52.3% |
| Default | 1 | 0.0% |
| unspecified | 3318 | 15.7% |
| unknown | 0 | 0.0% |

## Components on Angular 22, repos found independently of the Eager code search

56 repos, 8078 non-test components. The Eager code-search source only finds repos that contain Eager, so this subset is the unbiased view.

| Strategy | Components | Share |
|---|---|---|
| OnPush | 4424 | 54.8% |
| Eager | 1693 | 21.0% |
| Default | 1 | 0.0% |
| unspecified | 1960 | 24.3% |
| unknown | 0 | 0.0% |

## Components on Angular 17-21 (unspecified = Default/Eager behavior)

56 repos, 9379 non-test components. 

| Strategy | Components | Share |
|---|---|---|
| OnPush | 4006 | 42.7% |
| Eager | 43 | 0.5% |
| Default | 32 | 0.3% |
| unspecified | 5298 | 56.5% |
| unknown | 0 | 0.0% |

## Eager stamp per Angular 22 repo, all sources

132 Angular 22 repos with 30+ components.

| Measure | Value |
|---|---|
| Repos with no Eager at all | 33 |
| Repos with Eager on 90%+ of components (migration kept as is) | 53 |
| Repos with Eager on 1-89% (partly cleaned or mixed) | 46 |
| Median Eager share | 77.1% |
| Median OnPush share | 4.2% |
| Repos that are zoneless | 37 |

## Eager stamp per Angular 22 repo, repos found independently of the Eager code search

56 Angular 22 repos with 30+ components.

| Measure | Value |
|---|---|
| Repos with no Eager at all | 32 |
| Repos with Eager on 90%+ of components (migration kept as is) | 13 |
| Repos with Eager on 1-89% (partly cleaned or mixed) | 11 |
| Median Eager share | 0.0% |
| Median OnPush share | 28.8% |
| Repos that are zoneless | 28 |

## Usage inside non-test components (main + fallback band)

| Pattern | Components | Share |
|---|---|---|
| signal | 8019 | 25.5% |
| signal_input | 6177 | 19.6% |
| to_signal | 1148 | 3.7% |
| decorator_input | 8162 | 26.0% |
| inject_fn | 13327 | 42.4% |
| subscribe | 11770 | 37.4% |
| mark_for_check | 1358 | 4.3% |
| detect_changes | 1148 | 3.7% |
| detach | 69 | 0.2% |
| timers | 2129 | 6.8% |
| async_await | 4089 | 13.0% |

## Reconciliation checks

| Check | Value |
|---|---|
| Textual `ChangeDetectionStrategy.Eager` occurrences vs parsed Eager components | 11964 vs 11937 (diff 27) |
| Strategy counts sum to component counts | yes |
| Components with unknown strategy | 0 |
| templateUrl files absent from the pinned commit (generated at build time; see missing-templates.json) | 180 |
| Components declared inside functions (non-test) | 2 |
| Non-test components whose Angular major fell back to the repo root (no package.json with @angular/core above them) | 12 |
| Textual `@Component(` occurrences vs parsed components (all files) | 34559 vs 34341 (diff 218) |

Repos where the textual `@Component(` count differs from the parsed count: opf/openproject 389 vs 388; ever-co/ever-gauzy 1150 vs 1145; 4gray/iptvnator 348 vs 346; Zarestia-Dev/rclone-manager 152 vs 151; tastejs/angular-movies 25 vs 24; cloudfoundry/stratos 574 vs 572; DSpace/dspace-angular 1018 vs 986; intershop/intershop-pwa 539 vs 478; pangular-inspector/devtools 369 vs 269; HouseOfAngular/angular-love 105 vs 104; Oussemasahbeni/spartan-admin-dashboard 139 vs 138; nuclia/frontend 539 vs 537; vantage6/vantage6 106 vs 105; OpenSlides/openslides-client 309 vs 308; dockstore/dockstore-ui2 181 vs 180; UnstableDesign/AdaCAD 43 vs 42; TamuGeoInnovation/Tamu.GeoInnovation.js.monorepo 482 vs 481; ProjectBay/openbucket 134 vs 133; dvsa/des-mobile-app 381 vs 380; John-Butler3/Peeparr 69 vs 68; RMTTyszka/RoleRolls-Web 195 vs 194

Repos with root-major fallbacks: opf/openproject (11); RMTTyszka/RoleRolls-Web (1)

## Per repo

| Repo | Major | Components | OnPush | Eager | Default | unspecified | unknown | test comps | zoneless |
|---|---|---|---|---|---|---|---|---|---|
| ever-co/ever-gauzy | 22 | 1130 | 362 | 764 | 0 | 4 | 0 | 15 |  |
| bitwarden/clients | 21 | 964 | 530 | 0 | 0 | 434 | 0 | 442 |  |
| DSpace/dspace-angular | 20 | 883 | 44 | 0 | 21 | 818 | 0 | 103 |  |
| openMF/web-app | 20 | 873 | 833 | 0 | 1 | 39 | 0 | 15 |  |
| dotCMS/core | 22 | 789 | 426 | 217 | 0 | 146 | 0 | 237 |  |
| Minds/front | 18 | 778 | 214 | 0 | 2 | 562 | 0 | 28 |  |
| amerfathullah/MyERP | 22 | 706 | 0 | 706 | 0 | 0 | 0 | 0 |  |
| luomus/laji | 21 | 596 | 429 | 0 | 2 | 165 | 0 | 0 |  |
| nuclia/frontend | 22 | 531 | 481 | 50 | 0 | 0 | 0 | 6 | yes |
| Talent-Catalog/talentcatalog | 22 | 493 | 0 | 493 | 0 | 0 | 0 | 207 |  |
| cloudfoundry/stratos | 22 | 475 | 469 | 0 | 0 | 6 | 0 | 97 | yes |
| OpenEMS/openems | 22 | 441 | 17 | 389 | 0 | 35 | 0 | 1 |  |
| apache/streampipes | 22 | 441 | 22 | 410 | 0 | 9 | 0 | 13 |  |
| TamuGeoInnovation/Tamu.GeoInnovation.js.monorepo | 22 | 437 | 24 | 119 | 0 | 294 | 0 | 44 | yes |
| intershop/intershop-pwa | 21 | 435 | 397 | 38 | 0 | 0 | 0 | 43 |  |
| yamcs/yamcs | 22 | 431 | 2 | 53 | 0 | 376 | 0 | 0 | yes |
| kubermatic/dashboard | 22 | 377 | 47 | 330 | 0 | 0 | 0 | 6 |  |
| dvsa/des-mobile-app | 21 | 376 | 2 | 0 | 0 | 374 | 0 | 4 |  |
| at2software/talvis | 22 | 364 | 364 | 0 | 0 | 0 | 0 | 1 | yes |
| opf/openproject | 22 | 338 | 234 | 103 | 0 | 1 | 0 | 50 | yes |
| Chocobozzz/PeerTube | 22 | 337 | 23 | 314 | 0 | 0 | 0 | 0 |  |
| apache/fineract-backoffice-ui | 22 | 337 | 0 | 0 | 0 | 337 | 0 | 26 |  |
| alor-broker/Astras-Trading-UI | 22 | 320 | 320 | 0 | 0 | 0 | 0 | 13 |  |
| Xdabier/themerchantengine | 22 | 315 | 308 | 0 | 1 | 6 | 0 | 53 | yes |
| OpenSlides/openslides-client | 22 | 302 | 91 | 211 | 0 | 0 | 0 | 6 |  |
| OpenCDMP/OpenCDMP | 22 | 288 | 74 | 214 | 0 | 0 | 0 | 0 |  |
| SENERGY-Platform/web-ui | 22 | 286 | 7 | 279 | 0 | 0 | 0 | 20 |  |
| Tailormap/tailormap-viewer | 22 | 279 | 249 | 16 | 0 | 14 | 0 | 16 |  |
| hpi-sam/fuesim-digital | 22 | 271 | 3 | 259 | 0 | 9 | 0 | 0 |  |
| cacic-fct/event-manager | 22 | 269 | 0 | 0 | 0 | 269 | 0 | 67 |  |
| cisstech/platon | 22 | 266 | 249 | 16 | 0 | 1 | 0 | 11 |  |
| cybersmily/cybersmily_datafort | 21 | 265 | 0 | 0 | 0 | 265 | 0 | 0 |  |
| geonetwork/geonetwork-ui | 20 | 259 | 186 | 0 | 0 | 73 | 0 | 31 |  |
| 4gray/iptvnator | 22 | 256 | 226 | 15 | 0 | 15 | 0 | 90 | yes |
| ORCID/orcid-angular | 20 | 254 | 4 | 0 | 0 | 250 | 0 | 6 |  |
| pangular-inspector/devtools | 22 | 244 | 2 | 1 | 0 | 241 | 0 | 25 | yes |
| informationgrid/ingrid-editor | 22 | 242 | 33 | 194 | 0 | 15 | 0 | 0 | yes |
| doubtfire-lms/doubtfire-web | 22 | 229 | 0 | 224 | 0 | 5 | 0 | 0 |  |
| particify/arsnova-webclient | 22 | 211 | 12 | 147 | 0 | 52 | 0 | 6 |  |
| Polyterative/Patcher | 22 | 200 | 199 | 1 | 0 | 0 | 0 | 20 |  |
| wavelens/gradient | 22 | 197 | 24 | 173 | 0 | 0 | 0 | 62 |  |
| biaogebusy/web-builder | 20 | 196 | 194 | 0 | 0 | 2 | 0 | 11 | yes |
| France-ioi/AlgoreaFrontend | 22 | 196 | 0 | 0 | 0 | 196 | 0 | 19 | yes |
| RMTTyszka/RoleRolls-Web | 22 | 193 | 0 | 56 | 0 | 137 | 0 | 1 |  |
| distr-sh/distr | 22 | 192 | 0 | 81 | 0 | 111 | 0 | 1 |  |
| nestjs/docs.nestjs.com | 22 | 191 | 191 | 0 | 0 | 0 | 0 | 6 |  |
| hmcts/darts-portal | 22 | 189 | 8 | 180 | 0 | 1 | 0 | 7 |  |
| happendev/Kanera | 22 | 178 | 178 | 0 | 0 | 0 | 0 | 16 | yes |
| gisktzh/gb3-web_ui | 22 | 178 | 0 | 173 | 0 | 5 | 0 | 78 |  |
| opacopac/navplan2 | 22 | 177 | 1 | 176 | 0 | 0 | 0 | 0 |  |
| fli-iam/shanoir-ng | 22 | 173 | 1 | 172 | 0 | 0 | 0 | 0 |  |
| super-phenix/console-ui | 22 | 171 | 11 | 0 | 0 | 160 | 0 | 5 | yes |
| RNF-SI/Cicada | 22 | 171 | 14 | 151 | 0 | 6 | 0 | 18 |  |
| PhilippMDoerner/NimStoryFont | 22 | 170 | 168 | 1 | 0 | 1 | 0 | 0 | yes |
| jwilleke/yourphr | 22 | 170 | 1 | 169 | 0 | 0 | 0 | 0 |  |
| Raphiiko/OyasumiVR | 22 | 166 | 0 | 46 | 0 | 120 | 0 | 0 | yes |
| Sage-Bionetworks/sage-monorepo | 20 | 166 | 10 | 0 | 0 | 156 | 0 | 36 |  |
| dockstore/dockstore-ui2 | 22 | 166 | 4 | 162 | 0 | 0 | 0 | 14 |  |
| hashtopolis/web-ui | 22 | 164 | 14 | 150 | 0 | 0 | 0 | 84 |  |
| Northeastern-Electric-Racing/Argos | 22 | 163 | 48 | 115 | 0 | 0 | 0 | 23 |  |
| Lessify/localess | 21 | 162 | 156 | 5 | 0 | 1 | 0 | 13 | yes |
| SatisfactoryTools/SFTools | 22 | 161 | 0 | 160 | 0 | 1 | 0 | 0 |  |
| HoffmanEngineering/3d-print-log-ui | 22 | 161 | 161 | 0 | 0 | 0 | 0 | 27 | yes |
| bkd-mba-fbi/webapp-schulverwaltung | 21 | 161 | 142 | 0 | 0 | 19 | 0 | 22 |  |
| ghostfolio/ghostfolio | 22 | 159 | 159 | 0 | 0 | 0 | 0 | 0 |  |
| correctexam/corrigeExamFront | 20 | 155 | 11 | 0 | 0 | 144 | 0 | 4 |  |
| Christian-Gennari/Nostos | 22 | 152 | 120 | 32 | 0 | 0 | 0 | 82 |  |
| OMMR4all/ommr4all-client | 22 | 152 | 32 | 120 | 0 | 0 | 0 | 0 |  |
| open-learning-exchange/planet | 21 | 149 | 0 | 0 | 0 | 149 | 0 | 7 |  |
| Zarestia-Dev/rclone-manager | 22 | 140 | 140 | 0 | 0 | 0 | 0 | 11 | yes |
| mitre-attack/attack-workbench-frontend | 19 | 137 | 0 | 0 | 0 | 137 | 0 | 0 |  |
| oengusio/oengus-webapp | 22 | 136 | 1 | 135 | 0 | 0 | 0 | 0 |  |
| webern-unibas-ch/awg-app | 22 | 135 | 0 | 0 | 0 | 135 | 0 | 20 | yes |
| Oussemasahbeni/spartan-admin-dashboard | 22 | 133 | 55 | 0 | 0 | 78 | 0 | 5 |  |
| ProjectBay/openbucket | 21 | 133 | 109 | 0 | 0 | 24 | 0 | 0 |  |
| sipcapture/homer-ui | 20 | 132 | 96 | 0 | 4 | 32 | 0 | 0 |  |
| trailence/trailence-front | 22 | 132 | 8 | 116 | 0 | 8 | 0 | 0 |  |
| Tratt0re/boring_balance | 21 | 131 | 131 | 0 | 0 | 0 | 0 | 0 |  |
| ncoevoet/facet | 22 | 129 | 59 | 68 | 0 | 2 | 0 | 54 | yes |
| dcaslin/d2-checklist | 19 | 129 | 111 | 0 | 0 | 18 | 0 | 0 |  |
| heddendorp/section-app-client | 22 | 126 | 90 | 35 | 0 | 1 | 0 | 0 |  |
| alvachien/achihui | 22 | 121 | 121 | 0 | 0 | 0 | 0 | 6 | yes |
| DahliaWitt/braket-tickets | 22 | 120 | 120 | 0 | 0 | 0 | 0 | 122 | yes |
| WodenWang820118/tag-check | 22 | 118 | 34 | 84 | 0 | 0 | 0 | 15 |  |
| aneoconsulting/ArmoniK.Admin.GUI | 20 | 117 | 34 | 0 | 0 | 83 | 0 | 1 | yes |
| damap-org/damap-frontend | 22 | 115 | 3 | 110 | 0 | 2 | 0 | 0 |  |
| turnierplan-NET/turnierplan.NET | 22 | 112 | 0 | 105 | 0 | 7 | 0 | 4 |  |
| laimis/stock-analysis | 22 | 111 | 0 | 111 | 0 | 0 | 0 | 0 |  |
| thm-mni-ii/feedbacksystem | 22 | 109 | 0 | 84 | 0 | 25 | 0 | 0 |  |
| joshies-foundation/event-master-pro | 22 | 109 | 0 | 0 | 0 | 109 | 0 | 0 | yes |
| mligtenberg/ServicebusBrowser | 22 | 106 | 43 | 63 | 0 | 0 | 0 | 36 | yes |
| vantage6/vantage6 | 22 | 105 | 0 | 103 | 0 | 2 | 0 | 0 |  |
| biharygergo/card-estimator | 21 | 105 | 13 | 0 | 0 | 92 | 0 | 0 |  |
| finos/fluxnova-control-center | 22 | 105 | 4 | 101 | 0 | 0 | 0 | 8 |  |
| HouseOfAngular/angular-love | 22 | 104 | 1 | 0 | 0 | 103 | 0 | 0 | yes |
| mwiraszka/london-chess | 22 | 102 | 102 | 0 | 0 | 0 | 0 | 12 |  |
| automatica-core/automatica.core | 22 | 101 | 10 | 91 | 0 | 0 | 0 | 7 |  |
| RIPE-NCC/db-web-ui | 22 | 100 | 1 | 96 | 0 | 3 | 0 | 2 |  |
| IPS-LMU/octra | 22 | 95 | 31 | 63 | 0 | 1 | 0 | 0 |  |
| Alfresco/alfresco-content-app | 21 | 94 | 8 | 0 | 1 | 85 | 0 | 10 |  |
| custompbx/custompbx | 21 | 94 | 21 | 0 | 0 | 73 | 0 | 2 | yes |
| duplicati/ngclient | 22 | 94 | 93 | 0 | 0 | 1 | 0 | 30 | yes |
| momentum-mod/website | 20 | 91 | 4 | 0 | 0 | 87 | 0 | 0 | yes |
| org-quicko/qpon | 22 | 91 | 0 | 91 | 0 | 0 | 0 | 0 |  |
| factoriolab/factoriolab | 22 | 89 | 87 | 0 | 0 | 2 | 0 | 3 | yes |
| cobbler/cobbler-web | 21 | 87 | 4 | 0 | 0 | 83 | 0 | 4 |  |
| KI-AIM/Cinnamon | 22 | 84 | 0 | 84 | 0 | 0 | 0 | 0 |  |
| rtr-nettest/open-rmbt-website | 22 | 83 | 13 | 66 | 0 | 4 | 0 | 7 |  |
| EUDIPLO/eudiplo | 22 | 77 | 8 | 68 | 0 | 1 | 0 | 9 |  |
| OpenRailAssociation/netzgrafik-editor-frontend | 22 | 74 | 5 | 69 | 0 | 0 | 0 | 0 |  |
| centeractive/koia | 22 | 73 | 0 | 73 | 0 | 0 | 0 | 44 |  |
| frankframework/frankframework | 22 | 71 | 0 | 70 | 0 | 1 | 0 | 6 |  |
| AshwinSathian/wayfarer | 22 | 71 | 71 | 0 | 0 | 0 | 0 | 18 | yes |
| Zefling/classement-client | 22 | 70 | 0 | 2 | 0 | 68 | 0 | 0 | yes |
| DevExpress/ThemeBuilder | 22 | 70 | 0 | 70 | 0 | 0 | 0 | 0 |  |
| ffalt/mah | 22 | 67 | 0 | 0 | 0 | 67 | 0 | 4 | yes |
| aiten/CNCLib | 22 | 67 | 0 | 67 | 0 | 0 | 0 | 0 |  |
| zazuko/blueprint | 22 | 67 | 6 | 56 | 0 | 5 | 0 | 0 | yes |
| Singularity-Game/Singularity | 22 | 67 | 2 | 65 | 0 | 0 | 0 | 0 |  |
| liuzi6612/nav | 21 | 65 | 6 | 0 | 0 | 59 | 0 | 0 |  |
| numbersprotocol/capture-cam | 22 | 65 | 3 | 62 | 0 | 0 | 0 | 1 |  |
| supanadit/morse | 22 | 65 | 65 | 0 | 0 | 0 | 0 | 10 |  |
| KhronosGroup/sycl.tech-website | 18 | 65 | 62 | 0 | 0 | 3 | 0 | 0 |  |
| eevan7a9/real-estate-management | 20 | 64 | 0 | 0 | 0 | 64 | 0 | 0 |  |
| zeroxm/pokemon-roulette | 22 | 64 | 0 | 64 | 0 | 0 | 0 | 1 |  |
| DavidZerox8/TaskMaster | 19 | 64 | 64 | 0 | 0 | 0 | 0 | 0 | yes |
| trungvose/angular-spotify | 17 | 63 | 54 | 0 | 0 | 9 | 0 | 0 |  |
| kserve/models-web-app | 22 | 63 | 2 | 61 | 0 | 0 | 0 | 3 |  |
| Disane87/scrape-dojo | 21 | 63 | 0 | 0 | 0 | 63 | 0 | 0 |  |
| altair-graphql/altair | 20 | 62 | 49 | 0 | 0 | 13 | 0 | 2 |  |
| Zeeraa/Protogen | 22 | 61 | 0 | 61 | 0 | 0 | 0 | 0 |  |
| myclubapp/app | 22 | 61 | 0 | 61 | 0 | 0 | 0 | 0 |  |
| mkinitcpio/car-maintenance | 18 | 60 | 0 | 0 | 0 | 60 | 0 | 0 |  |
| denlysenko/bookapp | 21 | 60 | 56 | 0 | 0 | 4 | 0 | 0 |  |
| TomasiDeveloping/PlayerManagement | 22 | 60 | 0 | 58 | 0 | 2 | 0 | 0 |  |
| FelipePSoares/EconoFlow | 22 | 59 | 0 | 59 | 0 | 0 | 0 | 0 |  |
| blrchen/azure-speed-test | 22 | 58 | 0 | 0 | 0 | 58 | 0 | 0 | yes |
| spaceribs/plopdown | 22 | 58 | 6 | 45 | 0 | 7 | 0 | 11 |  |
| John-Butler3/Peeparr | 21 | 58 | 0 | 0 | 0 | 58 | 0 | 10 |  |
| illusionistpm/ddo-gear-planner | 22 | 58 | 30 | 25 | 0 | 3 | 0 | 6 |  |
| bcgov/bcparks-ar-admin | 19 | 58 | 0 | 0 | 0 | 58 | 0 | 4 |  |
| camueller/SmartApplianceEnabler | 22 | 57 | 14 | 43 | 0 | 0 | 0 | 7 |  |
| binary-coffee-dev/dcs-frontend | 21 | 54 | 0 | 0 | 0 | 54 | 0 | 0 |  |
| zreptil/nightscout-reporter-angular | 20 | 54 | 0 | 0 | 0 | 54 | 0 | 1 |  |
| webosbrew/dev-manager-desktop | 22 | 52 | 0 | 52 | 0 | 0 | 0 | 3 |  |
| Angularians/angularians | 22 | 52 | 0 | 0 | 0 | 52 | 0 | 1 |  |
| awslabs/filemoverexpress | 22 | 51 | 1 | 50 | 0 | 0 | 0 | 1 |  |
| paul80nd/relay-computer | 22 | 51 | 0 | 51 | 0 | 0 | 0 | 0 | yes |
| konkit/altszama | 22 | 51 | 0 | 51 | 0 | 0 | 0 | 0 |  |
| pararell/eshop_mean | 22 | 50 | 42 | 8 | 0 | 0 | 0 | 0 | yes |
| fmoorenoo/LanzaMet | 22 | 50 | 0 | 0 | 0 | 50 | 0 | 4 |  |
| voc0der/ytdl-material | 22 | 49 | 2 | 47 | 0 | 0 | 0 | 3 |  |
| yannic-md/clank-bot-dashboard | 20 | 48 | 0 | 0 | 0 | 48 | 0 | 0 |  |
| eosrio/simpleos | 22 | 47 | 1 | 0 | 0 | 46 | 0 | 0 |  |
| rain0r/ampd | 22 | 47 | 0 | 46 | 0 | 1 | 0 | 0 | yes |
| sam-hayes-org/gooti-extension | 22 | 47 | 0 | 45 | 0 | 2 | 0 | 0 |  |
| AbrahamzzZ/Sistema-Supermercardo-Frontend | 22 | 47 | 0 | 47 | 0 | 0 | 0 | 0 |  |
| adessoSE/Seed-Test | 19 | 46 | 0 | 0 | 0 | 46 | 0 | 3 |  |
| piano-ml/piano-ml | 22 | 45 | 15 | 29 | 0 | 1 | 0 | 6 |  |
| UnstableDesign/AdaCAD | 22 | 42 | 0 | 42 | 0 | 0 | 0 | 0 |  |
| UnchartedBull/OctoDash | 22 | 41 | 1 | 40 | 0 | 0 | 0 | 0 |  |
| erupts/erupt-web | 21 | 41 | 6 | 0 | 0 | 35 | 0 | 0 |  |
| denis-martin/swadit | 22 | 40 | 0 | 40 | 0 | 0 | 0 | 5 |  |
| whyboris/Video-Hub-App | 20 | 38 | 0 | 0 | 0 | 38 | 0 | 0 |  |
| richard-austin/security-cam | 21 | 38 | 0 | 0 | 0 | 38 | 0 | 0 |  |
| ViniMacacari/dbolt | 18 | 38 | 0 | 0 | 0 | 38 | 0 | 0 |  |
| piying-org/website | 21 | 38 | 4 | 0 | 0 | 34 | 0 | 0 | yes |
| PMKS-Web/PMKS | 22 | 37 | 1 | 36 | 0 | 0 | 0 | 1 |  |
| floogulinc/hydrus-web | 18 | 36 | 5 | 0 | 0 | 31 | 0 | 0 |  |
| natechbanking/ZureMap | 22 | 36 | 14 | 22 | 0 | 0 | 0 | 0 |  |
| snypy/snypy-frontend | 22 | 36 | 9 | 27 | 0 | 0 | 0 | 1 |  |
| zeuros/gitgud | 22 | 36 | 36 | 0 | 0 | 0 | 0 | 0 | yes |
| victorpreston/digital-marketplace-platform | 18 | 36 | 0 | 0 | 0 | 36 | 0 | 0 |  |
| JasonWeinzierl/BHS.NET | 22 | 36 | 34 | 0 | 0 | 2 | 0 | 6 |  |
| kainonly/litho | 22 | 35 | 19 | 0 | 0 | 16 | 0 | 0 | yes |
| BWIM/mobi.mapr-frontend | 22 | 35 | 3 | 32 | 0 | 0 | 0 | 0 |  |
| xcutiboo/Confitty | 21 | 34 | 1 | 0 | 0 | 33 | 0 | 0 |  |
| IPS-LMU/transcription-portal | 22 | 34 | 6 | 28 | 0 | 0 | 0 | 0 |  |
| anuradhawick/clipper | 22 | 34 | 0 | 7 | 0 | 27 | 0 | 0 |  |
| tomshaw/fontastic | 21 | 33 | 0 | 0 | 0 | 33 | 0 | 0 | yes |
| TomoyukiAota/photo-location-map | 22 | 32 | 0 | 0 | 0 | 32 | 0 | 7 | yes |
| legumeinfo/gcv | 22 | 32 | 0 | 32 | 0 | 0 | 0 | 0 |  |
| ShinyColorsDB/ShinyColorsDB-DataSite | 22 | 32 | 0 | 32 | 0 | 0 | 0 | 0 |  |
| ngdeconf/ng-de.org | 21 | 32 | 9 | 0 | 0 | 23 | 0 | 0 | yes |
| scholarsportal/Dataverse-Data-Explorer | 17 | 30 | 7 | 0 | 1 | 22 | 0 | 0 |  |
| angular-architects/detective | 18 | 29 | 0 | 0 | 0 | 29 | 0 | 0 |  |
| pik-gane/vodle | 22 | 29 | 0 | 29 | 0 | 0 | 0 | 0 |  |
| carlonluca/mldonkey-next | 21 | 29 | 0 | 0 | 0 | 29 | 0 | 0 |  |
| Morphclue/apollusia | 22 | 29 | 0 | 29 | 0 | 0 | 0 | 0 |  |
| devsecopsmaturitymodel/DevSecOps-MaturityModel | 22 | 28 | 0 | 28 | 0 | 0 | 0 | 1 | yes |
| Zavy86/WikiDocs | 22 | 28 | 0 | 0 | 0 | 28 | 0 | 0 |  |
| softrams/bulwark | 18 | 28 | 1 | 0 | 0 | 27 | 0 | 0 |  |
| crh225/angular-github-issues | 22 | 27 | 2 | 0 | 0 | 25 | 0 | 0 |  |
| garuda-linux/toolbox | 22 | 27 | 0 | 0 | 0 | 27 | 0 | 0 | yes |
| simplyboo6/Vimtur | 22 | 26 | 1 | 25 | 0 | 0 | 0 | 5 |  |
| SloMR/PastePoint | 22 | 26 | 13 | 13 | 0 | 0 | 0 | 0 |  |
| AzyzHm/LibraEase | 20 | 26 | 0 | 0 | 0 | 26 | 0 | 3 |  |
| shamil-t/ehr-blockchain | 22 | 25 | 0 | 22 | 0 | 3 | 0 | 0 |  |
| openchargemap/ocm-app | 22 | 25 | 0 | 23 | 0 | 2 | 0 | 0 |  |
| jgosar/ts-paint | 22 | 25 | 22 | 3 | 0 | 0 | 0 | 0 |  |
| waynegakuo/nova-reel | 20 | 25 | 0 | 0 | 0 | 25 | 0 | 0 |  |
| Crystal-Nest/crystalnest.it | 17 | 25 | 0 | 0 | 0 | 25 | 0 | 0 |  |
| GaetanOff/Front-GaetanDev | 22 | 25 | 20 | 5 | 0 | 0 | 0 | 0 |  |
| devclub/site | 22 | 25 | 0 | 0 | 0 | 25 | 0 | 0 |  |
| EdricChan03/rss-reader-angular | 18 | 25 | 0 | 0 | 0 | 25 | 0 | 0 |  |
| tastejs/angular-movies | 21 | 24 | 24 | 0 | 0 | 0 | 0 | 0 | yes |
| rdamazio/efis-editor | 22 | 24 | 0 | 24 | 0 | 0 | 0 | 3 |  |
| alanquillin/brewhouse-manager | 22 | 24 | 0 | 24 | 0 | 0 | 0 | 0 |  |
| Brain-up/brn | 19 | 23 | 22 | 0 | 0 | 1 | 0 | 2 |  |
| GSA/Section508.gov | 22 | 23 | 0 | 23 | 0 | 0 | 0 | 1 |  |
| mindfiredigital/document-editor | 19 | 23 | 0 | 0 | 0 | 23 | 0 | 0 |  |
| donjonfi/donjon | 22 | 23 | 0 | 23 | 0 | 0 | 0 | 0 |  |
| Devmodjo/QuickExpo | 21 | 23 | 0 | 0 | 0 | 23 | 0 | 0 |  |
| native-federation/devtools | 22 | 23 | 22 | 0 | 0 | 1 | 0 | 5 |  |
| MangoButtermilch/texturinator | 19 | 22 | 0 | 0 | 0 | 22 | 0 | 0 |  |
| accrescent/console | 22 | 22 | 0 | 0 | 0 | 22 | 0 | 4 |  |
| AndyT2503/AndyT2503.github.io | 21 | 21 | 19 | 0 | 0 | 2 | 0 | 1 |  |
| elkozmon/zoonavigator | 22 | 20 | 3 | 0 | 0 | 17 | 0 | 0 |  |
| apache/yunikorn-web | 21 | 20 | 0 | 0 | 0 | 20 | 0 | 0 |  |
| GavinLilly/SchemeTwister | 21 | 20 | 0 | 0 | 0 | 20 | 0 | 0 |  |
| IsAvaible/AngularModUpdater | 20 | 19 | 0 | 0 | 0 | 19 | 0 | 0 |  |
| k0swe/forester | 22 | 19 | 0 | 19 | 0 | 0 | 0 | 0 |  |
| golubovicluka/e-Commerce | 22 | 19 | 19 | 0 | 0 | 0 | 0 | 0 | yes |
| sloweyyy/cloud-native-ecommerce-platform | 21 | 15 | 0 | 0 | 0 | 15 | 0 | 0 |  |
| GagaMen/dominionizer | 22 | 12 | 0 | 12 | 0 | 0 | 0 | 10 |  |

## Dropped below 20 components

- IsAvaible/AngularModUpdater: 19
- sloweyyy/cloud-native-ecommerce-platform: 15
- k0swe/forester: 19
- GagaMen/dominionizer: 12
- golubovicluka/e-Commerce: 19
