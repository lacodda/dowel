# Settings that save as you go

Source: https://lacodda.github.io/dowel/recipes/settings-saved-as-you-go

A form with no Save button has to say what it did anyway, or the reader is
left wondering whether their edit survived. Composed from
[Field](/dowel/components/field/), [Input](/dowel/components/input/),
[Switch](/dowel/components/switch/),
[SegmentedControl](/dowel/components/segmented-control/) and
[SaveState](/dowel/components/save-state/). It is the inside of one section of
a settings screen: that block lays out the sections and the way between them,
this is what a section holds when there is no Save bar at its foot.

```tsx
/*
 * Recipe: settings that save as you go.
 *
 * A settings section with no Save button. Each field keeps itself when it is
 * committed - a text field on blur or Enter, a switch or a choice at once -
 * and says what happened next to it: saving, saved, or not saved. The hard
 * part is not the saving, it is the three promises around it: nothing is sent
 * while someone is still typing, a failure never throws away what they wrote,
 * and the outcome is told to a reader who cannot see the corner of the screen.
 *
 * Each field owns its own save, so a slow or failed one does not hold up the
 * others. `useFieldDraft` is given the promise of the save, and with it does
 * the whole of a text field: when to commit (blur, Enter; Escape takes the
 * text back), whether the save is out, and the words of one that failed.
 * `useSaveStatus` and `SaveState` say it, in a live region that is always
 * mounted, so a screen reader hears it change - and offer to try again.
 *
 * A failed save is not the field's `error`. That marks the box invalid, and
 * tells the reader that what they entered is wrong; it is not, the network is.
 *
 * This is not the settings screen block: that one lays out sections, a column
 * and a way back, and leaves the fields to the product. This is what goes
 * inside one of its sections when there is no Save bar to put at the foot.
 *
 * Wire `save` to the product's own mutation - `(key, value) => api.patch(...)`
 * - and let it reject on failure. Every word a reader sees is here, in one
 * place, for the product's language to replace.
 */
import { useRef, useState } from 'react'
import { Field } from '@/components/ui/field'
import { useFieldDraft } from '@/components/ui/field-draft'
import { Input } from '@/components/ui/input'
import { SaveState, useSaveStatus } from '@/components/ui/save-state'
import { Segment, SegmentedControl } from '@/components/ui/segmented-control'
import { Switch } from '@/components/ui/switch'

export type SettingValue = string | boolean

export interface Settings {
  name: string
  email: string
  digest: boolean
  density: 'comfortable' | 'compact'
}

export type SettingKey = keyof Settings

/**
 * One write at a time for one setting. Two of them on their way at once can
 * land in either order, and the older one would be what is stored.
 */
function useInTurn<T>(write: (value: T) => Promise<void>) {
  const last = useRef(Promise.resolve())
  return (value: T) => {
    const mine = last.current.then(() => write(value))
    last.current = mine.catch(() => {})
    return mine
  }
}

/** The quiet line beside a setting, and the way out of a failure. */
function Outcome({ status, what, onRetry }: { status: ReturnType<typeof useSaveStatus>; what: string; onRetry: () => void }) {
  return (
    <SaveState
      status={status}
      savingLabel="Saving"
      savedLabel="Saved"
      failedLabel="Not saved"
      onRetry={onRetry}
      retryLabel="Try again"
      // Named by the setting: several of these can be on screen at once.
      retryName={`Try again: ${what}`}
    />
  )
}

function TextSetting({
  label,
  help,
  settingKey,
  initial,
  save,
  type,
}: {
  label: string
  help?: string
  settingKey: SettingKey
  initial: string
  save: (key: SettingKey, value: string) => Promise<void>
  type?: 'email'
}) {
  const [stored, setStored] = useState(initial)
  const write = useInTurn((text: string) => save(settingKey, text))
  const draft = useFieldDraft(stored, async (text) => {
    await write(text)
    setStored(text)
  })
  const status = useSaveStatus(draft['aria-busy'] === true, draft['data-failed'] !== undefined)
  return (
    <div className="flex items-start gap-3">
      <Field label={label} help={help} className="flex-1">
        <Input type={type} {...draft} />
      </Field>
      {/* Leaving the field is what saves it, so leaving it again is the retry. */}
      <Outcome status={status} what={label} onRetry={draft.onBlur} />
    </div>
  )
}

/**
 * A setting that is chosen rather than typed: saved at once, since there is no
 * half-made choice. What was chosen stays on screen until it is stored or put
 * back by hand.
 */
function useChoice<T extends SettingValue>(initial: T, save: (value: T) => Promise<void>) {
  const [stored, setStored] = useState(initial)
  const [value, setValue] = useState(initial)
  const [attempt, setAttempt] = useState<'none' | 'out' | 'failed'>('none')
  // Only the newest choice may settle the state: a slow answer to an old one
  // must not land over it.
  const newest = useRef(0)
  const write = useInTurn(save)

  const choose = (next: T) => {
    const mine = ++newest.current
    setValue(next)
    if (attempt !== 'out' && next === stored) {
      // Put back by hand: nothing to send, and no failure any more.
      setAttempt('none')
      return
    }
    setAttempt('out')
    write(next).then(
      () => {
        setStored(next)
        if (mine === newest.current) setAttempt('none')
      },
      () => {
        if (mine === newest.current) setAttempt('failed')
      },
    )
  }

  const status = useSaveStatus(attempt === 'out', attempt === 'failed')
  return { value, choose, status, retry: () => choose(value) }
}

function SwitchSetting({
  label,
  settingKey,
  initial,
  save,
}: {
  label: string
  settingKey: SettingKey
  initial: boolean
  save: (key: SettingKey, value: boolean) => Promise<void>
}) {
  const setting = useChoice(initial, (value) => save(settingKey, value))
  return (
    <div className="flex items-start gap-3">
      <Field beside label={label} className="flex-1">
        <Switch checked={setting.value} onCheckedChange={setting.choose} />
      </Field>
      <Outcome status={setting.status} what={label} onRetry={setting.retry} />
    </div>
  )
}

function DensitySetting({
  initial,
  save,
}: {
  initial: Settings['density']
  save: (key: SettingKey, value: string) => Promise<void>
}) {
  const setting = useChoice<string>(initial, (value) => save('density', value))
  return (
    <div className="flex items-start gap-3">
      <div className="flex flex-1 flex-col gap-1.5">
        <span id="density-label" className="caption">
          Density
        </span>
        <SegmentedControl aria-labelledby="density-label" value={setting.value} onValueChange={setting.choose}>
          <Segment value="comfortable">Comfortable</Segment>
          <Segment value="compact">Compact</Segment>
        </SegmentedControl>
      </div>
      <Outcome status={setting.status} what="Density" onRetry={setting.retry} />
    </div>
  )
}

export function SettingsSavedAsYouGo({
  initial,
  save,
}: {
  /** The settings as the server has them. */
  initial: Settings
  /** Writes one setting. Reject to say it did not stick. */
  save: (key: SettingKey, value: SettingValue) => Promise<void>
}) {
  return (
    <section aria-labelledby="profile-settings-heading" className="flex max-w-lg flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h2 id="profile-settings-heading" className="text-lg font-semibold text-text">
          Profile
        </h2>
        <p className="text-sm text-dim">Changes are kept as you make them. There is nothing to save.</p>
      </div>
      <TextSetting label="Display name" settingKey="name" initial={initial.name} save={save} />
      <TextSetting
        label="Email"
        help="Receipts and sign-in links go here."
        settingKey="email"
        type="email"
        initial={initial.email}
        save={save}
      />
      <SwitchSetting label="Email me a weekly digest" settingKey="digest" initial={initial.digest} save={save} />
      <DensitySetting initial={initial.density} save={save} />
    </section>
  )
}
```

## What it gets right

**Nothing is sent while someone is typing.** A text field saves when it is
left or when Enter is pressed - never per keystroke - and leaving it
unchanged sends nothing at all.

**A switch or a choice saves at once.** There is no half-typed state of a
switch, so waiting for a blur would only make the reader wonder.

**The outcome is announced.** The line beside each field is a polite live
region that is always on the page, so a screen reader hears "Saving" and then
"Saved" change in place; the tick fades on its own.

**A failure keeps what was typed.** The box still shows the text and the line
beside it says "Not saved", in the same region a reader has been hearing -
never "Saved" over a save that was not. It is not the field's `error`: that
marks the box invalid, and what was entered is fine. The network is not.

**A failure has a way out.** "Try again" sends the same value again, and its
name says which setting it is for, since several can be showing at once. So
does coming back to the field and leaving it.

**Each field saves on its own.** A slow or failed save on one does not hold up
the others, and a late answer to an old attempt cannot land over a newer one.

**A change of mind is a change.** Put the switch back before the first answer
came, and that is sent too, after the first: the server is about to hold the
other value, and two writes on their way at once can land in either order.
