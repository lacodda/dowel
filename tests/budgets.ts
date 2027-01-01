/*
 * What each primitive is allowed to cost.
 *
 * One entry per component, and both numbers that are its own in it: what it
 * may import, and a ceiling of its own where it has outgrown the common one.
 * The rules that read them are in `budget.test.ts`. They were two tables
 * inside the rules until v1.7, and nine changes in ten to that file were one
 * component's line in each.
 */

export interface Budget {
  /** What the file may import: packages, and siblings of the registry.
   * `dowel-ui` and React are not listed - every component has both. */
  readonly imports: readonly string[]
  /** Past the common ceiling: what it measures, plus a little room. It is
   * still a ceiling, so it catches the next growth rather than opening the
   * gate. */
  readonly ceiling?: number
  /** Why splitting it would be worse than the size. Given with a ceiling. */
  readonly because?: string
}

/** Every primitive, grouped by what it is for. */
export const BUDGETS: Readonly<Record<string, Budget>> = {
  // The line's signs. The marks are the package's own (`dowel-ui/marks`);
  // the plate and the switcher draw them through ProductMark rather than
  // each placing the masters themselves, and the switcher is a Menu.
  'product-mark': { imports: [] },
  'about-plate': { imports: ['product-mark'] },
  'product-switcher': { imports: ['menu', 'product-mark'] },
  // Base UI's parts, clothed. The accordion's trigger wears the
  // collapsible's classes, so a disclosure looks the same alone or in a set.
  collapsible: { imports: ['@base-ui/react'] },
  accordion: { imports: ['@base-ui/react', 'collapsible'] },
  tabs: {
    imports: ['@base-ui/react', 'class-variance-authority'],
    ceiling: 5632,
    because:
      'the document tab that closes is what the bar shape is for: the cross drawn beside ' +
      'the tab rather than inside it, Delete and the middle click, and the unsaved dot with ' +
      'its words. A separate item for it would be a tab list with two ways of drawing a tab',
  },
  'scroll-area': {
    imports: ['@base-ui/react', 'class-variance-authority'],
    ceiling: 4352,
    because:
      'one bar, one fade and one way to be reached, for both axes; a third of the weight is the mask, whose four edges and the glass it closes (v1.6.1) are one condition written as classes, and a second file could only hold a copy of it',
  },
  // Written by hand: resizing two panes is arithmetic, not a dependency.
  splitter: {
    imports: ['class-variance-authority'],
    ceiling: 8704,
    because:
      'pointer drag, the keyboard and collapse are one gesture done three ways over the ' +
      'same clamped arithmetic, and the three parts are already separate components; ' +
      'moving the arithmetic into its own item would add four files a product must keep ' +
      'in step for a module nothing else imports',
  },
  // A screen's geometry: a pane's body is a ScrollArea held to one axis,
  // and the way back to the list on a narrow screen is a Button.
  frame: {
    imports: ['button', 'scroll-area'],
    ceiling: 5376,
    because:
      'a column, a pane and a list beside its detail are the three shapes one screen is built of, and the turn of focus belongs to the one that hides a column - split into files, the rule for where the focus goes would sit apart from the geometry that makes it necessary',
  },
  image: { imports: ['class-variance-authority'] },
  // Progress, and the form that walks it. The wizard is the stepper plus
  // its steps' content and the Button actions under them.
  stepper: {
    imports: ['class-variance-authority'],
    ceiling: 6912,
    because:
      'the state of each step is said three ways - the mark, a glyph, and a word for a ' +
      'reader - because meaning does not rest on colour, and the narrow layout keeps ' +
      'every mark while showing one label; the wizard, which was half of it, is its own item',
  },
  wizard: {
    imports: ['button', 'stepper'],
    ceiling: 8192,
    because:
      'one order of checks for Next, Enter and a click on the stepper - the browser field ' +
      'constraints, then canAdvance, then an async onNext - with focus moved to each new ' +
      'step and visited steps kept mounted so Back loses nothing; split further, a product ' +
      'would wire the order itself and get it wrong the way the stepper click once did',
  },
  alert: { imports: ['class-variance-authority'] },
  // The grid and the screen inside it. `cva` is the screen's: where it
  // scrolls and what margins it has are two independent variants, and the
  // shell's own geometry is inline style because a track size is a value,
  // not a class.
  // The screen that flows scrolls through a ScrollArea, drawn as the `<main>`:
  // the browser's bar with a reserved gutter was a strip down every screen.
  'app-shell': { imports: ['class-variance-authority', 'scroll-area'] },
  // The strip is Base UI's Toolbar - `role="toolbar"` and the arrow keys
  // that make a bar one tab stop. Writing that by hand is how an action bar
  // ends up as five tab stops between the last field and Save.
  'action-bar': { imports: ['@base-ui/react', 'class-variance-authority'] },
  badge: { imports: ['class-variance-authority'] },
  // `useRender` alone: the crumbs before the last are the product's own
  // link element, and the trail has no clothes worth a `cva`.
  breadcrumbs: { imports: ['@base-ui/react'] },
  // Its own clothes and nothing else. A banner is a strip with a slot at
  // each end - importing Alert's `cva` would tie a message about the whole
  // application to one about the field beside it, and those drift apart on
  // purpose.
  banner: { imports: ['class-variance-authority'] },
  button: { imports: ['@base-ui/react', 'class-variance-authority'] },
  // Base UI's Toggle and ToggleGroup for the switch: `aria-pressed`, one Tab
  // stop for a row and the arrows inside it - the part every hand-drawn
  // chip in the line got wrong.
  chip: {
    imports: ['@base-ui/react', 'class-variance-authority'],
    /* Grown in v0.33 by the switch: a chip that is on or off, and the row that
     * switches them together. The union that keeps a chip from being both
     * removable and a switch is most of the growth, and it is the part that
     * must not be split off - a cross inside a toggle is a button inside a
     * button, and the types are what refuse it. */
    /* Raised in v1.3 by the count's ink, which follows the chip's ground:
     * `faint` on a plain chip, `dim` on a tinted or pressed one. */
    ceiling: 5632,
    because:
      'the three things a chip is - a label, a removable value, a switch - and the ' +
      'group the switches go in. Split, a product installs a ChipToggle and a Chip ' +
      'that disagree about padding and tone, which is the five recipes kilna had',
  },
  // The radio group underneath the segments. One choice, arrows that move
  // and choose, "2 of 3" - the reason it is not a row of toggles.
  'segmented-control': { imports: ['@base-ui/react'] },
  // `useRender`, so a row can be the product's link. No variants: a fact
  // and a choice are two components, not one with a flag.
  'list-row': { imports: ['@base-ui/react'] },
  // `useRender` again, so a tile can be the product's link. Its own file
  // rather than a part of list-row: a row and a tile share nothing but the
  // way they name the chosen one.
  'tile-button': { imports: ['@base-ui/react'] },
  // A pure step and a hook. Nothing to install.
  'field-draft': {
    imports: [],
    /* Raised in v1.2 by the save that answers later. */
    ceiling: 5120,
    because:
      'the rules between a stored value and the words over it now include a save still out and one ' +
      'that failed - the four events that settle it belong to the same pure step as typing and leaving, ' +
      'because "a refetch must not take the words back" is one rule whether the reader is typing or waiting',
  },
  // A form from a schema: the reading and the check are pure, and the
  // drawing is the set's own fields - the schema brings no dependency.
  'schema-shape': {
    imports: [],
    /* A form drawn from a schema, in three files by what each answers: which
     * fields there are, what is wrong with a value, and how each is drawn.
     * Each is still past the ceiling, and each for the same reason - it is one
     * walk over the kinds a schema can describe, and the kinds are many. */
    ceiling: 10752,
    because:
      'reading a schema is one walk - references, nullability, choices and types - and ' +
      'each step needs the others: a `$ref` can land on a nullable union of answers. ' +
      'Split by keyword, every part would need the resolver and the walk would be ' +
      'stitched across files; what does stand alone, the check, already is one',
  },
  'schema-check': {
    imports: ['schema-shape'],
    ceiling: 6144,
    because:
      'one rule set per kind of value - text, number, list - and the empty value that ' +
      'comes before all of them; split by kind, the rule for empty would be written ' +
      'three times and disagree about `null`',
  },
  'schema-fields': {
    imports: [
      'checkbox',
      'date-picker',
      'field',
      'input',
      'number-field',
      'password-field',
      'radio-group',
      'schema-check',
      'schema-shape',
      'segmented-control',
      'select',
      'switch',
      'tag-input',
      'textarea',
    ],
    ceiling: 11264,
    because:
      'one switch over the controls a schema can ask for, and the two rules every case ' +
      'shares: what an emptied control writes, and when a problem is said. Split by ' +
      'control, both rules would be repeated in each file, which is the drift a form ' +
      'drawn from a schema exists to end',
  },
  // The draft rules it is built on, and nothing else - the codecs are a few
  // lines of arithmetic each.
  'inline-field': { imports: ['field-draft'] },
  // The palette is the line's own accents, which come from `dowel-ui` and
  // are therefore free; the free-entry box wears Input's field clothes so a
  // colour field and a text field are not two different controls.
  'color-field': { imports: ['input'] },
  // A Select you can type in, and it says so in its imports: the field
  // clothes from Input, the popup and row clothes from Select. Only the
  // input, the chips and the empty state are its own.
  // The layer: a popup portals into the host of the overlay it was opened
  // in, or it draws underneath it. See `layer.tsx`.
  combobox: {
    imports: ['@base-ui/react', 'class-variance-authority', 'input', 'layer', 'select'],
    ceiling: 4736,
    because:
      'The chips container is the field when it is used - a row that wraps, with the ' +
      'input on the same line as the last chip. Splitting it would leave a container ' +
      'nobody can use without reassembling it. Raised by four bytes in v0.28: the ' +
      'three sizes read `h-control-sm`/`h-control`/`h-control-lg` instead of ' +
      '`h-8`/`h-9`/`h-10`, which is longer to write and is the whole point - the ' +
      'height is now one decision the density can move, not three literals.',
  },
  // A Combobox with the input inside the popup, which is what makes the
  // popup a dialog. The rows are Combobox's - a palette is a list of
  // choices, and two lists of choices in one product should not differ -
  // and the hint at the right of the field is Kbd's, so what is bound and
  // what is shown are drawn by the same rule.
  'command-palette': {
    imports: ['@base-ui/react', 'class-variance-authority', 'combobox', 'kbd', 'layer'],
    ceiling: 5120,
    because:
      'The explicit viewport anchor, and the clothes its three parts were missing. ' +
      'A palette has no trigger to point at, so without the anchor the positioner ' +
      'never resolves and the popup renders fully transparent. The item, list and ' +
      'empty state were bare re-exports - the comment claimed "the same clothes as a ' +
      'Combobox row" and the component wore none, so the rows inherited the popup ' +
      'font and stood a third taller than every other list in the set. Then (v0.40) ' +
      'the room it hangs in on both axes, per size, which tests/ceilings.test.ts holds.',
  },
  // The dialog's anatomy rather than a copy of it, and a layer for the
  // popups inside.
  'confirm-dialog': { imports: ['@base-ui/react', 'class-variance-authority', 'dialog', 'layer'] },
  // Wears Menu's clothes rather than its own: the popup below the root is
  // literally Menu's, so two `cva` calls would only drift apart.
  'context-menu': { imports: ['@base-ui/react', 'layer', 'menu'] },
  // The write to the clipboard is CopyButton's `copyText`, so the two name a
  // failure the same way: one rule for "unavailable" and "refused", not two
  // copies that drift.
  copyable: { imports: ['copy-button'] },
  // The whole component is the wiring Base UI does: the label's `for`, the
  // `aria-describedby` for hint and error, and the invalid state. Without
  // it this would be a `<div>` with a `<label>` beside it, which is the bug
  // it exists to prevent.
  field: { imports: ['@base-ui/react'] },
  // The tick and the dash are drawn here; Base UI carries the role, the
  // keyboard and the indeterminate state a native input cannot express.
  checkbox: { imports: ['@base-ui/react'] },
  dialog: {
    imports: ['@base-ui/react', 'class-variance-authority', 'layer', 'scroll-area'],
    ceiling: 5632,
    because:
      'The popup, its three parts and the rule for where the focus lands when it ' +
      'opens - which the drawer and the confirm dialog take from here, as they take ' +
      'the parts: three copies of that rule would be three answers by the next version. ' +
      'Then (v1.4) a body that holds still, for parts that fill it and scroll themselves.',
  },
  // Its own element rather than Base UI's Separator, which renders no
  // `role` at all - the one thing a separator is for. See the component.
  divider: { imports: ['class-variance-authority'] },
  // The whole component is text a person typed being turned into minutes.
  // Input's field clothes, so a duration and a text box are the same
  // control with different content.
  'duration-field': { imports: ['input'] },
  // The sums live next door with no React in them, which is what the size
  // gate asked for; this is the grid that draws them.
  // The months are what its title opens, in place of the days.
  calendar: {
    imports: ['calendar-math', 'calendar-months'],
    ceiling: 10880,
    because:
      'A month grid is three things that cannot be used apart: the header that pages ' +
      'months, the seven-by-six grid, and the keyboard that moves a cursor through it. ' +
      'The arithmetic was already split out into `calendar-math`, and the choice of a month ' +
      'and a year (v1.6) into `calendar-months`; what grew here is the day that shows what ' +
      'it holds - a ground with the number on a chip over it, and a foot about the day ' +
      'pointed at - which is drawn inside the grid or not at all.',
  },
  'calendar-months': {
    imports: ['calendar-math'],
    ceiling: 7040,
    because:
      'The row of years and the months of one of them share the cursor: an arrow walks out ' +
      'of a year and the row follows, a year pressed redraws the months. Apart, they are ' +
      'two lists a product would have to keep in step itself, which is the thing this is for.',
  },
  // Pure functions and `Intl`, no React and no date library - which is the
  // whole reason it exists as a file of its own.
  'calendar-math': { imports: [] },
  // A field that opens a month: Input's clothes on the trigger, our own
  // Popover for the panel, and the calendar inside it. Button: the way back
  // to nothing, in the product's words.
  'calendar-popover': { imports: ['button', 'calendar', 'input', 'popover'] },
  // The two pickers are the shell around their own arithmetic. Each carried
  // the popup shape until v1.4, both over the ceiling for it, and the focus
  // defect of v0.40 had to be fixed in each.
  // `calendar` for the name of a type: what the days hold, handed through.
  'date-picker': { imports: ['calendar', 'calendar-math', 'calendar-popover'] },
  'date-range-picker': { imports: ['calendar', 'calendar-math', 'calendar-popover'] },
  // The month view: the Calendar's weeks and keys from `calendar-math`, the
  // overlay scrollbar for a day opened in place, and the line whose height
  // the fold is counted in.
  'big-calendar': {
    imports: ['big-calendar-item', 'calendar-math', 'scroll-area'],
    /* Written in v0.34 from kilna's MonthGrid and DayCell, which were two files
     * in kilna and had to be: the cell took eighteen props from the grid. */
    ceiling: 12800,
    because:
      'A month view is the grid, the keyboard that walks it, and the fold that keeps a ' +
      'day inside its share of the height - and the three share one state: the fold ' +
      'needs the grid to measure a day, the keyboard needs the fold to know which day is ' +
      'open, and the tab order of every line follows the cursor. What could stand alone ' +
      'already does: the weeks and the key map are in `calendar-math`, shared with the ' +
      'Calendar, and the line is BigCalendarItem. A day cell split off would be a ' +
      'component nobody can render outside the grid that feeds it. A week view (v1.0) is ' +
      'the same grid cut shorter, with its own word for turning; a second component for it ' +
      'would copy the fold, the cursor and the tab order, which is what kilna had to do.',
  },
  // `useRender`, so a line can be the product's link or a hover card's
  // trigger. No `cva`: its looks are two flags and a colour, not variants.
  'big-calendar-item': { imports: ['@base-ui/react'] },
  // The dialog's anatomy rather than a copy of it, and a layer for the
  // popups inside.
  drawer: {
    imports: ['@base-ui/react', 'class-variance-authority', 'dialog', 'layer'],
    ceiling: 6400,
    because:
      'a side and a size that compose - the width of a side panel, the height of a sheet - on top of the swipe-aware transforms; splitting side from size would be two props that only mean anything together. Then (v1.6) the half that is not modal: a product that needed a sheet over a live page wrote the whole drawer again to have it',
  },
  input: { imports: [] },
  // React and nothing else: two nodes and a context.
  layer: { imports: [] },
  // The notation it draws: the same parse the binding is read by.
  kbd: { imports: ['shortcut'] },
  menu: { imports: ['@base-ui/react', 'class-variance-authority', 'layer'] },
  // `useRender` for the entry, which is the product's own link, and `cva`
  // for the three shapes the same list takes.
  // The tooltip carries a collapsed entry's name beside its icon.
  'nav-rail': {
    imports: ['@base-ui/react', 'class-variance-authority', 'scroll-area', 'tooltip'],
    /* Three bytes over, and the three are the `flex` a live run found missing
     * from the tab shape. Splitting would mean three components for one list
     * of destinations - which is what the products had before this existed,
     * and they drew the current entry three different ways. The number is a
     * little above what it measures, so the next growth still has to argue
     * for itself. */
    ceiling: 6912,
    because:
      'one list of destinations in the three shapes a product actually needs it - ' +
      'a rail, a row of tabs, a phone bar. Three components would be three answers ' +
      'to "which entry is the current one", which is the drift this exists to end. ' +
      'Raised in v0.33 for the collapsed column: the same entries with their names ' +
      'moved into a tooltip, which has to be the same entry wrapped - a second ' +
      'component would be a second answer to which entry is current. Raised in v1.4 ' +
      'for NavColumn, the column a rail of several runs is assembled in: the frame a ' +
      'NavRail on its own draws and the one around several runs are one frame, and ' +
      'apart they would be two answers to how a rail scrolls',
  },
  panel: { imports: ['class-variance-authority'] },
  // The group is the control - one tab stop, arrows within it - and that is
  // Base UI's roving focus rather than anything drawn here.
  'radio-group': { imports: ['@base-ui/react', 'class-variance-authority'] },
  popover: { imports: ['@base-ui/react', 'class-variance-authority', 'layer'] },
  // The trigger is a field, so it wears Input's field clothes: a select and
  // a text input sit next to each other in every form there is.
  select: {
    imports: ['@base-ui/react', 'class-variance-authority', 'input', 'layer'],
    ceiling: 4608,
    because:
      'The tick that shows which option is already chosen, and the truncation that ' +
      'keeps a multiple value on one line. Both belong to the item and the value; ' +
      'neither is a component of its own.',
  },
  'preview-card': { imports: ['@base-ui/react', 'class-variance-authority', 'layer'] },
  // Base UI parses what is typed and runs the keyboard; Input's clothes so
  // a number and a text field sit next to each other without looking like
  // two different controls.
  'number-field': { imports: ['@base-ui/react', 'input'] },
  // The reveal is ours; the field it wraps wears Input's clothes.
  'password-field': { imports: ['input'] },
  // Reads what a person types as a time. No calendar and no library - the
  // parsing is here and `Intl` says how it reads back.
  'time-field': { imports: ['input'] },
  // The track and the thumbs are drawn here; Base UI carries the pointer
  // maths, the keyboard, and one hidden range input per value.
  slider: { imports: ['@base-ui/react'] },
  // An Input that knows it is a search box: Input's field clothes, Kbd for
  // the shortcut it shows, and its shortcut declared as a command - so the
  // hint is the key it answers to now, and the sheet lists it.
  'search-field': { imports: ['commands', 'input', 'kbd'] },
  // No clothes at all: the notation and the reading of a keystroke, pure
  // functions, so it drags in nothing.
  shortcut: {
    imports: [],
    ceiling: 8704,
    because:
      'the notation and the reading of a keystroke into it: the parse, the one spelling, and the ' +
      'layouts - a letter by place when the layout does not type Latin, the number row under a ' +
      'command, punctuation a Cyrillic layout puts a letter on. The parse and the reading share the ' +
      'tables of named keys; apart, they would disagree about what a key is called. Raised in ' +
      'v0.38.1 when the names of the keys moved here from Kbd: a product without Tailwind prints ' +
      'keys as text, and the names belong with the notation they name rather than with one way of ' +
      'drawing them',
  },
  // The list and the hooks into it, on the notation. No markup, no
  // dependency: one listener, a store and the arithmetic of sequences.
  commands: {
    imports: ['shortcut'],
    ceiling: 14592,
    because:
      'one list read three ways - the store and its hooks, the keyboard that answers it (sequences, ' +
      'where a key is answered, the innermost scope first) and the conflicts that keep the three ' +
      'agreeing. The list without the keyboard is a list nothing answers, and the keyboard without ' +
      'the list is the second copy of every key this exists to end (ADR 0008). Raised in v0.38.1 ' +
      'for the keyboard heard in both phases (`capture`, so a command keeps a key an editor binds) ' +
      'and `offered`: both decide how the one list is answered, so neither can live outside it',
  },
  // The sheet: the dialog's anatomy, the close button, the keys drawn by
  // Kbd, and the list it reads instead of rows of its own.
  'shortcuts-dialog': { imports: ['button', 'commands', 'dialog', 'kbd'] },
  spinner: { imports: ['class-variance-authority'] },
  // Nothing of its own: a native file input, a drag counter, and the
  // filters. Everything hard about uploading is the product's transport,
  // which this deliberately does not own. The window's drops are heard
  // through the hook that hears them for everything else on the screen.
  'file-drop': {
    imports: ['desktop-drop'],
    /* Raised in v1.2 by the desktop path: a Tauri window takes a drop before
     * the page, so the zone also hears the window's drag by position. */
    ceiling: 5504,
    because:
      "two ways a drop arrives - the page's own events and the window's, by position - " +
      'under one set of filters and one lit state. Split, the accept list would be read ' +
      'in two files, and a zone on the desktop would light by one rule and take by another. ' +
      'And a name made of the label and the words on the zone, for whoever steers by voice',
  },
  // React and nothing else: what it listens to is handed to it.
  'desktop-drop': { imports: [] },
  // Draws the ring from Spinner's variants rather than using Spinner, which
  // carries its own live region - so the cost is the import, not a second
  // announcement for one save.
  // The button that tries a failed save again, since v1.2.
  'save-state': { imports: ['spinner', 'button'] },
  // Chip for the tags and Input's field clothes for the box around them.
  // The behaviour - commit, dedupe, Backspace - is its own, because "create
  // a value that does not exist yet" is a decision about the product's data
  // rather than about the widget.
  'tag-input': { imports: ['class-variance-authority', 'chip', 'input'] },
  // No clothes at all: a row of marks, its keyboard, and the state that is
  // the point - not judged yet.
  'rating-scale': { imports: [] },
  // The role is the point: `switch` rather than `checkbox`, which is what
  // tells a reader the change takes effect now.
  switch: { imports: ['@base-ui/react'] },
  // Shares Input's field clothes, so a field and a multi-line field cannot
  // come out looking like two different controls.
  textarea: { imports: ['input'] },
  // Base UI drives the queue, the live region, the timers and the swipe.
  // What is here is the clothes and the tone vocabulary, so the manager a
  // product already has is the one it keeps.
  toast: { imports: ['@base-ui/react', 'class-variance-authority', 'scroll-area'] },
  tooltip: { imports: ['@base-ui/react', 'class-variance-authority', 'layer'] },
  truncate: { imports: [] },
  // The sums a column is ordered by, with no React in them - the same split
  // `calendar-math` is. Nothing at all: `Intl.Collator` is the platform's.
  'table-sort': { imports: [] },
  // The clothes, and the arithmetic next door. No table library: TanStack
  // Table would be the first dependency a product has to install beyond
  // Base UI, and what it offers is a model of columns and pages that the
  // line's one real table did not need - the rule it did need, absence
  // sorting last, the model does not have.
  table: {
    imports: ['class-variance-authority', 'scroll-area', 'table-sort'],
    /* Raised in v1.3 by seven bytes: a selected row says so under forced
     * colours. */
    ceiling: 5632,
    because:
      'Ten parts of one table - the scroll container, the table, the head, the body, ' +
      'the row, the plain heading, the sorting heading, the sort button on its own (for a ' +
      'heading that holds a funnel or a resize grip beside it), the cell and the empty state - ' +
      'and none of them can be used without the others: a cell outside a row renders ' +
      'nothing. The split the gate was asking for was already made, in the other ' +
      'direction: the arithmetic is `table-sort`, with no React in it, which is what a ' +
      'product sorting on the server imports instead of any of this. Raised in v1.4 ' +
      'for the scroll container drawn as a ScrollArea, with its name and its ref.',
  },
  // Button, and nothing else: the row of pages and the two arrows.
  pagination: { imports: ['button'] },
  // `cva` for the container's four measures. The header itself is a row.
  'page-header': { imports: ['class-variance-authority'] },
  // A Select, which is the control most likely to reintroduce a native
  // `<select>` - three numbers in a box looks like the case where it would
  // not matter.
  'page-size': { imports: ['select'] },
  // `Intl` and a class. The formatting a product would otherwise reach for a
  // library to do is in the platform.
  'number-format': { imports: [] },
  // The same: `Intl.RelativeTimeFormat` writes the phrase, which is the
  // whole reason there is no date library here.
  'relative-time': { imports: [] },
  // The window arithmetic and the box that scrolls. No virtualisation
  // library: `react-window` and its kin solve variable heights, horizontal
  // windows and grids, and a design system's long lists are all a column of
  // rows of one height. The box that scrolls is a ScrollArea.
  'virtual-list': { imports: ['scroll-area'] },
  // The window's arithmetic and the walk's scroll are VirtualList's; the
  // grid adds the cursor and the heading, and no dependency.
  'virtual-grid': {
    imports: ['scroll-area', 'virtual-list'],
    ceiling: 6912,
    because:
      'A window of rows, the cursor that is the selection, and the heading that stands ' +
      'over them share one state: a move scrolls its row into the window before the ' +
      'grid names it, and the window leaves room for the heading. What could stand ' +
      'alone already does - the window and the scroll are `virtual-list`, shared with ' +
      'TreeView - and the cells are two parts of a line each.',
  },
  // Which rows a tree shows, with no React in them - the same split
  // `table-sort` is. A product windowing a large tree imports this alone.
  'tree-rows': { imports: [] },
  // The clothes and the keyboard; the sums are next door, and the window's
  // arithmetic is VirtualList's.
  'tree-view': {
    imports: ['scroll-area', 'tree-rows', 'virtual-list'],
    ceiling: 6912,
    because:
      'The keyboard and the rows it moves through, which cannot be separated: the ' +
      'handler works on the flattened list the same function renders, and a tree ' +
      'whose arrows live elsewhere is a tree that can disagree with what is drawn. ' +
      'The split the gate asked for was made in the other direction - `tree-rows` ' +
      'holds the sums with no React in them, and took 650 bytes with it. The window ' +
      '(v1.0) is the same rows cut to the view, and it belongs with the cursor: a ' +
      'move has to scroll its row into the document before the reader is told of it.',
  },
  // A `<dl>` and two layouts, and the layouts need different markup - which
  // is the whole reason the pair is a component rather than two divs.
  'key-value': { imports: ['class-variance-authority'] },
  // A `<dl>` again, and the tones a figure reads in. The variants are worth
  // the dependency here for the reason the donor proves: its tone classes
  // were joined by hand, without a space, and neither one applied.
  'stat-tile': { imports: ['class-variance-authority'] },
  // A path and a dot. The variants carry the two sizes, and each states its
  // geometry and its classes together - the donor kept them apart and every
  // call site had to repeat itself.
  sparkline: { imports: ['class-variance-authority'] },
  // Percentages and a floor, with no React in them - the same split as
  // `table-sort` and `tree-rows`. A product labelling its own segments wants
  // the numbers without importing a component to get them.
  'track-segments': { imports: [] },
  // The bar, its tones, and the sums next door.
  track: { imports: ['class-variance-authority', 'track-segments'] },
  // Weeks, four kinds of cell and the five steps - no React, so a product
  // drawing this in a terminal takes the arithmetic alone.
  'activity-weeks': { imports: [] },
  // The grid: the cell variants and the weeks beside it.
  'activity-heatmap': { imports: ['class-variance-authority', 'activity-weeks'] },
  // The legend reads the grid's own cell variants, so the swatches cannot
  // drift from the squares they explain.
  'activity-legend': { imports: ['activity-heatmap', 'activity-weeks'] },
  // Columns and the rule they are read against. The arithmetic is two
  // divisions, so there is nothing next door to split out.
  'bar-chart': { imports: ['class-variance-authority'] },
  // Bounds, runs and round-number ticks - no React, so a product labelling
  // its own points takes the numbers alone.
  'line-scale': { imports: [] },
  // The plot, its ticks and the line across it.
  'line-chart': { imports: ['class-variance-authority', 'line-scale'] },
  // The corner affordance of a block, and nothing else: a clipboard call, a
  // timer and two inlined icons. It came out of CodeBlock when the size gate
  // asked whether that was two things - it was, and DiffView wanted the same
  // button in the same version, which is the second consumer the line's rule
  // asks for before anything is made shared.
  'copy-button': { imports: [] },
  // The frame around code, with the copy button in its header. No
  // highlighter, deliberately and at length in the file: a registry
  // component is copied into a product, so what it imports becomes that
  // product's dependency for good - and Shiki is a megabyte of grammars
  // resolved asynchronously. Colour arrives as tokens the product produces.
  'code-block': {
    imports: ['class-variance-authority', 'copy-button', 'scroll-area'],
    ceiling: 4480,
    because:
      'Four per cent over, for the two placements of one button. The copy button ' +
      'itself is already out - `copy-button` came from exactly this gate, and took ' +
      '1.9 kB - and the highlighter was never in. What is left is the frame, the ' +
      'gutter, the marked line, and the branch a live run demanded: a header only ' +
      'when there is a caption, because the first version gave a caption-less block ' +
      'a 34px strip holding one invisible button. Splitting that branch out would ' +
      'be a component whose entire content is where to put something else.',
  },
  // Plain LCS and the pairing of its result into rows, with no React in it -
  // so a product that only wants to know how much moved takes the numbers.
  'diff-lines': { imports: [] },
  // The two columns and the one scroller that keeps them in step, plus the
  // copy button in each header.
  'diff-view': {
    imports: ['class-variance-authority', 'copy-button', 'diff-lines', 'scroll-area'],
    ceiling: 5248,
    because:
      'Two columns that have to stay in step, which is one problem drawn in two ' +
      'places: the pairing lives in `diff-lines` (no React, and a product that only ' +
      'wants the counts imports that alone), and what is left here is the single ' +
      'scroller holding both tracks, the per-side cell, and the marker glyph that ' +
      'lets the comparison read without colour. Splitting it would give a column ' +
      'component that must not be used on its own - two of them scroll apart, which ' +
      'is the defect this component was written to fix. Raised in v1.1 by the copy ' +
      "failure it hands on - CopyButton's own type, so the two cannot disagree - and " +
      'the named group its strip of labels is, so an outer `group` does not show its buttons.',
  },
  // Flattening a value into rows, the paths that name them, and the bounded
  // walk behind "expand all". No React, like its sibling `tree-rows`.
  'json-rows': { imports: [] },
  // The tree and the keyboard that moves through it - which cannot be
  // separated, for the reason `tree-view` states: the handler works on the
  // flattened list the same function renders. The split the size gate would
  // ask for is already made, in the other direction, as `json-rows`.
  'json-viewer': {
    imports: ['json-rows', 'scroll-area'],
    ceiling: 4864,
    because:
      'The same shape as `tree-view`, and raised for the same reason: the keyboard ' +
      'works on the flattened list the render walks, so a viewer whose arrows live ' +
      'elsewhere is one that can disagree with what is drawn. The split the gate asks ' +
      'for was made in the other direction - `json-rows` holds the flattening, the ' +
      'paths and the bounded expand-all with no React in them. What is left is the ' +
      'rows, the ARIA tree, and the leaf drawn as the type it actually is.',
  },
  // Boxes that pulse. Nothing at all: the useful part is the shapes, and a
  // shape is a few divs with the right widths.
  skeleton: { imports: [] },
  // Its own clothes and its own marks, inlined so they cost no request and
  // can take the theme's colour.
  'empty-state': { imports: ['class-variance-authority'] },
  // Base UI carries the role, the announcement and the clamping; what is
  // here is the clothes and the rule about which of the two states is drawn.
  progress: { imports: ['@base-ui/react', 'class-variance-authority'] },
  // The ladder, drawn with the two screens it steps through: a placeholder
  // while pending, and an empty state when it failed. Writing either again
  // here would be a second version of the same screen.
  // Button for the retry on the default error screen: a failure with no
  // way to try again is a dead end.
  'query-state': { imports: ['button', 'empty-state', 'skeleton'] },
  // The crash screen is an EmptyState in its error variant, with Button's
  // retry - the alternative was a hand-drawn button, which is exactly the
  // drift the set exists to prevent.
  'error-boundary': { imports: ['button', 'empty-state', 'scroll-area'] },
  // Two layers of the same text, and nothing else: the mirror is divs and
  // `<mark>`s, the field is a native textarea, and the metrics are the
  // caller's. No editor library - what CodeMirror would add is a document
  // model this does not need, since the product already holds the text.
  'marked-text': { imports: [] },
  // The rows are Base UI's `useRender`, the way Button takes a `render`: the
  // whole point is that a row is the product's own router link wearing the
  // column's clothes, and that is what `useRender` is for.
  'section-nav': { imports: ['@base-ui/react'] },
  // The frame is Popover's and the buttons are Button's, so the panel
  // opens, positions and closes the way every other panel in the set does.
  'notification-bell': { imports: ['button', 'popover', 'scroll-area'] },
  // The Tauri window API, and it is the first dependency here that is not a
  // UI library: the component is the line's desktop chrome, and the window
  // it drives is Tauri's. A product without Tauri has no use for it and
  // does not install it; one with Tauri already has this package.
  'window-frame': {
    imports: ['@tauri-apps/api'],
    ceiling: 7168,
    because:
      'The assembled title bar and the four parts it is made of: the buttons, the title-bar gestures and the ' +
      'resize strips all read the same `useMaximized` and go through the same guard ' +
      'for a window that is not there. Split, a product installs three files that have ' +
      'to agree on when the window is maximised - and the strip along the top edge that ' +
      'must vanish then is in one of them while the button that says so is in another. ' +
      'The buttons were already folded into one map; what is left is the eight-entry ' +
      'geometry table, which is the only honest way to write eight positions. `TitleBar` ' +
      'is the parts put together once, so no product lays the handle out wrong. Raised in ' +
      "v0.33 for the centre slot: a second layout of the same bar rather than a second bar, " +
      "because a search held at the window's centre needs two sides that each keep a handle.",
  },
  // The window's drops, which are Tauri's. The second item to import it, and
  // for the same reason: the one file a desktop product adds beside them,
  // so a product in a browser installs neither the package nor this.
  'window-drop': { imports: ['@tauri-apps/api', 'desktop-drop'] },
  // Its own markup and a `<style>` of eight words for the sweep. No
  // dependency, because it runs before most of the application has loaded.
  splash: { imports: [] },
  // A list and the order of versions, which is SemVer's and thirty lines.
  'release-notes': { imports: [] },
  // The ring is Spinner's, drawn without its live region: the line it
  // stands in is one already.
  'update-status': { imports: ['spinner'] },
  'update-dialog': {
    imports: ['button', 'dialog', 'progress', 'release-notes', 'scroll-area'],
    ceiling: 4608,
    because:
      'one window from the offer to the restart: the notes, what will be stopped, how far along it is and why it did not work. Two windows would be the thing this exists to avoid - an offer that closes on a press and leaves nobody to say what is being done',
  },
  'update-channel': { imports: ['radio-group'] },
  'channel-dialog': { imports: ['button', 'dialog'] },
  // A span with pointer events and the hook that keeps widths. No library:
  // the arithmetic is one addition, and HTML5 drag-and-drop never reaches
  // the page in a desktop shell that takes file drops for itself.
  'column-resize-handle': {
    imports: [],
    ceiling: 5120,
    because:
      'the handle and the hook that keeps widths travel together: a handle without the arithmetic of hand-set against measured widths is a span that draws a line',
  },
  // The same reasoning, and the grip is an inlined icon: a hook, a grip
  // and a line, for rows that belong to something else.
  'reorderable-list': {
    imports: [],
    ceiling: 5632,
    because:
      'pointer drag, the keyboard path and the drop line are one gesture split three ways; two of them would be a list that reorders by mouse only',
  },
  // The panel is Popover's and Clear is Button's, so a funnel's panel
  // opens and positions the way every other panel in the set does.
  'filter-popover': { imports: ['button', 'popover'] },
  // A tile, its letters and the rule that cuts them. Nothing else: the
  // initials are one function, and deriving a colour from the name - which
  // is what an avatar library brings - is the thing this deliberately does
  // not do.
  // The tooltip each tile of a group says its name in, since v1.2.
  avatar: {
    imports: ['class-variance-authority', 'tooltip'],
    /* Raised in v1.2 by the group that draws things as well as people. */
    ceiling: 5376,
    because:
      'the group now draws things - an icon, a tone of the palette, a name in a tooltip - and cuts a ' +
      'notch where tiles overlap instead of a ring in one ground colour. The notch is arithmetic on the ' +
      'tile sizes declared beside it; in another file the two would drift and the cut would miss its tile',
  },
  // A circle and a word. The variants carry the status vocabulary, which is
  // exactly what `cva` is for and is the whole component.
  'status-dot': { imports: ['class-variance-authority'] },
  // Three pieces of one subject with a shared `Tier`, and their variants.
  // No charting library: the bands are percentages of a bar.
  tier: {
    imports: ['class-variance-authority'],
    ceiling: 8704,
    because:
      'the badge, the ruler and the axis are three readings of one score and share the `Tier` it is read against; split apart, the band arithmetic would be written twice and the two copies would disagree about where a boundary falls - which is the defect the ruler was written to correct in the first place. Raised in v0.33 by the preview of the mark under the pointer and the threshold said to a reader - both belong to the axis, where the mark is weighed',
  },
  // Markers, a rail and a list. The variants are the status vocabulary
  // again; the rail is a one-pixel span.
  timeline: { imports: ['class-variance-authority'] },
  // A `ResizeObserver` and two numbers. Nothing to install: the measurement
  // is `getBoundingClientRect`, and a library that virtualised or animated
  // it would be solving a different problem.
  'skeleton-of': { imports: [] },
}
