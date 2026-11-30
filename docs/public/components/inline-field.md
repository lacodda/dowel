# InlineField

Source: https://lacodda.github.io/dowel/components/inline-field

FENCE0 

See it live on the stand: https://lacodda.github.io/dowel/stand/#inline-field

A work's fields - a number, a key, a timecode, an empty one - and cells named only by their column.

## Notes

**For a board read far more often than it is edited.** The numbers on a work's
overview, the cells of a storyboard: every value sits as text until it is
touched. A modal to change one BPM is a lost context and a click too many, and
a column of always-on boxes is a form nobody asked to fill in. kilna had nine of
these editors, each with its own idea of what Enter and Escape mean; this is one
idea, and its rules are [FieldDraft](/dowel/components/field-draft/)'s:

- **Enter or leaving keeps a change** — and only a change: tabbing through
  twelve untouched fields writes nothing.
- **Escape takes it back** and writes nothing.
- **While nobody is typing, the field follows the stored value**; while someone
  is, their words win until they leave.
- **Enter on something unreadable keeps the words and marks them** — "1:75" is a
  typo one key from right. Leaving with them puts the stored value back, because
  a box showing a value that was not saved is a second truth.

```tsx
<InlineField label={t('bpm')} codec={numberCodec} value={work.bpm} placeholder="—" onCommit={(bpm) => save({ bpm })} />
<InlineField label={t('key')} value={work.key} onCommit={(key) => save({ key })} />
<InlineField label={t('length')} codec={timecodeCodec} value={work.seconds} onCommit={(seconds) => save({ seconds })} />
```

**It is always an `<input>`.** Not text that swaps to an input on click: a swap
loses the caret position, costs a render, and leaves the value unreachable by
Tab. The box is undressed until it is hovered or focused — a border under the
pointer, the accent when you are in it — and pulled left by its own padding, so
the text lines up with the caption above it.

**What a value is, is a codec.** `parse` reads what was typed and `format`
spells the stored value, so the field can never show one thing and store
another. `parse` answers `null` for an empty box — a value cleared, not a value
of zero — and `undefined` for text it cannot read, which the field refuses
rather than guesses at. Text needs no codec; a number without one does not
compile.

| Codec | Reads | Writes |
| --- | --- | --- |
| `textCodec` | the text as typed | the same |
| `numberCodec` | `120`, `3,5`, `-2`; empty is `null` | `120`, `3.5` |
| `timecodeCodec` | `83`, `1:23`, `0:04.5`, `1:00:00` — seconds; `1:75` is refused | `m:ss`, a tenth only when there is one |

A product's own — a key signature, a tempo range — is two functions:
`{ parse, format }`, with `mono: true` for figures that should line up and an
`inputMode` for the keyboard a phone offers.

**`onCommit` can refuse.** Return `false` — a server that said no — and the
field goes back to the stored value.

**`onCommit` can take its time.** Return the product's own promise and the field
waits for it: `aria-busy` while it is out, and a refetch of the old value in the
meantime does not put the old text back. A promise of `false` refuses, the same
as a plain `false`. A promise that **rejects** — the network, a server that fell
over — leaves what was typed in the box, drawn in the colour of a failure, and
the next Enter tries the same words again. Pair it with
[SaveState](/dowel/components/save-state/)'s `failed` to say so in words.

```tsx
const save = useMutation({ mutationFn: (bpm: number | null) => api.patch(work.id, { bpm }) })

<InlineField label={t('bpm')} codec={numberCodec} value={work.bpm} onCommit={(bpm) => save.mutateAsync(bpm)} />
<SaveState status={useSaveStatus(save.isPending, save.isError)} failedLabel={t('save.failed')} />
```

**A cell under a column header** takes `labelHidden`: the caption stays the
input's name for a reader and leaves the screen, because the header already
says it.

## Props

| Prop | Type | Default | |
| --- | --- | --- | --- |
| `label` (required) | `ReactNode` |  | What the value is called: the caption above it. |
| `labelHidden` | `boolean` |  | Keep the caption for a screen reader and take it off the screen - for a cell whose column header already names it. |
| `placeholder` | `string` |  | What an empty value shows. A dash reads as "nothing yet"; a blank box reads as a rendering fault. |
| `disabled` | `boolean` |  | Shows the value and refuses to edit it. |
| `className` | `string` |  |  |
| `value` (required) | `string \| null` |  | The stored value; `null` for none. |
| `onCommit` (required) | `(value: string \| null) => CommitAnswer` |  | Called once, with the parsed value, when a change is kept. Return `false` to refuse it - a server that said no - and the field goes back to the stored value. Return a promise to have the field wait: a promise of `false` refuses the same way, and one that rejects leaves what was typed in the box, marked as not saved, to try again. |
| `codec` | `Codec<string>` |  | How the value is read from the text and spelled back. Left out, the value is plain text. |
