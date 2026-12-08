// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { expectNoA11yViolations } from '../../tests/a11y'
import { AppShell, Screen, screenPadVariants, screenVariants } from './app-shell'

/** A track as written. jsdom 31 serialises the zero in `minmax(0, 1fr)` as
 * `0px`, as browsers do; the value is the same either way. */
const zeroless = (value: string) => value.replace(/minmax\(0px,/g, 'minmax(0,')

describe('AppShell', () => {
  it('draws the bar, the rail and the screen', () => {
    render(
      <AppShell top={<div>bar</div>} side={<div>rail</div>}>
        <Screen>content</Screen>
      </AppShell>,
    )
    expect(screen.getByText('bar')).toBeDefined()
    expect(screen.getByText('rail')).toBeDefined()
    expect(screen.getByText('content')).toBeDefined()
  })

  /*
   * The two failures this component exists to prevent, asserted on the grid
   * rather than on what is in it. Both were shipped bugs: a grid item's
   * `min-width` and `min-height` default to `auto`, so a track measures its
   * content instead of its share of the window - the rail's border stopped
   * halfway down a tall window, and one wide table pushed the screen out from
   * under the sidebar.
   */
  it('lets the rail reach the bottom of a tall window', () => {
    const { container } = render(
      <AppShell top={<div>bar</div>} side={<div>rail</div>}>
        <Screen>content</Screen>
      </AppShell>,
    )
    const rail = screen.getByText('rail').parentElement!
    expect(rail.className, 'the rail measures its content, not the track').toContain('min-h-0')
    expect(container.firstElementChild!.className).toContain('h-full')
  })

  it('keeps a wide screen inside its column', () => {
    const { container } = render(
      <AppShell side={<div>rail</div>}>
        <Screen>content</Screen>
      </AppShell>,
    )
    const column = container.firstElementChild!.lastElementChild!
    expect(column.className, 'a wide child grows the column instead of scrolling').toContain('min-w-0')
    expect(column.className).toContain('min-h-0')
  })

  it('builds only the tracks it was given', () => {
    const { container: both } = render(
      <AppShell top={<div>bar</div>} side={<div>rail</div>}>
        <Screen>a</Screen>
      </AppShell>,
    )
    const withBoth = (both.firstElementChild as HTMLElement).style
    expect(zeroless(withBoth.gridTemplateColumns)).toBe('var(--spacing-rail) minmax(0, 1fr)')
    expect(zeroless(withBoth.gridTemplateRows)).toBe('var(--spacing-titlebar) minmax(0, 1fr)')

    // Without a rail there is one column, not two with an empty one still
    // eating its track.
    const { container: alone } = render(
      <AppShell>
        <Screen>b</Screen>
      </AppShell>,
    )
    const withNeither = (alone.firstElementChild as HTMLElement).style
    expect(zeroless(withNeither.gridTemplateColumns)).toBe('minmax(0, 1fr)')
    expect(zeroless(withNeither.gridTemplateRows)).toBe('minmax(0, 1fr)')
    // Nor a box for either: an empty cell would take the one track there is,
    // and push the screen into a row and a column that do not exist.
    expect(alone.firstElementChild?.children).toHaveLength(1)
  })

  it('takes the chrome sizes from the theme rather than inventing them', () => {
    // The whole point of the tokens: four products drew their own title bar
    // and by the fourth it was 40px in one and 2.4rem in another.
    const { container } = render(
      <AppShell top={<div>bar</div>} side={<div>rail</div>}>
        <Screen>a</Screen>
      </AppShell>,
    )
    const style = (container.firstElementChild as HTMLElement).style
    expect(style.gridTemplateRows).toContain('var(--spacing-titlebar)')
    expect(style.gridTemplateColumns).toContain('var(--spacing-rail)')
  })

  it('takes a number as pixels and a string as it stands', () => {
    const { container } = render(
      <AppShell top={<div>bar</div>} side={<div>rail</div>} sideWidth={180} topHeight="3rem">
        <Screen>a</Screen>
      </AppShell>,
    )
    const style = (container.firstElementChild as HTMLElement).style
    expect(zeroless(style.gridTemplateColumns)).toBe('180px minmax(0, 1fr)')
    expect(zeroless(style.gridTemplateRows)).toBe('3rem minmax(0, 1fr)')
  })

  it('runs the bar across the rail as well', () => {
    // A bar that started after the rail left a notch in the top-left corner.
    render(
      <AppShell top={<div>bar</div>} side={<div>rail</div>}>
        <Screen>a</Screen>
      </AppShell>,
    )
    const bar = screen.getByText('bar').parentElement as HTMLElement
    expect(bar.style.gridColumn).toBe('1 / -1')
  })

  it('lets the caller win a conflict', () => {
    const { container } = render(
      <AppShell>
        <Screen>a</Screen>
      </AppShell>,
    )
    expect(container.firstElementChild!.className).toContain('overflow-hidden')
  })
})

describe('Screen', () => {
  it('is the landmark a reader jumps to', () => {
    render(<Screen>content</Screen>)
    expect(screen.getByRole('main')).toBeDefined()
    render(<Screen scroll="held">held</Screen>)
    expect(screen.getAllByRole('main')).toHaveLength(2)
  })

  it('scrolls through the overlay bar when it flows, so no gutter takes width', () => {
    // The browser's bar with `scrollbar-gutter: stable` kept a strip down the
    // edge of every screen. The `<main>` is now a ScrollArea's viewport: its
    // native bar is hidden and the drawn one sits over the content.
    render(<Screen>content</Screen>)
    const main = screen.getByRole('main')
    expect(main.className).toMatch(/base-ui-disable-scrollbar/)
    expect(main.className).not.toContain('scrollbar-gutter')
    expect(main.style.overflowX, 'a screen scrolls down, not across').toBe('hidden')
  })

  it('makes a screen that overflows a tab stop, named by its own role', async () => {
    // A reader with no pointer has to reach what is below the fold; the
    // landmark is the stop, rather than a group inside it saying it again.
    const sizes = { clientHeight: 100, scrollHeight: 1000, clientWidth: 100, scrollWidth: 100 }
    const keys = Object.keys(sizes) as (keyof typeof sizes)[]
    const saved = keys.map((key) => [key, Object.getOwnPropertyDescriptor(Element.prototype, key)!] as const)
    for (const key of keys) {
      Object.defineProperty(Element.prototype, key, { configurable: true, get: () => sizes[key] })
    }
    try {
      render(<Screen>content</Screen>)
      await waitFor(() => expect(screen.getByRole('main').tabIndex).toBe(0))
      expect(screen.queryByRole('group')).toBeNull()
    } finally {
      for (const [key, descriptor] of saved) Object.defineProperty(Element.prototype, key, descriptor)
    }
  })

  it('scrolls nowhere when it is held', () => {
    render(<Screen scroll="held">content</Screen>)
    const main = screen.getByRole('main')
    expect(main.className).toContain('overflow-hidden')
    expect(main.className).not.toMatch(/base-ui-disable-scrollbar/)
  })

  it('gives the main the props, and the content box the margins', () => {
    // A product's `px-4` has to replace the default margins, so it goes
    // where they are; an id or a handler belongs to the element that scrolls.
    render(
      <Screen id="screen" className="px-4" pad="default">
        <p>content</p>
      </Screen>,
    )
    const main = screen.getByRole('main')
    expect(main.id).toBe('screen')
    const box = screen.getByText('content').parentElement!
    expect(box.className).toContain('px-4')
    expect(box.className).not.toContain('px-6')
    expect(box.className).toContain('pt-3')
  })

  it('flows by default, because held clips and flow never does', () => {
    expect(screenVariants({})).toBe(screenVariants({ scroll: 'flow' }))
    render(<Screen>content</Screen>)
    expect(screen.getByRole('main').className).toMatch(/base-ui-disable-scrollbar/)
  })

  it('draws every pad step differently, and none at all for none', () => {
    const steps = ['default', 'tight', 'none'] as const
    const drawn = new Map(steps.map((pad) => [pad, screenPadVariants({ pad })]))
    expect(new Set(drawn.values()).size, 'two pad steps draw the same').toBe(steps.length)
    expect(drawn.get('none')).not.toContain('px-')
    expect(screenPadVariants({})).toBe(drawn.get('default'))
  })

  it('pads a flowing screen by the step it is given, on the content box', () => {
    const { rerender } = render(<Screen pad="tight">content</Screen>)
    const box = () => screen.getByText('content')
    expect(box().className).toContain('px-4')
    rerender(<Screen pad="none">content</Screen>)
    expect(box().className).not.toContain('px-')
  })

  it('pads a held screen as well', () => {
    render(<Screen scroll="held" pad="tight">content</Screen>)
    expect(screen.getByRole('main').className).toContain('px-4')
  })

  it('never grows past the height it was handed', () => {
    // `min-h-0` on a flex child is what lets it be shorter than its content;
    // without it the screen grows and the window scrolls, which is the one
    // thing the shell forbids.
    expect(screenVariants({})).toContain('min-h-0')
    const { container } = render(<Screen>content</Screen>)
    expect((container.firstElementChild as HTMLElement).className).toContain('min-h-0')
    expect((container.firstElementChild as HTMLElement).className).toContain('flex-1')
  })
})

describe('AppShell, for a reader', () => {
  it('passes axe as a whole frame', async () => {
    await expectNoA11yViolations(
      <AppShell top={<header>bar</header>} side={<nav aria-label="Screens">rail</nav>}>
        <Screen>
          <h1>A screen</h1>
        </Screen>
      </AppShell>,
    )
  })

  it('passes axe with neither bar nor rail', async () => {
    await expectNoA11yViolations(
      <AppShell>
        <Screen>
          <h1>A screen</h1>
        </Screen>
      </AppShell>,
    )
  })
})
