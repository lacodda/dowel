// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { expectNoA11yViolations } from '../../tests/a11y'
import { inkOf } from '../../tests/compile'
import { Radio, RadioCard, RadioGroup } from './radio-group'

/*
 * RadioGroup.
 *
 * The group is the control, so the tests are about the group: that it is
 * announced as one thing, that the arrow keys move within it, and that only
 * one option is ever chosen. A radio that behaves like a checkbox passes any
 * test written about a single button.
 */

function Example({ onValueChange }: { onValueChange?: (value: string) => void } = {}) {
  return (
    <RadioGroup aria-label="Ripeness" defaultValue="ripe" onValueChange={onValueChange}>
      <Radio value="green">Green</Radio>
      <Radio value="ripe">Ripe</Radio>
      <Radio value="soft">Soft</Radio>
    </RadioGroup>
  )
}

describe('RadioGroup', () => {
  it('is announced as one group with a name', () => {
    render(<Example />)
    expect(screen.getByRole('radiogroup', { name: 'Ripeness' })).toBeDefined()
  })

  it('holds exactly one choice', () => {
    render(<Example />)
    // The dot carries the state; its *name* carries the words, because the
    // label is a sibling rather than a child.
    const chosen = screen
      .getAllByRole('radio')
      .filter((radio) => radio.getAttribute('aria-checked') === 'true')
    expect(chosen).toHaveLength(1)
    expect(screen.getByRole('radio', { name: 'Ripe' })).toBe(chosen[0])
  })

  it('moves the choice with the arrow keys', async () => {
    // What makes it a radio group rather than three buttons: one tab stop,
    // and the arrows move within it.
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(<Example onValueChange={onValueChange} />)

    await user.tab()
    await user.keyboard('{ArrowDown}')
    expect(onValueChange.mock.calls[0]?.[0]).toBe('soft')
  })

  it('is operated by clicking an option label', () => {
    render(<Example />)
    expect(screen.getByRole('radio', { name: 'Green' })).toBeDefined()
  })

  it('replaces the choice rather than adding to it', async () => {
    const user = userEvent.setup()
    render(<Example />)

    await user.click(screen.getByText('Green'))
    const chosen = screen
      .getAllByRole('radio')
      .filter((radio) => radio.getAttribute('aria-checked') === 'true')
    expect(chosen).toHaveLength(1)
    expect(screen.getByRole('radio', { name: 'Green' })).toBe(chosen[0])
  })

  it('lays out in a row when asked, and a column by default', () => {
    const { container: column } = render(
      <RadioGroup aria-label="a">
        <Radio value="x">X</Radio>
      </RadioGroup>,
    )
    expect(column.firstElementChild?.className).toContain('flex-col')

    const { container: row } = render(
      <RadioGroup aria-label="b" orientation="horizontal">
        <Radio value="x">X</Radio>
      </RadioGroup>,
    )
    expect(row.firstElementChild?.className).toContain('flex-row')
  })

  it('is a bare dot without words, and a label around both with them', () => {
    // The caller's class goes to whichever of the two is the outer box.
    render(
      <RadioGroup aria-label="Swatch">
        <Radio value="red" aria-label="Red" className="m-3" />
        <Radio value="blue" className="w-64">
          Blue
        </Radio>
      </RadioGroup>,
    )
    const bare = screen.getByRole('radio', { name: 'Red' })
    expect(bare.closest('label')).toBeNull()
    expect(bare.className).toContain('m-3')

    const worded = screen.getByRole('radio', { name: 'Blue' })
    expect(worded.className).not.toContain('w-64')
    expect(worded.closest('label')?.className).toContain('w-64')
  })

  it('is dimmed once when disabled, alone or with words', async () => {
    // Alone it looked enabled: the dot is a `<span>`, and `disabled:` on a
    // span applies to nothing. With words the label dims the two together, so
    // the dot must not dim itself again - a quarter of the ink, not a half.
    render(
      <RadioGroup aria-label="Swatch">
        <Radio value="red" aria-label="Red" disabled />
        <Radio value="blue" disabled>
          Blue
        </Radio>
        <Radio value="green">Green</Radio>
        <Radio value="grey" aria-label="Grey" />
      </RadioGroup>,
    )
    expect(await inkOf(screen.getByRole('radio', { name: 'Red' }))).toBe(0.5)
    expect(await inkOf(screen.getByRole('radio', { name: 'Blue' }))).toBe(0.5)
    expect(await inkOf(screen.getByText('Blue'))).toBe(0.5)
    expect(await inkOf(screen.getByRole('radio', { name: 'Green' }))).toBe(1)
    expect(await inkOf(screen.getByRole('radio', { name: 'Grey' }))).toBe(1)
  })

  it('does not fire when disabled', async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(
      <RadioGroup aria-label="Ripeness" disabled onValueChange={onValueChange}>
        <Radio value="green">Green</Radio>
      </RadioGroup>,
    )

    await user.click(screen.getByText('Green'))
    expect(onValueChange).not.toHaveBeenCalled()
  })

  it('carries no colour outside the vocabulary', () => {
    const { container } = render(<Example />)
    const html = container.innerHTML
    expect(html).not.toMatch(/\bdark:/)
    expect(html).not.toMatch(/#[0-9a-f]{3,8}\b/i)
  })

  it('passes axe', async () => {
    await expectNoA11yViolations(<Example />)
  })
})

describe('RadioCard', () => {
  const cards = (onValueChange?: (value: string) => void) => (
    <RadioGroup aria-label="Who may read it" defaultValue="me" onValueChange={onValueChange}>
      <RadioCard value="me" title="Only me">
        It is listed nowhere.
      </RadioCard>
      <RadioCard value="link" title="Whoever has the link" className="rounded-none" />
      <RadioCard value="all" title="Everyone" disabled>
        Listed on the first page.
      </RadioCard>
    </RadioGroup>
  )

  it('is named by its title and described by its line', async () => {
    await expectNoA11yViolations(cards())
    expect(screen.getByRole('radio', { name: 'Only me', description: 'It is listed nowhere.' })).toBeDefined()
    const bare = screen.getByRole('radio', { name: 'Whoever has the link' })
    expect(bare.hasAttribute('aria-describedby')).toBe(false)
    expect(screen.getByText('Whoever has the link').parentElement!.children).toHaveLength(1)
    expect(bare.closest('label')!.className).toContain('rounded-none')
    expect(bare.closest('label')!.className).not.toContain('rounded-md')
  })

  it('is chosen by a press anywhere on it, and not when disabled', async () => {
    const onValueChange = vi.fn()
    render(cards(onValueChange))
    await userEvent.click(screen.getByText('Listed on the first page.'))
    expect(onValueChange).not.toHaveBeenCalled()
    await userEvent.click(screen.getByText('Whoever has the link'))
    expect(onValueChange.mock.calls.map(([value]) => value as string)).toEqual(['link'])
    expect(screen.getByRole('radio', { name: 'Whoever has the link' }).getAttribute('aria-checked')).toBe('true')
  })
})
