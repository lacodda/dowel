# Panel

Source: https://lacodda.github.io/dowel/components/panel

FENCE0 

See it live on the stand: https://lacodda.github.io/dowel/stand/#panel

The three surfaces, and the caption that usually sits above one.

## Notes

**Four variants, for where it stands.** `raised` sits on the page, `floating`
has left it — a menu, a popover — and says so with a shadow, and `inset` is for
something inside another panel, where a second border would be a box drawn in a
box.

**`glass` is for content that is not the page.** A legend on a map, the controls
of a picture or a video: the panel lets some of it through, blurred, and its
words stay legible whether the content under them is black or white. The quiet
ink on it is `dim`, which is what `SectionLabel` is drawn in; `faint` is [not
promised there](/dowel/concepts/contrast/#over-content-glass).

**The corner is `lg`.** The two products this came from disagreed about it —
16px in one, 12px in the other — for a component with the same name and the
same job in both.

**`SectionLabel`** is included because a panel almost always has one and every
product wrote its own. Its letter-spacing is the one they argued about: 0.08em
in six files and 0.09em in three, for the same visual element. It is a token
now, so the argument cannot recur.

## Props

### `Panel`

| Prop | Type | Default | |
| --- | --- | --- | --- |
| `variant` | `raised \| floating \| glass \| inset` | `'raised'` |  |

And every prop of `HTMLAttributes<HTMLDivElement>`, passed on.

### `SectionLabel`

The small uppercase caption above a block of content.

Every prop of `HTMLAttributes<HTMLDivElement>`, passed on.
