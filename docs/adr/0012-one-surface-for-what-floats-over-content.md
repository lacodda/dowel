# ADR 0012: One surface for what floats over content, held over black and over white

- Status: accepted
- Date: 2026-12-30

## Context

ADR 0010 holds every ink on every ground the theme owns. A legend on a map, the controls of a video, a bar that stays while the page scrolls under it stand on a ground the theme does not own: whatever the content happens to be. Three answers had grown for it. The set's `ActionBar` drew `bg-bg/95` with a blur and nothing measured it. A product with a full-screen sky wrote a surface of its own, the raise at 72% over a 12px blur, on some twenty panels, and found that a caption in the quietest ink came to 3.16:1 there. Other products would write a third.

The choice of opacity looks like taste. It is a sum. The content under the surface may be white behind one word and black behind the next, so the surface has to hold its inks over both, and everything between follows.

## Decision

**A token, `--glass`, and a utility, `glass`.** The raised surface at a part of its opacity, and a 12px blur of what shows through. The two are one thing: a fill alone lets a map's words through sharp, under the words on the panel. The hairline is not in the utility, because where it goes is the shape's to say: `Panel variant="glass"` has it all round, a stuck `ActionBar` on the side that faces the page.

**Its cover is the least that keeps the inks.** `contrastPromises` gains a `behind`: the darkest and the lightest content there is. On `glass`, over both, for every product: `text` at AAA, `dim` at AA, and the same two on a `soft` hover laid over it; the accent and the four statuses at AA; `edge` as a boundary. That needs 93% in the dark theme and 88% in the light one. `faint` would need 96% in the dark theme, where nothing is left to call glass, so it is not promised there, the way it is not on a tinted fill; nor is a tinted fill's own word (`accent` on `accent-soft`), which over a white page falls to 3.8:1.

**A filter does not buy more.** Darkening what shows through, so that the fill could be thinner, was considered. What the sum bounds is how much light arrives at the word, and a white page at 7% and a page dimmed to a third at 21% arrive the same; the second only adds a filter an ancestor's `opacity` can switch off.

**A product that knows its content may thin it.** `--glass-cover` is a parameter of the theme like `--neutral-tint`. A sky that is always dark lets a product set 72%, and the sum over that sky is then the product's to hold.

**It closes for a reader who asked for that.** `prefers-contrast: more`, `prefers-reduced-transparency: reduce`, forced colours and paper replace `--glass` itself with an opaque surface, so a product's own cover does not outrank them.

**The set has no second one.** A test refuses a surface thinned by hand (`bg-bg/95`) and a blur of one's own anywhere in the registry; a scrim (`bg-black/50`) is not a surface, it carries no words.

## Consequences

- `ActionBar` stuck to an edge changes shade: it stood on the page's ground and stands on the raised one, a step apart in both themes.
- At 93% the glass of the dark theme is mostly surface. That is the price of a promise over any picture, and the parameter is the way to pay less where the picture is known.
- ADR 0010 says a pair on two translucent layers is promised nowhere. It is now, in one place: a `soft` hover on the glass, because a toolbar over a map has buttons.
