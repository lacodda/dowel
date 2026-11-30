# SectionNav

Source: https://lacodda.github.io/dowel/components/section-nav

FENCE0 

See it live on the stand: https://lacodda.github.io/dowel/stand/#section-nav

A settings column with icons and a current section, beside the heading it opens - press a row to move.

## Notes

A settings screen is the usual case: five or six sections, each its own
address so it can be linked to and the back button walks between them, listed
down the left with the current one tinted. Every product draws the same
column, and every product draws the active row a little differently — which
is exactly the drift a shared list exists to stop.

```tsx
<div className="grid gap-8 md:grid-cols-[11rem_minmax(0,1fr)]">
  <SectionNav
    label={t('settings.title')}
    items={SECTIONS.map((id) => ({ id, label: t(`settings.section.${id}`), icon: <Icon id={id} /> }))}
    activeId={section}
    render={(item) => <Link to={`/settings/${item.id}`} />}
    className="md:sticky md:top-0"
  />
  <div>
    <SectionHeading title={t(`settings.section.${section}`)} description={t(`settings.hint.${section}`)} />
    <Body section={section} />
  </div>
</div>
```

**The rows are your links.** `render` takes the item and answers with the
element to draw it as — a router's link, an `<a>`, whatever you navigate with
— and the component puts the row's clothes, its icon and its `aria-current`
on it, the way [Button](/components/button/) takes a `render`. Without
`render` a row is a button and `onSelect` says which was pressed, for a screen
whose sections are state rather than routes.

**The current section is announced, not only tinted.** The active row carries
`aria-current="page"`, which is how a screen reader learns which of six
identical links is where you are.

**The caption names the landmark.** `label` is drawn above the list and the
`<nav>` is labelled by it, so the same word serves the eye and the reader.
`labelHidden` keeps the name and takes the caption off the screen — for a
screen whose own title already says it, where a list captioned "Settings" under
a heading "Settings" names the screen twice.

**A long name stays on one line.** The column is a fixed width, and a label
that wraps makes one row taller than every other — which in a two-language
product happens to one section and not the rest, so the column reads as ragged
and the line height stops meaning anything. A label given as a string is the
row's `title` as well, so the whole name is there on hover.

**A section can say what it holds.** `description` is a line under the label —
"Theme, language, start screen" — so a reader chooses a section by its
contents rather than guessing from one word. It is cut at two lines, for the
same reason the label is cut at one. With descriptions, every name is set
semibold in the text's ink and the description is the quieter line under it:
the column is read by its names, so they all carry the weight, and the current
section is told by its tint and `aria-current` rather than by being the only
bold one.

**The heading is the other half.** `SectionHeading` is the title and the
one-line hint above a section's body, so the column and the page it opens are
set in the same type.

## Props

### `SectionNav`

| Prop | Type | Default | |
| --- | --- | --- | --- |
| `label` (required) | `string` |  | What the list is called: the caption above it, and the name a screen reader gives the landmark. |
| `items` (required) | `readonly SectionNavItem[]` |  | The sections, in order. Each row is a button, or the element `render` returns for it. |
| `activeId` | `string` |  | Which item is the current page. |
| `render` | `(item: SectionNavItem) => RenderProp<Record<string, unknown>>` |  | The element a row is drawn as - `render={(item) => <NavLink to={…} />}`. The row's props are merged onto it, the way Button takes a `render`. |
| `onSelect` | `(id: string) => void` |  | Pressed, whatever the row is drawn as. |
| `labelHidden` | `boolean` | `false` | Keep the caption as the landmark's name and take it off the screen. For a screen whose own title already says it - a settings screen headed "Settings" with a list captioned "Settings" names itself twice, which is what kilna's did. |
| `level` | `1 \| 2 \| 3 \| 4 \| 5 \| 6` | `2` | Where the caption stands in the outline: `2` by default, beside the screen's title. |

And every prop of `HTMLAttributes<HTMLElement>` except `children`, `onSelect`, passed on.

### `SectionHeading`

The title of the open section and the line under it.

| Prop | Type | Default | |
| --- | --- | --- | --- |
| `title` (required) | `ReactNode` |  | The open section's title, drawn as a heading. |
| `description` | `ReactNode` |  | A line under the title that says what the section is for. |
| `level` | `1 \| 2 \| 3 \| 4 \| 5 \| 6` | `2` | Where the open section's title stands in the outline: `2` by default. |

And every prop of `HTMLAttributes<HTMLDivElement>` except `title`, passed on.
