# RadioGroup

Source: https://lacodda.github.io/dowel/components/radio-group

FENCE0 

See it live on the stand: https://lacodda.github.io/dowel/stand/#radio-group

A column of options, a row of them, cards, and a disabled group.

## Notes

**Reach for this when the options are worth the space.** A handful of short
choices read faster laid out than hidden behind a trigger, and each one becomes
a target rather than a step. Past about five, or when the labels are long, a
[Select](/dowel/components/select/) is the honest choice — this is not a Select
with more pixels.

```tsx
<RadioGroup aria-label="Ripeness" defaultValue="ripe">
  <Radio value="green">Green</Radio>
  <Radio value="ripe">Ripe</Radio>
  <Radio value="soft">Soft</Radio>
</RadioGroup>
```

**The group is the control.** That is what the arrow keys move within, what a
screen reader announces as one thing with a position in it, and why the group
takes the value rather than each button. `Radio` outside a group is a checkbox
that cannot be unchecked, which is why it is only useful inside one.

**One tab stop, not three.** Tab reaches the group and the arrows move the
choice — the behaviour a native radio group has and a row of styled buttons
does not.

**`orientation="horizontal"` for two or three short options.** A column is the
default because it stays readable as labels grow.

**A radio without words still needs a name.** In a table the option is the row,
so the dot stands alone; `aria-label` says which row it picks:

```tsx
<Radio value={plan.id} aria-label={plan.name} />
```

## Cards

Where a word is not enough to choose by, `RadioCard` gives the option a title
and a line of what comes of it:

```tsx
<RadioGroup aria-label="Who may read it" value={access} onValueChange={setAccess}>
  <RadioCard value="me" title="Only me">
    It is listed nowhere, and a link to it opens nothing.
  </RadioCard>
  <RadioCard value="link" title="Whoever has the link">
    Listed nowhere, and read without signing in.
  </RadioCard>
</RadioGroup>
```

The whole card is the target. The title is the radio's name and the line under
it its description: read as one name, the two are a sentence where a word was
asked for. Three or four of them is a screen of choices; for more, the lines are
a page of their own.

## Its name

Name the group. It is the question the options answer, and without it a reader
hears three values and no subject:

 FENCE4

## Props

### `RadioGroup`

| Prop | Type | Default | |
| --- | --- | --- | --- |
| `children` (required) | `ReactNode` |  |  |
| `value` | `string` |  | The `value` of the selected radio. Controlled; pair it with `onValueChange`. |
| `defaultValue` | `string` |  | The `value` selected at first, when the group is uncontrolled. |
| `onValueChange` | `(value: string) => void` |  | Called with the `value` of the radio the reader chose. |
| `disabled` | `boolean` |  | Disables every radio in the group. |
| `readOnly` | `boolean` |  | Shows the selection but does not let it change. |
| `required` | `boolean` |  | Marks the group as requiring a choice for form validation. |
| `name` | `string` |  | The field name submitted with a form. |
| `orientation` | `horizontal \| vertical \| null` |  | Lay the options out in a row. For two or three short ones; a column is the default because it stays readable as labels grow. |
| `aria-label` | `string` |  | The accessible name of the group, when no visible label names it. |
| `aria-labelledby` | `string` |  | The id of a heading that names the group, when it stands outside a Field. |
| `className` | `string` |  |  |

### `Radio`

| Prop | Type | Default | |
| --- | --- | --- | --- |
| `value` (required) | `string` |  | What the group's `value` becomes when this radio is chosen. |
| `children` | `ReactNode` |  | The words next to the dot. Omit only where the option is already on screen beside it - a row of a table - and give `aria-label` instead. |
| `disabled` | `boolean` |  | Disables this radio alone; the label dims with it. |
| `aria-label` | `string` |  | The accessible name, for a radio with no `children`. |
| `className` | `string` |  |  |

### `RadioCard`

One of a few, where each needs a line to be chosen by: how a product is updated, who may read a page. The card is the target, and the dot in it is the radio.

| Prop | Type | Default | |
| --- | --- | --- | --- |
| `value` (required) | `string` |  | What the group's `value` becomes when this card is chosen. |
| `title` (required) | `ReactNode` |  | What is chosen, in a word or two. The radio's name. |
| `children` | `ReactNode` |  | What comes of choosing it, in a line. The radio's description. |
| `disabled` | `boolean` |  | Disables this card alone; it dims as a whole. |
| `className` | `string` |  |  |
