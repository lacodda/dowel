// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react'
import axe from 'axe-core'
import { afterEach, describe, expect, it } from 'vitest'
import { expectNoA11yViolations } from '../../tests/a11y'
import { ScrollArea } from './scroll-area'

/*
 * What has to be true of a scroll area.
 *
 * The defects that matter are the ones a screenshot does not show: a viewport
 * that scrolls and cannot be reached by keyboard, one that is reachable and
 * has no name, a native bar left drawn beside the overlay one - which is a
 * gutter again - and a fade that marks an edge as having more when it is at
 * its end.
 *
 * jsdom has no layout, so every box measures zero and nothing overflows. The
 * cases that need overflow give the prototype a content taller than its box.
 */

const METRICS = ['clientHeight', 'scrollHeight', 'clientWidth', 'scrollWidth'] as const
const box = Object.getOwnPropertyDescriptors(Element.prototype)

/** Every box 100 by 100, with content `height` tall. Base UI measures nothing
 * at all while the content has no width, so the width is given too. */
function overflowing(height: number) {
  const sizes = { clientHeight: 100, scrollHeight: height, clientWidth: 100, scrollWidth: 100 }
  for (const key of METRICS) {
    Object.defineProperty(Element.prototype, key, { configurable: true, get: () => sizes[key] })
  }
}

afterEach(() => {
  for (const key of METRICS) Object.defineProperty(Element.prototype, key, box[key]!)
})

function Area(props: { fade?: boolean }) {
  return (
    <ScrollArea label="Recent activity" className="h-40" {...props}>
      <ul>
        {Array.from({ length: 30 }, (_, index) => (
          <li key={index}>Entry {index + 1}</li>
        ))}
      </ul>
    </ScrollArea>
  )
}

const viewport = () => screen.getByRole('group', { name: 'Recent activity' })

describe('ScrollArea', () => {
  it('makes an overflowing viewport a named tab stop', async () => {
    // Without this a reader with no pointer never sees below the fold.
    overflowing(1000)
    render(<Area />)
    await waitFor(() => expect(viewport().tabIndex).toBe(0))
  })

  it('keeps a viewport that does not scroll out of the tab order', async () => {
    // A tab stop that does nothing when reached is a stop the reader wastes.
    overflowing(100)
    render(<Area />)
    await waitFor(() => expect(viewport().tabIndex).toBe(-1))
  })

  it('names the viewport from the prop, whatever overflows', () => {
    render(<Area />)
    expect(viewport().getAttribute('aria-label')).toBe('Recent activity')
  })

  it('hides the native bar, so no gutter takes width', () => {
    render(<Area />)
    // Base UI's class sets `scrollbar-width: none` and the WebKit equivalent.
    expect(viewport().className).toMatch(/base-ui-disable-scrollbar/)
  })

  it('draws a bar only for an axis that overflows', async () => {
    overflowing(1000)
    const { container } = render(<Area />)
    await waitFor(() =>
      expect(container.querySelector('[data-orientation="vertical"]')).not.toBeNull(),
    )
    expect(container.querySelector('[data-orientation="horizontal"]')).toBeNull()
  })

  it('shows the bar only on hover or scroll', async () => {
    overflowing(1000)
    const { container } = render(<Area />)
    await waitFor(() =>
      expect(container.querySelector('[data-orientation="vertical"]')).not.toBeNull(),
    )
    const bar = container.querySelector<HTMLElement>('[data-orientation="vertical"]')!
    expect(bar.className).toMatch(/(^|\s)opacity-0(\s|$)/)
    expect(bar.className).toContain('data-[hovering]:opacity-100')
    expect(bar.className).toContain('data-[scrolling]:opacity-100')
  })

  it('stands its bar above what the content pins, and after it', async () => {
    // A table pinning its last column (`sticky right-0 z-2`) covered the
    // thumb in kilna's catalogue: not seen, not taken, and a press at the
    // edge opened the row beneath. The bar takes the sticky layer, and being
    // later in the tree it wins a tie with a sticky heading too.
    overflowing(1000)
    const { container } = render(<Area />)
    await waitFor(() =>
      expect(container.querySelector('[data-orientation="vertical"]')).not.toBeNull(),
    )
    const bar = container.querySelector<HTMLElement>('[data-orientation="vertical"]')!
    expect(bar.className).toContain('[z-index:var(--z-sticky)]')
    expect(viewport().compareDocumentPosition(bar) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('keeps its thumb out of a drawer’s swipe', async () => {
    // A drawer swiped shut captures the pointer pressed anywhere inside it,
    // so a thumb in a Drawer did not drag: kilna measured scrollTop 0 -> 3089
    // with the mark, and nothing without it. Every axis, so the value is
    // empty: a bar is dragged along its own axis, which is the swipe's too.
    overflowing(1000)
    const { container } = render(<Area />)
    await waitFor(() =>
      expect(container.querySelector('[data-orientation="vertical"]')).not.toBeNull(),
    )
    const thumb = container.querySelector<HTMLElement>('[data-orientation="vertical"] > *')!
    expect(thumb.closest('[data-base-ui-swipe-ignore]')?.getAttribute('data-base-ui-swipe-ignore')).toBe('')
  })

  it('fades only when asked, and only by the distance left to the edge', () => {
    const { rerender } = render(<Area />)
    expect(viewport().className).not.toContain('mask-image')
    rerender(<Area fade />)
    expect(viewport().className).toContain('--scroll-area-overflow-y-start')
    expect(viewport().className).toContain('--scroll-area-overflow-x-end')
  })

  it('puts the mask on only while something overflows, and closes the glass with it', () => {
    // What a mask does to a `glass` panel inside it is measured in a browser
    // (tests/visual/measured.spec.ts); here, that neither stands at rest.
    render(<Area fade />)
    const past = '[&:is([data-has-overflow-y],[data-has-overflow-x])]:'
    const classes = viewport().className.split(' ')
    const mask = classes.filter((name) => name.includes('[mask-image:'))
    expect(mask).toHaveLength(1)
    expect(mask[0]).toMatch(/^not-print:/)
    expect(mask[0]).toContain(past)
    expect(classes).toContain(`${past}[--glass:var(--raise)]`)
  })

  it('carries no colour outside the vocabulary', () => {
    const { container } = render(<Area fade />)
    expect(container.innerHTML).not.toMatch(/\bdark:/)
    expect(container.innerHTML).not.toMatch(/#[0-9a-f]{3,8}\b/i)
  })

  it('has no accessibility violations when it scrolls', async () => {
    overflowing(1000)
    const { container, unmount } = await expectNoA11yViolations(<Area />)
    // The gate runs on the first render, before Base UI has measured and made
    // the viewport a tab stop. The state worth checking is the one after:
    // focusable, and so obliged to have a name and a role that allows one.
    await waitFor(() => expect(viewport().tabIndex).toBe(0))
    const settled = await axe.run(container, {
      rules: { 'color-contrast': { enabled: false }, region: { enabled: false } },
    })
    expect(settled.violations.map((violation) => violation.id)).toEqual([])
    unmount()
  })

  it('has no accessibility violations when it does not', async () => {
    const { unmount } = await expectNoA11yViolations(<Area />)
    unmount()
  })
})

describe('ScrollArea, one way only', () => {
  /** Content wider and taller than the box, so either bar could be drawn. */
  function overflowingBothWays() {
    const sizes = { clientHeight: 100, scrollHeight: 1000, clientWidth: 100, scrollWidth: 1000 }
    for (const key of METRICS) {
      Object.defineProperty(Element.prototype, key, { configurable: true, get: () => sizes[key] })
    }
  }

  const content = () => viewport().firstElementChild as HTMLElement

  it('holds a vertical list to the width of its column', () => {
    /* Base UI's content box is `min-width: fit-content`, and a row that should
     * truncate widened the box instead - kilna's lists scrolled sideways by the
     * length of their longest title. */
    render(
      <ScrollArea label="Recent activity" orientation="vertical">
        <p>Entry</p>
      </ScrollArea>,
    )
    expect(content().style.minWidth).toMatch(/^0(px)?$/)
    expect(viewport().style.overflowX).toBe('hidden')
  })

  it('leaves the content its own width when both ways are allowed', () => {
    // The table's case: wider than the box is the point.
    render(<Area />)
    expect(content().style.minWidth).toBe('fit-content')
    expect(viewport().style.overflowX).not.toBe('hidden')
  })

  it('holds a horizontal strip to the height of its row', () => {
    render(
      <ScrollArea label="Recent activity" orientation="horizontal">
        <p>Entry</p>
      </ScrollArea>,
    )
    expect(viewport().style.overflowY).toBe('hidden')
  })

  it.each([
    ['vertical', 'horizontal'],
    ['horizontal', 'vertical'],
  ] as const)('gives a %s area no bar along the other axis', async (orientation, other) => {
    overflowingBothWays()
    const { container } = render(
      <ScrollArea label="Recent activity" orientation={orientation} className="h-40">
        <p>Entry</p>
      </ScrollArea>,
    )
    await waitFor(() =>
      expect(container.querySelector(`[data-orientation="${orientation}"]`)).not.toBeNull(),
    )
    expect(container.querySelector(`[data-orientation="${other}"]`)).toBeNull()
  })
})

describe('ScrollArea, drawn as a landmark', () => {
  it('is the landmark itself, with no group around it saying it again', async () => {
    // A screen's `<main>` and a rail's `<nav>` are the box that scrolls; a
    // named group inside them would make a reader hear the place twice.
    overflowing(1000)
    render(
      <ScrollArea render={<nav aria-label="Screens" />} orientation="vertical" className="h-40">
        <a href="#a">A</a>
      </ScrollArea>,
    )
    const nav = screen.getByRole('navigation', { name: 'Screens' })
    expect(screen.queryByRole('group')).toBeNull()
    expect(nav.className).toMatch(/base-ui-disable-scrollbar/)
    await waitFor(() => expect(nav.tabIndex).toBe(0))
  })

  it('keeps the props of the element it is drawn as', () => {
    render(
      <ScrollArea render={<main id="screen" className="scroll-smooth" />}>
        <p>content</p>
      </ScrollArea>,
    )
    const main = screen.getByRole('main')
    expect(main.id).toBe('screen')
    expect(main.className).toContain('scroll-smooth')
    expect(main.className).toMatch(/base-ui-disable-scrollbar/)
  })

  it('has no accessibility violations as a landmark that scrolls', async () => {
    overflowing(1000)
    const tree = (
      <ScrollArea render={<main />} orientation="vertical" className="h-40">
        <h1>A screen</h1>
      </ScrollArea>
    )
    const { container, unmount } = await expectNoA11yViolations(tree)
    await waitFor(() => expect(screen.getByRole('main').tabIndex).toBe(0))
    const settled = await axe.run(container, {
      rules: { 'color-contrast': { enabled: false }, region: { enabled: false } },
    })
    expect(settled.violations.map((violation) => violation.id)).toEqual([])
    unmount()
  })
})

describe('ScrollArea, the boxes a product can reach', () => {
  it('lays the content out in the box it is given, so a spacer can reach the foot', () => {
    render(
      <ScrollArea label="Recent activity" contentClassName="flex min-h-full flex-col">
        <p>Entry</p>
      </ScrollArea>,
    )
    const content = screen.getByText('Entry').parentElement!
    expect(content.className).toContain('min-h-full')
    expect(content.parentElement).toBe(viewport())
  })

  it('takes a ceiling on the root as well as a height', () => {
    // `size-full` on the viewport was `100%` of a root with no height of its
    // own - no height at all - so a `max-h-80` root clipped its content and
    // nothing scrolled. The viewport is a flex item of the root instead, as
    // tall as its content, the root's height or its ceiling.
    render(
      <ScrollArea label="Recent activity" className="max-h-80" viewportClassName="overscroll-contain">
        <p>Entry</p>
      </ScrollArea>,
    )
    const root = viewport().parentElement!
    expect(root.className).toContain('max-h-80')
    expect(root.className).toMatch(/(^|\s)flex-col(\s|$)/)
    expect(viewport().className).toContain('flex-auto')
    expect(viewport().className).toContain('min-h-0')
    expect(viewport().className).not.toContain('size-full')
    expect(viewport().className).toContain('overscroll-contain')
  })
})
