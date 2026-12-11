// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { cn } from 'dowel-ui'
import { expectNoA11yViolations } from '../../tests/a11y'
import { Button } from './button'
import { DialogActions, DialogBody, DialogHeader } from './dialog'
import {
  Drawer,
  DrawerActions,
  DrawerBody,
  DrawerClose,
  DrawerDescription,
  DrawerHeader,
  DrawerPopup,
  DrawerTitle,
  drawerPopupVariants,
} from './drawer'

/*
 * Drawer.
 *
 * It is a modal, so it makes a modal's promises: focus goes in and comes back,
 * `Escape` works, and the page behind it is genuinely out of reach rather than
 * merely covered. Those are what is tested.
 *
 * Which edge it comes from is a class list, and jsdom resolves no layout, so
 * the `side` variant is checked as a class list rather than as a position -
 * the pictures on the stand are what show it actually sliding in from the
 * right. What can be asserted here is that the three sides differ and that
 * each one moves in the axis it claims to.
 */

describe('Drawer', () => {
  it('is closed until something opens it', () => {
    render(
      <Drawer>
        <DrawerPopup>
          <DrawerTitle>Filters</DrawerTitle>
        </DrawerPopup>
      </Drawer>,
    )
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('opens, and is named by its own title', () => {
    render(
      <Drawer open>
        <DrawerPopup>
          <DrawerTitle>Filters</DrawerTitle>
        </DrawerPopup>
      </Drawer>,
    )
    expect(screen.getByRole('dialog', { name: 'Filters' })).toBeDefined()
  })

  it('is described by its description', () => {
    render(
      <Drawer open>
        <DrawerPopup>
          <DrawerTitle>Filters</DrawerTitle>
          <DrawerDescription>Narrow the list down.</DrawerDescription>
        </DrawerPopup>
      </Drawer>,
    )
    const drawer = screen.getByRole('dialog')
    const describedBy = drawer.getAttribute('aria-describedby')
    expect(describedBy).toBeTruthy()
    expect(document.getElementById(describedBy!)?.textContent).toBe('Narrow the list down.')
  })

  it('closes on Escape', async () => {
    // The way out that does not need a mouse - and on a drawer it matters
    // more than on a dialog, because the other way out is a swipe.
    const user = userEvent.setup()
    const seen: boolean[] = []
    render(
      <Drawer defaultOpen onOpenChange={(open) => seen.push(open)}>
        <DrawerPopup>
          <DrawerTitle>Filters</DrawerTitle>
        </DrawerPopup>
      </Drawer>,
    )

    await user.keyboard('{Escape}')
    await waitFor(() => expect(seen).toContain(false))
  })

  it('closes when something inside asks it to', async () => {
    const user = userEvent.setup()
    const seen: boolean[] = []
    render(
      <Drawer defaultOpen onOpenChange={(open) => seen.push(open)}>
        <DrawerPopup>
          <DrawerTitle>Filters</DrawerTitle>
          <DrawerActions>
            <Button render={<DrawerClose />}>Cancel</Button>
          </DrawerActions>
        </DrawerPopup>
      </Drawer>,
    )

    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(seen).toContain(false))
  })

  it('opens on the first control of its body, as the dialog does', async () => {
    render(
      <Drawer open>
        <DrawerPopup>
          <DrawerHeader action={<DrawerClose aria-label="Close">×</DrawerClose>}>
            <DrawerTitle>Filters</DrawerTitle>
          </DrawerHeader>
          <DrawerBody>
            <input aria-label="Search" />
          </DrawerBody>
          <DrawerActions>
            <Button>Apply</Button>
          </DrawerActions>
        </DrawerPopup>
      </Drawer>,
    )
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Search' })))
  })

  it('marks what it holds as content, so a mouse can select it', () => {
    // A press on the content is a selection or a click; only a finger swipes
    // it. Base UI reads that off this one attribute, and the panel keeps
    // laying its parts out itself - the wrapper has no box.
    render(
      <Drawer open>
        <DrawerPopup>
          <DrawerHeader>
            <DrawerTitle>Filters</DrawerTitle>
          </DrawerHeader>
          <DrawerBody>Selectable</DrawerBody>
        </DrawerPopup>
      </Drawer>,
    )
    const content = screen.getByText('Selectable').closest('[data-drawer-content]')!
    expect(content.parentElement).toBe(screen.getByRole('dialog'))
    expect(content.className).toBe('contents')
  })

  it('moves focus into itself when it opens', async () => {
    render(
      <Drawer open>
        <DrawerPopup>
          <DrawerTitle>Filters</DrawerTitle>
          <DrawerActions>
            <Button>Apply</Button>
          </DrawerActions>
        </DrawerPopup>
      </Drawer>,
    )

    const drawer = screen.getByRole('dialog')
    await waitFor(() => expect(drawer.contains(document.activeElement)).toBe(true))
  })

  it('puts the page behind it out of reach', async () => {
    // The half that gets forgotten. A drawer covers only one edge of the
    // screen, so it looks like the rest of the page is still usable - and it
    // must not be, or Tab walks off into a page the user cannot see they are
    // editing.
    const user = userEvent.setup()
    render(
      <div>
        <button type="button">behind the scrim</button>
        <Drawer open>
          <DrawerPopup>
            <DrawerTitle>Filters</DrawerTitle>
            <DrawerActions>
              <Button render={<DrawerClose />}>Cancel</Button>
              <Button variant="primary">Apply</Button>
            </DrawerActions>
          </DrawerPopup>
        </Drawer>
      </div>,
    )

    const outside = screen.getByText('behind the scrim')
    expect(screen.queryByRole('button', { name: 'behind the scrim' })).toBeNull()

    // The trap is set when focus lands inside, not when the popup renders, so
    // tabbing before that races it: the first press happens while focus is
    // still on the page underneath and walks straight onto the button below.
    // Waiting for "not the body" was not enough - focus can settle on that
    // button - so what is waited for is focus being inside the popup, which is
    // the state the trap actually guards.
    const popup = screen.getByRole('dialog')
    await waitFor(() => expect(popup.contains(document.activeElement)).toBe(true))

    // Two Tabs, not eight - see the note in dialog.test.tsx.
    //
    // The trap is real - Base UI puts focus guards either side of the popup
    // and they send Tab back in. What is not real is jsdom's ability to
    // demonstrate it for long: with every element measuring zero, the guards
    // occasionally hand focus on rather than back, and the walk escapes after
    // three or four presses. It happened on the Linux runner while Windows
    // passed, twice, on different tests.
    //
    // So this asserts what the environment can hold: focus stays inside for
    // the presses immediately after the trap is set. The full cycle is a
    // browser's to prove, and the stand is where a person can try it.
    for (let i = 0; i < 2; i++) {
      await user.tab()
      expect(document.activeElement, `Tab ${i + 1} landed behind the scrim`).not.toBe(outside)
    }
  })

  it('draws every side, and draws each one differently', () => {
    const base = drawerPopupVariants({ side: 'nonexistent' as never })
    const sides = ['right', 'left', 'bottom'] as const
    const drawn = new Map(sides.map((side) => [side, drawerPopupVariants({ side })]))

    for (const [side, classes] of drawn) {
      expect(classes, `\`${side}\` adds nothing - is it still defined?`).not.toBe(base)
    }
    expect(new Set(drawn.values()).size, 'two sides draw the same').toBe(sides.length)
  })

  it('slides along the axis each side claims', () => {
    // The one thing about the drawing worth asserting without a layout: a
    // side-mounted drawer has to move in X and a bottom sheet in Y. Getting
    // these crossed produces a panel that slides in from the wrong place
    // entirely, and every other test here still passes.
    expect(drawerPopupVariants({ side: 'right' })).toContain('translateX(100%)')
    expect(drawerPopupVariants({ side: 'left' })).toContain('translateX(-100%)')
    expect(drawerPopupVariants({ side: 'bottom' })).toContain('translateY(100%)')
  })

  it('draws every size on every side, and each one differently', () => {
    // A size is a width for a side panel and a height for a sheet, so it is
    // checked per side: a size that drew nothing on one of them would be a
    // prop that silently does nothing there.
    const sizes = ['sm', 'md', 'lg', 'xl', 'full'] as const
    for (const side of ['right', 'left', 'bottom'] as const) {
      const drawn = new Set(sizes.map((size) => drawerPopupVariants({ side, size })))
      expect(drawn.size, 'two sizes of one side draw the same: ' + side).toBe(sizes.length)
    }
  })

  it('keeps the width and the sheet height it had before sizes', () => {
    // `md` is the default, and it is what every drawer already drew.
    expect(drawerPopupVariants({ side: 'right' })).toContain('w-[min(24rem,calc(100vw-3rem))]')
    expect(drawerPopupVariants({ side: 'bottom' })).toContain('max-h-[80vh]')
  })

  it("is the dialog's anatomy, not a copy of it", () => {
    // One decision about which part scrolls, not two that drift apart.
    expect(DrawerHeader).toBe(DialogHeader)
    expect(DrawerBody).toBe(DialogBody)
    expect(DrawerActions).toBe(DialogActions)
    const panel = drawerPopupVariants({}).split(/\s+/)
    expect(panel, 'the panel scrolls as a whole again').not.toContain('overflow-y-auto')
    expect(panel).toEqual(expect.arrayContaining(['flex', 'flex-col', 'overflow-hidden']))
  })

  it('comes from the right unless told otherwise', () => {
    expect(drawerPopupVariants({})).toBe(drawerPopupVariants({ side: 'right' }))
  })

  it('draws the side and size it is asked for, pinned to that edge, over a scrim unless told not to', () => {
    // The edge is the Viewport's: a right-hand drawer whose Viewport did not
    // know its side opened on the left (austeris found it in a browser; the
    // stand measures it in tests/visual/measured.spec.ts). Here, the wires.
    const { unmount } = render(
      <Drawer open>
        <DrawerPopup side="left" size="lg">
          <DrawerTitle>Filters</DrawerTitle>
        </DrawerPopup>
      </Drawer>,
    )
    const popup = screen.getByRole('dialog')
    expect(popup.className).toBe(cn(drawerPopupVariants({ side: 'left', size: 'lg' })))
    expect(popup.parentElement!.className.split(/\s+/)).toContain('justify-start')
    expect(document.querySelector('.inset-0[class*="bg-black"]')).not.toBeNull()
    unmount()
    render(
      <Drawer open>
        <DrawerPopup backdrop={false}>
          <DrawerTitle>Filters</DrawerTitle>
        </DrawerPopup>
      </Drawer>,
    )
    expect(screen.getByRole('dialog').parentElement!.className.split(/\s+/)).toContain('justify-end')
    expect(document.querySelector('.inset-0[class*="bg-black"]')).toBeNull()
  })

  it('lets the caller win a conflict', () => {
    render(
      <Drawer open>
        <DrawerPopup className="rounded-full">
          <DrawerTitle>Filters</DrawerTitle>
        </DrawerPopup>
      </Drawer>,
    )
    expect(screen.getByRole('dialog').className).toContain('rounded-full')
  })

  it('carries no colour outside the vocabulary', () => {
    const all = (['right', 'left', 'bottom'] as const)
      .map((side) => drawerPopupVariants({ side }))
      .join(' ')
    expect(all).not.toMatch(/\bdark:/)
    expect(all).not.toMatch(/#[0-9a-f]{3,8}\b/i)
  })

  it('passes axe when open', async () => {
    await expectNoA11yViolations(
      <Drawer open>
        <DrawerPopup>
          <DrawerHeader>
            <DrawerTitle>Filters</DrawerTitle>
            <DrawerDescription>Narrow the list down.</DrawerDescription>
          </DrawerHeader>
          <DrawerBody>Status, owner, date.</DrawerBody>
          <DrawerActions>
            <Button render={<DrawerClose />}>Cancel</Button>
            <Button variant="primary">Apply</Button>
          </DrawerActions>
        </DrawerPopup>
      </Drawer>,
    )
  })
})
