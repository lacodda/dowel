# UpdateStatus

Source: https://lacodda.github.io/dowel/components/update-status

FENCE0 

See it live on the stand: https://lacodda.github.io/dowel/stand/#update-status

The latest version, a newer one, a check under way and one that could not be made.

## Usage

```tsx
<UpdateStatus
  heading="Installed"
  name="kilna"
  version={version}
  released={`released on ${day(released)}`}
  state={check.isPending ? 'checking' : check.isError ? 'unknown' : newer ? 'newer' : 'latest'}
  said={newer ? `Version ${newer.version} is out.` : 'This is the latest version.'}
  checked={`Checked today at ${time(checkedAt)}.`}
>
  {newer && (
    <Button variant="primary" onClick={() => setOpen(true)}>
      What is new in {newer.version}
    </Button>
  )}
  <Button onClick={check}>Check for updates</Button>
</UpdateStatus>
```

It is the top of a product's Updates screen. Under it go the
[channel](/dowel/components/update-channel/) and, on a press,
[the window that puts the update in](/dowel/components/update-dialog/).

## Notes

**Four states, and one of them is usually missing.** A check that could not be
made — offline, or the page of releases is down — is not "this is the latest
version", and a product that says so to somebody three releases behind has told
them to stop looking. `unknown` is that state, with a sign of its own; `checked`
then says when the releases were last read.

**The answer is read out where it was asked for.** The line is a live region
from the start, so a press on "Check for updates" is answered without the focus
going anywhere.

**The words are the product's**, the day and the time included: dowel does not
know the person's language.

**One primary button, and only when there is something to do.** "What is new in
1.38.0" leads to the window with the notes; the update itself is pressed there,
under what it brings.

## Props

| Prop | Type | Default | |
| --- | --- | --- | --- |
| `heading` (required) | `string` |  | Over the version: "Installed". |
| `name` (required) | `string` |  | The product's name, as it is written. |
| `version` (required) | `string` |  | The version that is running. |
| `released` | `ReactNode` |  | Beside it, in the product's words: when it came out. |
| `state` (required) | `checking \| latest \| newer \| unknown` |  | What is known: `unknown` is a check that could not be made, which is not the same as having the newest. |
| `said` (required) | `ReactNode` |  | The state in words: "This is the latest version." |
| `checked` | `ReactNode` |  | When it was last checked, in words. |
| `children` | `ReactNode` |  | The buttons: what is new, check again. |
| `level` | `1 \| 2 \| 3 \| 4 \| 5 \| 6` | `2` | Where `heading` stands in the page's outline: `2` by default. |
| `className` | `string` |  |  |
