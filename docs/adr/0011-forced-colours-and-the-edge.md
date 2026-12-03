# ADR 0011: A boundary token for what identifies, and four utilities for forced colours

- Status: accepted
- Date: 2026-12-03

## Context

ADR 0010 promised every ink as text and left two modes outside: non-text contrast as drawn (WCAG 1.4.11), which the theme only promised under `prefers-contrast: more`, and Windows' contrast themes (`forced-colors: active`), where the system replaces the palette and the tokens stop mattering.

As drawn, a field's border, a checkbox's box and a radio's ring were `line` or `line-2`, the hairlines - about 1.4:1 against the grounds. So were the idle segments of a tier, a track and a rating, and the neutral status dot: the line or the fill that is the only thing telling the control from its ground, or one state from another.

Under forced colours, a walk of the stand found 46 sections broken: marks drawn only by a fill (a switch's thumb, a radio's dot, a slider's range, a heatmap's squares, bars, meters, skeletons) were Canvas on Canvas; states drawn only by a fill or a weight (the chosen segment, the selected tab, the checked switch, the current row of a rail) looked like their neighbours. Four focus rings were never drawn in any theme, because `outline-none` in Tailwind 4 sets the outline's style to none for every state and `focus-visible:outline-2` only sets a width.

The stand's live axe run had also found `faint` captions at 3:1 (finding 2798). The palette gate has since held every pair at every step of the type scale, but nothing held a word drawn on a fill an ancestor paints.

## Decision

**A new token, `edge`, is the boundary.** It is promised at 3:1 on every neutral and tinted ground in both modes, and is used only where a line or a fill alone identifies a control or carries a state: the border of every field, a checkbox, a radio, the idle marks of a meter or a scale, a neutral dot, a pending step, a scrollbar's thumb. The hairlines are not raised: they border every card and panel, which a reader identifies by what is in them, and at 3:1 the whole set would get heavier. Under more contrast the hairlines still become boundaries, and `edge` rises with the text.

**Forced colours get four utilities, each inert outside the mode.**

- `forced-selected`: Highlight behind, HighlightText on it and everything inside.
- `forced-fill`: a mark in the ink the system gave its parent.
- `forced-edge`: an inset 1px CanvasText outline.
- `forced-datum`: a mark's own colour kept where the colour is the datum, with an inset outline.

Each one goes under the same variant as the fill it stands in for. Inset outlines rather than the transparent border first planned: they change no box and need no border slot in a primitive that has none. `forced-selected` takes its element out of the forcing, because Chromium lays a Canvas backplate behind forced text, which turns HighlightText white on white. It is `!important` inside the mode, because the element's own fill utility has the same weight and would win by source order.

**Every word drawn is a promised pair.** A browser walk resolves each visible word on the stand back to its ink token and the fill under it, in both themes. The pair has to be one `contrastPromises` names, and the size a step of the scale (10px or more). `faint` below the base step is not turned into `dim`: `faint` now clears AA at every step on the neutral grounds. What stays forbidden is `faint` on a tinted fill, at any size.

## Consequences

- Every field, checkbox and radio of every product draws a visibly stronger border. The idle marks of meters, ratings and bars are darker in the light theme and lighter in the dark.
- Three gates hold this. The palette gate measures `edge` for every product. A browser walk of every section under forced colours checks marks, states against their neighbours, and every keyboard stop. A class gate requires a `forced-*` utility beside every state filled through a variant, and refuses `outline-none` beside a focus ring.
- A state set by a condition rather than a variant (`current ? 'bg-accent-soft' : ''`) is only caught by the walk: a product's own screens are its own to walk.
- The pairs walk reads the stand at rest. Hover and press are held only where one class list names both colours.
