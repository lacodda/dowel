// @vitest-environment jsdom
import { useState } from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { expectNoA11yViolations } from '../../tests/a11y'
import { CalendarPopover, type CalendarPopoverProps } from './calendar-popover'
import { DatePicker } from './date-picker'
import { DateRangePicker } from './date-range-picker'

/*
 * CalendarPopover.
 *
 * The shell both pickers are drawn in, tested on its own: the trigger's name,
 * where the focus lands when the month opens, the popup's name, and the button
 * that takes a value back. A picker built on it gets these four without
 * writing them, and so cannot get one of them wrong in only one picker - the
 * way the v0.40 focus defect was fixed in one picker and found again in the
 * other.
 */

const calendar: CalendarPopoverProps['calendar'] = {
  value: '2026-09-14',
  locale: 'en-GB',
  previousMonthLabel: 'Previous month',
  nextMonthLabel: 'Next month',
}

function Shell(props: Partial<CalendarPopoverProps>) {
  const [open, setOpen] = useState(false)
  return (
    <CalendarPopover
      open={open}
      onOpenChange={setOpen}
      shown={undefined}
      placeholder="Pick a date"
      aria-label="Release date"
      calendar={calendar}
      {...props}
    />
  )
}

describe('the months, in the popup', () => {
  it('gives one step back on Escape, and keeps the popup for the next', async () => {
    const user = userEvent.setup()
    render(<Shell />)
    await user.click(screen.getByRole('button', { name: /^Release date/ }))
    await user.click(await screen.findByRole('button', { name: 'September 2026' }))
    await user.keyboard('{Escape}')
    expect(screen.getByRole('dialog')).toBeDefined()
    expect(screen.getByRole('grid')).toBeDefined()
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it.each(['DatePicker', 'DateRangePicker'])('%s hands what the days hold to the month', async (picker) => {
    const user = userEvent.setup()
    const props = {
      locale: 'en-GB',
      placeholder: 'Pick a date',
      'aria-label': 'Release date',
      previousMonthLabel: 'Previous month',
      nextMonthLabel: 'Next month',
      dayName: (date: string) => (date === '2026-09-16' ? 'Newsletter' : undefined),
      renderFoot: (date: string) => `About ${date}`,
    }
    render(
      picker === 'DatePicker' ? (
        <DatePicker value="2026-09-14" {...props} />
      ) : (
        <DateRangePicker value={{ start: '2026-09-14' }} {...props} />
      ),
    )
    await user.click(screen.getByRole('button', { name: /^Release date/ }))
    expect(await screen.findByRole('button', { name: '16 September 2026, Newsletter' })).toBeDefined()
    expect(screen.getByText('About 2026-09-14')).toBeDefined()
  })
})

describe('CalendarPopover', () => {
  it('is named by its label and then by what it shows', () => {
    // WCAG 2.5.3: someone saying to voice control what is on the button says
    // the value, and a name of the label alone does not have it.
    const { rerender } = render(<Shell />)
    expect(screen.getByRole('button', { name: 'Release date Pick a date' })).toBeDefined()
    rerender(<Shell shown="14 September 2026" />)
    expect(screen.getByRole('button', { name: 'Release date 14 September 2026' })).toBeDefined()
  })

  it('is named by a visible label, and then by what it shows', () => {
    render(
      <>
        <span id="label">Released on</span>
        <Shell aria-label={undefined} aria-labelledby="label" shown="14 September 2026" />
      </>,
    )
    expect(screen.getByRole('button', { name: 'Released on 14 September 2026' })).toBeDefined()
  })

  it('draws the placeholder as one, and a value as a value', () => {
    const { rerender } = render(<Shell />)
    const face = () => screen.getByText(/Pick a date|14 September 2026/)
    expect(face().hasAttribute('data-placeholder')).toBe(true)
    rerender(<Shell shown="14 September 2026" />)
    expect(face().hasAttribute('data-placeholder')).toBe(false)
  })

  it('opens on the day, not on the first button of the popup', async () => {
    // The popup moves the focus nowhere; the month puts it on the chosen day.
    // A popup that focused its first control put it on the paging button.
    const user = userEvent.setup()
    render(<Shell />)
    screen.getByRole('button', { name: /^Release date/ }).focus()
    await user.keyboard('{Enter}')
    const dialog = await screen.findByRole('dialog', { name: 'Release date' })
    await waitFor(() => expect(document.activeElement?.textContent).toBe('14'))
    expect(dialog.contains(document.activeElement)).toBe(true)
    // And it stays there: the popup's own first focus, if it ran, would land
    // a few frames later and take it to the month-paging button.
    await new Promise((settle) => setTimeout(settle, 100))
    expect(document.activeElement?.textContent).toBe('14')
  })

  it('names the popup and the month for the field', async () => {
    const user = userEvent.setup()
    render(<Shell aria-label={undefined} placeholder="Pick a date" />)
    await user.click(screen.getByRole('button', { name: /Pick a date/ }))
    expect(await screen.findByRole('dialog', { name: 'Pick a date' })).toBeDefined()
    expect(screen.getByRole('grid', { name: 'Pick a date' })).toBeDefined()
  })

  it('offers to take the value back only when told how, and does it', async () => {
    const user = userEvent.setup()
    const onClear = vi.fn()
    const { unmount } = render(<Shell />)
    await user.click(screen.getByRole('button', { name: /^Release date/ }))
    await screen.findByRole('dialog')
    expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull()
    unmount()

    render(<Shell clear={{ label: 'Clear', onClear }} />)
    await user.click(screen.getByRole('button', { name: /^Release date/ }))
    await user.click(await screen.findByRole('button', { name: 'Clear' }))
    expect(onClear).toHaveBeenCalledOnce()
  })

  it('does not open when disabled', async () => {
    const user = userEvent.setup()
    render(<Shell disabled />)
    await user.click(screen.getByRole('button', { name: /^Release date/ }))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('passes axe, closed and open', async () => {
    const user = userEvent.setup()
    const { unmount } = await expectNoA11yViolations(<Shell shown="14 September 2026" />)
    unmount()
    render(<Shell shown="14 September 2026" clear={{ label: 'Clear', onClear: () => undefined }} />)
    await user.click(screen.getByRole('button', { name: /^Release date/ }))
    await screen.findByRole('dialog')
    await expectNoA11yViolations(<></>)
  })
})

describe('the two pickers, drawn in it', () => {
  it('give the same trigger, because it is one trigger', () => {
    // A change to the shell lands in both, which is what it is for.
    render(
      <>
        <DatePicker
          value="2026-09-14"
          locale="en-GB"
          placeholder="Pick a date"
          aria-label="One"
          previousMonthLabel="Previous month"
          nextMonthLabel="Next month"
        />
        <DateRangePicker
          value={{ start: '2026-09-14' }}
          locale="en-GB"
          placeholder="Pick a date"
          aria-label="Two"
          previousMonthLabel="Previous month"
          nextMonthLabel="Next month"
        />
      </>,
    )
    const one = screen.getByRole('button', { name: /^One/ })
    const two = screen.getByRole('button', { name: /^Two/ })
    expect(one.className).toBe(two.className)
    expect(one.querySelector('svg')?.outerHTML).toBe(two.querySelector('svg')?.outerHTML)
  })
})
