# dowel

Source: https://lacodda.github.io/dowel/

One theme, one token vocabulary, one set of primitives - so every product in the line looks made by one hand, and nobody sees the joint.

## Three places

**[The stand](https://lacodda.github.io/dowel/stand/)** is where the components are. Every one of them,
live, in either theme and in the accent of any product of the line — change the
accent and watch what follows from it: the hover shade, the soft fill, the focus
ring, the colour of text on an accent fill. None of which a component states for
itself.

**[The demo](https://lacodda.github.io/dowel/demo/)** is where they are used: kilna-lite, a small
product made of nothing but the [blocks](/dowel/blocks/list-detail-screen/) -
whole screens built from the components - on an invented world.

**These pages** are where the reasons are. What a token means, why a scale has
the steps it has, what a component will and will not do for you.

## Status

**v1.6.1.** The theme and its scales, an accent for each of the nineteen
products of the line, [every colour of each resolved](/dowel/reference/palettes/)
for a product that does not draw with a browser - as JSON and as a Rust
module, from one generator - the line's
[marks](/dowel/components/product-mark/) at the level their size calls for, and
a hundred and twenty-nine primitives, each with a page of its own on
[the stand](https://lacodda.github.io/dowel/stand/), which remembers the theme, the accent and the
density you left it in, and measures the contrast of whichever you chose; each
page ends with what axe found on it, in both themes, and the history of its
file, release by release - the whole of the first is the
[accessibility report](/dowel/reference/accessibility/). A form can be drawn
from the JSON Schema its data already has, by
[SchemaFields](/dowel/components/schema-fields/). Five
[blocks](/dowel/blocks/list-detail-screen/) - a list beside the open thing,
settings, a sign-in, a dashboard's first day, a text read a paragraph at a
time - and the first four are drawn together in [kilna-lite](https://lacodda.github.io/dowel/demo/). Dates
and numbers are written in the application's language, never the browser's, and
a month of days holds the screen it is given; the two date pickers are one
[shell](/dowel/components/calendar-popover/) a product's own picker is drawn
in too, and the title of a month opens the months of any year. A desktop
product's first second and its next version are in the set as well: the
[splash](/dowel/components/splash/) a build writes into the page before React is
there, and the [screen](/dowel/components/update-status/) that says what is new
and puts it in. Every box the set scrolls - a screen, a rail, a dialog's body, a table,
a code block, a long list - scrolls under the line's
[overlay bar](/dowel/concepts/scrollbars/), and so does this site. A key is written once, in one
[list of commands](/dowel/components/commands/) the keyboard, the palette and
the sheet of shortcuts all read, and it works on any keyboard layout. Size now
comes from the scale and is held there by a
gate; a pointer target has a floor the set cannot fall under; and density is an
attribute on a container rather than a prop, so one word on a form reaches
every control inside it, buttons included. A dialog scrolls in its body and
keeps its actions in the window, and a popup opened inside any overlay opens
above it. Everything that opens over the page
[fits the window on both axes](/dowel/guides/gates/#the-room-a-popup-has) and is
[driven by the keyboard](/dowel/guides/gates/#the-keyboard-for-everything-that-opens)
in a real browser, and a weekly mutation run holds every file's tests to a
[floor](/dowel/guides/gates/#tests-that-notice) of their own. Every props
table is read from the component's types, the
[catalogue](/dowel/reference/catalogue/) finds an item down to a prop it
takes, and [recipes](/dowel/recipes/list-that-loads/) compose screens from
files the tests render. The [lint rules](/dowel/guides/linting/) hold a product to the same
scale and to Button rather than a raw `<button>`, and rewrite a size written the
long way on their own. Components install from the
registry with `npx shadcn add`, singly or as a
[set](/dowel/guides/registry/); the theme is the `dowel-ui` package, which also
carries the [migration tools](/dowel/guides/migration/) a project crossing from
stock shadcn runs on itself, and the [upgrading guide](/dowel/guides/upgrading/)
lists every change that has broken a product, with the way through, read out
of the changelog. Every word the stand draws is a
[pair the theme promises](/dowel/concepts/contrast/), the edge of every field
and every mark that carries a state holds 3:1, and every primitive keeps its
marks, its states and its focus in Windows'
[contrast themes](/dowel/concepts/contrast/#forced-colours). Every class the set writes is compiled before it ships, and
every heading a primitive draws stands at the level the page gives it. Every
ink is held to its [contrast](/dowel/concepts/contrast/) floor on every ground
it may stand on, for every product, in both themes and under more contrast, and
a screen [prints](/dowel/guides/printing/) as dark ink on white whatever theme
it is in. Two
products of the line run on it:
[kilna](https://github.com/lacodda/kilna) and
[kasl-server](https://github.com/lacodda/kasl-server).

Development goes in versions, each one a single coherent theme; the
[roadmap](https://github.com/lacodda/dowel#roadmap) says what is next.
