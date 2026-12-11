// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { cn } from 'dowel-ui'
import { expectNoA11yViolations } from '../../tests/a11y'
import {
  Select,
  SelectGroup,
  SelectGroupLabel,
  SelectItem,
  SelectPopup,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
  selectItemVariants,
  selectPopupVariants,
  selectTriggerVariants,
} from './select'

/*
 * Select.
 *
 * The first test is the reason the component exists: no native `<select>`
 * anywhere in the tree. Everything after it is the price of that - the
 * keyboard and the announcement a browser would have given for free, which
 * now have to be shown to work.
 */

function Example({
  multiple,
  onPick,
}: { multiple?: boolean; onPick?: (value: unknown) => void } = {}) {
  return (
    <Select multiple={multiple} onValueChange={(value: unknown) => onPick?.(value)}>
      <SelectTrigger aria-label="Fruit">
        <SelectValue placeholder="Choose a fruit" />
      </SelectTrigger>
      <SelectPopup>
        <SelectItem value="apple">Apple</SelectItem>
        <SelectItem value="pear">Pear</SelectItem>
        <SelectItem value="plum">Plum</SelectItem>
      </SelectPopup>
    </Select>
  )
}

describe('Select', () => {
  it('renders no native select, which is the whole point', async () => {
    // The oldest convention in the line, asserted rather than trusted: the
    // browser draws a `<select>` popup itself, in the operating system's
    // chrome, where no stylesheet reaches. What is here instead is a button
    // that says it is a combobox.
    const user = userEvent.setup()
    render(<Example />)

    const trigger = screen.getByRole('combobox')
    expect(trigger.tagName).toBe('BUTTON')
    expect(document.querySelectorAll('select, option, optgroup')).toHaveLength(0)

    // And still none once the list is open and the options exist.
    await user.click(trigger)
    await screen.findByRole('listbox')
    expect(screen.getAllByRole('option')).toHaveLength(3)
    expect(document.querySelectorAll('select, option, optgroup')).toHaveLength(0)
  })

  it('is closed until something opens it', () => {
    render(<Example />)
    expect(screen.queryByRole('listbox')).toBeNull()
  })

  it('opens on a click, and the trigger says so', async () => {
    const user = userEvent.setup()
    render(<Example />)

    const trigger = screen.getByRole('combobox')
    expect(trigger.getAttribute('aria-expanded')).toBe('false')

    await user.click(trigger)
    expect(await screen.findByRole('listbox')).toBeDefined()
    await waitFor(() => expect(trigger.getAttribute('aria-expanded')).toBe('true'))
  })

  it('picks with the keyboard alone', async () => {
    // What the native element gave for free, and what a hand-rolled dropdown
    // almost always loses.
    const user = userEvent.setup()
    const picked: unknown[] = []
    render(<Example onPick={(value) => picked.push(value)} />)

    await user.tab()
    expect(document.activeElement).toBe(screen.getByRole('combobox'))

    await user.keyboard('{Enter}')
    await screen.findByRole('listbox')
    // Opened from the keyboard, the list highlights its first item a moment
    // after it appears; an arrow pressed before that lands on the first item
    // rather than moving past it. A person presses once they see the highlight.
    //
    // Five seconds rather than waitFor's one: under the mutation run's load
    // (three runners on a CI machine) the first highlight came later than a
    // second on 13.11 and the dry run failed on this wait alone. The wait is
    // for the same state; only how long a busy machine may take is longer.
    const highlight = { timeout: 5000 }
    // And the focus with it: a key goes where the focus is, and the weekly
    // run of 7.12 pressed Down while Apple was drawn highlighted and the
    // focus had not reached it yet - the key was lost, and Apple stayed lit
    // through every second of the wait after it.
    const settledOn = (name: string) => () => {
      const option = screen.getByRole('option', { name })
      expect(option.hasAttribute('data-highlighted')).toBe(true)
      expect(document.activeElement).toBe(option)
    }
    await waitFor(settledOn('Apple'), highlight)
    await user.keyboard('{ArrowDown}')
    // The same moment again: under load the highlight moves after the next
    // key has gone, and Enter picks the item it was still on.
    await waitFor(settledOn('Pear'), highlight)
    await user.keyboard('{Enter}')

    await waitFor(() => expect(picked).toEqual(['pear']))
    await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull())
    // The test's own limit has to hold the waits above: at the default five
    // seconds the test was cut off while its first five-second wait was still
    // allowed to run, and the weekly dry run of 23.11 failed on that alone.
  }, 20_000)

  it('echoes the choice in the trigger, showing the placeholder until there is one', async () => {
    // `SelectValue` shows the raw *value* by default - `plum`, not `Plum`.
    // The label only appears when the root is given an `items` map, which is
    // the next test. Worth pinning both, because a product that skips `items`
    // gets its own identifiers on screen and it is not obvious why.
    const user = userEvent.setup()
    render(<Example />)

    const trigger = screen.getByRole('combobox')
    expect(trigger.textContent).toContain('Choose a fruit')

    await user.click(trigger)
    await user.click(await screen.findByRole('option', { name: 'Plum' }))

    await waitFor(() => expect(trigger.textContent).toContain('plum'))
  })

  it('shows the label rather than the value when the root knows the items', async () => {
    const user = userEvent.setup()
    render(
      <Select items={{ apple: 'Apple', plum: 'Plum' }}>
        <SelectTrigger aria-label="Fruit">
          <SelectValue placeholder="Choose a fruit" />
        </SelectTrigger>
        <SelectPopup>
          <SelectItem value="apple">Apple</SelectItem>
          <SelectItem value="plum">Plum</SelectItem>
        </SelectPopup>
      </Select>,
    )

    const trigger = screen.getByRole('combobox')
    await user.click(trigger)
    await user.click(await screen.findByRole('option', { name: 'Plum' }))

    await waitFor(() => expect(trigger.textContent).toContain('Plum'))
  })

  it('marks the chosen option as selected for a screen reader', async () => {
    const user = userEvent.setup()
    render(<Example />)

    await user.click(screen.getByRole('combobox'))
    await user.click(await screen.findByRole('option', { name: 'Pear' }))

    await user.click(screen.getByRole('combobox'))
    const chosen = await screen.findByRole('option', { name: 'Pear' })
    await waitFor(() => expect(chosen.getAttribute('aria-selected')).toBe('true'))
  })

  it('ticks the chosen option and no other, unless told to draw no tick', async () => {
    // A list that does not show what is chosen makes the reader remember it.
    const list = async (indicator?: boolean) => {
      const { unmount } = render(
        <Select defaultValue="pear" defaultOpen>
          <SelectTrigger aria-label="Fruit">
            <SelectValue />
          </SelectTrigger>
          <SelectPopup>
            <SelectItem value="apple" indicator={indicator}>
              Apple
            </SelectItem>
            <SelectItem value="pear" indicator={indicator}>
              Pear
            </SelectItem>
          </SelectPopup>
        </Select>,
      )
      const options = await screen.findAllByRole('option')
      const ticked = options.filter((option) => option.querySelector('svg')).map((option) => option.textContent)
      unmount()
      return ticked
    }
    expect(await list()).toEqual(['Pear'])
    expect(await list(false)).toEqual([])
  })

  it('opens under its trigger, never over it', async () => {
    // Base UI's own default lays the chosen option on top of the trigger, as
    // macOS does; `none` is the side it reports for that.
    // jsdom has no room to lay it there and falls back at once, so what is
    // watched is every side it went through.
    const sides = new Set<string | null>()
    const watch = new MutationObserver((changes) => changes.forEach((change) => sides.add(change.oldValue)))
    watch.observe(document.body, { subtree: true, attributeFilter: ['data-side'], attributeOldValue: true })
    const user = userEvent.setup()
    render(<Example />)
    await user.click(screen.getByRole('combobox'))
    const list = await screen.findByRole('listbox')
    await waitFor(() => expect(list.closest('[data-side]')?.getAttribute('data-side')).toBe('bottom'))
    watch.disconnect()
    expect([...sides]).not.toContain('none')
  })

  it('takes more than one when it is `multiple`', async () => {
    // `multiple` changes what the value *is* - an array rather than a single
    // value - which is why it lives on the root beside the value and not on
    // the trigger.
    const user = userEvent.setup()
    const picked: unknown[] = []
    render(<Example multiple onPick={(value) => picked.push(value)} />)

    await user.click(screen.getByRole('combobox'))
    const list = await screen.findByRole('listbox')
    expect(list.getAttribute('aria-multiselectable')).toBe('true')

    await user.click(screen.getByRole('option', { name: 'Apple' }))
    // The list stays open, which is the difference that matters: choosing one
    // of several is not finishing.
    await user.click(await screen.findByRole('option', { name: 'Plum' }))

    await waitFor(() => expect(picked.at(-1)).toEqual(['apple', 'plum']))
    expect(screen.queryByRole('listbox')).not.toBeNull()
  })

  it('names a group by its label', async () => {
    const user = userEvent.setup()
    render(
      <Select>
        <SelectTrigger aria-label="Fruit">
          <SelectValue placeholder="Choose a fruit" />
        </SelectTrigger>
        <SelectPopup>
          <SelectGroup>
            <SelectGroupLabel>Stone fruit</SelectGroupLabel>
            <SelectItem value="plum">Plum</SelectItem>
          </SelectGroup>
        </SelectPopup>
      </Select>,
    )

    await user.click(screen.getByRole('combobox'))
    expect(await screen.findByRole('group', { name: 'Stone fruit' })).toBeDefined()
  })

  it('draws the line between groups', () => {
    render(
      <Select open>
        <SelectTrigger aria-label="Fruit">
          <SelectValue placeholder="Choose a fruit" />
        </SelectTrigger>
        <SelectPopup>
          <SelectItem value="apple">Apple</SelectItem>
          <SelectSeparator />
          <SelectItem value="plum">Plum</SelectItem>
        </SelectPopup>
      </Select>,
    )
    // Inside a listbox a separator is not one of the options, so Base UI
    // marks it presentational rather than as a separator.
    const lines = screen.getByRole('listbox').querySelectorAll('[role="presentation"]')
    expect(lines).toHaveLength(1)
    expect(lines[0]!.className).toContain('bg-line')
  })

  it('draws every size, and draws each one differently', () => {
    const sizes = ['sm', 'md', 'lg'] as const
    const triggers = new Set(sizes.map((size) => selectTriggerVariants({ size })))
    expect(triggers.size).toBe(sizes.length)
    const popups = new Set(sizes.map((size) => selectPopupVariants({ size })))
    expect(popups.size).toBe(sizes.length)
  })

  it('draws the field and its list at the size they are asked for', () => {
    // The wires from the props to the variants, which the variant tests do
    // not cross: a part that dropped `size` would pass them all.
    render(
      <Select open>
        <SelectTrigger size="lg" aria-label="Fruit">
          <SelectValue placeholder="Choose a fruit" />
        </SelectTrigger>
        <SelectPopup size="lg">
          <SelectItem value="apple">Apple</SelectItem>
        </SelectPopup>
      </Select>,
    )
    expect(screen.getByRole('combobox', { name: 'Fruit' }).className).toBe(cn(selectTriggerVariants({ size: 'lg' })))
    // The popup is the list's nearest drawn ancestor-or-self: under load Base
    // UI had the role on an inner element without classes of its own.
    const drawn = (element: HTMLElement | null): HTMLElement | null =>
      element === null || element.className !== '' ? element : drawn(element.parentElement)
    expect(drawn(screen.getByRole('listbox'))?.className).toBe(cn(selectPopupVariants({ size: 'lg' })))
  })

  it('carries no colour outside the vocabulary', () => {
    const sizes = ['sm', 'md', 'lg'] as const
    const all = [
      ...sizes.map((size) => selectTriggerVariants({ size })),
      ...sizes.map((size) => selectPopupVariants({ size })),
      selectItemVariants(),
    ].join(' ')
    expect(all).not.toMatch(/\bdark:/)
    expect(all).not.toMatch(/#[0-9a-f]{3,8}\b/i)
  })

  it('lets the caller win a conflict', async () => {
    const user = userEvent.setup()
    render(
      <Select>
        <SelectTrigger aria-label="Fruit" className="rounded-full">
          <SelectValue placeholder="Choose a fruit" />
        </SelectTrigger>
        <SelectPopup className="rounded-full">
          <SelectItem value="apple">Apple</SelectItem>
        </SelectPopup>
      </Select>,
    )

    expect(screen.getByRole('combobox').className).toContain('rounded-full')
    await user.click(screen.getByRole('combobox'))

    // The popup is the listbox's *parent*: with a `List` inside it, Base UI
    // moves `role="listbox"` down to the list and leaves the popup
    // presentational. The clothes stay on the popup, which is the element
    // that has a border and a shadow.
    const popup = (await screen.findByRole('listbox')).parentElement
    expect(popup?.className).toContain('rounded-full')
  })

  it('passes axe when open', async () => {
    // The list is portalled, so it is not inside what `render` returns -
    // which is why it is opened into a container of its own and axe is
    // pointed at that.
    const host = document.createElement('div')
    document.body.appendChild(host)

    const user = userEvent.setup()
    await expectNoA11yViolations(
      <Select>
        <SelectTrigger aria-label="Fruit">
          <SelectValue placeholder="Choose a fruit" />
        </SelectTrigger>
        <SelectPopup container={host}>
          <SelectItem value="apple">Apple</SelectItem>
          <SelectItem value="pear">Pear</SelectItem>
        </SelectPopup>
      </Select>,
    )

    await user.click(screen.getByRole('combobox'))
    await screen.findByRole('listbox')
    const results = await import('axe-core').then((axe) => axe.default.run(host))
    expect(results.violations, JSON.stringify(results.violations.map((v) => v.id))).toEqual([])
  })
})
