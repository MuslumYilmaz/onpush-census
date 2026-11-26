# Census 2026-11-16

Search window: pushed since 2026-05-17. Sources: topic:angular (>=10 stars; topic5 = 5-9 stars), "angular" in name/description (>=20 stars; name10 = 10-19 stars), TypeScript, no forks, not archived; eager = repos found by code search for ChangeDetectionStrategy.Eager.

| Step | Count |
|---|---|
| Candidates from source topic | 854 |
| Candidates from source name | 575 |
| Candidates from source eager | 741 |
| Candidates from source name10 | 225 |
| Candidates from source topic5 | 271 |
| Union (deduplicated) | 2029 |
| Tree fetched | 2029 (errors 0, truncated trees 0) |
| Has an Angular application project | 1705 |
| ... on Angular 17+ | 1522 |
| ... on Angular 22+ | 1106 |
| ... 17+ and eligible by size proxy (>=30 *.component.ts, or 20+ with >=30 templates) | 677 |
| ... of which detected as a library with demo apps | 186 |
| ... of which applications | 491 |
| ... applications without review keywords | 416 |

Library detection: the repo publishes Angular packages (ng-package.json or a peerDependency on @angular/core) and its application projects are demo-named, or most component files sit under library roots, or the description describes a library; or it has library projects and only demo-named apps. Residue is handled by manual review (eligible.csv).

## Angular major among repos with an application

| Major | Repos |
|---|---|
| 22 | 1106 |
| 21 | 204 |
| 20 | 86 |
| 19 | 55 |
| 18 | 37 |
| 17 | 34 |
| 16 | 21 |
| 15 | 18 |
| 14 | 21 |
| 13 | 18 |
| 12 | 18 |
| 11 | 16 |
| 10 | 9 |
| 9 | 9 |
| 8 | 8 |
| 7 | 11 |
| 6 | 6 |
| unknown | 28 |

## *.component.ts file count among 17+ apps (proxy for component count)

| Bucket | Repos |
|---|---|
| 150+ | 153 |
| 30-149 | 422 |
| 10-29 | 344 |
| 0-9 | 603 |

Note: Angular 20+ projects may name components without the `.component` suffix, so this proxy undercounts; the real `@Component` count comes from the clone-based scan.

## Top eligible applications by stars (kind=app, no review keywords)

| Repo | Stars | Major | Component files (app/lib/other) | App projects | Pushed |
|---|---|---|---|---|---|
| CopilotKit/CopilotKit | 38726 | 22 | 48 (4/0/44) | adk-angular, angular-demo, storybook-angular, showcase-angular | 2026-11-16 |
| opf/openproject | 17427 | 22 | 323 (312/0/11) | OpenProject | 2026-11-16 |
| Chocobozzz/PeerTube | 15413 | 22 | 338 (338/0/0) | PeerTube | 2026-11-10 |
| bitwarden/clients | 14240 | 21 | 987 (745/224/18) | bit-web, web, browser, desktop | 2026-11-16 |
| ghostfolio/ghostfolio | 9715 | 22 | 159 (114/45/0) | client | 2026-11-16 |
| tsparticles/tsparticles | 9098 | 22 | 30 (6/0/24) | ng-particles-demo, app, {{projectName}}, {{projectName}} | 2026-11-16 |
| BuilderIO/builder | 8890 | 18 | 121 (20/0/101) | angular-test-site, angular-test-site-e2e, angular-gen2, angular-test-site | 2026-11-16 |
| 4gray/iptvnator | 7770 | 22 | 221 (35/186/0) | remote-control-web, web | 2026-11-16 |
| altair-graphql/altair | 5436 | 20 | 62 (62/0/0) | altair | 2026-10-23 |
| swimlane/ngx-datatable | 4664 | 22 | 80 (65/15/0) | ngx-datatable | 2026-08-11 |
| marcj/deepkit | 3546 | 22 | 159 (61/35/63) | api-console-gui, api-console-gui, framework-debug-gui, orm-browser-gui | 2026-11-16 |
| ngx-formly/ngx-formly | 2968 | 22 | 90 (89/1/0) | app, ssr | 2026-11-16 |
| webosbrew/dev-manager-desktop | 2929 | 22 | 52 (52/0/0) | ui | 2026-11-14 |
| trungvose/angular-spotify | 2788 | 17 | 63 (1/62/0) | angular-spotify | 2026-10-25 |
| manfredsteyer/angular-oauth2-oidc | 1983 | 22 | 15 (14/0/1) | sample, quickstart-demo, quickstart-standalone | 2026-07-05 |
| OpenEMS/openems | 1626 | 22 | 96 (96/0/0) | app | 2026-11-15 |
| nestjs/docs.nestjs.com | 1377 | 22 | 193 (193/0/0) | docs.nestjs.com | 2026-11-16 |
| distr-sh/distr | 1251 | 22 | 179 (179/0/0) | ui | 2026-11-16 |
| dotCMS/core | 972 | 22 | 756 (68/0/688) | angular-ssr, angular | 2026-11-16 |
| luigi-project/luigi | 928 | 22 | 27 (26/1/0) | luigisample, luigisample | 2026-11-16 |
| thymikee/jest-preset-angular | 917 | 22 | 59 (52/0/7) | app1, example-app-v20, example-app-v21, example-app-v22 | 2026-11-15 |
| factoriolab/factoriolab | 884 | 22 | 0 (0/0/0) | factoriolab | 2026-11-15 |
| apache/streampipes | 763 | 22 | 441 (373/68/0) | app, app-e2e | 2026-11-16 |
| whyboris/Video-Hub-App | 738 | 20 | 38 (38/0/0) | video-hub-app | 2026-09-25 |
| huajian123/ng-antd-admin | 712 | 22 | 162 (162/0/0) | ng-antd-admin | 2026-10-19 |
| biaogebusy/web-builder | 587 | 20 | 186 (186/0/0) | xinshi | 2026-09-12 |
| Raphiiko/OyasumiVR | 507 | 22 | 153 (153/0/0) | oyasumivr, overlay-ui | 2026-11-14 |
| firebase/apphosting-adapters | 490 | 21 | 94 (72/0/22) | ai-chatbot, ai-text-editor, firebase-app-hosting-angular, dashboard | 2026-11-11 |
| mitre-attack/attack-workbench-frontend | 449 | 19 | 136 (136/0/0) | app | 2026-11-13 |
| openMF/web-app | 401 | 20 | 870 (870/0/0) | mifosx-web-app | 2026-11-16 |
| yamcs/yamcs | 335 | 22 | 426 (341/85/0) | webapp | 2026-11-15 |
| wavelens/gradient | 314 | 22 | 193 (193/0/0) | gradient-frontend | 2026-11-16 |
| eevan7a9/real-estate-management | 304 | 20 | 51 (51/0/0) | app | 2026-10-25 |
| blrchen/azure-speed-test | 246 | 22 | 41 (41/0/0) | azure-speed-test | 2026-07-27 |
| ralscha/blog | 222 | 22 | 22 (6/0/16) | app, app, app, app | 2026-11-16 |
| wszgrcy/angular-miniprogram | 208 | 22 | 57 (51/6/0) | app | 2026-10-08 |
| Alfresco/alfresco-content-app | 205 | 21 | 122 (1/0/121) | content-ce | 2026-11-16 |
| DSpace/dspace-angular | 180 | 20 | 883 (883/0/0) | dspace-angular | 2026-11-16 |
| ghiscoding/slickgrid-universal | 179 | 22 | 76 (72/0/4) | angular-slickgrid | 2026-11-15 |
| intershop/intershop-pwa | 171 | 21 | 438 (438/0/0) | intershop-pwa, organization-management, requisition-management | 2026-11-16 |

## Detected as libraries among eligible (excluded from the main sample)

| Repo | Stars | Component files (app/lib/other) | Signals | App projects |
|---|---|---|---|---|
| ionic-team/ionic-framework | 52753 | 147 (145/0/2) | publishes, desc-library | test-app, test-app, app |
| a2ui-project/a2ui | 17473 | 24 (0/0/24) | publishes, desc-library | restaurant, orchestrator, mcp_calculator, file_upload |
| ag-grid/ag-grid | 15686 | 74 (2/1/71) | publishes, apps-demo-named | angular-21 |
| NG-ZORRO/ng-zorro-antd | 9195 | 237 (237/0/0) | publishes, apps-demo-named, desc-library | ng-zorro-antd-doc |
| ever-co/ever-gauzy | 8849 | 1126 (317/809/0) | publishes, lib-dominant | agent, desktop-timer, desktop, gauzy |
| ngrx/platform | 8344 | 74 (18/0/56) | publishes, apps-demo-named | example-app |
| ng-bootstrap/ng-bootstrap | 8217 | 78 (78/0/0) | publishes, apps-demo-named | demo, e2e-app, ssr-app, test-app |
| sachinchoolur/lightGallery | 7062 | 23 (2/4/17) | publishes, apps-demo-named, lib-dominant, desc-library | lg-consumer, lightgallery-angular10-demo, angular-demo, angular-demo |
| valor-software/ngx-bootstrap | 5512 | 87 (2/50/35) | publishes, lib-dominant, desc-library | ngx-bootstrap |
| orneryd/ui-grid | 5384 | 32 (31/1/0) | publishes, desc-library | uiGrid |
| swimlane/ngx-charts | 4357 | 76 (7/69/0) | publishes, lib-dominant | ngx-charts |
| compodoc/compodoc | 4117 | 73 (2/0/71) | publishes, apps-demo-named | compodoc-playground-demo |
| taiga-family/taiga-ui | 4095 | 207 (10/0/197) | publishes, apps-demo-named, desc-library | demo |
| ng-select/ng-select | 3370 | 60 (0/3/57) | publishes, apps-demo-named, lib-dominant | demo |
| f5/unovis | 2872 | 93 (0/33/60) | publishes, apps-demo-named, lib-dominant | gallery |
| jsverse/transloco | 2285 | 56 (16/40/0) | publishes, lib-dominant, desc-library | shop, shop, shop, shop |
| Teradata/covalent | 2223 | 268 (198/70/0) | publishes, desc-library | docs-app, email-generator |
| rx-angular/rx-angular | 1965 | 1079 (1078/1/0) | publishes, apps-demo-named | demos, rebundle-demo, ssr-hydration, ssr-isr |
| ng-packagr/ng-packagr | 1857 | 44 (2/0/42) | publishes, apps-demo-named, desc-library | consumer-ng-cli |
| taiga-family/maskito | 1673 | 40 (38/0/2) | publishes, apps-demo-named, desc-library | demo |
| tomalaforge/angular-challenges | 1393 | 152 (141/11/0) | publishes, apps-demo-named | angular-challenges-website |
| damienbod/angular-auth-oidc-client | 1233 | 73 (73/0/0) | publishes, apps-demo-named, desc-library | sample-code-flow-multi-iframe, sample-code-flow-auto-login, sample-code-flow-http-config, sample-implicit-flow-google |
| zard-ui/zardui | 1209 | 351 (136/215/0) | publishes, lib-dominant, desc-library | web |
| aws-amplify/amplify-ui | 1144 | 57 (0/29/28) | publishes, lib-dominant | angular |
| po-ui/po-angular | 1016 | 619 (12/607/0) | publishes, lib-dominant | app, portal |
| swimlane/ngx-ui | 735 | 189 (105/84/0) | publishes, desc-library | ngx-ui |
| worktile/plait | 703 | 34 (16/18/0) | publishes, apps-demo-named, lib-dominant | demo |
| IgniteUI/igniteui-angular | 600 | 193 (49/144/0) | publishes, apps-demo-named, lib-dominant, desc-library | igniteui-dev-demos, igniteui-angular-elements, bundle-test, igniteui-angular-performance |
| synergycodes/ng-diagram | 588 | 180 (34/31/115) | publishes, apps-demo-named, desc-library | angular-demo, harness |
| carbon-design-system/carbon-components-angular | 571 | 171 (0/171/0) | publishes, apps-demo-named, lib-dominant, desc-library | ng20, ng21 |
| AhsanAyaz/ngx-device-detector | 560 | 2 (1/0/1) | publishes, apps-demo-named, desc-library | demo |
| Foblex/f-flow | 541 | 32 (6/26/0) | publishes, apps-demo-named, lib-dominant, desc-library | starter |
| ng-matero/extensions | 501 | 0 (0/0/0) | publishes, apps-demo-named, desc-library | docs, dev-app |
| artem-mangilev/ngx-vflow | 486 | 87 (64/23/0) | publishes, apps-demo-named, desc-library | ngx-vflow-demo |
| graycoreio/daffodil | 466 | 361 (108/248/5) | publishes, lib-dominant | demo, daffio, @daffodil/tools-sassdoc |
| vmware-clarity/ng-clarity | 435 | 163 (81/50/32) | publishes, apps-demo-named, desc-library | clr-demo, clr-website, clarity-example |
| angular-slider/ngx-slider | 412 | 56 (56/0/0) | publishes, apps-demo-named, desc-library | ngx-slider-demo-app |
| siemens/ix | 393 | 4 (4/0/0) | publishes, desc-library | angular-examples, angular-standalone-examples, angular-standalone-patterns, angular-standalone-test-app |
| hamzahamidi/ajsf | 361 | 76 (2/74/0) | publishes, apps-demo-named, lib-dominant, desc-library | demo |
| SAP/fundamental-ngx | 297 | 1890 (2/1888/0) | publishes, apps-demo-named, lib-dominant, desc-library | fundamental-ngx-example |
| Sitecore/jss | 274 | 46 (0/0/46) | publishes, apps-demo-named | <%- appName %> |
| cloudfoundry/stratos | 269 | 468 (5/445/18) | publishes, lib-dominant | stratos |
| allianz/ng-aquila | 250 | 168 (6/162/0) | publishes, apps-demo-named, lib-dominant, desc-library | opensource-documentation, ssr-playground, aquila-docs-example, aquila-example |
| richnologies/ngx-stripe | 244 | 91 (61/21/9) | publishes, apps-demo-named, desc-library | ngx-stripe-docs, playground, playground, playground |
| ngbracket/ngx-layout | 235 | 36 (36/0/0) | publishes, apps-demo-named | updated-demo, universal-demo-app |
| hakimio/ngx-ui-tour | 226 | 66 (36/30/0) | publishes, apps-demo-named | lazy-tour-demo, material-ui-demo, ngx-ui-tour-demo |
| ZenSoftware/zen | 219 | 31 (1/30/0) | apps-demo-named, lib-dominant | portal |
| signalityjs/signality | 214 | 0 (0/0/0) | publishes, apps-demo-named | demos |
| auth0/auth0-angular | 202 | 7 (7/0/0) | publishes, apps-demo-named, desc-library | playground |
| docgeni/docgeni | 201 | 60 (0/46/14) | publishes, lib-dominant, desc-library | demo, site, customSite |
| love1024/ngx-oneforall | 189 | 113 (113/0/0) | publishes, apps-demo-named, desc-library | ngx-oneforall-docs |
| cacheplane/threadplane | 184 | 196 (6/105/85) | publishes, lib-dominant | native-conversation-angular, smoke, consumer |
| mini-rx/mini-rx | 169 | 32 (32/0/0) | publishes, apps-demo-named, desc-library | mini-rx-angular-demo, signal-store-angular-demo-standalone |
| orneryd/uiGrid | 142 | 35 (34/1/0) | publishes, desc-library | uiGrid |
| rfprod/nx-ng-starter | 135 | 40 (4/36/0) | publishes, lib-dominant | client, documentation, elements |
| golemui/golemui | 134 | 73 (13/59/1) | publishes, lib-dominant | golemui-angular-template |
| acrodata/gui | 132 | 0 (0/0/0) | publishes, apps-demo-named | dev-app, docs |
| maplibre/ngx-maplibre-gl | 119 | 64 (49/15/0) | publishes, apps-demo-named | showcase |
| atinc/ngx-tethys | 111 | 790 (0/790/0) | publishes, apps-demo-named, lib-dominant, desc-library | site, demo |
| ng-forge/ng-forge | 101 | 171 (80/73/18) | publishes, apps-demo-named, desc-library | docs, bootstrap-examples, core-examples, ionic-examples |
| HSF/phoenix | 89 | 74 (10/63/1) | publishes, lib-dominant | phoenix-app |
| italia/design-angular-kit | 88 | 377 (310/67/0) | publishes, desc-library | design-angular-kit-bundle, design-angular-kit-bundle-e2e |
| siemens/element | 86 | 331 (38/293/0) | publishes, lib-dominant, desc-library | element-examples, dashboards-demo, dashboards-demo-webcomponents, dashboards-demo-mfe |
| AmadeusITGroup/AgnosUI | 85 | 45 (1/0/44) | publishes, desc-library | bootstrap, daisyui, ssr-app, demo |
| demike/ngx-three | 83 | 33 (32/1/0) | publishes, apps-demo-named, desc-library | ngx-three-demo |
| geonetwork/geonetwork-ui | 81 | 258 (73/184/1) | publishes, lib-dominant | datahub, demo, map-viewer, metadata-converter |
| SchweizerischeBundesbahnen/scion-microfrontend-platform | 74 | 43 (43/0/0) | publishes, desc-library | @scion/microfrontend-platform.e2e, @scion/microfrontend-platform.client-application-bundle-analyzer, microfrontend-platform-testing-app, microfrontend-platform-devtools |
| HouseOfAngular/angular-love | 73 | 105 (3/102/0) | publishes, lib-dominant | blog-analog, blog |
| Angular-RU/sdk | 73 | 64 (43/21/0) | publishes, apps-demo-named | cdk-demo, excel-demo, flex-layout-demo, http-demo |
| mostafazke/ng-whiteboard | 72 | 40 (17/0/23) | publishes, apps-demo-named | demo |
| HealthCatalyst/Fabric.Cashmere | 70 | 254 (50/204/0) | publishes, lib-dominant, desc-library | user-guide, project-template, project-template-e2e |
| GetStream/stream-chat-angular | 67 | 56 (9/47/0) | publishes, apps-demo-named, lib-dominant, desc-library | sample-app, customizations-example |
| ngx-vest-forms/ngx-vest-forms | 59 | 28 (25/3/0) | publishes, apps-demo-named | examples |
| blackbaud/skyux | 55 | 1018 (395/623/0) | publishes, apps-demo-named, lib-dominant, desc-library | code-examples-playground, a11y-storybook, action-bars-storybook, ag-grid-storybook |
| kserve/models-web-app | 55 | 63 (28/35/0) | publishes, lib-dominant | frontend |
| anagstef/ngx-clerk | 54 | 30 (17/13/0) | publishes, apps-demo-named | demo |
| LuccaSA/lucca-front | 52 | 289 (0/289/0) | publishes, lib-dominant | web-components |
| NGXSMK/ngxsmk-datepicker | 48 | 24 (15/9/0) | publishes, desc-library | demo-app, angular-issue-test, material-integration, ngxsmk-datepicker-element |
| shipuicom/core | 48 | 16 (16/0/0) | publishes, desc-library | design-system, size-harness |
| UXAspects/UXAspects | 47 | 304 (205/0/99) | publishes, apps-demo-named | documentation |

## Flagged applications among eligible (manual review needed)

| Repo | Stars | Flags | App projects |
|---|---|---|---|
| ng-alain/ng-alain | 4532 | seed | ng-alain |
| liuzi6612/nav | 3334 | awesome | nav |
| ng-matero/ng-matero | 1475 | template | ng-matero |
| jhipster/jhipster-sample-app | 1470 | sample | jhipster-sample-application |
| Zarestia-Dev/rclone-manager | 1231 | clone | rclone-manager |
| UnchartedBull/OctoDash | 1064 | plugin | OctoDash |
| ng-alain/delon | 682 | template, scaffold | site, delon |
| lannodev/angular-tailwind | 520 | starter | angular-tailwind |
| Azure-Samples/azure-ai-travel-agents | 483 | sample | ai-travel-agents-ui |
| darbyluv2code/fullstack-angular-and-springboot | 417 | tutorial, course, udemy | angular-ecommerce, sales-project, angular-ecommerce, my-first-angular-project |
| ncoevoet/facet | 388 | learning, library | client |
| angular/examples | 331 | example | dynamic-sdui-app, vertex-ai-firebase-angular-example, app, app |
| Tailwind-Admin/free-tailwind-admin-dashboard-template | 291 | template | TailwindAdmin |
| fetrarij/ngx-daterangepicker-material | 253 | directive | ngx-daterangepicker-material, example |
| spring-petclinic/spring-petclinic-angular | 223 | sample | spring-petclinic-angular |
| ngxpert/hot-toast | 222 | library | toast |
| realworld-angular/realworld-angular | 194 | example | realworld-angular |
| AngularBootCamp/abc | 153 | example | abc-000-preparation-and-introduction, abc-100-create-new-project, abc-101-data-binding, abc-102-template-events |
| TailAdmin/free-angular-tailwind-dashboard | 125 | template | ng-tailadmin |
| NVIDIA/elements | 119 | design-system, sdk, toolkit | angular-starter |
| trailheadapps/multiframework-recipes | 118 | example | angularRecipes |
| ABTSoftware/SciChart.JS.Examples | 117 | example, demo, library | angular-scichart-boilerplate, scichart-angular, angularDEmo, my-app |
| SQ-UI/ng-sq-ui | 95 | ui-kit, library | sq-ui |
| damiansire/angular-signals-playground | 92 | playground, learning | angular-examples |
| harryho/ng-crm | 85 | starter | ngDemo |
| orwa-mahmoud/adapttable | 72 | ui-kit | fixture |
| open-learning-exchange/planet | 70 | learning | planet-app |
| DashboardPack/architectui-angular-theme-free | 64 | template | architectui-angular-free |
| johnpapa/http-interceptors | 56 | demo | angular-app, angular-app |
| voc0der/ytdl-material | 55 | library | ytdl-material |
| IgniteUI/igniteui-angular-samples | 47 | demo, sample | my-app, app-lob, app-crm |
| syncfusion/ej2-angular-samples | 40 | demo, sample | ej2-angular-samples, demo |
| pik-gane/vodle | 37 | demo | app |
| kobi-hari-udemy/angular-signals | 27 | course | change-detection, rxjs-state, fun-with-signals, injection-context |
| adessoSE/Seed-Test | 25 | seed | cucumber-frontend |
| thm-mni-ii/feedbacksystem | 24 | learning | web-gui, sql-playground |
| Disane87/scrape-dojo | 22 | template | ui |
| itismohammadreza/powell | 21 | template | powell |
| laimis/stock-analysis | 20 | practice | web |
| jayhamilton/armature-angular | 19 | library, widget | armature |
| alvachien/achihui | 15 | learning | achihui |
| cisstech/platon | 14 | learning | home, web |
| tivanov/nestjs-angular-starter | 13 | starter | admin-ui, user-ui |
| grafloria/grafloria | 13 | demo | starter, gf-ng-proof |
| device-management-toolkit/sample-web-ui | 13 | example, sample, toolkit | samplewebui |
| ghiscoding/angular-slickgrid-demos | 12 | demo, library | test-slickgrid, test-slickgrid |
| jqwidgets/angular | 9 | demo, widget | demo, demo, demo, demo |
| 13RTK/angular-concise | 9 | course | movie-seeker, movie-seeker, movie-seeker, movie-seeker |
| bkd-mba-fbi/webapp-schulverwaltung | 9 | course, learning | webapp-schulverwaltung |
| IgniteUI/angular-grid-examples | 9 | example, practice | angular-grid-examples, erp-hgrid, finance-grid, hr-portal |
| AhsanAyaz/mastering-angular-signals-book | 8 | tutorial, awesome | chapter-01, chapter-02, chapter-03, chapter-04 |
| 0-don/spring-boot-ecommerce | 7 | boilerplate, template, example | app |
| John-Butler3/Peeparr | 6 | library | sp-web |
| uxfront-com/unframework | 6 | design-system | app |
| code2nguyen/web-components | 6 | component-library, design-system, library | orders-admin-angular |
| arnobt78/Employee-Project-Allocation-Tracking-Management-Platform--Angular-FullStack | 5 | demo, learning | employee_management_app_angular18 |
| 3lvia/designsystem | 5 | design-system | elvia-designsystem |
| subspacedboy/tartarus | 3 | example | tartarus |
| SEED-platform/seed-angular | 3 | seed | seed |
| dav-apps/PocketLib | 3 | library | PocketLib |
| pawankkumawat/angular-practicals | 2 | course, udemy | practical-angular |
| folkehelseinstituttet/Fhi.Frontend.Demo | 2 | demo | fhi-frontend-library-web-client |
| drugst-one/plugin | 1 | plugin | netex |
| UST-QuAntiL/qhana-ui | 1 | plugin | qhana-ui |
| languageconservancy/elearning-core | 1 | learning | elearning-ng, elearning-ng-e2e |
| MT-Showcases/angular-showcase | 1 | showcase | angular-showcase |
| alcfeoh/ng-training-demos | 1 | demo | ng-training-demos |
| YoussefEzzat17/angular-lab | 1 | demo | angular-lab |
| Check-It-Out-Dev/checkitout-frontend | 0 | template | checkitout-frontend |
| GabD-S/cyber-seg | 0 | practice | frontend |
| ralscha/angular-playground | 0 | example, playground, directive | clickoutside, communication, control-access, cooldown |
| Cumulocity-IoT/tutorial | 0 | tutorial, scaffold, sdk | tutorial |
| marcionavarro/angular22 | 0 | template | angular22, angular22_setup, bankloan, employee_management_22 |
| UltiWebAlt/blog | 0 | demo | blog |
| byomakase/omakase-player-components-demo | 0 | demo | omakase-player-components-demo |
