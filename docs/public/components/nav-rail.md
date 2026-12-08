# NavRail

Source: https://lacodda.github.io/dowel/components/nav-rail

FENCE0 

See it live on the stand: https://lacodda.github.io/dowel/stand/#nav-rail

The same destinations in all three shapes - press one to move it. The greyed entry is a screen that exists on the roadmap and not in the build.

## Notes

One list, three shapes, because they are the same list — and when they were
three components in two products they drew the current entry three different
ways.

```tsx
<NavRail
  label={t('nav.screens')}
  items={SCREENS.map((id) => ({ id, label: t(`nav.${id}`), icon: <Icon id={id} /> }))}
  activeId={screen}
  render={(item) => <NavLink to={`/${item.id}`} />}
/>
```

**The entries are your links.** `render` takes an item and answers with the
element to draw it as — a router's `NavLink`, a plain `<a>`, whatever you
navigate with — and the rail puts the clothes, the icon and the `aria-current`
on it, the way [Button](/dowel/components/button/) and
[SectionNav](/dowel/components/section-nav/) take a `render`. That keeps the
router out of the registry: a set that imported one would install it in a
product that had chosen another. Without `render` an entry is a button and
`onSelect` says which was pressed.

**The three shapes.** `column` is the desktop rail, running the full height of
the window so its foot sits at the bottom because the column reaches it, and
scrolling under the line's overlay bar when the entries are taller than the
window — the nav is a [ScrollArea](/dowel/components/scroll-area/)'s viewport,
so the bar takes none of the rail's width. `row` is
a strip of tabs beside a product's name in a header. `bar` is the phone's,
along the bottom where the thumb already is — it carries the safe-area inset
for the home indicator, without which the last row of entries sits under it
with no way to scroll out.

A product usually has two of these on one page: a `row` at `sm` and up and a
`bar` below it. That is why `label` is required and is not drawn — it names
the landmark, so a reader meeting both is told which is which.

**The current destination is announced, not only tinted.** The active entry
carries `aria-current="page"`. Colour says it to nobody who cannot see it.

**A destination that is not built yet is not a link.** `soon` draws the entry
greyed and renders it as a `span`, ignoring `render` — even a disabled button
is still in the tab order on some browsers, and tabbing onto a screen that
does not exist is a dead end. Put the version in `end` to say when it arrives.

**Labels stay on one line.** A rail is a fixed-width column, and a label that
wraps makes one row taller than the rest — which in a two-language product
happens to one entry and not the others.

**Collapsed, the column keeps only its icons.** A work open on screen wants the
width, and the destinations are still needed — so `collapsed` draws the column
as squares around the icons, at `--spacing-rail-compact` (56px), and each
entry's name moves into a [Tooltip](/dowel/components/tooltip/) beside it. The
tooltip's trigger is the entry itself, so it opens on keyboard focus as well as
on hover, and the name stays in the entry off the screen: a reader hears
"Catalogue, current page" whether the rail is wide or narrow.

```tsx
<AppShell sideWidth={collapsed ? 'var(--spacing-rail-compact)' : 'var(--spacing-rail)'} side={
  <NavRail label="Screens" items={screens} activeId={screen} collapsed={collapsed} />
}>
```

**A rail of several runs is assembled in a `NavColumn`.** Captions between
runs, and a foot of settings pushed to the bottom by `NavSpacer`, are things the
product puts around its destinations, and the column they sit in is one frame:
the height, the edge, the margins and the scrolling, drawn once. Inside a
NavColumn each NavRail is only its entries; on its own a `column` NavRail draws
that frame itself. Before NavColumn every product that assembled a rail wrote
the column itself, took the frame back off each run with a string of
overrides, and scrolled it with the browser's bar.

```tsx
<NavColumn label={t('nav.rail')} collapsed={collapsed}>
  <NavRail label={t('nav.screens')} items={work} collapsed={collapsed} />
  <NavGroup collapsed={collapsed}>{t('nav.library')}</NavGroup>
  <NavRail label={t('nav.library')} items={library} collapsed={collapsed} />
  <NavSpacer>
    <NavRail label={t('nav.settings')} items={settings} collapsed={collapsed} />
  </NavSpacer>
</NavColumn>
```

The column's `label` names it as a scrolling box, which becomes a tab stop when
the runs are taller than the window; each run is still a landmark named by its
own `label`.

The product passes the same `collapsed` to the NavColumn and every NavRail and
NavGroup it builds its rail from — one boolean in the one place the rail is
assembled. A collapsed
NavGroup is a short hairline, with its word kept for a reader, and an entry with
no icon shows its initial rather than an empty square. The row and bar
shapes have no narrow form: they are made of their names.

**The narrow shapes clear the pointer target floor.** A `row` tab and a `bar`
cell carry `target-min`, so they are at least 24 CSS pixels however small the
text is. A `column` entry is already taller than that.

## Props

### `NavColumn`

The column a rail of several runs is assembled in. It draws the frame once, scrolls with the line's overlay bar, and lets a NavSpacer reach the foot.

| Prop | Type | Default | |
| --- | --- | --- | --- |
| `label` (required) | `string` |  | Names the column, which becomes a tab stop when its runs are taller than the window: "Navigation". Each run inside is named by its own `label`. |
| `collapsed` | `boolean` | `false` | The column with only its icons: narrower margins, and every entry, caption and foot centred on one line. Pass the same `collapsed` to the runs and captions inside. |
| `className` | `string` |  | On the column itself: its width, its edge. |
| `children` (required) | `ReactNode` |  | NavRails, NavGroups, a NavSpacer - the rail the product assembles. |

### `NavRail`

| Prop | Type | Default | |
| --- | --- | --- | --- |
| `layout` | `column \| row \| bar` | `'column'` |  |
| `label` (required) | `string` |  | What this set of destinations is called. Not drawn - it names the landmark, so a reader meeting two navs on one page can tell which is which. A product with a rail AND a bottom bar has exactly that. |
| `items` (required) | `readonly NavRailItem[]` |  | The destinations, in the order they are drawn. |
| `activeId` | `string` |  | Which destination is the open screen. |
| `render` | `(item: NavRailItem) => RenderProp<Record<string, unknown>>` |  | The element an entry is drawn as - `render={(item) => <NavLink to={…} />}`. |
| `onSelect` | `(id: string) => void` |  | Pressed, whatever the entry is drawn as. |
| `collapsed` | `boolean` | `false` | Icons only, with each name in a tooltip. The column shape only - a row of tabs and a bottom bar have no narrow form, because their names are what they are made of. |

And every prop of `HTMLAttributes<HTMLElement>` except `children`, `onSelect`, passed on.

### `NavGroup`

The caption over a run of entries: Library, Team, Admin.

| Prop | Type | Default | |
| --- | --- | --- | --- |
| `collapsed` | `boolean` | `false` | Draw a hairline instead of the caption, to match a collapsed rail; the words stay for a screen reader. |

And every prop of `HTMLAttributes<HTMLDivElement>`, passed on.

### `NavSpacer`

Pushes everything after it to the far end of the rail.

Every prop of `HTMLAttributes<HTMLDivElement>`, passed on.
