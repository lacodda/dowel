# Upgrading dowel

Source: https://lacodda.github.io/dowel/guides/upgrading

A product on dowel holds it in two ways, and they move differently. The
**package** - the theme, the lint rules, the `dowel` command - is a dependency,
and upgrading it moves it. The **components** were copied in by the registry
and are the product's own files: nothing upstream reaches into them, so an
upgrade leaves them as they are until you decide otherwise.

The whole of it, most of the time:

```console
$ npx dowel outdated           # is there anything to take
$ npm install dowel-ui@latest
$ npx dowel update             # read the plan
$ npx dowel update --write
```

## Whether there is anything to take

```console
$ npx dowel outdated
dowel-ui 1.7.0 is out, and 1.5.0 is installed here.

Changed since - 4 of the 29 copies here:
  action-bar 1.6.0
  button 1.6.0
  scroll-area 1.6.1
  splash 1.6.0

Then
  pnpm add dowel-ui@latest
  npx dowel update
```

It names the copies *you have* that changed, so a release that only touched a
calendar you never took is one you can read as quiet. It exits with 1 when
there is something newer, as `npm outdated` does, and it is the only command
here that asks the network: npm for the version, this site for what each
release changed.

## The package

```console
$ npm install dowel-ui@latest
```

The theme, the lint rules and the command update in place. Lint is where a
change to the rules shows first; `npx dowel doctor` says whether the
installation is still wired the way the theme expects.

When the upgrade brings a new Base UI, or dowel has renamed something,
`npx dowel codemod` rewrites it in your own code and in copies you changed - see
[what Base UI renamed](/dowel/guides/migration/#what-base-ui-renamed) and
[what dowel renamed](/dowel/guides/migration/#what-dowel-renamed).

## The components you copied

```console
$ npx dowel update
46 copies against dowel-ui 1.7.0: 34 current, 11 behind, 1 edited here.

Replace - nobody here has changed these
  action-bar         as of 1.3.0
  button             as of 1.5.0
  calendar           as of 1.3.0
  ...

Add - what the new texts import
  calendar-months    for calendar: src/components/ui/calendar-months.tsx

Left alone - yours, with changes of your own: dowel diff <name>
  field              +6 -2

What changed
  1.6.0  feat: rows for icon buttons and for fields that grow (button, combobox, tag-input)
  1.6.0  feat: months and years behind the title, and what a day holds (calendar, date-picker)
  1.6.1  fix: mask only what overflows and close the glass under it (scroll-area)
  ...

Nothing was written. Run again with --write.
```

The package carries the history of every component with a mark of each text it
has had, so a copy can be told apart without asking anyone:

- **Behind** - word for word a text the registry once served. Nobody here has
  changed it, so nothing is lost by taking it again, and `--write` does.
- **Edited** - a text the registry never served. It is yours to merge, and
  `update` does not touch it: [`npx dowel diff <name>`](/dowel/guides/migration/#what-you-changed-since)
  shows where the two part, and each component's page ends with its history, so
  the merge starts from what changed upstream.

With the copies comes what they need. A new text may import a sibling the
project never had: it is written beside the others. It may import a package, or
want a newer Base UI than the one installed: the command to add it is printed
at the end, under *Then*, along with `npx dowel codemod --write` if the upgrade
moved a name your own code uses.

Named, `npx dowel update dialog` takes one component and what it stands on. `--json`
carries the whole plan for a script.

Then `npx dowel check`, the type checker and the linter: a break below is
almost always a type error or a lint error first.

## From 0.x to 1.0

The same steps, once, from wherever the product stands. Go in one move rather
than one minor at a time: the list below is what you read, and each component is
compared with the version you land on, not the ones between.

1. **Read the list below**, from the version you are on upwards. Note what your
   own code does that it names.
2. **Install, and take the rewrites:** `npm install dowel-ui@latest`, then
   `npx dowel codemod`, read the plan, and again with `--write`.
3. **Bring the copies level:** `npx dowel update`, then again with `--write`, and
   merge what it left alone.
4. **Let the tools speak:** `npx dowel doctor`, `npx dowel check`, the type checker
   and the linter, and open the screens.

From 1.0 there is nothing to do this way inside a major:
[what stays put](/dowel/concepts/stability/) says what a minor can no longer do to
you, and a name that moves keeps working until the next one.

## What breaks, and the way through

Before 1.0 a minor release could break a product; from 1.0 only a major does.
Every break is listed here, newest first, with what to do about it. Read from the version you
are on up to the one you are moving to - the list is the changelog's own, read
out of it, so it is never a release behind.

### 1.0.0 - 2026-11-13

**Clear Tailwind's own weights and shadows**

font-thin, font-extralight, font-light, font-bold, font-extrabold, font-black and the stock shadow-*, inset-shadow-*, drop-shadow-* and text-shadow-* steps compile to nothing. Run `npx dowel codemod --write`: a bolder weight becomes font-semibold, a lighter one font-normal; shadow-2xs, shadow-xs and shadow-sm become shadow-lift, shadow-md shadow-raise, shadow-lg, shadow-xl and shadow-2xl shadow-float.

### 0.38.0 - 2026-10-19

**Name a day by what it draws, and make a line a target by its size**

LINE_GAP is removed and LINE_HEIGHT is 24 (was 20); linesThatFit divides by LINE_HEIGHT. A line drawn by the product is 24px tall with nothing between lines. BigCalendarItem's className and style land on the line; its colour, outline and ring are on the chip inside.

**Take a chosen date back**

SchemaFieldsWords gains clearDate (the button that takes back a date in an optional field), required like every other word.

### 0.35.0 - 2026-10-07

**One list of commands for keys, palette and sheet**

`useShortcut` is removed - declare `useCommand({ id, label, keys: 'Mod+K', run })` instead. `Kbd keys`, `CommandPaletteInput hint` take a string (`keys="Mod+K"`, `hint="Escape"`), and SearchField's `shortcut` is a command: `shortcut={{ id: 'search', label, keys: 'Mod+K' }}`.

### 0.33.0 - 2026-09-25

**No-raw-button and no-arbitrary-scale**

dowel.configs.recommended turns both rules on as errors. A product upgrading runs eslint --fix for the exact steps, then takes a step or writes a reasoned disable for what is left, and moves screen buttons onto Button, RowButton, Chip or SegmentedControl.

### 0.32.0 - 2026-09-24

**Stand on the control rows and size the icon at every size**

Button sm is 32px tall at default density (28 under data-density="compact"); pin a height at the call site to keep 28. An explicit size-* on an icon inside icon-sm/icon-md now wins.

**A layer for popups inside overlays, a body that scrolls alone**

DialogPopup, DrawerPopup and ConfirmDialogPopup no longer pad or scroll their content. Put the title and description in DialogHeader, the content in DialogBody and the buttons in DialogActions (Drawer*/ConfirmDialog* for the other two).

### 0.31.0 - 2026-09-23

**Dates and numbers in the application's language**

formatNumber, formatTime, sortRows and the calendar helpers take the locale as a required argument, and formatRelative takes it second: formatRelative(value, locale, now?, options?). The locale props are `string` rather than a list. Pass useLocale().

### 0.28.0 - 2026-09-19

**Density as a property of a region**

`Table` no longer takes a `density` prop. Row height now follows the region's density, so `<Table density="dense">` becomes a `data-density="compact"` on any ancestor - a wrapper, the panel, the page. The prop's two values map onto the shared vocabulary: `base` is the default density and `dense` is `compact`.

**A judgement has to bring a mark, and the type says so**

`StatTile` with `tone="warn"` or `tone="bad"` now requires an `icon`. Pass the mark the product already uses for a problem - a triangle, a cross - and it is drawn before the figure. Tiles with `default` or `accent` are unchanged.

### 0.9.0 - 2026-09-01

**The recommended config now carries two rules**

`dowel.configs.recommended` now enables `dowel/no-native-select` alongside `dowel/no-raw-color`. A product that uses the recommended config and has a native `<select>`, `<option>` or `<optgroup>` anywhere in its TSX will start failing its lint.

The fix is the Select or Combobox component from the registry. Where a native element is genuinely wanted - a print sheet, a form posting without JavaScript - turn the rule off for those files:

```diff
{ files: ['src/print/**'], rules: { 'dowel/no-native-select': 'off' } }
```

### 0.8.0 - 2026-08-31

**Compose with `render`, and drop Radix**

`asChild` is replaced by `render`, which takes the element instead of a boolean.

```diff
- <Button asChild><a href="/x">Go</a></Button>
+ <Button render={<a href="/x" />}>Go</Button>
```

`@radix-ui/react-slot` is no longer a dependency of anything here.

### 0.7.0 - 2026-08-31

**Require the words Chip and Copyable announce**

`Copyable` requires `label` and `copiedLabel`, and `Chip` requires `removeLabel` alongside `onRemove` - the two now travel together in the type, so a chip that can be removed but not named does not compile. A primitive with a string of its own cannot be translated: it ships in English to every reader who does not read English, and the product's i18n never reaches it.

```diff
- <Copyable value={sha}>{short}</Copyable>
+ <Copyable value={sha} label={t('copy')} copiedLabel={t('copied')}>{short}</Copyable>
```

```diff
- <Chip onRemove={() => drop(tag)}>{tag}</Chip>
+ <Chip onRemove={() => drop(tag)} removeLabel={t('remove')}>{tag}</Chip>
```

Neither component was installed in any product of the line yet, so nothing downstream had to change.
