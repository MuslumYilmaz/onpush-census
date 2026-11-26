# Flip checks (2026-11-20)

Scan: data/scan/2026-11-16. Each row: an in-memory edit with a known expected effect on the verdict. Fail = the parser did not see the edit's effect on a real code shape.

| Op | Attempted | Pass | Fail | Skipped |
|---|---|---|---|---|
| M1 | 15522 | 15522 | 0 | 0 |
| M1b | 4355 | 4355 | 0 | 0 |
| M2 | 5362 | 5362 | 0 | 0 |
| M3 | 389 | 366 | 23 | 104 |
| M4 | 20543 | 20543 | 0 | 0 |
| M5 | 14938 | 14938 | 0 | 2 |
| M6 | 174 | 174 | 0 | 126 |
| M8 | 194 | 194 | 0 | 106 |

## Failures (up to 40 per op)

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
