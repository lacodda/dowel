// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { expectNoA11yViolations } from '../../tests/a11y'
import { Field } from './field'
import { Slider } from './slider'

/*
 * Slider.
 *
 * The range case is what these are mostly about. Base UI addresses thumbs by
 * index, so a range needs one per value - and the failure when it does not
 * have them is quiet: a handle appears, it moves the first value, and the
 * second is simply unreachable by anyone.
 */

describe('Slider', () => {
  it('is one thumb for one value', () => {
    render(<Slider defaultValue={30} aria-label="Volume" />)
    expect(screen.getAllByRole('slider')).toHaveLength(1)
  })

  it('is two thumbs for a range', () => {
    // The quiet failure this prevents: one handle that moves the first value
    // and leaves the second unreachable.
    render(<Slider defaultValue={[10, 40]} aria-label="Price" />)
    expect(screen.getAllByRole('slider')).toHaveLength(2)
  })

  it('reports each thumb with its own value and the shared range', () => {
    // The thumbs are hidden `<input type="range">`, so the bounds are the
    // native `min`/`max` rather than the ARIA spelling - equivalent, and what
    // a range input actually carries.
    render(<Slider defaultValue={[10, 40]} min={0} max={100} aria-label="Price" />)
    const [low, high] = screen.getAllByRole('slider')
    expect(low!.getAttribute('aria-valuenow')).toBe('10')
    expect(high!.getAttribute('aria-valuenow')).toBe('40')
    expect(low!.getAttribute('min')).toBe('0')
    expect(low!.getAttribute('max')).toBe('100')
  })

  it('names each thumb of a range', () => {
    /* The group's `aria-label` names the pair and leaves the two controls
     * unnamed: axe reports it, and a reader tabbing to the second thumb is
     * told a number and nothing else. */
    render(
      <Slider
        defaultValue={[10, 40]}
        aria-label="Price"
        getThumbLabel={(index) => (index === 0 ? 'Lowest price' : 'Highest price')}
      />,
    )
    expect(screen.getByRole('slider', { name: 'Lowest price' })).toBeDefined()
    expect(screen.getByRole('slider', { name: 'Highest price' })).toBeDefined()
  })

  it('leaves the thumb to the label around it when it has none of its own', () => {
    // A thumb named `undefined` by the group would drown out the label.
    render(
      <Field label="Volume">
        <Slider defaultValue={30} />
      </Field>,
    )
    const thumb = screen.getByRole('slider')
    expect(thumb.hasAttribute('aria-label')).toBe(false)
  })

  it('runs across by default, and stands up when vertical', () => {
    const root = (orientation?: 'vertical') =>
      render(<Slider defaultValue={30} orientation={orientation} aria-label="Volume" />).container.firstElementChild!
        .classList
    const across = root()
    expect(across.contains('w-full')).toBe(true)
    expect(across.contains('flex-col')).toBe(false)
    const upright = root('vertical')
    expect(upright.contains('flex-col')).toBe(true)
    expect(upright.contains('h-40')).toBe(true)
    expect(upright.contains('w-full')).toBe(false)
  })

  it('moves with the arrow keys', async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(<Slider defaultValue={30} step={1} onValueChange={onValueChange} aria-label="Volume" />)

    await user.tab()
    await user.keyboard('{ArrowRight}')
    expect(onValueChange.mock.calls[0]?.[0]).toBe(31)
  })

  it('gives each thumb of a range its own tab stop', async () => {
    // Two values need two ways in; one stop would make the second reachable
    // only by pointer.
    const user = userEvent.setup()
    render(<Slider defaultValue={[10, 40]} aria-label="Price" />)
    const [low, high] = screen.getAllByRole('slider')

    await user.tab()
    expect(document.activeElement).toBe(low)
    await user.tab()
    expect(document.activeElement).toBe(high)
  })

  it('holds within its range', async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(
      <Slider defaultValue={100} min={0} max={100} step={1} onValueChange={onValueChange} aria-label="Volume" />,
    )

    await user.tab()
    await user.keyboard('{ArrowRight}')
    const last = onValueChange.mock.calls.at(-1)?.[0]
    expect(last === undefined || last === 100).toBe(true)
  })

  it('jumps to either end with Home and End', async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(<Slider defaultValue={30} min={0} max={100} onValueChange={onValueChange} aria-label="Volume" />)

    await user.tab()
    await user.keyboard('{Home}')
    expect(onValueChange.mock.calls.at(-1)?.[0]).toBe(0)
    await user.keyboard('{End}')
    expect(onValueChange.mock.calls.at(-1)?.[0]).toBe(100)
  })

  it('reads its value out in the product words', () => {
    // A position in a recording is "1:23 of 3:45", not "83" - kilna's player
    // went to Base UI directly for this.
    const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, '0')}`
    render(
      <Slider
        aria-label="Position"
        value={83}
        max={225}
        getValueText={(_, value) => `${clock(value)} of ${clock(225)}`}
      />,
    )
    expect(screen.getByRole('slider', { name: 'Position' }).getAttribute('aria-valuetext')).toBe('1:23 of 3:45')
  })

  it('takes the pointer floor across its track, and draws four pixels', () => {
    const { container } = render(<Slider aria-label="Volume" defaultValue={30} />)
    const control = container.querySelector('[data-orientation] > div') as HTMLElement
    expect(control.className).toContain('h-(--target-min)')
    const track = control.firstElementChild as HTMLElement
    expect(track.className.split(/\s+/)).toContain('h-1')
    const { container: upright } = render(<Slider aria-label="Level" orientation="vertical" defaultValue={30} />)
    expect((upright.querySelector('[data-orientation] > div') as HTMLElement).className).toContain('w-(--target-min)')
  })

  it('looks disabled when it is', () => {
    const { container } = render(<Slider aria-label="Volume" defaultValue={30} disabled />)
    const root = container.firstElementChild as HTMLElement
    expect(root.hasAttribute('data-disabled')).toBe(true)
    expect(root.className).toContain('data-[disabled]:opacity-50')
  })

  it('shows the value only when asked', () => {
    const { container: without } = render(<Slider defaultValue={30} aria-label="Volume" />)
    expect(without.textContent).toBe('')

    const { container: with_ } = render(<Slider defaultValue={30} showValue aria-label="Volume" />)
    expect(with_.textContent).toContain('30')
  })

  it('does not fire when disabled', async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(<Slider defaultValue={30} disabled onValueChange={onValueChange} aria-label="Volume" />)

    await user.tab()
    await user.keyboard('{ArrowRight}')
    expect(onValueChange).not.toHaveBeenCalled()
  })

  it('carries no colour outside the vocabulary', () => {
    const { container } = render(<Slider defaultValue={[10, 40]} showValue aria-label="Price" />)
    const html = container.innerHTML
    expect(html).not.toMatch(/\bdark:/)
    expect(html).not.toMatch(/#[0-9a-f]{3,8}\b/i)
  })

  it('passes axe, single and range', async () => {
    await expectNoA11yViolations(<Slider defaultValue={30} aria-label="Volume" />)
    await expectNoA11yViolations(
      <Slider
        defaultValue={[10, 40]}
        aria-label="Price"
        getThumbLabel={(index) => (index === 0 ? 'Lowest price' : 'Highest price')}
      />,
    )
  })
})
