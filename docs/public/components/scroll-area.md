# Scroll area

Source: https://lacodda.github.io/dowel/components/scroll-area

FENCE0 

See it live on the stand: https://lacodda.github.io/dowel/stand/#scroll-area

A list taller than its box, the same list with edge fades, and a log that scrolls on both axes.

## Notes

```tsx
<ScrollArea label={t('activity')} fade className="h-64">
  <ActivityList />
</ScrollArea>
```

**Only an overlay bar.** The line's rule is a thin bar laid over the content
and never a gutter. A gutter is a column of the layout that comes and goes
with the length of the content, so a list growing past the fold pushes
everything beside it sideways. The theme's global rules make the native bar
thin, but thin is still a gutter wherever the platform draws one; the only
bar that can promise to take no room is one the browser does not draw. The
viewport hides its native bars and the thumb is drawn by Base UI's
ScrollArea from the scroll position.

**Hidden at rest, grabbable on hover.** The bar appears while the pointer is
over the area or while it scrolls, and fades out after. The track is wider
than the thumb, and the thumb thickens under the pointer: four pixels read as
a hint and are hopeless as a grip. A bar is mounted only for an axis that
actually overflows, so a list that fits draws nothing. In a
[Drawer](/dowel/components/drawer/) the bar is out of the swipe
(`data-base-ui-swipe-ignore`): a press on the thumb drags the thumb, not the
drawer.

**The keyboard still scrolls, and that is why `label` is required.** A box
that scrolls has to be reachable, or a reader without a pointer never sees
what is below the fold (axe's `scrollable-region-focusable`). The viewport
becomes a tab stop exactly when its content overflows, and a tab stop has to
be called something. Whether the content will overflow is not known when the
product is written, so the name cannot be left for the long case - it is a
required prop with no default, like every word in the set.

**Fades follow the distance left.** `fade` masks the content at the edges
where there is more to see, reading Base UI's overflow distances, so an edge
already at its end stays sharp and a fade grows in as scrolling starts
rather than switching on. A mask rather than a painted gradient, because a
gradient would have to be the colour of whatever sits behind the area. The
mask is there only while the content overflows. Under one, a `glass` panel
cannot blur what is behind it, so it turns opaque; while everything fits, it
stays glass.

**The height goes on the root, and so does a ceiling.** `className` sizes the
area — `h-64`, `flex-1`, `max-h-80` — and the viewport is a flex item of the
root, as tall as its content, the root's height or its ceiling, whichever is
set. It used to fill the root at `100%`, and `100%` of a root with a ceiling
and no height is no height at all: the content was clipped at the ceiling and
nothing scrolled. A product that needs the scrolling element — to set its
position, or to feed a virtual list — takes it through `viewportRef`.

**Laid out as the product asks.** `contentClassName` goes on the box the
content is laid out in: `flex min-h-full flex-col` lets a spacer push what
follows to the foot of an area taller than its content, which is how
[NavColumn](/dowel/components/nav-rail/) keeps a rail's settings at the bottom.

**A landmark can be the box that scrolls.** When the scrolling box is itself a
`<main>` or a `<nav>`, wrapping it in a named group would make a reader hear
the same place twice. `render` draws the viewport as that element, and the tab
stop is then the landmark, named by its own role — so `label` is left out. The
types take one or the other, never both and never neither.

```tsx
<ScrollArea render={<main />} orientation="vertical" className="min-h-0 flex-1">
  <Routes>{/* … */}</Routes>
</ScrollArea>
```

The set scrolls this way wherever it scrolls a box of its own:
[`Screen`](/dowel/components/app-shell/), a `column`
[NavRail](/dowel/components/nav-rail/) and its NavColumn,
[`TableScroll`](/dowel/components/table/), the body of a
[Dialog](/dowel/components/dialog/) and a [Drawer](/dowel/components/drawer/),
[CodeBlock](/dowel/components/code-block/),
[DiffView](/dowel/components/diff-view/),
[JsonViewer](/dowel/components/json-viewer/),
[VirtualList](/dowel/components/virtual-list/),
[VirtualGrid](/dowel/components/virtual-grid/), a windowed
[TreeView](/dowel/components/tree-view/), the list of a
[NotificationBell](/dowel/components/notification-bell/), the sentence of a
[Toast](/dowel/components/toast/) and the details of an
[ErrorBoundary](/dowel/components/error-boundary/). A popup keeps the theme's
bar: a Select's list and the command palette's, which Base UI measures to place
the popup and to scroll the highlighted item into view, and the room any popup
keeps for a window too small for it. A second scroller inside a box Base UI
scrolls would answer to neither, and the room is a popup's last resort rather
than its layout.

**A list scrolls one way.** Base UI sizes the content to `fit-content`, which is
right for a table that is meant to be wider than its box and wrong for a list:
a row that should truncate to its column widens the content instead, and the
list scrolls sideways by the length of its longest title. `orientation="vertical"`
holds the content to the viewport's width, so rows truncate, and draws no
sideways bar; `horizontal` does the same the other way, for a strip of chips.

 FENCE3

## Props

| Prop | Type | Default | |
| --- | --- | --- | --- |
| `label` | `string` |  | Names the viewport, which becomes a tab stop when its content overflows: "Recent activity", "Diff of main.rs". No default - it is the product's word. |
| `render` | `ReactElement<unknown, string \| JSXElementConstructor<any>>` |  | The element the scrolling box is drawn as, when that box is a landmark of its own - `<main />` for a screen, `<nav aria-label="Screens" />` for a rail. Its role and name are the tab stop's, so `label` is left out. |
| `fade` | `boolean` | `false` | Fade the edges that have more content past them. |
| `orientation` | `horizontal \| vertical \| both` | `'both'` | Which way the content may move. `vertical` for a list whose rows truncate to the column; `both` for a table or a picture. |
| `viewportRef` | `Ref<HTMLDivElement>` |  | The scrolling element itself, for a product that sets or reads its position - a virtual list, a scroll-to-latest. |
| `className` | `string` |  | On the root: its size is the area's size, so a height or a ceiling - `h-64`, `max-h-80`, `flex-1` - goes here. |
| `viewportClassName` | `string` |  | On the scrolling element: what scrolls with it, such as `overscroll-contain`. |
| `contentClassName` | `string` |  | On the box the content is laid out in: `flex min-h-full flex-col` lets a spacer push what follows to the foot of an area taller than its content. |
| `children` (required) | `ReactNode` |  |  |
