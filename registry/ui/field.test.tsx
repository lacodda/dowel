// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { expectNoA11yViolations } from '../../tests/a11y'
import { inkOf } from '../../tests/compile'
import { Field, FieldGroup } from './field'
import { Input } from './input'
import { NumberField } from './number-field'
import { Select, SelectItem, SelectPopup, SelectTrigger, SelectValue } from './select'
import { Switch } from './switch'
import { Checkbox } from './checkbox'
import { DatePicker } from './date-picker'

/*
 * Field.
 *
 * Everything worth testing here is a relationship rather than a class: the
 * label points at the control, the hint and the error are named by it, and
 * the control is marked invalid while an error shows. All four are invisible
 * when they work and none of them fail a screenshot - which is the whole
 * reason the component exists, and so the whole subject of these tests.
 */

describe('Field', () => {
  it('ties the label to the control', () => {
    // The commonest bug in a hand-written field: a label that sits beside the
    // input rather than naming it. `getByLabelText` fails unless the
    // association is real.
    render(
      <Field label="Email">
        <Input />
      </Field>,
    )
    expect(screen.getByLabelText('Email')).toBeDefined()
  })

  it('names the control with the hint underneath it', () => {
    render(
      <Field label="Email" help="We only use it to sign you in.">
        <Input />
      </Field>,
    )
    const control = screen.getByLabelText('Email')
    const describedBy = control.getAttribute('aria-describedby')
    expect(describedBy, 'the hint is not announced with the field').toBeTruthy()
    const hint = document.getElementById(describedBy!.split(' ')[0]!)
    expect(hint?.textContent).toContain('We only use it')
  })

  it('marks the control invalid while an error is showing', () => {
    // The error string is what decides this - there is no separate `invalid`
    // prop that could disagree with it.
    render(
      <Field label="Email" error="That address is not valid.">
        <Input />
      </Field>,
    )
    expect(screen.getByLabelText('Email').getAttribute('aria-invalid')).toBe('true')
  })

  it('leaves the control valid when there is no error', () => {
    render(
      <Field label="Email">
        <Input />
      </Field>,
    )
    expect(screen.getByLabelText('Email').getAttribute('aria-invalid')).not.toBe('true')
  })

  it('announces the error with the field', () => {
    render(
      <Field label="Email" error="That address is not valid.">
        <Input />
      </Field>,
    )
    const control = screen.getByLabelText('Email')
    const describedBy = control.getAttribute('aria-describedby')
    expect(describedBy, 'the error is not announced with the field').toBeTruthy()
    const ids = describedBy!.split(' ')
    const text = ids.map((id) => document.getElementById(id)?.textContent ?? '').join(' ')
    expect(text).toContain('not valid')
  })

  it('shows the error instead of the hint, not both', () => {
    // Two lines of small print under one control is one too many, and the
    // error is the one that matters.
    render(
      <Field label="Email" help="We only use it to sign you in." error="That address is not valid.">
        <Input />
      </Field>,
    )
    expect(screen.getByText('That address is not valid.')).toBeDefined()
    expect(screen.queryByText('We only use it to sign you in.')).toBeNull()
  })

  it('keeps a hidden label in the accessibility tree', () => {
    // `sr-only`, not `display: none`: the label still names the control.
    render(
      <Field label="Search" labelHidden>
        <Input />
      </Field>,
    )
    expect(screen.getByLabelText('Search')).toBeDefined()
    expect(screen.getByText('Search').className).toContain('sr-only')
  })

  it('says only what it was told: a visible name, no mark, no small print, enabled', () => {
    const { container } = render(
      <Field label="Email">
        <Input />
      </Field>,
    )
    const control = screen.getByLabelText<HTMLInputElement>('Email')
    expect(screen.getByText('Email').className).not.toContain('sr-only')
    expect(screen.queryByText('*')).toBeNull()
    expect(control.disabled).toBe(false)
    expect(control.hasAttribute('aria-describedby')).toBe(false)
    // The label and the control, and no empty line under them.
    expect(container.firstElementChild!.children).toHaveLength(2)
  })

  it('takes null and false for no error, which is what a condition gives', () => {
    // `error={touched && message}` is false until it is not.
    for (const error of [null, false]) {
      const { unmount } = render(
        <Field label="Email" help="We only use it to sign you in." error={error}>
          <Input />
        </Field>,
      )
      expect(screen.getByLabelText('Email').getAttribute('aria-invalid')).not.toBe('true')
      expect(screen.getByText('We only use it to sign you in.')).toBeDefined()
      unmount()
    }
  })

  it('does not announce the required mark as a word', () => {
    // The asterisk is decoration over the label's own text; read aloud it
    // would be "Email star".
    render(
      <Field label="Email" required>
        <Input />
      </Field>,
    )
    expect(screen.getByText('*').getAttribute('aria-hidden')).toBe('true')
  })

  it('carries no colour outside the vocabulary', () => {
    const { container } = render(
      <Field label="Email" error="No.">
        <Input />
      </Field>,
    )
    const html = container.innerHTML
    expect(html).not.toMatch(/\bdark:/)
    expect(html).not.toMatch(/#[0-9a-f]{3,8}\b/i)
  })

  it('passes axe in both its states', async () => {
    await expectNoA11yViolations(
      <Field label="Email" help="We only use it to sign you in.">
        <Input />
      </Field>,
    )
    await expectNoA11yViolations(
      <Field label="Email" error="That address is not valid.">
        <Input />
      </Field>,
    )
  })
})

/*
 * Field around every kind of control in the set.
 *
 * Asked for by name, which is the one question that fails unless the wiring is
 * real: a label beside a control looks attached in every screenshot and passes
 * axe, and the DatePicker's did exactly that until its trigger took the id.
 * SchemaFields puts each of these in a Field, so this is what it stands on.
 */
describe('Field, around each kind of control', () => {
  function Fruit() {
    return (
      <Select items={[{ value: 'pear', label: 'Pear' }]} value="pear">
        <SelectTrigger>
          <SelectValue />
        </SelectTrigger>
        <SelectPopup>
          <SelectItem value="pear">Pear</SelectItem>
        </SelectPopup>
      </Select>
    )
  }

  it('names a NumberField and describes it with the hint', () => {
    render(
      <Field label="Port" help="Where the server listens.">
        <NumberField value={8080} />
      </Field>,
    )
    const control = screen.getByRole('textbox', { name: 'Port' })
    expect(screen.getByRole('textbox', { description: 'Where the server listens.' })).toBe(control)
  })

  it('marks a NumberField invalid while an error shows', () => {
    render(
      <Field label="Port" error="Too low.">
        <NumberField value={1} />
      </Field>,
    )
    const control = screen.getByRole('textbox', { name: 'Port' })
    expect(control.getAttribute('aria-invalid')).toBe('true')
    expect(screen.getByRole('textbox', { description: 'Too low.' })).toBe(control)
  })

  it('leaves the field’s wiring on the NumberField’s box, not on the group around it', () => {
    // Field.Control hands its props to whatever it renders; spread onto the
    // NumberField's root they sat on a `<div>` with no role, where axe flags
    // `aria-labelledby` and `aria-invalid` as attributes that mean nothing.
    const { container } = render(
      <Field label="Port" help="Where it listens." error="Too low.">
        <NumberField value={1} />
      </Field>,
    )
    const stray = [...container.querySelectorAll('[aria-labelledby], [aria-describedby], [aria-invalid]')].filter(
      (element) => element.tagName !== 'INPUT',
    )
    expect(stray.map((element) => element.outerHTML.slice(0, 80))).toEqual([])
  })

  it('names a Select', () => {
    render(
      <Field label="Fruit" help="In season.">
        <Fruit />
      </Field>,
    )
    expect(screen.getByRole('combobox', { name: 'Fruit', description: 'In season.' })).toBeDefined()
  })

  it('names a DatePicker by the label and the date it shows', () => {
    // The trigger is a button: named by the label alone, it would be
    // announced without the date on it.
    render(
      <Field label="Release" help="The day it goes out.">
        <DatePicker value="2026-09-02" placeholder="Pick a day" previousMonthLabel="Back" nextMonthLabel="On" locale="en-GB" />
      </Field>,
    )
    const trigger = screen.getByRole('button', { name: 'Release 2 September 2026' })
    expect(screen.getByRole('button', { description: 'The day it goes out.' })).toBe(trigger)
  })

  it('opens the DatePicker from a press on its label', async () => {
    // The label's `for` is the trigger's id; without the id the name still
    // arrives by `aria-labelledby`, and only the press finds the difference.
    render(
      <Field label="Release">
        <DatePicker placeholder="Pick a day" previousMonthLabel="Back" nextMonthLabel="On" />
      </Field>,
    )
    await userEvent.click(screen.getByText('Release'))
    expect(await screen.findByRole('button', { name: 'Back' })).toBeDefined()
  })

  it('draws a Switch beside its name, and a press on the name flips it', async () => {
    const onChange = vi.fn()
    render(
      <Field label="Send a weekly letter" help="Sundays, at nine." beside>
        <Switch checked={false} onCheckedChange={onChange} />
      </Field>,
    )
    const control = screen.getByRole('switch', { name: 'Send a weekly letter' })
    expect(screen.getByRole('switch', { description: 'Sundays, at nine.' })).toBe(control)
    await userEvent.click(screen.getByText('Send a weekly letter'))
    expect(onChange).toHaveBeenCalledWith(true, expect.anything())
  })

  it('shows a name beside its control, unless told to hide it', () => {
    const name = (hidden?: boolean) =>
      render(
        <Field label={hidden ? 'Hidden' : 'Shown'} labelHidden={hidden} beside>
          <Switch checked />
        </Field>,
      ) && screen.getByText(hidden ? 'Hidden' : 'Shown')
    expect(name().className).not.toContain('sr-only')
    expect(name(true).className).toContain('sr-only')
    expect(screen.getByRole('switch', { name: 'Hidden' })).toBeDefined()
  })

  it('dims a disabled control and its name beside it alike, and once', async () => {
    const { rerender } = render(
      <Field label="Archived" beside disabled>
        <Checkbox checked />
      </Field>,
    )
    expect(await inkOf(screen.getByRole('checkbox'))).toBe(0.5)
    expect(await inkOf(screen.getByText('Archived'))).toBe(0.5)
    rerender(
      <Field label="Archived" beside>
        <Checkbox checked />
      </Field>,
    )
    expect(await inkOf(screen.getByRole('checkbox'))).toBe(1)
    expect(await inkOf(screen.getByText('Archived'))).toBe(1)
  })

  it('draws a Checkbox beside its name', () => {
    render(
      <Field label="Archived" beside>
        <Checkbox checked />
      </Field>,
    )
    expect(screen.getByRole('checkbox', { name: 'Archived' })).toBeDefined()
  })

  it('draws one label, not a caption over a control with a name of its own', () => {
    const { container } = render(
      <Field label="Archived" beside>
        <Checkbox checked />
      </Field>,
    )
    expect(container.querySelectorAll('label')).toHaveLength(1)
    expect(screen.getByText('Archived').closest('label')?.className).not.toContain('caption')
  })

  it('passes axe around each, with a hint and with an error', async () => {
    await expectNoA11yViolations(
      <>
        <Field label="Port" help="Where it listens.">
          <NumberField value={8080} />
        </Field>
        <Field label="Fruit" error="Not in season.">
          <Fruit />
        </Field>
        <Field label="Weekly letter" help="Sundays." required beside>
          <Switch checked />
        </Field>
        <Field label="Release" error="Too late.">
          <DatePicker placeholder="Pick a day" previousMonthLabel="Back" nextMonthLabel="On" />
        </Field>
      </>,
    )
  })
})

describe('Field and FieldGroup share one caption', () => {
  it('sets the label in the caption role, at 600', () => {
    // The two kinds of field sit in one form; their names must be one kind.
    render(
      <>
        <Field label="Title">
          <Input />
        </Field>
        <FieldGroup label="Type">
          <button type="button">Pose</button>
        </FieldGroup>
      </>,
    )
    expect(screen.getByText('Title').className).toContain('caption')
    expect(screen.getByText('Type').className).toContain('caption')
  })
})

describe('FieldGroup', () => {
  function Kinds({ onPick }: { onPick: (kind: string) => void }) {
    return (
      <FieldGroup label="Type" help="What the style describes.">
        <div className="flex gap-1">
          <button type="button" onClick={() => onPick('image')}>
            Image
          </button>
          <button type="button" onClick={() => onPick('pose')}>
            Pose
          </button>
        </div>
      </FieldGroup>
    )
  }

  it('is a group named by its caption', () => {
    render(<Kinds onPick={() => {}} />)
    expect(screen.getByRole('group', { name: 'Type' })).toBeDefined()
  })

  it('describes the group with its hint', () => {
    render(<Kinds onPick={() => {}} />)
    expect(screen.getByRole('group', { description: 'What the style describes.' })).toBeDefined()
  })

  it('does not forward a click on its caption to the first control inside', async () => {
    // The defect this exists for, measured in kilna: a caption that was a
    // `<label>` around a row of buttons pressed the first of them - setting
    // a value, or deleting a picture - whenever someone clicked the words.
    const onPick = vi.fn()
    render(<Kinds onPick={onPick} />)
    await userEvent.click(screen.getByText('Type'))
    await userEvent.click(screen.getByText('What the style describes.'))
    expect(onPick).not.toHaveBeenCalled()
  })

  it('has no label element at all', () => {
    const { container } = render(<Kinds onPick={() => {}} />)
    expect(container.querySelector('label')).toBeNull()
  })

  it('shows the error instead of the hint, as the description', () => {
    render(
      <FieldGroup label="Type" help="What the style describes." error="Choose one.">
        <button type="button">Pose</button>
      </FieldGroup>,
    )
    expect(screen.queryByText('What the style describes.')).toBeNull()
    expect(screen.getByRole('group', { description: 'Choose one.' })).toBeDefined()
  })

  it('says only what it was told: a visible name, no mark, no small print, enabled', () => {
    const { container } = render(
      <FieldGroup label="Type">
        <button type="button">Pose</button>
      </FieldGroup>,
    )
    const group = screen.getByRole('group', { name: 'Type' })
    expect(screen.getByText('Type').className).not.toContain('sr-only')
    expect(screen.queryByText('*')).toBeNull()
    expect(screen.getByRole('button', { name: 'Pose' }).matches(':disabled')).toBe(false)
    expect(group.hasAttribute('aria-describedby')).toBe(false)
    expect(container.querySelectorAll('span')).toHaveLength(0)
  })

  it('marks a group that must be filled in, off the name', () => {
    render(
      <FieldGroup label="Type" required>
        <button type="button">Pose</button>
      </FieldGroup>,
    )
    expect(screen.getByText('*').getAttribute('aria-hidden')).toBe('true')
    expect(screen.getByRole('group', { name: 'Type' })).toBeDefined()
  })

  it('takes null and false for no error, which is what a condition gives', () => {
    for (const error of [null, false]) {
      const { unmount } = render(
        <FieldGroup label="Type" help="What the style describes." error={error}>
          <button type="button">Pose</button>
        </FieldGroup>,
      )
      const group = screen.getByRole('group', { description: 'What the style describes.' })
      expect(group.hasAttribute('data-invalid')).toBe(false)
      unmount()
    }
  })

  it('disables every control inside when disabled', () => {
    render(
      <FieldGroup label="Type" disabled>
        <button type="button">Pose</button>
      </FieldGroup>,
    )
    // A `<fieldset disabled>` disables its descendants natively.
    expect((screen.getByRole('button', { name: 'Pose' }) as HTMLButtonElement).matches(':disabled')).toBe(true)
  })

  it('keeps a hidden caption as the group name', () => {
    render(
      <FieldGroup label="Type" labelHidden>
        <button type="button">Pose</button>
      </FieldGroup>,
    )
    expect(screen.getByText('Type').className).toContain('sr-only')
    expect(screen.getByRole('group', { name: 'Type' })).toBeDefined()
  })

  it('passes axe with a hint and with an error', async () => {
    await expectNoA11yViolations(<Kinds onPick={() => {}} />)
    await expectNoA11yViolations(
      <FieldGroup label="Type" error="Choose one." required>
        <button type="button">Pose</button>
      </FieldGroup>,
    )
  })
})
