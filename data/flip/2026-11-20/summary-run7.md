# Flip checks (2026-11-20)

Scan: data/scan/2026-11-16. Each row: an in-memory edit with a known expected effect on the verdict. Fail = the parser did not see the edit's effect on a real code shape.

| Op | Attempted | Pass | Fail | Skipped |
|---|---|---|---|---|
| M1 | 15522 | 15522 | 0 | 0 |
| M1b | 4355 | 4355 | 0 | 0 |
| M2 | 5362 | 5292 | 70 | 0 |
| M3 | 389 | 366 | 23 | 104 |
| M4 | 20543 | 20543 | 0 | 0 |
| M5 | 14938 | 14938 | 0 | 2 |
| M6 | 174 | 174 | 0 | 126 |
| M8 | 194 | 194 | 0 | 106 |

## Failures (up to 40 per op)

### M2 (70)

- bitwarden/clients apps/web/src/app/billing/individual/upgrade/upgrade-payment/upgrade-payment.component.ts:98 UpgradePaymentComponent: 1/1 R1 left: hasEnoughAccountCredit$ written in after-view-hook @277
- ever-co/ever-gauzy apps/gauzy/src/app/pages/candidates/manage-candidate-interviews/interview-calendar/interview-calendar.component.ts:28 InterviewCalendarComponent: 1/1 R1 left: employees$ written in after-view-hook @102
- ever-co/ever-gauzy apps/gauzy/src/app/pages/employees/event-types/event-type.component.ts:28 EventTypeComponent: 1/9 R1 left: smartTableSettings written in after-view-hook @125
- ever-co/ever-gauzy apps/gauzy/src/app/pages/expenses/expenses.component.ts:50 ExpensesComponent: 1/11 R1 left: smartTableSettings written in after-view-hook @196
- ever-co/ever-gauzy apps/gauzy/src/app/pages/income/income.component.ts:49 IncomeComponent: 1/11 R1 left: smartTableSettings written in after-view-hook @192
- ever-co/ever-gauzy packages/plugins/integration-github-ui/src/lib/components/view/view.component.ts:55 GithubViewComponent: 1/14 R1 left: project$ written in after-view-hook @131
- ever-co/ever-gauzy packages/plugins/job-proposal-ui/src/lib/proposal/components/proposal/proposal.component.ts:51 ProposalComponent: 1/13 R1 left: smartTableSettings written in after-view-hook @181
- ever-co/ever-gauzy packages/plugins/job-proposal-ui/src/lib/proposal-template/components/proposal-template-list/proposal-template-list.component.ts:46 ProposalTemplateListComponent: 1/8 R1 left: smartTableSettings written in after-view-hook @162
- ever-co/ever-gauzy packages/ui-core/shared/src/lib/employee/employee-mutation/employee-mutation.component.ts:17 EmployeeMutationComponent: 1/3 R1 left: form written in after-view-hook @63
- altair-graphql/altair packages/altair-app/src/app/modules/altair/components/query-editor/query-editor.component.ts:50 QueryEditorComponent: 1/1 R1 left: editorExtensions written in after-view-hook @227
- webosbrew/dev-manager-desktop src/app/add-device/wizard/wizard.component.ts:28 WizardComponent: 1/2 R1 left: navTitle written in after-view-hook @61
- apache/streampipes ui/src/app/editor/components/pipeline-assembly/pipeline-assembly.component.ts:85 PipelineAssemblyComponent: 1/3 R1 left: jsplumbBridge written in after-view-hook @163
- apache/streampipes ui/src/app/pipeline-details/components/preview/pipeline-preview.component.ts:45 PipelinePreviewComponent: 1/1 R1 left: jsPlumbBridge written in after-view-hook @80
- openMF/web-app src/app/products/saving-products/product-editor/product-editor.component.ts:67 ProductEditorComponent: 2/27 R1 left: policy written in after-view-hook @206 | ready written in after-view-hook @199
- yamcs/yamcs yamcs-web/src/main/webapp/projects/webapp/src/app/admin/iam/add-members-dialog/add-members-dialog.component.ts:14 AddMembersDialogComponent: 2/3 R1 left: dataSource written in after-view-hook @58 | dataSource written in after-view-hook @61
- yamcs/yamcs yamcs-web/src/main/webapp/projects/webapp/src/app/admin/iam/add-roles-dialog/add-roles-dialog.component.ts:14 AddRolesDialogComponent: 2/3 R1 left: dataSource written in after-view-hook @58 | dataSource written in after-view-hook @61
- yamcs/yamcs yamcs-web/src/main/webapp/projects/webapp/src/app/admin/iam/user-list/user-list.component.ts:17 UserListComponent: 8/8 R1 left: activeUserCount$ written in after-view-hook @67 | activeUsers$ written in after-view-hook @64 | superUserCount$ written in after-view-hook @73
- yamcs/yamcs yamcs-web/src/main/webapp/projects/webapp/src/app/admin/iam/users-table/users-table.component.ts:14 UsersTableComponent: 2/2 R1 left: dataSource written in after-view-hook @44 | dataSource written in after-view-hook @47
- yamcs/yamcs yamcs-web/src/main/webapp/projects/webapp/src/app/appbase/home/home.component.ts:21 HomeComponent: 1/1 R1 left: filterControl written in after-view-hook @72
- yamcs/yamcs yamcs-web/src/main/webapp/projects/webapp/src/app/links/link-list/link-list.component.ts:22 LinkListComponent: 1/1 R1 left: filterControl written in after-view-hook @87
- yamcs/yamcs yamcs-web/src/main/webapp/projects/webapp/src/app/mdb/commands/command-list/command-list.component.ts:22 CommandListComponent: 1/1 R1 left: filterControl written in after-view-hook @72
- yamcs/yamcs yamcs-web/src/main/webapp/projects/webapp/src/app/mdb/containers/container-list/container-list.component.ts:22 ContainerListComponent: 1/1 R1 left: filterControl written in after-view-hook @75
- yamcs/yamcs yamcs-web/src/main/webapp/projects/webapp/src/app/mdb/parameter-types/parameter-type-list/parameter-type-list.component.ts:21 ParameterTypesComponent: 1/1 R1 left: filterControl written in after-view-hook @71
- yamcs/yamcs yamcs-web/src/main/webapp/projects/webapp/src/app/mdb/parameters/parameter-list/parameter-list.component.ts:22 ParameterListComponent: 3/3 R1 left: filterForm written in after-view-hook @112 | filterForm written in after-view-hook @116 | filterForm written in after-view-hook @120
- yamcs/yamcs yamcs-web/src/main/webapp/projects/webapp/src/app/telemetry/parameters/parameters/parameters.component.ts:66 ParametersComponent: 3/3 R1 left: filterForm written in after-view-hook @139 | filterForm written in after-view-hook @143 | filterForm written in after-view-hook @147
- awslabs/filemoverexpress src/gui/src/app/components/layout/file-browser/file-browser.component.ts:85 FileBrowserComponent: 2/3 R1 left: datasource written in after-view-hook @311 | datasource written in after-view-hook @312
- open-learning-exchange/planet src/app/courses/courses.component.ts:65 CoursesComponent: 2/16 R1 left: courses written in after-view-hook @328 | courses written in after-view-hook @329
- open-learning-exchange/planet src/app/feedback/feedback.component.ts:46 FeedbackComponent: 2/4 R1 left: feedback written in after-view-hook @180 | feedback written in after-view-hook @181
- open-learning-exchange/planet src/app/manager-dashboard/certifications/certifications.component.ts:25 CertificationsComponent: 3/5 R1 left: certifications written in after-view-hook @93 | certifications written in after-view-hook @94 | certifications written in after-view-hook @95
- open-learning-exchange/planet src/app/resources/resources.component.ts:64 ResourcesComponent: 2/11 R1 left: resources written in after-view-hook @273 | resources written in after-view-hook @274
- open-learning-exchange/planet src/app/shared/dialogs/dialogs-list.component.ts:29 DialogsListComponent: 1/1 R1 left: tableData written in after-view-hook @123
- open-learning-exchange/planet src/app/submissions/submissions.component.ts:49 SubmissionsComponent: 2/8 R1 left: submissions written in after-view-hook @207 | submissions written in after-view-hook @208
- open-learning-exchange/planet src/app/surveys/surveys.component.ts:59 SurveysComponent: 2/12 R1 left: surveys written in after-view-hook @184 | surveys written in after-view-hook @185
- open-learning-exchange/planet src/app/users/users-profile/users-profile-dialog.component.ts:9 UserProfileDialogComponent: 1/1 R1 left: editable written in after-view-hook @59
- rain0r/ampd angularclient/src/app/browse/radio-streams/radio-stream-list/radio-stream-list.component.ts:44 RadioStreamListComponent: 1/2 R1 left: dataSource written in after-view-hook @93
- EUDIPLO/eudiplo apps/client/src/app/status-list-management/status-list-list/status-list-list.component.ts:28 StatusListListComponent: 1/4 R1 left: dataSource written in after-view-hook @79
- zeroxm/pokemon-roulette src/app/main-game/generation-map/generation-map.component.ts:5 GenerationMapComponent: 1/3 R1 left: progressPath written in after-view-hook @31
- kubermatic/dashboard modules/web/src/app/node-data/basic/provider/kubevirt/component.ts:130 KubeVirtBasicNodeDataComponent: 1/8 R1 left: form written in after-view-hook @296
- doubtfire-lms/doubtfire-web src/app/common/modals/csv-result-modal/csv-result-modal.component.ts:16 CsvResultModalComponent: 1/1 R1 left: dataSource written in after-view-hook @58
- doubtfire-lms/doubtfire-web src/app/common/pdf-viewer/pdf-viewer.component.ts:17 fPdfViewerComponent: 2/4 R1 left: useNativePdfViewer written in after-view-hook @57 | zoomValue written in after-view-hook @60

### M3 (23)

- Raphiiko/OyasumiVR src-ui/app/components/player-list/player-list.component.ts:29 PlayerListComponent: no R1 for loggedIn after removing 1 cd call(s) (subscribe)
- Raphiiko/OyasumiVR src-ui/app/components/vrchat-login-modal/vrchat-login-modal.component.ts:25 VRChatLoginModalComponent: no R1 for username after removing 1 cd call(s) (subscribe)
- Raphiiko/OyasumiVR src-ui/app/views/dashboard-view/views/brightness-automations-view/tabs/new-brightness-automations-tab/brightness-automations-list/brightness-automations-list.component.ts:18 BrightnessAutomationsListComponent: no R1 for config after removing 1 cd call(s) (subscribe)
- Minds/front src/app/modules/analytics/v2/layouts/layout-summary/layout-summary.component.ts:6 AnalyticsLayoutSummaryComponent: no R1 for loading after removing 1 cd call(s) (after-await)
- Minds/front src/app/modules/videochat/videochat.component.ts:20 VideoChatComponent: no R1 for isActive after removing 2 cd call(s) (subscribe)
- eosrio/simpleos v1/src/app/dashboard/vote/vote.component.ts:25 VoteComponent: no R1 for precision after removing 1 cd call(s) (method via subscribe:call)
- erupts/erupt-web src/app/shared/component/micro-app.component.ts:14 EruptMicroAppComponent: no R1 for loading after removing 1 cd call(s) (method via promise:call)
- sipcapture/homer-ui src/app/components/preference/pages/page-advanced-settings/page-advanced-settings.component.ts:28 PageAdvancedSettingsComponent: no R1 for isLoading after removing 2 cd call(s) (method via promise:call)
- sipcapture/homer-ui src/app/components/preference/pages/page-agent-subscriptions/page-agent-subscriptions.component.ts:29 PageAgentSubscriptionsComponent: no R1 for isLoading after removing 2 cd call(s) (method via promise:call)
- sipcapture/homer-ui src/app/components/preference/pages/page-api-auth/page-api-auth.component.ts:30 PageApiAuthComponent: no R1 for isLoading after removing 2 cd call(s) (method via promise:ref)
- sipcapture/homer-ui src/app/components/preference/pages/page-hepsub/page-hepsub.component.ts:30 PageHepsubComponent: no R1 for isLoading after removing 2 cd call(s) (method via promise:call)
- sipcapture/homer-ui src/app/components/preference/pages/page-mapping/page-mapping.component.ts:30 PageMappingComponent: no R1 for isLoading after removing 2 cd call(s) (method via promise:call)
- sipcapture/homer-ui src/app/components/preference/pages/page-scripts/page-scripts.component.ts:31 PageScriptsComponent: no R1 for isLoading after removing 2 cd call(s) (method via promise:call)
- sipcapture/homer-ui src/app/components/widgets/grafana-widget/grafana-widget.component.ts:34 IframeWidgetComponent: no R1 for url after removing 2 cd call(s) (after-await)
- voc0der/ytdl-material src/app/player/player.component.ts:94 PlayerComponent: no R1 for media_ready after removing 1 cd call(s) (method via timer:call)
- hashtopolis/web-ui src/app/tasks/edit-supertasks/edit-supertasks.component.ts:41 EditSupertasksComponent: no R1 for editName after removing 1 cd call(s) (method via subscribe:call)
- OpenSlides/openslides-client client/src/app/site/pages/meetings/pages/autopilot/components/poll-collection/poll-collection.component.ts:18 PollCollectionComponent: no R1 for polls after removing 1 cd call(s) (subscribe)
- piano-ml/piano-ml frontend/src/app/desktop/components/slop-dialog/slop-dialog.component.ts:9 SlopDialogComponent: no R1 for repaired after removing 1 cd call(s) (after-await)
- piano-ml/piano-ml frontend/src/app/import/components/link/link.component.ts:9 LinkComponent: no R1 for response after removing 1 cd call(s) (subscribe)
- piano-ml/piano-ml frontend/src/app/library/components/score-info/score-info.component.ts:25 ScoreInfoComponent: no R1 for score after removing 1 cd call(s) (subscribe)
- jwilleke/yourphr frontend/src/app/pages/setup-encryption-key/setup-encryption-key.component.ts:7 SetupEncryptionKeyComponent: no R1 for statusMessage after removing 2 cd call(s) (after-await)
- luomus/laji projects/laji-ui/src/lib/sidebar/sidebar.component.ts:13 SidebarComponent: no R1 for preCheckScreenWidth after removing 1 cd call(s) (after-view-hook)
- SENERGY-Platform/web-ui src/app/modules/metadata/concepts/dialogs/concepts-edit-dialog.component.ts:40 ConceptsEditDialogComponent: no R1 for baseCharacteristicControl after removing 1 cd call(s) (subscribe)

## Skips by reason

- M3: no cd call found in the enclosing function: 83
- M8: GauzyFiltersComponent renders no plain field to write: 11
- M3: another neutralizer applies: mutation-not-rendered-inside: 8
- M6: child X does not look inside [saving] (noted by the tool): 8
- M8: UserSettingsPickerComponent renders no plain field to write: 8
- M6: child X does not look inside [refreshing] (noted by the tool): 7
- M8: ListComponent renders no plain field to write: 7
- M3: form stream: probable by policy: 5
- M6: child X does not look inside [loading] (noted by the tool): 5
- M8: EnterPaymentMethodComponent renders no plain field to write: 5
- M3: another neutralizer applies: datasource-write: 4
- M6: child X does not look inside [ngModel] (noted by the tool): 4
- M6: child X does not look inside [items] (noted by the tool): 4
- M8: LajiMapComponent renders no plain field to write: 4
- M6: child X does not look inside [types] (noted by the tool): 3
- M6: child X does not look inside [defaultColumns] (noted by the tool): 3
- M6: child X does not look inside [formControl] (noted by the tool): 3
- M6: child X does not look inside [response] (noted by the tool): 3
- M3: another neutralizer applies: write-inside-async-piped-stream: 2
- M3: another neutralizer applies: signal-written-in-same-callback: 2
- M5: field name modal is shadowed by a template reference or variable: 2
- M6: child X does not look inside [text] (noted by the tool): 2
- M6: child X does not look inside [controlName] (noted by the tool): 2
- M6: child X does not look inside [filters] (noted by the tool): 2
- M6: child X does not look inside [state] (noted by the tool): 2
- M6: child X does not look inside [dataSource] (noted by the tool): 2
- M6: child X does not look inside [viewMode] (noted by the tool): 2
- M6: child X does not look inside [modalComponent] (noted by the tool): 2
- M6: child X does not look inside [model] (noted by the tool): 2
- M6: child X does not look inside [icon] (noted by the tool): 2
- M6: child X does not look inside [isDelegatedRekey] (noted by the tool): 2
- M8: LogViewerComponent renders no plain field to write: 2
- M8: TcTabHeaderComponent renders no plain field to write: 2
- M8: OpAutocompleterComponent renders no plain field to write: 2
- M8: SheetOverlayComponent renders no plain field to write: 2
- M8: YaOption renders no plain field to write: 2
- M8: PrizeDrawReelComponent renders no plain field to write: 2
- M8: MoreInfo renders no plain field to write: 2
- M8: TabComponent renders no plain field to write: 2
- M8: PremiumBadgeComponent renders no plain field to write: 2
- M6: child X does not look inside [configurations] (noted by the tool): 1
- M6: child X does not look inside [config] (noted by the tool): 1
- M6: child X does not look inside [user] (noted by the tool): 1
- M6: child X does not look inside [observations] (noted by the tool): 1
- M6: child X does not look inside [fixedSelectedPrimary] (noted by the tool): 1
- M6: child X does not look inside [selectedUserIds] (noted by the tool): 1
- M6: child X does not look inside [editor] (noted by the tool): 1
- M6: child X does not look inside [hideSignedOutAccount] (noted by the tool): 1
- M6: child X does not look inside [labelForId] (noted by the tool): 1
- M6: child X does not look inside [cyberware] (noted by the tool): 1
- M6: child X does not look inside [showTotal] (noted by the tool): 1
- M6: child X does not look inside [store] (noted by the tool): 1
- M6: child X does not look inside [description] (noted by the tool): 1
- M6: child X does not look inside [active] (noted by the tool): 1
- M6: child X does not look inside [menuID] (noted by the tool): 1
- M6: child X does not look inside [value] (noted by the tool): 1
- M6: child X does not look inside [organizationId] (noted by the tool): 1
- M6: child X does not look inside [formModel] (noted by the tool): 1
- M6: child X does not look inside [isSaveButtonEnabled] (noted by the tool): 1
- M6: child X does not look inside [isOpen] (noted by the tool): 1
- M6: child X does not look inside [code] (noted by the tool): 1
- M6: child X does not look inside [bucketList] (noted by the tool): 1
- M6: child X does not look inside [context] (noted by the tool): 1
- M6: child X does not look inside [options] (noted by the tool): 1
- M6: child X does not look inside [allowedPeriods] (noted by the tool): 1
- M6: child X does not look inside [done] (noted by the tool): 1
- M6: child X does not look inside [inputPasswordFlow] (noted by the tool): 1
- M6: child X does not look inside [source] (noted by the tool): 1
- M6: child X does not look inside [badgeContext] (noted by the tool): 1
- M6: child X does not look inside [selectedConfiguration] (noted by the tool): 1
- M6: child X does not look inside [planetCodes] (noted by the tool): 1
- M6: child X does not look inside [documentId] (noted by the tool): 1
- M6: child X does not look inside [resources] (noted by the tool): 1
- M6: child X does not look inside [query] (noted by the tool): 1
- M6: child X does not look inside [parent] (noted by the tool): 1
- M6: child X does not look inside [campaign] (noted by the tool): 1
- M6: child X does not look inside [leaderboardPage] (noted by the tool): 1
- M6: child X does not look inside [currentFieldType] (noted by the tool): 1
- M6: child X does not look inside [videoQuotaUsed] (noted by the tool): 1
- M6: child X does not look inside [interactions] (noted by the tool): 1
- M6: child X does not look inside [size] (noted by the tool): 1
- M6: child X does not look inside [searchTextIn] (noted by the tool): 1
- M6: child X does not look inside [selection] (noted by the tool): 1
- M6: child X does not look inside [includeIds] (noted by the tool): 1
- M6: child X does not look inside [disabled] (noted by the tool): 1
- M6: child X does not look inside [excludes] (noted by the tool): 1
- M6: child X does not look inside [invitation] (noted by the tool): 1
- M6: child X does not look inside [dispatchersCallbacks] (noted by the tool): 1
- M6: child X does not look inside [dataContainers] (noted by the tool): 1
- M6: child X does not look inside [courseId] (noted by the tool): 1
- M6: child X does not look inside [partyId] (noted by the tool): 1
- M6: child X does not look inside [label] (noted by the tool): 1
- M6: child X does not look inside [isDuplicating] (noted by the tool): 1
- M6: child X does not look inside [nonSelectableUserIds] (noted by the tool): 1
- M6: child X does not look inside [whoisObject] (noted by the tool): 1
- M6: child X does not look inside [itemFormName] (noted by the tool): 1
- M6: child X does not look inside [group] (noted by the tool): 1
- M6: child X does not look inside [data] (noted by the tool): 1
- M6: child X does not look inside [item] (noted by the tool): 1
- M6: child X does not look inside [disableClose] (noted by the tool): 1
- M6: child X does not look inside [title] (noted by the tool): 1
- M6: child X does not look inside [algorithm] (noted by the tool): 1
- M6: child X does not look inside [backLink] (noted by the tool): 1
- M6: child X does not look inside [url] (noted by the tool): 1
- M6: child X does not look inside [formGroup] (noted by the tool): 1
- M6: child X does not look inside [show] (noted by the tool): 1
- M8: OlMapContainerComponent renders no plain field to write: 1
- M8: TileComponent renders no plain field to write: 1
- M8: SearchBarComponent renders no plain field to write: 1
- M8: TcTabComponent renders no plain field to write: 1
- M8: SavingProductDetailsStepComponent renders no plain field to write: 1
- M8: DisclosureComponent renders no plain field to write: 1
- M8: TopBarComponent renders no plain field to write: 1
- M8: PagePreviewComponent renders no plain field to write: 1
- M8: PrivacyComponent renders no plain field to write: 1
- M8: SubscriberInformation renders no plain field to write: 1
- M8: ProjectableListComponent renders no plain field to write: 1
- M8: RoutedTabsComponent renders no plain field to write: 1
- M8: CheckboxComponent renders no plain field to write: 1
- M8: TurnstileComponent renders no plain field to write: 1
- M8: MapViewComponent renders no plain field to write: 1
- M8: RegionGroupComponent renders no plain field to write: 1
- M8: DocumentFormComponent renders no plain field to write: 1
- M8: TasksChunksTableComponent renders no plain field to write: 1
- M8: LocalBackupSettingsComponent renders no plain field to write: 1
- M8: ItemContentComponent renders no plain field to write: 1
- M8: NgmdStep renders no plain field to write: 1
- M8: ViewerMapComponent renders no plain field to write: 1
- M8: StackNavigatorComponent renders no plain field to write: 1
- M8: DynamicTabComponent renders no plain field to write: 1
- M8: AccordionComponent renders no plain field to write: 1
- M8: TileTitleComponent renders no plain field to write: 1
- M8: DocumentEditorComponent renders no plain field to write: 1
- M8: CookieConsentComponent renders no plain field to write: 1
- M8: LoanProductChargesStepComponent renders no plain field to write: 1
- M8: ConfigOwnershipNoticeComponent renders no plain field to write: 1
- M8: ThemedProfilePageMetadataFormComponent renders no plain field to write: 1
- M8: DatatableHeaderComponent renders no plain field to write: 1
- M8: OwnerTeamSelectComponent renders no plain field to write: 1
- M8: CloudflareTurnstileComponent renders no plain field to write: 1
- M8: StatCard renders no plain field to write: 1
- M8: MenuComponent renders no plain field to write: 1
- M8: FileListComponent renders no plain field to write: 1
- M8: FaceReviewQueueComponent renders no plain field to write: 1
- M8: GalleryViewControlsComponent renders no plain field to write: 1
- M8: SelectOptionComponent renders no plain field to write: 1
- M8: SupportLinkComponent renders no plain field to write: 1
- M8: SearchResultGroupsComponent renders no plain field to write: 1
- M8: StoreStateTree renders no plain field to write: 1
- M8: ControlEvchargerModbusComponent renders no plain field to write: 1
- M8: YaSidenavItem renders no plain field to write: 1
- M8: SetOrderingMenuComponent renders no plain field to write: 1
- M8: ItemExtraTimeForDescendantsComponent renders no plain field to write: 1
- M8: MatchOperationsDemoComponent renders no plain field to write: 1
- M8: SymbolsViewComponent renders no plain field to write: 1
- M8: PolylineEditorComponent renders no plain field to write: 1
- M8: LajiFormComponent renders no plain field to write: 1
- M8: TooltipTriggerComponent renders no plain field to write: 1
- M8: SearchInputComponent renders no plain field to write: 1
