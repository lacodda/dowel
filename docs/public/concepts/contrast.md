# Contrast

Source: https://lacodda.github.io/dowel/concepts/contrast

Contrast in dowel is not a property of a colour. It is a property of a pair -
an ink on a ground - and the theme states, pair by pair, which ones it
promises. Every promise is measured in CI for every product of the line, in
both themes and both contrast modes, from the colours a browser actually
resolved. A pair that is not on the list is a pair the set does not draw.

## What is promised

| Ink | On | Held to | For |
| --- | --- | --- | --- |
| `text` | `bg`, `raise`, `soft over bg`, `soft over raise`, `softer over bg`, `softer over raise`, `glass`, `soft over glass`, `accent-soft over bg`, `accent-soft over raise`, `good-soft over bg`, `good-soft over raise`, `warn-soft over bg`, `warn-soft over raise`, `bad-soft over bg`, `bad-soft over raise`, `info-soft over bg`, `info-soft over raise` | 7:1 (AAA) | body text |
| `dim` | `bg`, `raise`, `soft over bg`, `soft over raise`, `softer over bg`, `softer over raise`, `glass`, `soft over glass`, `accent-soft over bg`, `accent-soft over raise`, `good-soft over bg`, `good-soft over raise`, `warn-soft over bg`, `warn-soft over raise`, `bad-soft over bg`, `bad-soft over raise`, `info-soft over bg`, `info-soft over raise` | 4.5:1 (AA) | secondary text |
| `faint` | `bg`, `raise`, `soft over bg`, `soft over raise`, `softer over bg`, `softer over raise` | 4.5:1 (AA) | quiet text |
| `accent` | `bg`, `raise`, `soft over bg`, `soft over raise`, `softer over bg`, `softer over raise`, `glass`, `accent-soft over bg`, `accent-soft over raise` | 4.5:1 (AA) | a link, the word on its fill |
| `accent-2` | `bg`, `raise`, `soft over bg`, `soft over raise`, `softer over bg`, `softer over raise`, `glass` | 4.5:1 (AA) | a link under the pointer |
| `good` | `bg`, `raise`, `soft over bg`, `soft over raise`, `softer over bg`, `softer over raise`, `glass`, `good-soft over bg`, `good-soft over raise` | 4.5:1 (AA) | a status, the word on its fill |
| `warn` | `bg`, `raise`, `soft over bg`, `soft over raise`, `softer over bg`, `softer over raise`, `glass`, `warn-soft over bg`, `warn-soft over raise` | 4.5:1 (AA) | a status, the word on its fill |
| `bad` | `bg`, `raise`, `soft over bg`, `soft over raise`, `softer over bg`, `softer over raise`, `glass`, `bad-soft over bg`, `bad-soft over raise` | 4.5:1 (AA) | a status, the word on its fill |
| `info` | `bg`, `raise`, `soft over bg`, `soft over raise`, `softer over bg`, `softer over raise`, `glass`, `info-soft over bg`, `info-soft over raise` | 4.5:1 (AA) | a status, the word on its fill |
| `on-accent` | `accent`, `accent-2` | 4.5:1 (AA) | text on a fill |
| `bg` | `faint` | 4.5:1 (AA) | a glyph on a neutral mark |
| `on-good` | `good` | 4.5:1 (AA) | text on a fill |
| `on-warn` | `warn` | 4.5:1 (AA) | text on a fill |
| `on-bad` | `bad` | 4.5:1 (AA) | text on a fill |
| `on-info` | `info` | 4.5:1 (AA) | text on a fill |
| `edge` | `bg`, `raise`, `soft over bg`, `soft over raise`, `softer over bg`, `softer over raise`, `glass`, `soft over glass`, `accent-soft over bg`, `accent-soft over raise`, `good-soft over bg`, `good-soft over raise`, `warn-soft over bg`, `warn-soft over raise`, `bad-soft over bg`, `bad-soft over raise`, `info-soft over bg`, `info-soft over raise` | 3:1 (a boundary) | the edge or the mark that alone identifies a control or a state |

A translucent ground is measured the way the screen draws it: `soft over raise`
is the raised surface with the soft veil composited on top. The floor is WCAG's
rule for the kind of thing drawn, asked at every step of the type scale. The
scale stops at 21px and a weight of 600, which is never large text in WCAG's
sense, so every text floor here is the small-text one - there is no size in
the line at which a quieter ink would be enough.

## Three inks, and all of them are text

`text`, `dim` and `faint` are what you read, what you glance at, and what you
find when you look. All three clear AA on every neutral ground for every
accent; on a raised surface they sit at about 12.5, 7.9 and 5.3 to 1 in the
dark theme and 15, 9 and 5.9 in the light one - far enough apart to read as
three.

**`faint` is not for a tinted fill.** A selected row, a status, the accent's
soft fill: the quiet ink there is `dim`. Holding `faint` to AA on tints as well
would have pushed it above `dim` and left two inks where there were three.

## The edge, and the marks that carry a state

A line or a fill that is the only thing telling a control from its ground - a
field's border, a checkbox's box, a radio's ring - or the only thing telling a
state - the idle segments of a meter, a rating's empty marks, a neutral status
dot - is drawn in `edge`, and `edge` is promised as a boundary (WCAG 1.4.11,
3:1) on every ground a control stands on. The hairlines stay hairlines: `line`
and `line-2` border cards and panels, which a reader identifies by what is in
them, and at 3:1 they would make every screen heavier.

```tsx
<input className="rounded-md border border-edge bg-transparent ..." />
<span className={cn('h-5 flex-1 rounded-sm', filled ? 'bg-accent' : 'bg-edge')} />
```

**Fills do not stack.** An ink on two translucent layers - a soft button on a
tinted banner, a soft row on a soft surface - is a pair nobody promised (but
for a hover on `glass`, below), and
both layers darken or lighten the same way. Put the state somewhere else: a
solid button on the banner, a mark at the row's edge.

## Over content: `glass`

A legend on a map, the controls of a video, a bar the page scrolls under: the
ground there is not the theme's, and it may be white behind one word and black
behind the next. `glass` is the one surface for all of them - the raised surface
at a part of its opacity, over a blur of what shows through.

```tsx
<Panel variant="glass" className="absolute top-3 left-3 p-3">...</Panel>
<div className="rounded-lg border border-line glass">...</div>
```

Every promise on it is measured twice, over black and over white, and whatever
lies between follows. The cover is the least that keeps them: 93% in the dark
theme, 88% in the light one. The blur does not enter the sum - the average of
white is white - it is there so that the content's own words do not show
through under yours.

- `text` and `dim` hold on it, and on a `soft` hover over it: a toolbar over a
  map has buttons.
- `accent` and the statuses hold on the glass itself, not on their own soft
  fill there. A pressed toggle on it takes `text`, or a solid fill.
- `faint` does not. It would take 96%, and there is no glass left at 96%.

**Know your content, and thin it.** Over a sky that is always dark there is
nothing white to hold out against. The parameter is `--glass-cover`, and from
there the sum over your own content is yours to check:

```css
:root.dark {
  --glass-cover: 72%;
}
```

It closes by itself - an opaque surface, whatever the parameter says - for a
reader who asked for more contrast or for less transparency, under forced
colours, and on paper. And inside a `ScrollArea` with `fade` while it has
something to fade: a `mask`, a `filter` or an `opacity` of your own around a
glass panel takes the blur from it too, and what is behind shows through sharp.
Put those on the panel's content, or keep the panel outside.

## The accent

The light theme darkens every accent to one lightness. The dark theme leaves
an accent as the registry states it unless it is too dark to read as text, and
then lifts it to a floor - same hue, same chroma. Cobalt, crimson and iris were
3.7:1 as a link on a raised surface before it; every accent of the line now
clears AA as a link, and as the word on its own soft fill.

## More contrast

A reader who asks their system for more contrast gets it, with nothing for a
product to do:

| Ink | As drawn | Under more contrast |
| --- | --- | --- |
| `text` | AAA, 7:1 | AAA, 7:1 |
| `dim` | AA, 4.5:1 | AAA, 7:1, on every ground |
| `faint` | AA on the neutral grounds | AA on every ground, tints included |
| `line`, `line-2` | a hairline | a boundary, 3:1 |
| `edge` | a boundary, 3:1 | a boundary, rising with the text |

| Ink | On | Held to | For |
| --- | --- | --- | --- |
| `text` | `bg`, `raise`, `soft over bg`, `soft over raise`, `softer over bg`, `softer over raise`, `glass`, `soft over glass`, `accent-soft over bg`, `accent-soft over raise`, `good-soft over bg`, `good-soft over raise`, `warn-soft over bg`, `warn-soft over raise`, `bad-soft over bg`, `bad-soft over raise`, `info-soft over bg`, `info-soft over raise` | 7:1 (AAA) | body text |
| `dim` | `bg`, `raise`, `soft over bg`, `soft over raise`, `softer over bg`, `softer over raise`, `glass`, `soft over glass`, `accent-soft over bg`, `accent-soft over raise`, `good-soft over bg`, `good-soft over raise`, `warn-soft over bg`, `warn-soft over raise`, `bad-soft over bg`, `bad-soft over raise`, `info-soft over bg`, `info-soft over raise` | 7:1 (AAA) | secondary text |
| `faint` | `bg`, `raise`, `soft over bg`, `soft over raise`, `softer over bg`, `softer over raise`, `glass`, `soft over glass`, `accent-soft over bg`, `accent-soft over raise`, `good-soft over bg`, `good-soft over raise`, `warn-soft over bg`, `warn-soft over raise`, `bad-soft over bg`, `bad-soft over raise`, `info-soft over bg`, `info-soft over raise` | 4.5:1 (AA) | quiet text |
| `accent` | `bg`, `raise`, `soft over bg`, `soft over raise`, `softer over bg`, `softer over raise`, `glass`, `accent-soft over bg`, `accent-soft over raise` | 4.5:1 (AA) | a link, the word on its fill |
| `accent-2` | `bg`, `raise`, `soft over bg`, `soft over raise`, `softer over bg`, `softer over raise`, `glass` | 4.5:1 (AA) | a link under the pointer |
| `good` | `bg`, `raise`, `soft over bg`, `soft over raise`, `softer over bg`, `softer over raise`, `glass`, `good-soft over bg`, `good-soft over raise` | 4.5:1 (AA) | a status, the word on its fill |
| `warn` | `bg`, `raise`, `soft over bg`, `soft over raise`, `softer over bg`, `softer over raise`, `glass`, `warn-soft over bg`, `warn-soft over raise` | 4.5:1 (AA) | a status, the word on its fill |
| `bad` | `bg`, `raise`, `soft over bg`, `soft over raise`, `softer over bg`, `softer over raise`, `glass`, `bad-soft over bg`, `bad-soft over raise` | 4.5:1 (AA) | a status, the word on its fill |
| `info` | `bg`, `raise`, `soft over bg`, `soft over raise`, `softer over bg`, `softer over raise`, `glass`, `info-soft over bg`, `info-soft over raise` | 4.5:1 (AA) | a status, the word on its fill |
| `on-accent` | `accent`, `accent-2` | 4.5:1 (AA) | text on a fill |
| `bg` | `faint` | 4.5:1 (AA) | a glyph on a neutral mark |
| `on-good` | `good` | 4.5:1 (AA) | text on a fill |
| `on-warn` | `warn` | 4.5:1 (AA) | text on a fill |
| `on-bad` | `bad` | 4.5:1 (AA) | text on a fill |
| `on-info` | `info` | 4.5:1 (AA) | text on a fill |
| `edge` | `bg`, `raise`, `soft over bg`, `soft over raise`, `softer over bg`, `softer over raise`, `glass`, `soft over glass`, `accent-soft over bg`, `accent-soft over raise`, `good-soft over bg`, `good-soft over raise`, `warn-soft over bg`, `warn-soft over raise`, `bad-soft over bg`, `bad-soft over raise`, `info-soft over bg`, `info-soft over raise` | 3:1 (a boundary) | the edge or the mark that alone identifies a control or a state |
| `line` | `bg`, `raise` | 3:1 (a boundary) | a divider |
| `line-2` | `bg`, `raise`, `soft over bg`, `soft over raise`, `softer over bg`, `softer over raise`, `glass`, `soft over glass`, `accent-soft over bg`, `accent-soft over raise`, `good-soft over bg`, `good-soft over raise`, `warn-soft over bg`, `warn-soft over raise`, `bad-soft over bg`, `bad-soft over raise`, `info-soft over bg`, `info-soft over raise` | 3:1 (a boundary) | the edge of a control |

The mode follows `prefers-contrast: more`. A product that offers it as a
setting pins it with a class on the root, the same way it pins a theme:

```html
<html class="contrast-more">   <!-- on, whatever the system says -->
<html class="contrast-normal"> <!-- off, whatever the system says -->
```

It is written once for both themes, as mixes of the theme's own `text` with
its own ground, so it works in the light theme, the dark one and on paper
alike. The accent, the statuses and the fills already clear AA and stay as
they are.

## Where it is checked

- **The palette gate** resolves the theme in a browser for each of the line's
  products, in both themes and both modes, and measures every pair above.
- **The ink gate** reads the set's source: where one class list names an ink
  and a fill, the two have to be a promised pair. It also refuses a surface
  thinned by hand: `bg-bg/95` is a ground no promise covers.
- **The pairs walk** reads every word the stand draws, in both themes, back to
  the token it was drawn in and the fill under it: the pair has to be one the
  list names, and the size a step of the scale. It catches what one class list
  cannot show - `faint` on a fill an ancestor paints.
- **axe**, in a browser, over every item of the stand in both themes - see the
  [accessibility report](/dowel/reference/accessibility/). It sees one accent;
  the palette gate sees all of them.

The [stand](https://lacodda.github.io/dowel/stand/) measures the same list live, in the accent, theme
and contrast mode on screen.

## Forced colours

Windows' contrast themes (`forced-colors: active`) replace the palette with the
system's own few colours: every background becomes Canvas, every text, border
and outline CanvasText, every shadow nothing. The tokens stop mattering, and
what breaks is structure - a mark drawn only by its fill is Canvas on Canvas,
a state drawn only by its fill looks like its neighbour.

The theme gives a product four utilities for that mode; each does nothing
outside it:

| Utility | For | Under forced colours |
| --- | --- | --- |
| `forced-selected` | a chosen state: checked, selected, pressed, current, highlighted | Highlight behind, HighlightText on it and on everything inside |
| `forced-fill` | a mark drawn by its fill: a thumb, a dot, a hairline | the ink the system gave its parent |
| `forced-edge` | a track, a skeleton, a meter's frame | an inset 1px CanvasText outline |
| `forced-datum` | a mark whose colour is the datum: a heatmap's square, a bar | its own colour kept, with an inset outline |

Put the utility under the same variant as the fill it stands in for:

```tsx
'data-[checked]:bg-raise data-[checked]:forced-selected'
```

Every primitive and block of the set does. The stand is walked in the mode -
every mark still seen, every state painted differently from its neighbour,
every stop of the keyboard painted differently once it is reached - and a
class gate fails a file that fills a state through a variant without saying
what the state is under forced colours.

## What is not covered

The pairs walk reads the stand at rest: a word under the pointer or mid-press
is held by the ink gate where one class list names both colours, and by
nothing else. A colour no token resolves to - a chart's series, the syntax of
a code block, an avatar's tone - is measured by axe in the stand's accent
alone.
