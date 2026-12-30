# UpdateDialog

Source: https://lacodda.github.io/dowel/components/update-dialog

FENCE0 

See it live on the stand: https://lacodda.github.io/dowel/stand/#update-dialog

The offer and what follows a press, a failure, and a copy that does not replace itself. Press them.

## Usage

```tsx
<UpdateDialog
  open={open}
  onOpenChange={setOpen}
  title={`kilna ${offered.version}`}
  description="A copy of every space is made first. Then kilna closes, updates and opens again."
  releases={missedReleases(releases, installed, offered.version)}
  warning={running > 0 ? `${running} things are going on, and will be stopped.` : undefined}
  progress={
    install.isPending || install.isSuccess
      ? { said: 'Copying the data', amount: `${done} of ${whole}`, value: share * 100 }
      : undefined
  }
  error={install.isError ? `kilna was not updated. ${cause(install.error)}` : undefined}
  onUpdate={() => install.mutate()}
  labels={{ notes: 'What is new', cancel: 'Cancel', update: 'Update and restart', updating: 'Updating…' }}
/>
```

What puts the update in is the product's: the component draws the offer and says
how far along it is.

## Notes

**It opens on itself, not on its button.** The first button in it restarts the
product, and an Enter that was on its way somewhere else must not be the one
that presses it.

**Once begun, it cannot be shut.** While there is `progress`, Escape, a press
outside and the missing Cancel all do nothing: closing the window would hide the
restart rather than prevent it. Keep `progress` to the end — after a success the
next thing that happens is that the product closes, and an offer flashing up in
between reads as a failure.

**What will be stopped is said before the press.** `warning` is a line above the
buttons, not a second window after them.

**The step is read out, the amount is not.** `said` is a live region and changes
a few times; `amount` beside it changes with every megabyte. Leave `value` out
when nobody knows how much is left.

**A failure stays, with the button there again.** Whoever pressed may have
looked away while it came down. It leaves when a second attempt begins.

**A copy that does not replace itself** — installed by a package manager, or run
from an archive — is given `action` in place of the button: a link to the
download, or the command that updates it. Say why in `description`.

## Props

| Prop | Type | Default | |
| --- | --- | --- | --- |
| `open` (required) | `boolean` |  | Whether the offer is on the screen. |
| `onOpenChange` (required) | `(open: boolean) => void` |  | Called with `false` by Cancel, by Escape and by a press outside - and not at all while there is `progress`. |
| `title` (required) | `ReactNode` |  | What is offered: "kilna 1.38.0". |
| `description` | `ReactNode` |  | What a press does, before it is made: "A copy is taken first. Then kilna closes, updates and opens again." |
| `releases` (required) | `readonly ReleaseNote[]` |  | Every release on the way there, newest first: `missedReleases`. |
| `warning` | `ReactNode` |  | What is going on and will be stopped by the restart. |
| `progress` | `UpdateProgress` |  | Present from the press to the restart. |
| `error` | `ReactNode` |  | Why it was not updated. |
| `onUpdate` | `() => void` |  | Begin. |
| `action` | `ReactNode` |  | In place of the update button, for a copy that does not replace itself: one put here by a package manager is given a link to it. |
| `labels` (required) | `{ notes: string; cancel: string; update: string; updating: string; }` |  | The words of the window's own controls. |
| `container` | `HTMLElement \| ShadowRoot \| RefObject<HTMLElement \| ShadowRoot \| null> \| null` |  | Where to portal to, as `DialogPopup` takes it. |
