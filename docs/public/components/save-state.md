# SaveState

Source: https://lacodda.github.io/dowel/components/save-state

FENCE0 

See it live on the stand: https://lacodda.github.io/dowel/stand/#save-state

Beside a field, the four states, and running.

## Notes

**A form without a Save button still has to say what it did.** Otherwise the
reader is left guessing whether their edit survived, and the usual answer to
that guess is pressing Ctrl+S at a page that has no such thing.

```tsx
const status = useSaveStatus(mutation.isPending, mutation.isError)

<SaveState
  status={status}
  savingLabel={t('save.saving')}
  savedLabel={t('save.saved')}
/>
```

**The tick decays.** One that never leaves stops meaning "just now" and becomes
furniture — part of the layout the reader stops seeing, which is the opposite
of what an indicator is for. `linger` controls how long it stays.

**Only a real save earns one.** The hook watches the falling edge of the
mutation, so mounting beside one that is already idle shows nothing. Without
that, arriving at a page would flash a tick for a save that happened before the
reader got there.

**A failure is not a save.** Pass `isError` and the tick is skipped — saying
"saved" underneath a failure is worse than saying nothing at all — and the
status is `failed`. Give it words and the line says it, in the colour of a
failure, with a button to try again:

```tsx
<SaveState
  status={status}
  savingLabel={t('save.saving')}
  savedLabel={t('save.saved')}
  failedLabel={t('save.failed')}
  onRetry={() => mutation.mutate(lastValue)}
  retryLabel={t('save.retry')}
/>
```

A failure does not decay like the tick: it stays until the next save starts,
because one that fades is one the reader missed. `onRetry` and `retryLabel`
travel together, as [QueryState](/dowel/components/query-state/)'s do, and the
button stands beside the live region rather than inside it, so its words are
not read out with every announcement. Where several of these can stand on one
screen, `retryName` says which one it is — "Try again: Display name" — to a
reader who meets the button in a list of buttons. **Without `failedLabel` a failure draws
nothing**, as it did before 1.2: a product that already says its failures in a
toast keeps one announcement, not two.

**It holds its width when idle.** The line sits next to a field; if it grew and
shrank with its own text, the layout would twitch on every save. It goes
transparent rather than away.

**One live region, announced politely.** The ring is drawn from
[Spinner](/dowel/components/spinner/)'s variants rather than by using Spinner,
which carries its own `role="status"` — nesting live regions gives a screen
reader two announcements for one event. And `polite` rather than `assertive`,
because interrupting someone mid-sentence to say a field saved is how people
learn to turn a screen reader's verbosity down.

**The words are yours.** A primitive with a string of its own cannot be
translated.

## Props

The indicator itself.

| Prop | Type | Default | |
| --- | --- | --- | --- |
| `onRetry` (with `retryLabel`) | `() => void` |  | Try the failed save again: a button beside the words of a failure. |
| `retryLabel` (with `onRetry`) | `string` |  | The button's words - "Try again". Required with `onRetry`. |
| `retryName` | `string` |  | The button's name for a screen reader, where several of these can stand on one screen - "Try again: Display name". It begins with `retryLabel`, so that saying what is seen still presses it. |
| `status` (required) | `idle \| saving \| saved \| failed` |  | What to show. Usually from `useSaveStatus`. |
| `savingLabel` | `ReactNode` |  | What to say while saving. The product's word, in the product's language. |
| `savedLabel` | `ReactNode` |  | What to say once it is saved. |
| `failedLabel` | `ReactNode` |  | What to say when the save failed - "Not saved". Without it a failure is not drawn here, for a product that says it elsewhere. |
| `className` | `string` |  |  |
