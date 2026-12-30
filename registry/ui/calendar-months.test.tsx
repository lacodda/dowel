// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { expectNoA11yViolations } from '../../tests/a11y'
import { CalendarMonths, type CalendarMonthsProps } from './calendar-months'

/*
 * CalendarMonths.
 *
 * What is held here is the way to a far month: two presses by the pointer, and
 * a keyboard that walks out of a year as it walks out of a week. The names are
 * `Intl`'s, and there are no words to give it - so a missing one cannot leave a
 * button that announces nothing.
 */

const Example = (props: CalendarMonthsProps) => <CalendarMonths value="2026-09-14" locale="en-GB" {...props} />

const month = (name: string | RegExp) => screen.getByRole('button', { name })
const years = () => screen.getAllByRole('button', { name: /^\d{4}$/ }).map((button) => button.textContent)
const pressedYear = () => screen.getByRole('button', { name: /^\d{4}$/, pressed: true }).textContent
const cursor = () => screen.getByRole('group', { name: 'month' }).querySelector('[tabindex="0"]')!.getAttribute('aria-label')

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 10, 20, 12) })
})
afterEach(() => {
  vi.useRealTimers()
})

describe('CalendarMonths', () => {
  it('names the year, the months and the way to other years without being given a word', () => {
    render(<Example />)
    expect(screen.getByRole('group', { name: 'year' })).toBeDefined()
    expect(screen.getByRole('group', { name: 'month' })).toBeDefined()
    expect(years()).toEqual(['2024', '2025', '2026', '2027', '2028'])
    expect(pressedYear()).toBe('2026')
    // By where they lead, which says more than "earlier" would.
    expect(month('2019 – 2023')).toBeDefined()
    expect(month('2029 – 2033')).toBeDefined()
    expect(month('September 2026').textContent).toBe('September')
    expect(screen.getAllByRole('button', { name: /2026$/ })).toHaveLength(12 + 1)
  })

  it('writes them in the reader’s language', () => {
    render(<Example locale="ru" />)
    expect(screen.getByRole('group', { name: 'год' })).toBeDefined()
    // The words on the button are in its name, letter for letter (WCAG 2.5.3).
    const september = month(/^сентябрь 2026/)
    expect(september.textContent).toBe('сентябрь')
  })

  it('marks the chosen month and the present one, by any day of them', () => {
    const { rerender } = render(<Example value="2026-09-30" />)
    expect(screen.getAllByRole('button', { pressed: true }).map((button) => button.textContent)).toEqual(['2026', 'September'])
    expect(month('November 2026').getAttribute('aria-current')).toBe('date')
    expect(month('September 2026').getAttribute('aria-current')).toBeNull()
    // Nothing chosen, nothing marked as chosen; the way in is the present month.
    rerender(<CalendarMonths key="empty" locale="en-GB" />)
    expect(screen.getAllByRole('button', { pressed: true }).map((button) => button.textContent)).toEqual(['2026'])
    expect(cursor()).toBe('November 2026')
  })

  it('reaches a month of another year in two presses', async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(<Example onValueChange={onValueChange} />)
    await user.click(month('2024'))
    // The row stands still under the pointer that pressed it.
    expect(years()).toEqual(['2024', '2025', '2026', '2027', '2028'])
    expect(pressedYear()).toBe('2024')
    // A year is not an answer; the month is.
    expect(onValueChange).not.toHaveBeenCalled()
    expect(month('September 2024').getAttribute('aria-pressed')).toBe('false')
    await user.click(month('March 2024'))
    expect(onValueChange.mock.calls).toEqual([['2024-03-01']])
  })

  it('turns the row of years by five, and the year shown with it', async () => {
    const user = userEvent.setup()
    render(<Example />)
    await user.click(month('2019 – 2023'))
    expect(years()).toEqual(['2019', '2020', '2021', '2022', '2023'])
    expect(pressedYear()).toBe('2021')
    await user.click(month('2024 – 2028'))
    await user.click(month('2029 – 2033'))
    expect(pressedYear()).toBe('2031')
    expect(month('September 2031')).toBeDefined()
  })

  it('is one tab stop, on the chosen month, and the arrows walk from it', async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(<Example autoFocus onValueChange={onValueChange} />)
    expect(document.activeElement).toBe(month('September 2026'))
    expect(screen.getByRole('group', { name: 'month' }).querySelectorAll('[tabindex="0"]')).toHaveLength(1)

    const walked: (string | null)[] = []
    for (const key of ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End']) {
      await user.keyboard(`{${key}}`)
      walked.push(document.activeElement!.getAttribute('aria-label'))
    }
    // Three to a row, so down is a quarter - and on into the next year.
    expect(walked).toEqual(['October 2026', 'January 2027', 'December 2026', 'September 2026', 'January 2026', 'December 2026'])
    expect(onValueChange).not.toHaveBeenCalled()
    await user.keyboard('{Enter}')
    expect(onValueChange.mock.calls).toEqual([['2026-12-01']])
  })

  it('turns the year with PageUp and PageDown, and brings the row along', async () => {
    const user = userEvent.setup()
    render(<Example autoFocus />)
    await user.keyboard('{PageDown}{PageDown}')
    expect(years()).toEqual(['2024', '2025', '2026', '2027', '2028'])
    // The focus is on another button, not on the same one renamed: a reader
    // is told of the first and not of the second.
    const before = document.activeElement
    await user.keyboard('{PageDown}')
    expect(document.activeElement).not.toBe(before)
    expect(document.activeElement).toBe(month('September 2029'))
    expect(years()).toEqual(['2025', '2026', '2027', '2028', '2029'])
    await user.keyboard('{PageUp}{PageUp}{PageUp}{PageUp}')
    expect(years()).toEqual(['2025', '2026', '2027', '2028', '2029'])
    await user.keyboard('{PageUp}')
    expect(years()).toEqual(['2024', '2025', '2026', '2027', '2028'])
    expect(pressedYear()).toBe('2024')
  })

  it('goes to the ends of the year it is on, from the middle of it', async () => {
    const user = userEvent.setup()
    render(<Example autoFocus />)
    await user.keyboard('{End}')
    expect(cursor()).toBe('December 2026')
    await user.keyboard('{ArrowLeft}{Home}')
    expect(cursor()).toBe('January 2026')
    expect(pressedYear()).toBe('2026')
  })

  it('keeps the month when the year is pressed', async () => {
    const user = userEvent.setup()
    render(<Example />)
    await user.click(month('2024'))
    expect(cursor()).toBe('September 2024')
  })

  it('points each way by the button that leads there', () => {
    render(<Example />)
    // A chevron goes to its middle point first, and that is where it points.
    const towards = (name: string) => Number(month(name).querySelector('path')!.getAttribute('d')!.match(/l(-?\d+)/)![1])
    expect(towards('2019 – 2023')).toBeLessThan(0)
    expect(towards('2029 – 2033')).toBeGreaterThan(0)
  })

  it('shuts a month that ends the day before the bounds begin', () => {
    render(<Example min="2026-09-01" max="2026-10-31" />)
    const shut = (name: string) => month(name).getAttribute('aria-disabled')
    expect(['August 2026', 'September 2026', 'October 2026', 'November 2026'].map(shut)).toEqual(['true', null, null, 'true'])
  })

  it('leaves a key that is not its own to the page', () => {
    render(<Example />)
    const at = month('September 2026')
    expect(fireEvent.keyDown(at, { key: 'ArrowLeft' })).toBe(false)
    expect(fireEvent.keyDown(month('August 2026'), { key: 'a' })).toBe(true)
    // Alt and an arrow is the browser's way back.
    for (const held of [{ altKey: true }, { ctrlKey: true }, { metaKey: true }]) {
      expect(fireEvent.keyDown(month('August 2026'), { key: 'ArrowLeft', ...held })).toBe(true)
    }
    expect(cursor()).toBe('August 2026')
  })

  it('offers a month with a day inside the bounds, and no other', async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(<Example min="2026-03-31" max="2026-10-01" onValueChange={onValueChange} />)
    const shut = screen
      .getAllByRole('button', { name: /^\D+ 2026$/ })
      .filter((button) => button.getAttribute('aria-disabled') === 'true')
      .map((button) => button.textContent)
    // The last of March and the first of October are days enough.
    expect(shut).toEqual(['January', 'February', 'November', 'December'])
    await user.click(month('November 2026'))
    expect(onValueChange).not.toHaveBeenCalled()
    // The cursor walks over it all the same, on its way to one that is.
    expect(cursor()).toBe('November 2026')
    await user.click(month('October 2026'))
    expect(onValueChange.mock.calls).toEqual([['2026-10-01']])
  })

  it('shows what a month holds, and says it', () => {
    const holds: Record<string, number> = { '2026-09-01': 12 }
    render(
      <Example
        renderMonth={(day) => holds[day]}
        monthName={(day) => (holds[day] ? `${holds[day]} releases` : undefined)}
      />,
    )
    // The name goes in the order of what is seen, or it does not hold it.
    expect(month('September, 12 releases, 2026').textContent).toBe('September 12')
    // A month with nothing keeps the line, so the names stand at one height.
    expect(month('August 2026').children).toHaveLength(2)
  })

  it('draws no line under the names when nobody asked for one', () => {
    render(<Example />)
    expect(month('August 2026').children).toHaveLength(1)
  })

  it('takes no focus by being drawn, unless asked', () => {
    render(<Example />)
    expect(document.activeElement).toBe(document.body)
  })

  it('chooses without a listener', async () => {
    const user = userEvent.setup()
    render(<Example />)
    await user.click(month('March 2026'))
    expect(cursor()).toBe('March 2026')
  })

  it('passes axe', async () => {
    await expectNoA11yViolations(<Example min="2026-03-01" renderMonth={() => 3} />)
  })
})
