# Readiness (2026-11-16 sample)

## All sampled repos with 30+ components

185 repos, 30580 non-test components, 10797 already OnPush, 19783 classified.

| Verdict | Final | Share | Own (before child propagation) | Share |
|---|---|---|---|---|
| ready | 10556 | 53.4% | 12590 | 63.6% |
| probable | 1054 | 5.3% | 1069 | 5.4% |
| blocked | 7795 | 39.4% | 5979 | 30.2% |
| unknown | 378 | 1.9% | 145 | 0.7% |
| leaf components (no in-repo children) | 8433 | 42.6% | ready among leaves: 6325 | 75.0% |

## Angular 22 components, repos found independently of the Eager code search

56 repos, 8078 non-test components, 4424 already OnPush, 3654 classified.

| Verdict | Final | Share | Own (before child propagation) | Share |
|---|---|---|---|---|
| ready | 2644 | 72.4% | 2905 | 79.5% |
| probable | 208 | 5.7% | 166 | 4.5% |
| blocked | 791 | 21.6% | 580 | 15.9% |
| unknown | 11 | 0.3% | 3 | 0.1% |
| leaf components (no in-repo children) | 1623 | 44.4% | ready among leaves: 1407 | 86.7% |

## Angular 22 components, all sources

132 repos, 21201 non-test components, 6791 already OnPush, 14410 classified.

| Verdict | Final | Share | Own (before child propagation) | Share |
|---|---|---|---|---|
| ready | 7885 | 54.7% | 9219 | 64.0% |
| probable | 767 | 5.3% | 759 | 5.3% |
| blocked | 5512 | 38.3% | 4356 | 30.2% |
| unknown | 246 | 1.7% | 76 | 0.5% |
| leaf components (no in-repo children) | 6181 | 42.9% | ready among leaves: 4662 | 75.4% |

## Angular 17-21 components

56 repos, 9379 non-test components, 4006 already OnPush, 5373 classified.

| Verdict | Final | Share | Own (before child propagation) | Share |
|---|---|---|---|---|
| ready | 2671 | 49.7% | 3371 | 62.7% |
| probable | 287 | 5.3% | 310 | 5.8% |
| blocked | 2283 | 42.5% | 1623 | 30.2% |
| unknown | 132 | 2.5% | 69 | 1.3% |
| leaf components (no in-repo children) | 2252 | 41.9% | ready among leaves: 1663 | 73.8% |

## Why components are blocked (own verdict, main repos; a component can have several reasons)

| Rule | Components |
|---|---|
| R1-async-write | 5727 |
| R4-service-state | 809 |
| R4-form-stream | 434 |
| R6-detect-changes | 408 |
| R2-input-mutated-by-parent | 293 |
| R6-template-moved | 116 |
| R2-viewchild-call | 68 |
| R4-query-state | 64 |
| R5-instance-assignment | 46 |
| R2-viewchild-write | 14 |
| unknown-member | 12 |
| R6-detached-view | 5 |
| R6-manual-cd | 4 |

## R1 contexts (which asynchronous context wrote a rendered field)

| Context | Occurrences |
|---|---|
| subscribe | 13196 |
| method via subscribe:call | 5047 |
| after-await | 3381 |
| rxjs-operator | 2343 |
| promise | 2215 |
| method via rxjs-operator:call | 1044 |
| method via promise:call | 862 |
| cva-callback | 490 |
| timer | 413 |
| unknown-callback | 383 |
| method via timer:call | 289 |
| method via unknown-callback:call | 276 |
| method via effect:call | 218 |
| stored-callback | 203 |
| after-view-hook | 153 |

## Why components are unknown (own verdict)

| Reason | Components |
|---|---|
| unknown-member | 111 |
| template-parse-error | 11 |
| R4-form-stream | 6 |
| template-dynamic | 6 |
| template-absent | 6 |
| R6-detect-changes | 4 |
| R4-service-state | 1 |

## Sensitivity and coverage

| Measure | Value |
|---|---|
| Blocked verdicts that rest on an unclassified callback (treated as asynchronous) | 234 |
| Components with inherited members from an unresolved base class | 227 |
| Components with ambiguous child selectors | 741 |
| Components rendering unknown third-party elements | 6416 |
| Components rendering known-OnPush library elements (mat-, cdk-, nz-, tui-, ion-) | 5864 |

## Per app

Median share of components that are ready or already OnPush: 69.9%; median share ready among the non-OnPush ones: 59.4%.

| Repo | Major | Components | OnPush | Ready | Probable | Blocked | Unknown |
|---|---|---|---|---|---|---|---|
| ever-co/ever-gauzy | 22 | 1130 | 362 | 270 | 24 | 458 | 16 |
| bitwarden/clients | 21 | 964 | 530 | 179 | 16 | 215 | 24 |
| DSpace/dspace-angular | 20 | 883 | 44 | 469 | 69 | 277 | 24 |
| openMF/web-app | 20 | 873 | 833 | 18 | 1 | 21 | 0 |
| dotCMS/core | 22 | 789 | 426 | 247 | 7 | 81 | 28 |
| Minds/front | 18 | 778 | 214 | 146 | 33 | 384 | 1 |
| amerfathullah/MyERP | 22 | 706 | 0 | 365 | 1 | 340 | 0 |
| luomus/laji | 21 | 596 | 429 | 123 | 7 | 34 | 3 |
| nuclia/frontend | 22 | 531 | 481 | 45 | 4 | 0 | 1 |
| Talent-Catalog/talentcatalog | 22 | 493 | 0 | 92 | 0 | 332 | 69 |
| cloudfoundry/stratos | 22 | 475 | 469 | 5 | 0 | 0 | 1 |
| OpenEMS/openems | 22 | 441 | 17 | 114 | 9 | 279 | 22 |
| apache/streampipes | 22 | 441 | 22 | 189 | 11 | 218 | 1 |
| TamuGeoInnovation/Tamu.GeoInnovation.js.monorepo | 22 | 437 | 24 | 380 | 16 | 8 | 9 |
| intershop/intershop-pwa | 21 | 435 | 397 | 21 | 2 | 9 | 6 |
| yamcs/yamcs | 22 | 431 | 2 | 216 | 61 | 142 | 10 |
| kubermatic/dashboard | 22 | 377 | 47 | 81 | 14 | 231 | 4 |
| dvsa/des-mobile-app | 21 | 376 | 2 | 258 | 16 | 98 | 2 |
| at2software/talvis | 22 | 364 | 364 | 0 | 0 | 0 | 0 |
| opf/openproject | 22 | 338 | 234 | 53 | 38 | 13 | 0 |
| Chocobozzz/PeerTube | 22 | 337 | 23 | 68 | 18 | 226 | 2 |
| apache/fineract-backoffice-ui | 22 | 337 | 0 | 320 | 0 | 17 | 0 |
| alor-broker/Astras-Trading-UI | 22 | 320 | 320 | 0 | 0 | 0 | 0 |
| Xdabier/themerchantengine | 22 | 315 | 308 | 6 | 0 | 0 | 1 |
| OpenSlides/openslides-client | 22 | 302 | 91 | 83 | 19 | 109 | 0 |
| OpenCDMP/OpenCDMP | 22 | 288 | 74 | 63 | 16 | 135 | 0 |
| SENERGY-Platform/web-ui | 22 | 286 | 7 | 67 | 36 | 176 | 0 |
| Tailormap/tailormap-viewer | 22 | 279 | 249 | 24 | 3 | 3 | 0 |
| hpi-sam/fuesim-digital | 22 | 271 | 3 | 223 | 23 | 22 | 0 |
| cacic-fct/event-manager | 22 | 269 | 0 | 228 | 16 | 23 | 2 |
| cisstech/platon | 22 | 266 | 249 | 13 | 0 | 4 | 0 |
| cybersmily/cybersmily_datafort | 21 | 265 | 0 | 166 | 3 | 96 | 0 |
| geonetwork/geonetwork-ui | 20 | 259 | 186 | 47 | 13 | 13 | 0 |
| 4gray/iptvnator | 22 | 256 | 226 | 30 | 0 | 0 | 0 |
| ORCID/orcid-angular | 20 | 254 | 4 | 72 | 9 | 164 | 5 |
| pangular-inspector/devtools | 22 | 244 | 2 | 237 | 3 | 0 | 2 |
| informationgrid/ingrid-editor | 22 | 242 | 33 | 132 | 2 | 49 | 26 |
| doubtfire-lms/doubtfire-web | 22 | 229 | 0 | 75 | 9 | 145 | 0 |
| particify/arsnova-webclient | 22 | 211 | 12 | 107 | 2 | 89 | 1 |
| Polyterative/Patcher | 22 | 200 | 199 | 1 | 0 | 0 | 0 |
| wavelens/gradient | 22 | 197 | 24 | 145 | 12 | 16 | 0 |
| biaogebusy/web-builder | 20 | 196 | 194 | 1 | 0 | 0 | 1 |
| France-ioi/AlgoreaFrontend | 22 | 196 | 0 | 131 | 10 | 55 | 0 |
| RMTTyszka/RoleRolls-Web | 22 | 193 | 0 | 43 | 7 | 124 | 19 |
| distr-sh/distr | 22 | 192 | 0 | 97 | 6 | 86 | 3 |
| nestjs/docs.nestjs.com | 22 | 191 | 191 | 0 | 0 | 0 | 0 |
| hmcts/darts-portal | 22 | 189 | 8 | 140 | 11 | 28 | 2 |
| happendev/Kanera | 22 | 178 | 178 | 0 | 0 | 0 | 0 |
| gisktzh/gb3-web_ui | 22 | 178 | 0 | 159 | 18 | 1 | 0 |
| opacopac/navplan2 | 22 | 177 | 1 | 168 | 2 | 6 | 0 |
| fli-iam/shanoir-ng | 22 | 173 | 1 | 48 | 2 | 122 | 0 |
| super-phenix/console-ui | 22 | 171 | 11 | 120 | 22 | 18 | 0 |
| RNF-SI/Cicada | 22 | 171 | 14 | 111 | 0 | 46 | 0 |
| PhilippMDoerner/NimStoryFont | 22 | 170 | 168 | 2 | 0 | 0 | 0 |
| jwilleke/yourphr | 22 | 170 | 1 | 67 | 2 | 100 | 0 |
| Raphiiko/OyasumiVR | 22 | 166 | 0 | 89 | 16 | 61 | 0 |
| Sage-Bionetworks/sage-monorepo | 20 | 166 | 10 | 106 | 0 | 50 | 0 |
| dockstore/dockstore-ui2 | 22 | 166 | 4 | 86 | 0 | 76 | 0 |
| hashtopolis/web-ui | 22 | 164 | 14 | 86 | 4 | 60 | 0 |
| Northeastern-Electric-Racing/Argos | 22 | 163 | 48 | 41 | 1 | 73 | 0 |
| Lessify/localess | 21 | 162 | 156 | 2 | 0 | 0 | 4 |
| SatisfactoryTools/SFTools | 22 | 161 | 0 | 122 | 7 | 32 | 0 |
| HoffmanEngineering/3d-print-log-ui | 22 | 161 | 161 | 0 | 0 | 0 | 0 |
| bkd-mba-fbi/webapp-schulverwaltung | 21 | 161 | 142 | 19 | 0 | 0 | 0 |
| ghostfolio/ghostfolio | 22 | 159 | 159 | 0 | 0 | 0 | 0 |
| correctexam/corrigeExamFront | 20 | 155 | 11 | 45 | 0 | 99 | 0 |
| Christian-Gennari/Nostos | 22 | 152 | 120 | 28 | 1 | 3 | 0 |
| OMMR4all/ommr4all-client | 22 | 152 | 32 | 40 | 22 | 58 | 0 |
| open-learning-exchange/planet | 21 | 149 | 0 | 44 | 4 | 101 | 0 |
| Zarestia-Dev/rclone-manager | 22 | 140 | 140 | 0 | 0 | 0 | 0 |
| mitre-attack/attack-workbench-frontend | 19 | 137 | 0 | 50 | 0 | 87 | 0 |
| oengusio/oengus-webapp | 22 | 136 | 1 | 65 | 9 | 61 | 0 |
| webern-unibas-ch/awg-app | 22 | 135 | 0 | 135 | 0 | 0 | 0 |
| Oussemasahbeni/spartan-admin-dashboard | 22 | 133 | 55 | 78 | 0 | 0 | 0 |
| ProjectBay/openbucket | 21 | 133 | 109 | 5 | 0 | 0 | 19 |
| sipcapture/homer-ui | 20 | 132 | 96 | 10 | 16 | 6 | 4 |
| trailence/trailence-front | 22 | 132 | 8 | 22 | 25 | 77 | 0 |
| Tratt0re/boring_balance | 21 | 131 | 131 | 0 | 0 | 0 | 0 |
| ncoevoet/facet | 22 | 129 | 59 | 65 | 3 | 0 | 2 |
| dcaslin/d2-checklist | 19 | 129 | 111 | 14 | 2 | 2 | 0 |
| heddendorp/section-app-client | 22 | 126 | 90 | 24 | 9 | 3 | 0 |
| alvachien/achihui | 22 | 121 | 121 | 0 | 0 | 0 | 0 |
| DahliaWitt/braket-tickets | 22 | 120 | 120 | 0 | 0 | 0 | 0 |
| WodenWang820118/tag-check | 22 | 118 | 34 | 70 | 9 | 5 | 0 |
| aneoconsulting/ArmoniK.Admin.GUI | 20 | 117 | 34 | 50 | 4 | 29 | 0 |
| damap-org/damap-frontend | 22 | 115 | 3 | 77 | 2 | 33 | 0 |
| turnierplan-NET/turnierplan.NET | 22 | 112 | 0 | 33 | 0 | 79 | 0 |
| laimis/stock-analysis | 22 | 111 | 0 | 36 | 0 | 75 | 0 |
| thm-mni-ii/feedbacksystem | 22 | 109 | 0 | 53 | 2 | 50 | 4 |
| joshies-foundation/event-master-pro | 22 | 109 | 0 | 92 | 15 | 2 | 0 |
| mligtenberg/ServicebusBrowser | 22 | 106 | 43 | 53 | 3 | 5 | 2 |
| vantage6/vantage6 | 22 | 105 | 0 | 32 | 1 | 72 | 0 |
| biharygergo/card-estimator | 21 | 105 | 13 | 66 | 4 | 22 | 0 |
| finos/fluxnova-control-center | 22 | 105 | 4 | 31 | 1 | 69 | 0 |
| HouseOfAngular/angular-love | 22 | 104 | 1 | 103 | 0 | 0 | 0 |
| mwiraszka/london-chess | 22 | 102 | 102 | 0 | 0 | 0 | 0 |
| automatica-core/automatica.core | 22 | 101 | 10 | 16 | 2 | 69 | 4 |
| RIPE-NCC/db-web-ui | 22 | 100 | 1 | 40 | 4 | 55 | 0 |
| IPS-LMU/octra | 22 | 95 | 31 | 42 | 8 | 14 | 0 |
| Alfresco/alfresco-content-app | 21 | 94 | 8 | 29 | 6 | 49 | 2 |
| custompbx/custompbx | 21 | 94 | 21 | 63 | 0 | 10 | 0 |
| duplicati/ngclient | 22 | 94 | 93 | 1 | 0 | 0 | 0 |
| momentum-mod/website | 20 | 91 | 4 | 37 | 1 | 49 | 0 |
| org-quicko/qpon | 22 | 91 | 0 | 53 | 11 | 27 | 0 |
| factoriolab/factoriolab | 22 | 89 | 87 | 2 | 0 | 0 | 0 |
| cobbler/cobbler-web | 21 | 87 | 4 | 61 | 0 | 22 | 0 |
| KI-AIM/Cinnamon | 22 | 84 | 0 | 42 | 4 | 38 | 0 |
| rtr-nettest/open-rmbt-website | 22 | 83 | 13 | 36 | 21 | 9 | 4 |
| EUDIPLO/eudiplo | 22 | 77 | 8 | 7 | 1 | 59 | 2 |
| OpenRailAssociation/netzgrafik-editor-frontend | 22 | 74 | 5 | 30 | 6 | 33 | 0 |
| centeractive/koia | 22 | 73 | 0 | 49 | 3 | 21 | 0 |
| frankframework/frankframework | 22 | 71 | 0 | 21 | 3 | 47 | 0 |
| AshwinSathian/wayfarer | 22 | 71 | 71 | 0 | 0 | 0 | 0 |
| Zefling/classement-client | 22 | 70 | 0 | 30 | 6 | 34 | 0 |
| DevExpress/ThemeBuilder | 22 | 70 | 0 | 55 | 0 | 15 | 0 |
| ffalt/mah | 22 | 67 | 0 | 51 | 12 | 4 | 0 |
| aiten/CNCLib | 22 | 67 | 0 | 35 | 0 | 29 | 3 |
| zazuko/blueprint | 22 | 67 | 6 | 60 | 0 | 1 | 0 |
| Singularity-Game/Singularity | 22 | 67 | 2 | 41 | 2 | 22 | 0 |
| liuzi6612/nav | 21 | 65 | 6 | 18 | 8 | 33 | 0 |
| numbersprotocol/capture-cam | 22 | 65 | 3 | 45 | 3 | 14 | 0 |
| supanadit/morse | 22 | 65 | 65 | 0 | 0 | 0 | 0 |
| KhronosGroup/sycl.tech-website | 18 | 65 | 62 | 2 | 0 | 1 | 0 |
| eevan7a9/real-estate-management | 20 | 64 | 0 | 39 | 8 | 17 | 0 |
| zeroxm/pokemon-roulette | 22 | 64 | 0 | 15 | 20 | 29 | 0 |
| DavidZerox8/TaskMaster | 19 | 64 | 64 | 0 | 0 | 0 | 0 |
| trungvose/angular-spotify | 17 | 63 | 54 | 9 | 0 | 0 | 0 |
| kserve/models-web-app | 22 | 63 | 2 | 43 | 2 | 16 | 0 |
| Disane87/scrape-dojo | 21 | 63 | 0 | 55 | 0 | 8 | 0 |
| altair-graphql/altair | 20 | 62 | 49 | 6 | 2 | 5 | 0 |
| Zeeraa/Protogen | 22 | 61 | 0 | 35 | 3 | 23 | 0 |
| myclubapp/app | 22 | 61 | 0 | 27 | 1 | 33 | 0 |
| mkinitcpio/car-maintenance | 18 | 60 | 0 | 37 | 3 | 20 | 0 |
| denlysenko/bookapp | 21 | 60 | 56 | 3 | 0 | 0 | 1 |
| TomasiDeveloping/PlayerManagement | 22 | 60 | 0 | 9 | 2 | 49 | 0 |
| FelipePSoares/EconoFlow | 22 | 59 | 0 | 17 | 3 | 39 | 0 |
| blrchen/azure-speed-test | 22 | 58 | 0 | 58 | 0 | 0 | 0 |
| spaceribs/plopdown | 22 | 58 | 6 | 35 | 5 | 7 | 5 |
| John-Butler3/Peeparr | 21 | 58 | 0 | 39 | 11 | 8 | 0 |
| illusionistpm/ddo-gear-planner | 22 | 58 | 30 | 8 | 7 | 13 | 0 |
| bcgov/bcparks-ar-admin | 19 | 58 | 0 | 20 | 5 | 33 | 0 |
| camueller/SmartApplianceEnabler | 22 | 57 | 14 | 6 | 6 | 31 | 0 |
| binary-coffee-dev/dcs-frontend | 21 | 54 | 0 | 42 | 1 | 8 | 3 |
| zreptil/nightscout-reporter-angular | 20 | 54 | 0 | 37 | 4 | 13 | 0 |
| webosbrew/dev-manager-desktop | 22 | 52 | 0 | 31 | 1 | 20 | 0 |
| Angularians/angularians | 22 | 52 | 0 | 51 | 0 | 0 | 1 |
| awslabs/filemoverexpress | 22 | 51 | 1 | 24 | 6 | 20 | 0 |
| paul80nd/relay-computer | 22 | 51 | 0 | 51 | 0 | 0 | 0 |
| konkit/altszama | 22 | 51 | 0 | 37 | 0 | 14 | 0 |
| pararell/eshop_mean | 22 | 50 | 42 | 7 | 0 | 1 | 0 |
| fmoorenoo/LanzaMet | 22 | 50 | 0 | 50 | 0 | 0 | 0 |
| voc0der/ytdl-material | 22 | 49 | 2 | 10 | 0 | 37 | 0 |
| yannic-md/clank-bot-dashboard | 20 | 48 | 0 | 8 | 9 | 31 | 0 |
| eosrio/simpleos | 22 | 47 | 1 | 28 | 3 | 14 | 1 |
| rain0r/ampd | 22 | 47 | 0 | 31 | 2 | 14 | 0 |
| sam-hayes-org/gooti-extension | 22 | 47 | 0 | 24 | 8 | 15 | 0 |
| AbrahamzzZ/Sistema-Supermercardo-Frontend | 22 | 47 | 0 | 23 | 0 | 24 | 0 |
| adessoSE/Seed-Test | 19 | 46 | 0 | 15 | 1 | 26 | 4 |
| piano-ml/piano-ml | 22 | 45 | 15 | 12 | 12 | 6 | 0 |
| UnstableDesign/AdaCAD | 22 | 42 | 0 | 10 | 4 | 28 | 0 |
| UnchartedBull/OctoDash | 22 | 41 | 1 | 14 | 2 | 24 | 0 |
| erupts/erupt-web | 21 | 41 | 6 | 13 | 2 | 20 | 0 |
| denis-martin/swadit | 22 | 40 | 0 | 13 | 12 | 15 | 0 |
| whyboris/Video-Hub-App | 20 | 38 | 0 | 13 | 4 | 21 | 0 |
| richard-austin/security-cam | 21 | 38 | 0 | 9 | 1 | 28 | 0 |
| ViniMacacari/dbolt | 18 | 38 | 0 | 2 | 10 | 26 | 0 |
| piying-org/website | 21 | 38 | 4 | 24 | 0 | 0 | 10 |
| PMKS-Web/PMKS | 22 | 37 | 1 | 21 | 6 | 9 | 0 |
| floogulinc/hydrus-web | 18 | 36 | 5 | 15 | 1 | 15 | 0 |
| natechbanking/ZureMap | 22 | 36 | 14 | 18 | 2 | 2 | 0 |
| snypy/snypy-frontend | 22 | 36 | 9 | 15 | 2 | 10 | 0 |
| zeuros/gitgud | 22 | 36 | 36 | 0 | 0 | 0 | 0 |
| victorpreston/digital-marketplace-platform | 18 | 36 | 0 | 13 | 4 | 15 | 4 |
| JasonWeinzierl/BHS.NET | 22 | 36 | 34 | 2 | 0 | 0 | 0 |
| kainonly/litho | 22 | 35 | 19 | 11 | 5 | 0 | 0 |
| BWIM/mobi.mapr-frontend | 22 | 35 | 3 | 19 | 2 | 11 | 0 |
| xcutiboo/Confitty | 21 | 34 | 1 | 33 | 0 | 0 | 0 |
| IPS-LMU/transcription-portal | 22 | 34 | 6 | 9 | 5 | 5 | 9 |
| anuradhawick/clipper | 22 | 34 | 0 | 26 | 3 | 0 | 5 |
| tomshaw/fontastic | 21 | 33 | 0 | 31 | 0 | 2 | 0 |
| TomoyukiAota/photo-location-map | 22 | 32 | 0 | 26 | 3 | 3 | 0 |
| legumeinfo/gcv | 22 | 32 | 0 | 15 | 7 | 10 | 0 |
| ShinyColorsDB/ShinyColorsDB-DataSite | 22 | 32 | 0 | 21 | 0 | 11 | 0 |
| ngdeconf/ng-de.org | 21 | 32 | 9 | 23 | 0 | 0 | 0 |
| scholarsportal/Dataverse-Data-Explorer | 17 | 30 | 7 | 15 | 0 | 8 | 0 |
