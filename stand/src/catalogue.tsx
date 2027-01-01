import type { ReactNode } from 'react'
import { SECTION_IDS, type SectionId } from './section-ids'
import { ButtonSection } from './sections/button'
import { InputSection } from './sections/input'
import { TextareaSection } from './sections/textarea'
import { MarkedTextSection } from './sections/marked-text'
import { FieldSection } from './sections/field'
import { InlineFieldSection } from './sections/inline-field'
import { FieldDraftSection } from './sections/field-draft'
import {
  SchemaCheckSection,
  SchemaFieldsSection,
  SchemaShapeSection,
} from './sections/schema-fields'
import { CheckboxSection } from './sections/checkbox'
import { RadioGroupSection } from './sections/radio-group'
import { SwitchSection } from './sections/switch'
import { NumberFieldSection } from './sections/number-field'
import { SliderSection } from './sections/slider'
import { RatingScaleSection } from './sections/rating-scale'
import { DurationFieldSection } from './sections/duration-field'
import { PasswordFieldSection } from './sections/password-field'
import { CalendarMathSection } from './sections/calendar-math'
import { CalendarSection } from './sections/calendar'
import { CalendarMonthsSection } from './sections/calendar-months'
import { CalendarPopoverSection } from './sections/calendar-popover'
import { DatePickerSection } from './sections/date-picker'
import { DateRangePickerSection } from './sections/date-range-picker'
import { TimeFieldSection } from './sections/time-field'
import { BigCalendarItemSection, BigCalendarSection } from './sections/big-calendar'
import { PanelSection } from './sections/panel'
import { BadgeSection } from './sections/badge'
import { ChipSection } from './sections/chip'
import { SegmentedControlSection } from './sections/segmented-control'
import { KbdSection } from './sections/kbd'
import { SpinnerSection } from './sections/spinner'
import { TruncateSection } from './sections/truncate'
import { CopyableSection } from './sections/copyable'
import { DialogSection } from './sections/dialog'
import { ConfirmDialogSection } from './sections/confirm-dialog'
import { DrawerSection } from './sections/drawer'
import { LayerSection } from './sections/layer'
import { PopoverSection } from './sections/popover'
import { PreviewCardSection } from './sections/preview-card'
import { TooltipSection } from './sections/tooltip'
import { MenuSection } from './sections/menu'
import { ContextMenuSection } from './sections/context-menu'
import { SelectSection } from './sections/select'
import { ComboboxSection } from './sections/combobox'
import { SearchFieldSection } from './sections/search-field'
import { CommandPaletteSection } from './sections/command-palette'
import { ShortcutsDialogSection } from './sections/shortcuts-dialog'
import { CommandsSection } from './sections/commands'
import { ShortcutSection } from './sections/shortcut'
import { ToastSection } from './sections/toast'
import { AlertSection } from './sections/alert'
import { BannerSection } from './sections/banner'
import { TagInputSection } from './sections/tag-input'
import { FileDropSection } from './sections/file-drop'
import { DesktopDropSection } from './sections/desktop-drop'
import { WindowDropSection } from './sections/window-drop'
import { ColorFieldSection } from './sections/color-field'
import { ActionBarSection } from './sections/action-bar'
import { SaveStateSection } from './sections/save-state'
import { TableSection, TableSortSection } from './sections/table'
import { ColumnResizeHandleSection } from './sections/column-resize-handle'
import { ReorderableListSection } from './sections/reorderable-list'
import { FilterPopoverSection } from './sections/filter-popover'
import { PaginationSection } from './sections/pagination'
import { PageSizeSection } from './sections/page-size'
import { NumberFormatSection } from './sections/number-format'
import { RelativeTimeSection } from './sections/relative-time'
import { VirtualListSection } from './sections/virtual-list'
import { TreeRowsSection, TreeViewSection } from './sections/tree-view'
import { KeyValueSection } from './sections/key-value'
import { ListRowSection } from './sections/list-row'
import { TileButtonSection } from './sections/tile-button'
import { VirtualGridSection } from './sections/virtual-grid'
import { StatTileSection } from './sections/stat-tile'
import { SparklineSection } from './sections/sparkline'
import { TrackSection, TrackSegmentsSection } from './sections/track'
import {
  ActivityHeatmapSection,
  ActivityLegendSection,
  ActivityWeeksSection,
} from './sections/activity-heatmap'
import { BarChartSection } from './sections/bar-chart'
import { LineChartSection, LineScaleSection } from './sections/line-chart'
import { ProseSection } from './sections/prose'
import { CodeBlockSection } from './sections/code-block'
import { CopyButtonSection } from './sections/copy-button'
import { DiffLinesSection, DiffViewSection } from './sections/diff-view'
import { JsonRowsSection, JsonViewerSection } from './sections/json-viewer'
import { SkeletonSection } from './sections/skeleton'
import { EmptyStateSection } from './sections/empty-state'
import { ProgressSection } from './sections/progress'
import { QueryStateSection } from './sections/query-state'
import { ErrorBoundarySection } from './sections/error-boundary'
import { AppShellSection } from './sections/app-shell'
import { NavRailSection } from './sections/nav-rail'
import { PageHeaderSection } from './sections/page-header'
import { BreadcrumbsSection } from './sections/breadcrumbs'
import { DividerSection } from './sections/divider'
import { SectionNavSection } from './sections/section-nav'
import { NotificationBellSection } from './sections/notification-bell'
import { TabsSection } from './sections/tabs'
import { CollapsibleSection } from './sections/collapsible'
import { AccordionSection } from './sections/accordion'
import { ScrollAreaSection } from './sections/scroll-area'
import { SplitterSection } from './sections/splitter'
import { FrameSection } from './sections/frame'
import { ImageSection } from './sections/image'
import { StepperSection } from './sections/stepper'
import { WizardSection } from './sections/wizard'
import { ProductMarkSection } from './sections/product-mark'
import { AboutPlateSection } from './sections/about-plate'
import { ProductSwitcherSection } from './sections/product-switcher'
import { WindowFrameSection } from './sections/window-frame'
import { SplashSection } from './sections/splash'
import {
  ChannelDialogSection,
  ReleaseNotesSection,
  UpdateChannelSection,
  UpdateDialogSection,
  UpdateStatusSection,
} from './sections/update'
import { AvatarSection } from './sections/avatar'
import { StatusDotSection } from './sections/status-dot'
import { TierSection } from './sections/tier'
import { TimelineSection } from './sections/timeline'
import { SkeletonOfSection } from './sections/skeleton-of'
import { ListDetailScreenSection } from './sections/list-detail-screen'
import { SettingsScreenSection } from './sections/settings-screen'
import { LoginScreenSection } from './sections/login-screen'
import { ReaderScreenSection } from './sections/reader-screen'
import { EmptyDashboardScreenSection } from './sections/empty-dashboard-screen'

/** One section of the stand, and one page of it. */
export interface Section {
  /** The path the section is at, and the name of its page in the documentation. */
  id: SectionId
  title: string
  /** Not a component: code with no markup, or a screen made of components. */
  kind?: 'utility' | 'block'
  render: () => ReactNode
}

/** Where a section's page is: a block's with the blocks, the rest with the
 * components. Read off the id, so the link cannot name another page. */
export function docsOf(section: Section): string {
  return `/dowel/${section.kind === 'block' ? 'blocks' : 'components'}/${section.id}/`
}

/* The sections of the stand: one per component. Each new component adds its id
 * to `section-ids.ts`, which says the order, and its entry here.
 *
 * Some of them are not components at all - `calendar-math` is pure date
 * arithmetic with no React in it, `Shortcut` is a notation and `Commands` a
 * list with hooks into it - and they are marked `utility` so the navigation
 * can say so. They were previously mixed
 * into the same list under names in two different styles, which left a reader
 * to guess why one entry was lowercase; the answer was never "for no reason",
 * but the list gave no way to tell. */
const SECTIONS: Record<SectionId, Omit<Section, 'id'>> = {
  button: { title: 'Button', render: () => <ButtonSection /> },
  input: { title: 'Input', render: () => <InputSection /> },
  textarea: { title: 'Textarea', render: () => <TextareaSection /> },
  'marked-text': { title: 'MarkedText', render: () => <MarkedTextSection /> },
  field: { title: 'Field', render: () => <FieldSection /> },
  'inline-field': { title: 'InlineField', render: () => <InlineFieldSection /> },
  'field-draft': { title: 'useFieldDraft', kind: 'utility', render: () => <FieldDraftSection /> },
  'schema-fields': { title: 'SchemaFields', render: () => <SchemaFieldsSection /> },
  'schema-shape': { title: 'schema-shape', kind: 'utility', render: () => <SchemaShapeSection /> },
  'schema-check': { title: 'schema-check', kind: 'utility', render: () => <SchemaCheckSection /> },
  checkbox: { title: 'Checkbox', render: () => <CheckboxSection /> },
  'radio-group': { title: 'RadioGroup', render: () => <RadioGroupSection /> },
  switch: { title: 'Switch', render: () => <SwitchSection /> },
  'number-field': { title: 'NumberField', render: () => <NumberFieldSection /> },
  slider: { title: 'Slider', render: () => <SliderSection /> },
  'rating-scale': { title: 'RatingScale', render: () => <RatingScaleSection /> },
  'duration-field': { title: 'DurationField', render: () => <DurationFieldSection /> },
  'password-field': { title: 'PasswordField', render: () => <PasswordFieldSection /> },
  'calendar-math': { title: 'calendar-math', kind: 'utility', render: () => <CalendarMathSection /> },
  calendar: { title: 'Calendar', render: () => <CalendarSection /> },
  'calendar-months': { title: 'CalendarMonths', render: () => <CalendarMonthsSection /> },
  'calendar-popover': { title: 'CalendarPopover', render: () => <CalendarPopoverSection /> },
  'date-picker': { title: 'DatePicker', render: () => <DatePickerSection /> },
  'date-range-picker': { title: 'DateRangePicker', render: () => <DateRangePickerSection /> },
  'time-field': { title: 'TimeField', render: () => <TimeFieldSection /> },
  'big-calendar': { title: 'BigCalendar', render: () => <BigCalendarSection /> },
  'big-calendar-item': { title: 'BigCalendarItem', render: () => <BigCalendarItemSection /> },
  panel: { title: 'Panel', render: () => <PanelSection /> },
  badge: { title: 'Badge', render: () => <BadgeSection /> },
  chip: { title: 'Chip', render: () => <ChipSection /> },
  'segmented-control': { title: 'SegmentedControl', render: () => <SegmentedControlSection /> },
  kbd: { title: 'Kbd', render: () => <KbdSection /> },
  spinner: { title: 'Spinner', render: () => <SpinnerSection /> },
  truncate: { title: 'Truncate', render: () => <TruncateSection /> },
  copyable: { title: 'Copyable', render: () => <CopyableSection /> },
  /*
   * The overlays.
   *
   * These are shown the way they are used - closed, behind a trigger - and not
   * held open. Holding one open was the first attempt and it was wrong twice
   * over: a scrim is `position: fixed`, so one open dialog dims every section of
   * the stand below it, and a popup positioned against the viewport does not
   * stay inside a container just because it was portalled into one.
   *
   * What a picture of an overlay would prove is small anyway - a box with a
   * border and a shadow. What actually matters about them is behaviour, and
   * behaviour is what the tests hold: the focus trap, the return of focus,
   * Escape, the name a screen reader reads. Clicking a trigger here shows the
   * real thing, in the real place, with the real scrim.
   */
  dialog: { title: 'Dialog', render: () => <DialogSection /> },
  'confirm-dialog': { title: 'ConfirmDialog', render: () => <ConfirmDialogSection /> },
  drawer: { title: 'Drawer', render: () => <DrawerSection /> },
  layer: { title: 'Layer', render: () => <LayerSection /> },
  popover: { title: 'Popover', render: () => <PopoverSection /> },
  'preview-card': { title: 'PreviewCard', render: () => <PreviewCardSection /> },
  tooltip: { title: 'Tooltip', render: () => <TooltipSection /> },
  /*
   * Menus and choosing.
   *
   * Shown closed, behind their triggers, for the same reason the overlays are:
   * what matters about a menu is the keyboard, and a picture cannot show that.
   * The tests hold the behaviour; these are here to be clicked.
   */
  menu: { title: 'Menu', render: () => <MenuSection /> },
  'context-menu': { title: 'ContextMenu', render: () => <ContextMenuSection /> },
  select: { title: 'Select', render: () => <SelectSection /> },
  combobox: { title: 'Combobox', render: () => <ComboboxSection /> },
  /*
   * Searching, and the shortcut that gets you there.
   *
   * The field's shortcut is a command like any other: press Ctrl+/ (Cmd+/ on a
   * Mac) from anywhere on this page that is not already a field. The palette,
   * the commands and the sheet of shortcuts have sections of their own under
   * sections/.
   */
  'search-field': { title: 'SearchField', render: () => <SearchFieldSection /> },
  'command-palette': { title: 'CommandPalette', render: () => <CommandPaletteSection /> },
  'shortcuts-dialog': { title: 'ShortcutsDialog', render: () => <ShortcutsDialogSection /> },
  commands: { title: 'Commands', kind: 'utility', render: () => <CommandsSection /> },
  shortcut: { title: 'Shortcut', kind: 'utility', render: () => <ShortcutSection /> },
  /*
   * Saying that something happened.
   *
   * Three components that products keep confusing, so the stand puts them next
   * to each other: a toast goes away, an alert is still true after a reload, and
   * a banner is true on every screen. Anything that needs an answer is a Dialog.
   */
  toast: { title: 'Toast', render: () => <ToastSection /> },
  alert: { title: 'Alert', render: () => <AlertSection /> },
  banner: { title: 'Banner', render: () => <BannerSection /> },
  'tag-input': { title: 'TagInput', render: () => <TagInputSection /> },
  'file-drop': { title: 'FileDrop', render: () => <FileDropSection /> },
  'window-drop': { title: 'window-drop', kind: 'utility', render: () => <WindowDropSection /> },
  'desktop-drop': { title: 'desktop-drop', kind: 'utility', render: () => <DesktopDropSection /> },
  'color-field': { title: 'ColorField', render: () => <ColorFieldSection /> },
  'action-bar': { title: 'ActionBar', render: () => <ActionBarSection /> },
  'save-state': { title: 'SaveState', render: () => <SaveStateSection /> },
  'table-sort': { title: 'table-sort', kind: 'utility', render: () => <TableSortSection /> },
  table: { title: 'Table', render: () => <TableSection /> },
  /* The catalogue table's three abilities: a column sized by its edge, rows
   * that drag, and a funnel in a heading. */
  'column-resize-handle': { title: 'ColumnResizeHandle', render: () => <ColumnResizeHandleSection /> },
  'reorderable-list': { title: 'ReorderableList', render: () => <ReorderableListSection /> },
  'filter-popover': { title: 'FilterPopover', render: () => <FilterPopoverSection /> },
  pagination: { title: 'Pagination', render: () => <PaginationSection /> },
  'page-size': { title: 'PageSize', render: () => <PageSizeSection /> },
  'number-format': { title: 'NumberFormat', render: () => <NumberFormatSection /> },
  'relative-time': { title: 'RelativeTime', render: () => <RelativeTimeSection /> },
  'virtual-list': { title: 'VirtualList', render: () => <VirtualListSection /> },
  'virtual-grid': { title: 'VirtualGrid', render: () => <VirtualGridSection /> },
  'tree-rows': { title: 'tree-rows', kind: 'utility', render: () => <TreeRowsSection /> },
  'tree-view': { title: 'TreeView', render: () => <TreeViewSection /> },
  'key-value': { title: 'KeyValue', render: () => <KeyValueSection /> },
  'list-row': { title: 'ListRow', render: () => <ListRowSection /> },
  'tile-button': { title: 'TileButton', render: () => <TileButtonSection /> },
  'stat-tile': { title: 'StatTile', render: () => <StatTileSection /> },
  sparkline: { title: 'Sparkline', render: () => <SparklineSection /> },
  'track-segments': { title: 'track-segments', kind: 'utility', render: () => <TrackSegmentsSection /> },
  track: { title: 'Track', render: () => <TrackSection /> },
  'activity-weeks': { title: 'activity-weeks', kind: 'utility', render: () => <ActivityWeeksSection /> },
  'activity-heatmap': { title: 'ActivityHeatmap', render: () => <ActivityHeatmapSection /> },
  'activity-legend': { title: 'ActivityLegend', render: () => <ActivityLegendSection /> },
  'bar-chart': { title: 'BarChart', render: () => <BarChartSection /> },
  'line-scale': { title: 'line-scale', kind: 'utility', render: () => <LineScaleSection /> },
  'line-chart': { title: 'LineChart', render: () => <LineChartSection /> },
  prose: { title: 'prose', kind: 'utility', render: () => <ProseSection /> },
  'code-block': { title: 'CodeBlock', render: () => <CodeBlockSection /> },
  'copy-button': { title: 'CopyButton', render: () => <CopyButtonSection /> },
  'diff-lines': { title: 'diff-lines', kind: 'utility', render: () => <DiffLinesSection /> },
  'diff-view': { title: 'DiffView', render: () => <DiffViewSection /> },
  'json-rows': { title: 'json-rows', kind: 'utility', render: () => <JsonRowsSection /> },
  'json-viewer': { title: 'JsonViewer', render: () => <JsonViewerSection /> },
  skeleton: { title: 'Skeleton', render: () => <SkeletonSection /> },
  'empty-state': { title: 'EmptyState', render: () => <EmptyStateSection /> },
  progress: { title: 'Progress', render: () => <ProgressSection /> },
  'query-state': { title: 'QueryState', render: () => <QueryStateSection /> },
  'error-boundary': { title: 'ErrorBoundary', render: () => <ErrorBoundarySection /> },
  /* The shell: what a desktop product of the line draws around its screens. */
  /*
   * The frame.
   *
   * Shown at a size, in a box with a border, rather than taking over the page:
   * the shell's whole job is to fill the height it is given, so a
   * demonstration that filled the stand would show nothing and break every
   * section under it. The box is the window; what is inside it is the real
   * component.
   */
  'app-shell': { title: 'AppShell', render: () => <AppShellSection /> },
  'nav-rail': { title: 'NavRail', render: () => <NavRailSection /> },
  'page-header': { title: 'PageHeader', render: () => <PageHeaderSection /> },
  breadcrumbs: { title: 'Breadcrumbs', render: () => <BreadcrumbsSection /> },
  divider: { title: 'Divider', render: () => <DividerSection /> },
  'section-nav': { title: 'SectionNav', render: () => <SectionNavSection /> },
  'notification-bell': { title: 'NotificationBell', render: () => <NotificationBellSection /> },
  tabs: { title: 'Tabs', render: () => <TabsSection /> },
  /* Layout: how a screen is divided, and what scrolls. */
  collapsible: { title: 'Collapsible', render: () => <CollapsibleSection /> },
  accordion: { title: 'Accordion', render: () => <AccordionSection /> },
  'scroll-area': { title: 'ScrollArea', render: () => <ScrollAreaSection /> },
  splitter: { title: 'Splitter', render: () => <SplitterSection /> },
  frame: { title: 'Frame', render: () => <FrameSection /> },
  image: { title: 'Image', render: () => <ImageSection /> },
  stepper: { title: 'Stepper', render: () => <StepperSection /> },
  wizard: { title: 'Wizard', render: () => <WizardSection /> },
  /* The line's own signs: the marks, the About plate, the way between products. */
  'product-mark': { title: 'ProductMark', render: () => <ProductMarkSection /> },
  'about-plate': { title: 'AboutPlate', render: () => <AboutPlateSection /> },
  'product-switcher': { title: 'ProductSwitcher', render: () => <ProductSwitcherSection /> },
  'window-frame': { title: 'WindowFrame', render: () => <WindowFrameSection /> },
  splash: { title: 'Splash', render: () => <SplashSection /> },
  /* A newer version of the product: what it brings, where this one stands, the
   * press that puts it in, and which line of releases it comes from. */
  'update-status': { title: 'UpdateStatus', render: () => <UpdateStatusSection /> },
  'release-notes': { title: 'ReleaseNotes', render: () => <ReleaseNotesSection /> },
  'update-dialog': { title: 'UpdateDialog', render: () => <UpdateDialogSection /> },
  'update-channel': { title: 'UpdateChannel', render: () => <UpdateChannelSection /> },
  'channel-dialog': { title: 'ChannelDialog', render: () => <ChannelDialogSection /> },
  avatar: { title: 'Avatar', render: () => <AvatarSection /> },
  'status-dot': { title: 'StatusDot', render: () => <StatusDotSection /> },
  tier: { title: 'Tier', render: () => <TierSection /> },
  timeline: { title: 'Timeline', render: () => <TimelineSection /> },
  'skeleton-of': { title: 'SkeletonOf', render: () => <SkeletonOfSection /> },
  /* Blocks: screens made of the components above, in a group of their own.
   * A block is a starting point a product changes rather than a copy it
   * keeps, and the list says which is which. */
  'list-detail-screen': {
    title: 'ListDetailScreen',
    kind: 'block',
    render: () => <ListDetailScreenSection />,
  },
  'settings-screen': { title: 'SettingsScreen', kind: 'block', render: () => <SettingsScreenSection /> },
  'login-screen': { title: 'LoginScreen', kind: 'block', render: () => <LoginScreenSection /> },
  'reader-screen': { title: 'ReaderScreen', kind: 'block', render: () => <ReaderScreenSection /> },
  'empty-dashboard-screen': {
    title: 'EmptyDashboardScreen',
    kind: 'block',
    render: () => <EmptyDashboardScreenSection />,
  },
}

export const sections: Section[] = SECTION_IDS.map((id) => ({ id, ...SECTIONS[id] }))
