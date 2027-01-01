# Changelog

All notable changes to this project are documented in this file.

## [1.7.0] - 2027-01-01

### Bug Fixes
- Ask for the Base UI a copy was written against
- Answer --help with the usage and a zero

### CI
- Try the commit in the projects lyrn makes
- Put a release out in one pass

### Documentation
- Rewrap a comment

### Features
- Bring untouched copies level with dowel update
- Describe a snippet by the registry when its source does not
- Read a token as a colour for a canvas
- Name the copies a release changed, and the commands

### Refactoring
- Keep one list of its sections
- Read a frozen minor from its tag

### Testing
- Keep a component's budget in one entry
- Hold every spelling of the site's address together
- Run the gate in contexts rather than in a process a file
- Take the overflow mark away before the sheet is a screen
- Set the floors of what this version added

## [1.6.1] - 2026-12-30

### Bug Fixes
- Mask only what overflows and close the glass under it

### Build
- Regenerate the registry and llms for 1.6.1

### Testing
- Raise the mutation floors to v1.6.0

### Where to look

Take `scroll-area` again if you use `fade`. The mask now stands only while the
content overflows, and never in print. A `glass` panel inside is blurred while
everything fits and opaque while something does not; until now the content
behind it showed through sharp.

## [1.6.0] - 2026-12-30

### Bug Fixes
- Carry every rule Base UI writes for itself
- Fill a mark with the system's ink under forced colours
- Keep a filled button a box under forced colours
- Send the old value typed back while a save is out
- Say a failure in the region that was there before it
- Tell the current page apart under forced colours
- Name the zone by the words on it as well
- Keep what a month holds out of its button's own text
- Leave no English name on the step buttons
- Tell the chosen day over a ground of the accent
- Name a month in the order it is seen

### Build
- Write a minor's snapshot anew until it is tagged
- Regenerate the registry, its v1.6 snapshot and history

### CI
- Try the npm publish again when the public log answers 5xx

### Documentation
- Save a setting through the draft and the save line

### Features
- Write the page's half of the splash when it is built
- RadioCard, a choice with a line under it
- The update screen - status, notes, dialog, channel
- A sheet over a page that goes on
- A drop from the desktop on any part of the screen
- One surface for what floats over content
- Months and years behind the title, and what a day holds
- Rows for icon buttons and for fields that grow

### Refactoring
- Name the drawer's shapes where the gates read them
- Tell the panel's shapes apart by yes and no

### Testing
- Run axe over what is portalled, and unit-test the splash builder
- Record the update screen and the floors under it
- Record the glass, the live drawer and the drop on a list
- Weigh the months with their count hidden
- Hold what is typed to the size of the chips
- Record the months, the days that hold something and the rows
- Hold the ends of a year and which way a chevron points

### For a desktop product

The first second of a window and the way to its next version, drawn once for
every product rather than by hand in each. Nothing breaks.

| Item | What is new |
| --- | --- |
| `splashPage()` from `dowel-ui/vite` | Writes the page's half of the splash when the product is built: its palette, its mark and the words `Splash` is given. The two halves are compared pixel by pixel in both themes |
| `UpdateStatus`, `UpdateDialog`, `ReleaseNotes` | What is installed, what is out and what is new in every version in between (`missedReleases`), and one window from the offer to the restart |
| `UpdateChannel`, `ChannelDialog` | Stable or alpha, and the question before moving either way |
| `RadioCard` | A choice with a line under it, for the few that need explaining |
| `useDesktopDrop` | A file let go on a card, a row or a page rather than on a zone. `FileDrop` is built on it, and `desktop.pick` opens the product's own dialog |

### For every product

| Item | What is new |
| --- | --- |
| `Drawer` | `modal={false}` is a sheet over a page that goes on, `headroom` the part of the window it leaves alone, `DrawerGrip` the bar it is known by |
| `glass`, `Panel variant="glass"` | One surface for what floats over content that is not the theme's. Its cover is worked out over black and over white for every product; one that knows what lies under it sets `--glass-cover` |
| `Calendar` and the pickers | The title opens the months of any year. `renderDay`, `dayName` and `renderFoot` show what a day holds, and say it |
| `CalendarMonths` | The same months by themselves, where a month is the answer |
| `--row-icon`, `py-control` | Density reaches icon buttons and fields that grow |

### What looks different

Three things move without a line changed in a product that takes the new copies.
`TagInput` and the chips of `Combobox` stand 36px, level with the field beside
them; they stood 38. An icon button follows `data-density`. A stuck `ActionBar`
is a shade nearer to the surface it floats over.

## [1.5.0] - 2026-12-11

### Bug Fixes
- Dim a bare disabled checkbox, switch and radio
- Stand Timeline's rail after the text with side="end"
- Keep the tags of a disabled TagInput from the keyboard
- Draw the letters two marks of MarkedText share once
- Read nothing from a keydown with no key
- Let a mouse select a drawer's text instead of swiping it shut
- Show a chosen row and a drop zone in forced colours

### Build
- Regenerate the registry, v1.5 snapshot, props, llms and history

### CI
- Wait up to ten minutes for npm to serve a release

### Features
- Show today, a drop day and a pressed button in forced colours
- Font families in Rust, and XXL for the step 2xl

### Refactoring
- Drop the guards nothing can reach, and test the rest

### Testing
- Hold select, textarea, badge and about-plate to their words
- Hold the select under its trigger, and Shift with Space
- Record the bare disabled controls, the switch and the far rail
- Raise the mutation floors, sixteen files of them to the top

### Measured

The mutants that survived the weekly run were read one by one, and behind five
of the files stood a defect rather than a missing test. The rest was asked for
by the products. Nothing breaks: each is a fix a copied file takes as it is.

| Item | What changed | Found by |
| --- | --- | --- |
| `Checkbox`, `Switch`, `Radio` | Without words, a disabled one looked enabled: the look hung on `:disabled`, and the control is a `<span>` | the mutation run |
| `Radio` | Takes `aria-label`, for a radio with no words of its own | a test written for the line above |
| `Timeline` | `side="end"` moves the rail; it only aligned the list | the mutation run |
| `TagInput` | Disabled, its tags have no crosses; Tab used to reach them and Enter removed the tag | the mutation run |
| `MarkedText` | Letters under two overlapping marks are drawn once, so the words after them stay under the caret | the mutation run |
| `strokeOf`, `keysOf` | A `keydown` with no key, which a browser sends when it fills a form in, no longer throws | the mutation run |
| `DrawerPopup` | A mouse selects text in it. Only a finger swipes it shut, so a `data-base-ui-swipe-ignore` put on for the mouse can go | kilna |
| `BigCalendar`, `BigCalendarItem`, `Button` | Today, the day something is dropped on, a booking and a pressed button are seen in a Windows contrast theme | kilna |
| `TreeView`, `FileDrop`, two blocks | The chosen row, the zone under a file, the current step and the marked paragraph, the same | the walk, taught by kilna's case |
| `rust/<product>.rs` | `font_family::SANS` and `MONO`; `XXL` and `XXS` for the steps `2xl` and `2xs`, with `XXXL` and `XXXS` deprecated until 2.0 | nitid |

Mutation floors, raised to CI's run on the new code: about-plate 42.8,
radio-group 45.4, copy-button 47.6, badge 50, marked-text 54.7, rating-scale
57.8, timeline 58.3, select 64.2, slider 69.2, field 69.3, tag-input 71.8,
search-field 75.3, shortcut 79.6, textarea 82, layer 84.2 and checkbox 90.9,
each to 100.

## [1.4.0] - 2026-12-08

### Build
- Regenerate the registry, v1.4 snapshot, props, llms and history
- Regenerate dialog and app-shell in the registry and its v1.4 snapshot

### Documentation
- Draw the line's scrollbars on the documentation site

### Features
- Draw the viewport as a landmark, and take a ceiling on the root
- A column to assemble a rail of several runs in
- Scroll the set's own boxes under the overlay bar
- One shell for the two date pickers
- A held body, for parts that fill it and scroll themselves

### Testing
- Measure a body that is a ScrollArea in its viewport
- Keep popups unmounting at once under jsdom
- Record the stand with its boxes under the overlay bar
- Give CalendarPopover its floor, keyboard walk, baselines and report
- Hold the count's ink and each shape's tone and padding
- Hold tree-view, app-shell and table above their floors again
- Wait for the focus on an item as well as its highlight

## [1.3.0] - 2026-12-03

### Bug Fixes
- Draw the focus rings outline-none was hiding
- Set the count on a tinted or pressed chip in dim
- Set a footnote reference at the scale's smallest step

### Build
- Regenerate the registry, v1.3 snapshot, props, llms and history
- Regenerate tile-button in the registry and its v1.3 snapshot
- Regenerate the accessibility reference

### Documentation
- The edge, forced colours and the pairs walk, with ADR 0011

### Features
- An edge held to 3:1, and four utilities for forced colours
- Keep every mark, state and edge in a contrast theme
- Name each row, and keep the stand's own marks in a contrast theme

### Refactoring
- Leave a default action's type to Base UI, and test the rest

### Testing
- Walk the stand under forced colours and through its promised pairs
- Raise chip and table for the count's ink and the selected row in a contrast theme
- Record the baselines and the accessibility report

## [1.2.0] - 2026-11-30

### Bug Fixes
- Keep the hairline under a sticky heading with it
- Tuck a group's tiles by a quarter of their size

### Build
- Regenerate the registry, v1.2 snapshot, props and llms
- Regenerate the accessibility reference and the history

### Documentation
- Count a hundred and twenty-one primitives

### Features
- A bordered danger variant to stand beside a ghost
- Set every described name semibold, the line under it quieter
- Take drops from a Tauri window, through window-drop
- Wait for an async commit and keep the words when it fails
- A group of things - an icon, a tone, a name in a tooltip

### Testing
- Drive a group's tooltip in the keyboard contract
- Let the keyboard test outlast its own waits under load
- Record the baselines and the accessibility report

## [1.1.0] - 2026-11-23

### Bug Fixes
- Keep the type a rendered close gives itself, and take a ref
- Draw a field's focus ring inside its box
- Leave room for a ring at the body's top and bottom
- Keep the thumb out of a drawer's swipe
- Stand the reader's foot above a phone's safe area
- Let the sort button take the case of its heading

### Build
- Regenerate the registry, the props and llms
- Regenerate the registry, its v1.1 snapshot, the history and llms

### Documentation
- A control of your own is wired only if it is one element

### Features
- Say why a copy failed, look disabled, answer to a named group
- Put the caller's classes on the box it draws
- Stand the box on the first line, and hear the press
- A required group keeps one on, and the cross shows its word
- An action over the picture, beside the tile

### Testing
- Record the baselines and the accessibility report

### Measured

The orders the products sent after the freeze, each built where the product
had patched its own copy. Nothing breaks: every change is a new prop, a new
part, or a fix a copied file takes as it is.

| Item | What changed | Asked by |
| --- | --- | --- |
| `Button` | With `render`, a type you did not pass is not passed; `<Button render={<DialogClose />}>` stays `type="button"`, so Enter in a dialog's form presses its action, not Cancel. Takes `ref`. | austeris, recipes |
| `CopyButton`, `Copyable` | `onCopy(false, { reason: 'unavailable' \| 'refused', error })`; a disabled look; inside `group/copy` a button answers to that container alone | kilna |
| `QueryState` | `className` on the box it draws, in every state | kilna |
| `Checkbox` | The box on the first line of a wrapped label; `onClick` once per press, for Shift-click ranges | kilna |
| `ChipGroup`, `Chip` | `required` keeps one chip on; the remove cross shows its word as a title | kilna |
| `Tile`, `TileAction` | An icon button over a tile's picture, beside the TileButton rather than inside it | kilna |
| Every field | The focus ring drawn inside the box, so an edge that clips no longer cuts it | kilna |
| `DialogBody` | Room at its top and bottom for the ring of its first and last field | kilna |
| `ScrollArea` | Its bars ignore a drawer's swipe, so the thumb drags in a Drawer | kilna |
| `ReaderScreen` | The foot stands above a phone's home indicator | hilvan |
| `TableSortButton` | Takes the case of its heading, so a VirtualGrid caption stays in capitals | midda |

## [1.0.0] - 2026-11-13

### Breaking Changes

- **Clear Tailwind's own weights and shadows**
font-thin, font-extralight, font-light, font-bold, font-extrabold, font-black and the stock shadow-*, inset-shadow-*, drop-shadow-* and text-shadow-* steps compile to nothing. Run `npx dowel codemod --write`: a bolder weight becomes font-semibold, a lighter one font-normal; shadow-2xs, shadow-xs and shadow-sm become shadow-lift, shadow-md shadow-raise, shadow-lg, shadow-xl and shadow-2xl shadow-float.

### Bug Fixes
- Leave aria-current off a row that names its own state
- Stand the bar above what a table pins
- Walk a tree with a stack of its own
- Let a form submit a number off the step grid
- Read the count apart from the label
- Make room for the hint by its measured width
- Open on the body's first control, and wrap the actions
- Stand the baseline on the plot, at its value
- Keep the words of a day's lines apart in its name
- Bring a row chosen from outside into view
- Describe the reader's words, and hold its edges

### Build
- Regenerate the registry, props and llms
- Regenerate the registry, props and llms
- Regenerate the registry, props and llms
- Regenerate the registry, props and llms
- Regenerate the registry, props and llms
- Regenerate the registry, props and llms
- Regenerate the registry, props and llms
- Regenerate the registry, its v1.0 snapshot, the history and llms

### CI
- Deploy only once npm serves the manifest's version

### Documentation
- Name Base UI's Dismiss label as a known gap, and count 119 primitives
- Say what 1.0 promises in the past tense of 0.x

### Features
- A sort button of its own, for a heading that holds more
- Fold a bar whose parts all draw nothing
- Draw whole weeks as well as a month
- A tile pressed whole
- Read the value in the product's words, on a 24px target
- Window a tree of tens of thousands, with a meta slot
- Rows in columns, a hundred thousand, with one chosen
- A reader, a text read a paragraph at a time
- Clear Tailwind's own weights and shadows

### Testing
- Kill the survivors of the first mutation run on the new code
- Hold how a row is drawn, and the window as measured
- Record the baselines and accessibility reports for the new shapes
- Raise the floors to CI's run on the new code
- Hold the contrast sums, the line's table and the executable where mutation sees them
- Record VirtualGrid and ReaderScreen, and the reader's mutation floor
- Give the keyboard's highlight five seconds under load

### Measured

The freeze. From 1.0 the token vocabulary, the registry's format and every
name in `tests/vocabulary.json` are a promise: a minor no longer breaks a
product. What went in first was measured across the line's products (the
research "Замер перед 1.0"): every shape a product had built for itself
because dowel's did not fit now has a part of the set.

| What a product held of its own | What 1.0 has for it |
| --- | --- |
| kilna: a sortable heading beside a funnel and a grip | `TableSortButton` |
| kilna: thumbnails and file tiles as raw buttons | `TileButton` |
| kilna: its own `frame.tsx`, for an empty head | Frame's and Pane's empty bars fold |
| kilna: its own week view | `BigCalendar` over whole weeks |
| kilna: an audio player on Base UI's slider | `Slider` with `getValueText`, on a 24px target |
| furca: a windowed copy of TreeView | `TreeView` with `rowHeight`, `meta` |
| furca, midda: windowed grids with a selection | `VirtualGrid` |
| hilvan: rhapsod's reader, copied | the `ReaderScreen` block |

Mutation floors, raised to CI's run on the new code: table 51 to 89.7,
search-field 57.8 to 75.3, slider 53.8 to 69.2, tree-view 65.3 to 80.1,
bar-chart 74.5 to 92; no file of the package scores nothing.

## [0.43.1] - 2026-11-10

### Build
- Regenerate the registry and llms for 0.43.1

### Refactoring
- Give every section a file of its own
- Read a section's docs link off its id and kind

### Testing
- Check the docs link as the stand draws it

### Measured

A refactoring of the stand: nothing a product installs has changed, and
every route of the stand renders the same markup as in 0.43.0, byte for
byte (125 routes compared in jsdom).

| | 0.43.0 | 0.43.1 |
| --- | --- | --- |
| `stand/src/App.tsx` | 6,065 lines | 379 lines |
| Largest hand-written source file | `App.tsx`, 6,065 lines | `theme.css`, 1,342 lines |
| Largest file of the stand | `App.tsx`, 6,065 lines | `sections/schema-fields.tsx`, 246 lines |
| Files under `stand/src/sections/` | 33 | 115 |
| The table of sections | 642 lines, the docs link written out 123 times | 189 lines, the link read off the id |
| `tsc --project stand` (local, 3 runs) | 9.9-10.0 s | 7.5-7.9 s |
| Stand build in CI: modules | 983 | 1,067 |
| Stand build in CI: JS (gzip) | 1,104.67 kB (328.27 kB) | 1,100.23 kB (328.83 kB) |
| Stand build in CI: CSS | 93.34 kB, `index-BbXz29pv.css` | the same file, the same hash |
| CI, ubuntu: lint and typecheck / test | 51 s / 2 min 3 s | 38 s / 1 min 39 s |
| The stand's docs links checked | as text, for registry components and blocks | as drawn, for all 123 sections, each page shown to exist |

## [0.43.0] - 2026-11-05

### Build
- Carry the theme's overlay rules into the registry
- Regenerate the registry, its v0.43 snapshot and llms
- Bring the history up to the release's commits

### Features
- Let the engine's own overlay bar through

### Testing
- Raise the floors to a full run from clean caches
- Measure the engine's bar on the one system that asks for it

## [0.42.0] - 2026-11-05

### Bug Fixes
- Take the linter out of a product's production audit
- Leave the copies of the primitives to the set
- Read a name to its end, so the codemod stops breaking tokens
- Draw the line's own scrollbars in Chromium again
- Let the caller win over every word of the theme

### Build
- Regenerate the registry, its v0.42 snapshot, the history and llms.txt
- Bring the history up to the release's commits

### CI
- Keep a file in its shard when another arrives

### Documentation
- Say what stays put, and how a product gets from 0.x to 1.0

### Features
- Stop asking about `accent` on a project on the theme
- A way to rename a name without a major

### Testing
- Wait for the highlight between keys
- Hold what `check` and `codemod` say, and that they write
- Record the chips Combobox at a field's height

## [0.41.0] - 2026-10-30

### Bug Fixes
- Describe the components whose title runs over a line

### Build
- Regenerate the registry and llms.txt
- Regenerate the registry and llms.txt
- Regenerate the registry, its v0.41 snapshot, the history and llms.txt

### Documentation
- Read every props table from the component's types
- A searchable catalogue of the registry, and recipes from tested files
- Four more recipes - a table, deleting, settings, a detail drawer
- Point the README at the recipes, the catalogue and props.json

### Features
- One generator for every form of the theme, with Rust
- Editor snippets for the components a project has copied
- Carry a product across what Base UI renamed
- Print the codemod's plan line by line

### Testing
- Press keys once the select and the context menu are ready
- Hold where the switch puts the caller's class
- Read the mutation floors from the shards of a CI run
- Hold the mutation floors to the weekly run's measure

## [0.40.0] - 2026-10-25

### Bug Fixes
- Hold every surface over the page to its room on both axes
- Put the calendar's cursor on the focus, and open a picker on the day
- Name the notification bell's popup by its title
- Hold the tooltip's width to its room
- Open a right-hand drawer at the right-hand edge
- Take no room for the combobox's empty message while something matched
- Let ContextMenuCheckboxItem take checked and onCheckedChange

### Build
- Regenerate the registry and llms.txt
- Regenerate the registry and llms.txt
- Regenerate the registry and llms.txt
- Regenerate the registry, its v0.40 snapshot, the history and llms.txt

### Documentation
- An unavailable item is reached, not skipped, and a context menu opens from the keyboard

### Refactoring
- Say state on the element, and measure the palette's anchor apart

### Testing
- Drive every overlay and menu by the keyboard in a browser
- Hold every overlay's wiring, and what mutation found unheld
- Run Stryker weekly, with a floor under every file

## [0.39.0] - 2026-10-23

### Bug Fixes
- Draw only promised inks on fills

### Build
- Regenerate the registry and llms.txt
- Regenerate the registry and llms.txt
- Regenerate the registry, its v0.39 snapshot, the history and llms.txt

### CI
- Compare and record the print and more-contrast pictures

### Documentation
- Contrast pair by pair, more contrast, and printing

### Features
- Hold every ink to its floor on every ground, for every product
- Let the frame go on paper, and keep a panel or a chart on one sheet

### Testing
- Owe nothing to axe
- Photograph print and more contrast, and fail a frame that clips on paper

## [0.38.1] - 2026-10-19

### Bug Fixes
- Take a key before an editor's keymap when asked

### Build
- Regenerate the registry and llms.txt
- Regenerate the registry, the history and llms.txt

### Refactoring
- Keep the names of the keys with the notation

### Testing
- Click into the field before walking the groups

## [0.38.0] - 2026-10-19

### Breaking Changes

- **Name a day by what it draws, and make a line a target by its size**
LINE_GAP is removed and LINE_HEIGHT is 24 (was 20); linesThatFit divides by LINE_HEIGHT. A line drawn by the product is 24px tall with nothing between lines. BigCalendarItem's className and style land on the line; its colour, outline and ring are on the chip inside.

- **Take a chosen date back**
SchemaFieldsWords gains clearDate (the button that takes back a date in an optional field), required like every other word.

### Bug Fixes
- Keep a sticky heading above the body
- Name the button by its label and the value it shows
- Name the bell by its label and its count
- Name a day by what it draws, and make a line a target by its size

### Build
- Regenerate the registry, its v0.38 snapshot, the history and llms.txt

### Documentation
- The month, Copyable and the bell owe nothing but contrast
- An upgrading guide read out of the changelog, and how to add a component

### Features
- A heading stands at the level the page gives it
- Take a chosen date back

### Testing
- Every class the set writes compiles to a rule

## [0.37.0] - 2026-10-14

### Bug Fixes
- Make the duration steps classes, and the default a step
- Give every loop a rest of its own under reduced motion
- Leave a field's wiring on the input, not on the group
- Name the trigger by its label and its date
- Keep the report's shape where a test job can compile it

### Build
- Regenerate the registry, its v0.37 snapshot, the history and llms.txt

### Features
- Keep a typed number out of range when asked
- Draw a switch or a checkbox beside its name
- A form drawn and checked from a JSON Schema
- An accessibility report the build writes itself

### Testing
- Hold every class of motion to the reduced-motion rule
- Read again only what the generator wrote
- Record the baselines for the schema fields and the field beside its name

## [0.36.0] - 2026-10-11

### Bug Fixes
- Set typed text at 16px under a finger
- Set the notes in dim, which clears AA

### Build
- Regenerate the registry, its v0.36 snapshot, the history and llms.txt

### CI
- Show what changed as the stand draws it

### Documentation
- Blocks, the demo and the history of each file

### Features
- A column that never scrolls, panes, and a list beside its detail
- Blocks in the registry, and ListDetailScreen
- SettingsScreen, LoginScreen and EmptyDashboardScreen
- Kilna-lite, a small product built from the blocks
- The history of every item, by file

### Performance
- Read the history in one pass

### Testing
- Hold everything photographed to the invented world
- Record the baselines for the frame and the blocks

## [0.35.0] - 2026-10-07

### Breaking Changes

- **One list of commands for keys, palette and sheet**
`useShortcut` is removed - declare
`useCommand({ id, label, keys: 'Mod+K', run })` instead. `Kbd keys`,
`CommandPaletteInput hint` take a string (`keys="Mod+K"`,
`hint="Escape"`), and SearchField's `shortcut` is a command:
`shortcut={{ id: 'search', label, keys: 'Mod+K' }}`.

### Bug Fixes
- Set the caption in dim, which passes AA at 10px

### Build
- Regenerate the registry, the docs mirror and llms.txt

### Documentation
- Commands, the sheet of shortcuts and the notation of keys

### Features
- One list of commands for keys, palette and sheet
- Commands, the sheet and the notation, live

### Testing
- Record the baselines for commands, the sheet and the notation

## [0.34.1] - 2026-10-01

### Bug Fixes
- Keep a module's description through shadcn add

## [0.34.0] - 2026-10-01

### Bug Fixes
- Name the weekdays in UTC

### Build
- Regenerate the registry, the docs mirror and llms.txt

### Documentation
- Count a hundred and twelve primitives, and name the month view

### Features
- The weeks a month touches, and one key map
- Scroll one way, so a list's rows truncate
- A month at a time, holding the box it is given
- A month of releases to pick up and put down
- What has happened stays readable, and a day says what it holds

### Testing
- Pin the clock the empty range opens on
- Photograph the stand at its own moment
- Record the baselines for the month view and its line

## [0.33.0] - 2026-09-25

### Breaking Changes

- **No-raw-button and no-arbitrary-scale**
dowel.configs.recommended turns both rules on as
errors. A product upgrading runs eslint --fix for the exact steps, then
takes a step or writes a reasoned disable for what is left, and moves
screen buttons onto Button, RowButton, Chip or SegmentedControl.

### Build
- Regenerate the registry, the docs mirror and llms.txt

### Features
- One caption utility and the compact rail width
- Switch alone and in a group, in the tones of Badge
- One of a few, as a radio group
- Rows that state a fact and rows that are a choice
- Values edited where they are shown
- A link variant, and a disabled button that says why
- A group of controls named by one caption
- Plain empty states and a retry for a failed load
- Preview the mark under the pointer and say the threshold
- A collapsed rail, a centred title bar, described sections
- No-raw-button and no-arbitrary-scale
- Show the new primitives and the new forms of the old

### Testing
- Declare the new components' costs and count them
- Photograph the four new sections of the stand
- Record the baselines for the new sections and the caption weight

## [0.32.0] - 2026-09-24

### Breaking Changes

- **Stand on the control rows and size the icon at every size**
Button sm is 32px tall at default density (28 under
data-density="compact"); pin a height at the call site to keep 28. An
explicit size-* on an icon inside icon-sm/icon-md now wins.

- **A layer for popups inside overlays, a body that scrolls alone**
DialogPopup, DrawerPopup and ConfirmDialogPopup no
longer pad or scroll their content. Put the title and description in
DialogHeader, the content in DialogBody and the buttons in
DialogActions (Drawer*/ConfirmDialog* for the other two).

### Bug Fixes
- Let an icon keep the size it is given, across the set
- Make the host once without reading a ref during render
- Inherit the body's line height as a ratio, not a length

### Build
- Regenerate the registry, the docs mirror and llms.txt

### Features
- Stand on the control rows and size the icon at every size
- Set the page in the base step and lighten lucide's line
- A layer for popups inside overlays, a body that scrolls alone
- Diff compares the helpers and names local files among copies
- Measure the buttons, the dialog anatomy and the layers

### Testing
- Record the baselines for the new layer section and the resized controls

## [0.31.0] - 2026-09-23

### Breaking Changes

- **Dates and numbers in the application's language**
formatNumber, formatTime, sortRows and the calendar
helpers take the locale as a required argument, and formatRelative
takes it second: formatRelative(value, locale, now?, options?). The
locale props are `string` rather than a list. Pass useLocale().

### Build
- Regenerate the registry, the docs mirror and llms.txt

### Features
- A window's open documents in its title bar
- Disclosure alone and in a set
- An overlay bar that takes no width
- Panes a person resizes, by pointer or keyboard
- A picture that holds its box before it arrives
- Progress through steps, and the form that walks them
- The line's marks in the package, at the level their size calls for
- Dates and numbers in the application's language
- Contrast measured live, in the accent and theme on screen

### Refactoring
- Give the row its own module and captions a legible ink

### Testing
- Declare the new components' costs, and count past a hundred
- Record the baselines for the eleven new sections

## [0.30.0] - 2026-09-23

### Bug Fixes
- Tell the linter the probe runs in the page

### Documentation
- Name the frame a screen sits in
- Palettes for native products

### Features
- Resolve every product's colours for code that cannot read CSS

### Testing
- Record the baselines for the five shell sections
- Run the browser once, before the workers start

## [0.29.1] - 2026-09-20

### Bug Fixes
- Keep a long section name on one line

## [0.29.0] - 2026-09-20

### Bug Fixes
- Title a component the way a consumer types it

### Build
- Regenerate the registry, the docs mirror and llms.txt

### Documentation
- Show the frame at a size, and the shapes a rail takes
- V0.29.0

### Features
- Name the window's own chrome, so four products stop guessing
- The frame, with the two mistakes already made
- One list of destinations, in the three shapes it takes
- A screen's own heading, and the measure under it
- Where you are, as a trail rather than a word
- A rule that says whether it means anything

## [0.28.1] - 2026-09-19

### Bug Fixes
- An allowance that does not grow with the picture

### Testing
- Re-record what the strict allowance can now see

## [0.28.0] - 2026-09-19

### Breaking Changes

- **Density as a property of a region**
`Table` no longer takes a `density` prop. Row height now
follows the region's density, so `<Table density="dense">` becomes a
`data-density="compact"` on any ancestor - a wrapper, the panel, the page.
The prop's two values map onto the shared vocabulary: `base` is the default
density and `dense` is `compact`.

- **A judgement has to bring a mark, and the type says so**
`StatTile` with `tone="warn"` or `tone="bad"` now requires an
`icon`. Pass the mark the product already uses for a problem - a triangle, a
cross - and it is drawn before the figure. Tiles with `default` or `accent`
are unchanged.

### Documentation
- Show density, and why a judgement needs its mark

### Features
- A floor for pointer targets, and a way to reach it
- Measure in steps, and name the step that was missing
- Density as a property of a region
- A judgement has to bring a mark, and the type says so

### Testing
- Photograph the five state sections

## [0.27.0] - 2026-09-19

### Bug Fixes
- The front page states the version the package is at

### Features
- A condition that carries its word, not only its colour
- A person in the space of a word, with the fallback as the normal case
- The band, the road to the next one, and one axis of the score
- A history whose rail stops where the history does
- A placeholder that measures the content instead of guessing it
- Show the five state components

## [0.26.1] - 2026-09-18

### Bug Fixes
- Shade a popup instead of staining the page behind it

### Testing
- Photograph the eight new sections

## [0.26.0] - 2026-09-18

### Build
- Add @tauri-apps/api as a dev dependency

### Documentation
- Make the readme a shopfront
- Drop the duplicate heading, add the badges

### Features
- Add the frameless window's own chrome
- Add the opening screen
- Add text with marks, to read or to type into
- Add the section column and its heading
- Add the title-bar bell
- Show the five shell components
- A header edge to drag, rows that reorder, a funnel with a panel

## [0.25.0] - 2026-09-17

### Bug Fixes
- Measure syntax contrast against the surface the browser draws
- Photograph the stand's own section, not any section on the page
- Stack the comparison when narrow, instead of dropping half of it
- Export every palette the theme fixes, not the two somebody listed

### Documentation
- Name the prose stylesheet beside the theme, and refresh the snapshot path

### Features
- Markdown through one stylesheet, and code whose colours are yours

### Testing
- Photograph the seven new sections, and hold every component to axe

## [0.24.0] - 2026-09-15

### Bug Fixes
- Cap the workers, so the gate reports the code and not the load
- Move the Playwright image with the package, and check that they do

### Features
- The colours a chart is drawn in, and the gate that holds them
- One figure, and what it is a figure of
- The shape of a history, beside the number it belongs to
- A bar divided into stretches, with something standing along it
- A year of days, where a cell has four meanings
- Columns over a baseline, with the plot height stated
- A level between the readings, with a hole drawn as a hole

### Testing
- Record the ten new stand sections, and fix a row that proved nothing
- Re-record the bar chart, now that its quiet row says something

## [0.23.0] - 2026-09-09

### Bug Fixes
- Stripe the unknown bar, because a full one reads as done

### Features
- The screens between asking for data and showing it

### Testing
- Photograph the five screens between asking and showing

## [0.22.0] - 2026-09-09

### Bug Fixes
- Show the tree as a tree, and stop promising an inspector

### Features
- A long list, a deep one, and the facts beside them

### Testing
- Photograph the four components the lists brought

## [0.21.0] - 2026-09-09

### Bug Fixes
- Two demonstrations that showed nothing

### Documentation
- The rules of the line, each with a name and a gate

### Features
- A table, its pages, and the two ways a cell is written

### Testing
- Photograph the six components the table brought
- Record the baselines for the six new components

## [0.20.3] - 2026-09-05

### Documentation
- Add the changelog for v0.20.3

### Features
- Add the five products founded since the list was written

### Testing
- Record the palette with five more products in it

## [0.20.2] - 2026-09-05

### Bug Fixes
- Keep the scrollbar thumb catchable, and gate the rules

### CI
- Pin Playwright to the version its container carries

### Documentation
- Add the changelog for v0.20.2

## [0.20.1] - 2026-09-03

### Bug Fixes
- The real mark, and a list that says what is not a component

## [0.20.0] - 2026-09-03

### Features
- Five components for the harder half of a form

### Testing
- Record the five components of v0.20.0

## [0.19.1] - 2026-09-03

### Bug Fixes
- Hand a deep link back to the stand from the site 404

## [0.19.0] - 2026-09-03

### Features
- Give every component a page of its own

### Testing
- Re-record what the page-per-component layout changed

## [0.18.2] - 2026-09-03

### Bug Fixes
- Let a component turn off the focus ring, and dress the palette

## [0.18.1] - 2026-09-03

### Bug Fixes
- Clear the sticky header when scrolling to a section
- Keep the sticky header out of the pictures
- Five defects a live run found, and none of the tests did

### Features
- Dates, on Intl rather than on a date library

### Testing
- Re-record what the five fixes changed

## [0.17.1] - 2026-09-02

### Bug Fixes
- Put the new fields in the forms set

## [0.17.0] - 2026-09-02

### Features
- Numbers, scales, and the two fields with no foundation

### Testing
- Photograph the five new sections
- Record the baselines for numbers and scales
- Re-record the slider after the stand fix

## [0.16.0] - 2026-09-02

### Bug Fixes
- Never rewrite a snapshot that has shipped

### Features
- A field, and the three ways of choosing

### Testing
- Photograph the four new sections
- Record the baselines for the form controls

## [0.15.0] - 2026-09-02

### Features
- The second consumer, and the walkthrough it proved

## [0.14.1] - 2026-09-02

### Bug Fixes
- Say nothing to compare, rather than reporting agreement

## [0.14.0] - 2026-09-02

### Features
- The tools a product migrates with

## [0.13.0] - 2026-09-02

### Bug Fixes
- Commit the agent briefing the registry ships

### Documentation
- What the machine-readable half serves

### Features
- The documentation in the form a machine reads

## [0.12.0] - 2026-09-02

### Features
- Sets that install in one command, and a frozen path per minor

## [0.11.2] - 2026-09-02

### Bug Fixes
- Never grow taller than the window

## [0.11.1] - 2026-09-01

### Features
- Expose Collection and GroupLabel

## [0.11.0] - 2026-09-01

### Bug Fixes
- The light surfaces were twelve times denser than intended

### Features
- Toast, Alert and Banner

### Testing
- Record the baselines after the light-surface fix

## [0.10.0] - 2026-09-01

### Features
- CommandPalette, SearchField and the shortcut behind them

### Testing
- Record the baselines for the palette

## [0.9.0] - 2026-09-01

### Breaking Changes

- **The recommended config now carries two rules**
`dowel.configs.recommended` now enables
`dowel/no-native-select` alongside `dowel/no-raw-color`. A product that
uses the recommended config and has a native `<select>`, `<option>` or
`<optgroup>` anywhere in its TSX will start failing its lint.

The fix is the Select or Combobox component from the registry. Where a
native element is genuinely wanted - a print sheet, a form posting
without JavaScript - turn the rule off for those files:

  { files: ['src/print/**'], rules: { 'dowel/no-native-select': 'off' } }

### Features
- Forbid the native `<select>`
- Menu, ContextMenu, Select and Combobox
- The recommended config now carries two rules

### Testing
- Assert the focus trap for two presses, not eight

## [0.8.0] - 2026-08-31

### Breaking Changes

- **Compose with `render`, and drop Radix**
`asChild` is replaced by `render`, which takes the
element instead of a boolean.

  - <Button asChild><a href="/x">Go</a></Button>
  + <Button render={<a href="/x" />}>Go</Button>

`@radix-ui/react-slot` is no longer a dependency of anything here.

### Bug Fixes
- Let the scrim be turned off, and show the overlays closed

### Features
- Compose with `render`, and drop Radix
- Dialog, ConfirmDialog, Drawer, Popover, PreviewCard, Tooltip

### Testing
- Pin what this environment can say about the scroll lock
- Photograph the overlays too
- Wait for focus inside the popup, not merely off the body

## [0.7.0] - 2026-08-31

### Breaking Changes

- **Require the words Chip and Copyable announce**
`Copyable` requires `label` and `copiedLabel`, and `Chip`
requires `removeLabel` alongside `onRemove` - the two now travel together
in the type, so a chip that can be removed but not named does not compile.
A primitive with a string of its own cannot be translated: it ships in
English to every reader who does not read English, and the product's i18n
never reaches it.

  - <Copyable value={sha}>{short}</Copyable>
  + <Copyable value={sha} label={t('copy')} copiedLabel={t('copied')}>{short}</Copyable>

  - <Chip onRemove={() => drop(tag)}>{tag}</Chip>
  + <Chip onRemove={() => drop(tag)} removeLabel={t('remove')}>{tag}</Chip>

Neither component was installed in any product of the line yet, so nothing
downstream had to change.

### Bug Fixes
- A missing baseline fails instead of writing itself

### Documentation
- Record why the lint rule ships with the package

### Features
- Budget what a primitive costs and forbid words of its own
- Photograph the stand, and typecheck the gates themselves

### Refactoring
- Require the words Chip and Copyable announce

### Testing
- Run axe and the keyboard over every primitive
- Record the stand baselines

## [0.6.1] - 2026-08-31

### Bug Fixes
- Give every status fill a legible partner

## [0.6.0] - 2026-08-31

### Bug Fixes
- Name a sibling component by its URL
- Let black and white through when they carry an opacity
- Build the plugin before linting with it

### Features
- Ship the rule that keeps colour out of components

## [0.5.0] - 2026-08-30

### Bug Fixes
- Install the workspace before building the docs
- Set the accent where the theme can see it

### Documentation
- Point the two sites at each other

### Features
- Give the components a site of their own
- Add the nine base primitives

## [0.4.0] - 2026-08-30

### Features
- Add the component pipeline and Button

## [0.3.1] - 2026-08-29

### Bug Fixes
- Give the entry point's imports a file extension
- Compare generated files by content, not by line ending
- Make the generated registry the same on every platform

## [0.3.0] - 2026-08-29

### Features
- Give every product of the line its colour in one line
- Serve the theme and the accents to `shadcn add`

## [0.2.0] - 2026-08-29

### Bug Fixes
- Let the README gate ignore the prepack artifact

### Documentation
- Show the scales on the stand

### Features
- Add the radius, type, motion, elevation and layer scales
- Publish the scales as DTCG JSON

### Testing
- Compile the theme with Tailwind instead of only reading it

## [0.1.0] - 2026-08-29

### Bug Fixes
- Make the accent legible for every colour in the line
- Publish as `dowel-ui`

### CI
- Skip publishing a version already in the registry

### Documentation
- Add the changelog for v0.1.0
- Record why the accent is derived and contrast is a test

### Features
- Add the brand assets
- Add the token vocabulary in dark and light themes
- Add the storefront gate and prepare v0.1.0

