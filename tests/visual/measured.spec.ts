import { expect, test, type Locator, type Page } from '@playwright/test'

/*
 * What the stand measures, rather than what it looks like.
 *
 * The screenshots next door catch a change of shape; they cannot say whether
 * the shape is right. These ask the browser for numbers the unit tests can
 * only infer from class lists - where a button's icon ends up, whether a
 * dialog's actions are inside the window, what z-index a popup opened inside
 * an overlay resolves to, and whether a reader can still reach it. jsdom
 * computes none of that: it resolves no custom property and lays nothing out.
 *
 * Unlike the pictures, nothing here depends on the platform's typeface, so it
 * runs wherever the stand is served.
 */

const box = async (locator: Locator) => {
  const found = await locator.boundingBox()
  expect(found, 'not on screen').not.toBeNull()
  return found!
}

/** The nearest z-index that is not `auto`, walking up from the element. */
const zIndexOf = (locator: Locator) =>
  locator.evaluate((element) => {
    for (let node: Element | null = element; node; node = node.parentElement) {
      const value = getComputedStyle(node).zIndex
      if (value !== 'auto') return Number(value)
    }
    return 0
  })

/** Whether assistive technology can reach it at all. */
const hiddenFromReaders = (locator: Locator) =>
  locator.evaluate((element) => element.closest('[aria-hidden="true"]') !== null)

/** Whether a press at the centre of the element lands on it. */
const onTop = (locator: Locator) =>
  locator.evaluate((element) => {
    const rect = element.getBoundingClientRect()
    const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + Math.min(rect.height / 2, 16))
    return hit !== null && element.contains(hit)
  })

const probe = (page: Page, name: string) => page.locator(`[data-probe="${name}"]`)

test.describe('Button', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('./button')
    await page.waitForLoadState('networkidle')
  })

  test('sizes a 24px icon by the size of the button it is in', async ({ page }) => {
    // lucide draws at its own 24px unless something sizes it, and a text
    // button used to size nothing.
    for (const [name, pixels] of [
      ['icon-xs-text', 12],
      ['icon-sm-text', 14],
      ['icon-md-text', 16],
    ] as const) {
      const icon = await box(probe(page, name).locator('svg'))
      expect([icon.width, icon.height], name).toEqual([pixels, pixels])
    }
  })

  test("leaves an icon's own size alone", async ({ page }) => {
    const icon = await box(probe(page, 'icon-own-size').locator('svg'))
    expect([icon.width, icon.height]).toEqual([10, 10])
  })

  test('stands on the control rows, so density moves it with the field', async ({ page }) => {
    for (const [density, field, sm, icon, iconSm] of [
      ['compact', 32, 28, 28, 24],
      ['default', 36, 32, 32, 28],
      ['comfortable', 40, 36, 36, 32],
    ] as const) {
      const region = probe(page, `density-${density}`)
      const input = await box(region.locator('input'))
      for (const [name, side] of [
        ['Star', icon],
        ['Delete', iconSm],
      ] as const) {
        const { width, height } = await box(region.getByRole('button', { name }))
        expect([width, height], `${density}: ${name}`).toEqual([side, side])
      }
      const [md, small] = await Promise.all([box(region.getByRole('button').nth(0)), box(region.getByRole('button').nth(1))])
      expect(input.height, density).toBe(field)
      expect(md.height, `${density}: md beside a field of its size`).toBe(field)
      expect(small.height, density).toBe(sm)
    }
  })

  test('draws lucide lines at the weight of the line', async ({ page }) => {
    const stroke = await probe(page, 'icon-md-text')
      .locator('svg')
      .evaluate((svg) => getComputedStyle(svg).strokeWidth)
    expect(stroke).toBe('1.75px')
  })

  test('sets the page in the base step', async ({ page }) => {
    const [size, line] = await page.evaluate(() => [
      getComputedStyle(document.body).fontSize,
      getComputedStyle(document.body).lineHeight,
    ])
    expect([size, line]).toEqual(['14px', '20px'])
  })
})

test.describe('a field of tags', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('./tag-input')
    await page.waitForLoadState('networkidle')
  })

  test('is one row while its chips fit in a line, at every density', async ({ page }) => {
    for (const [density, row] of [
      ['compact', 32],
      ['default', 36],
      ['comfortable', 40],
    ] as const) {
      const region = probe(page, `density-${density}`)
      const field = (name: string) => region.getByRole('textbox', { name: `${name}, ${density}`, exact: true })
      const outer = (name: string) => box(field(name).locator('..'))
      expect((await box(field('Title'))).height, density).toBe(row)
      expect((await outer('Tags')).height, `${density}: one line`).toBe(row)
      // And a taller one keeps the space it had, rather than the height.
      expect((await outer('More tags')).height, `${density}: more lines`).toBeGreaterThan(row + 20)
    }
  })

  test('is the row of its size', async ({ page }) => {
    for (const [name, row] of [
      ['Small', 32],
      ['Tags', 36],
      ['Large', 40],
    ] as const) {
      const input = page.getByRole('textbox', { name, exact: true })
      expect((await box(input.locator('..'))).height, name).toBe(row)
    }
  })
})

test.describe('Dialog', () => {
  test('keeps the actions in the window when the body is taller than it', async ({ page }) => {
    // The shape kilna's style editor has: at a laptop's 720px its "Save"
    // stood 137px below the bottom edge, because the popup scrolled as a
    // whole. Here the window is shorter still, so the body has to give way.
    await page.setViewportSize({ width: 1280, height: 480 })
    await page.goto('./dialog')
    await page.getByRole('button', { name: 'Edit the style' }).click()
    const dialog = page.getByRole('dialog', { name: 'Edit the style' })
    await expect(dialog).toBeVisible()

    const frame = await box(dialog)
    expect(frame.y + frame.height).toBeLessThanOrEqual(480)

    const body = probe(page, 'dialog-body')
    const overflows = await body.evaluate((element) => element.scrollHeight > element.clientHeight)
    expect(overflows, 'the fixture no longer overflows - make it taller').toBe(true)

    const heading = page.getByRole('heading', { name: 'Edit the style' })
    const headingBefore = await box(heading)
    await body.evaluate((element) => {
      element.scrollTop = element.scrollHeight
    })
    const save = page.getByRole('button', { name: 'Save' })
    const saved = await box(save)
    expect(saved.y + saved.height, 'Save is below the window').toBeLessThanOrEqual(480)
    expect(await onTop(save)).toBe(true)
    // The header did not move with the body, and the popup itself did not scroll.
    expect((await box(heading)).y).toBe(headingBefore.y)
    expect(await dialog.evaluate((element) => element.scrollTop)).toBe(0)
  })

  test('keeps Delete apart from the answer', async ({ page }) => {
    await page.goto('./dialog')
    await page.getByRole('button', { name: 'Edit the style' }).click()
    const actions = probe(page, 'dialog-actions')
    const named = (name: string) => box(actions.getByRole('button', { name, exact: true }))
    const [remove, cancel, save] = [await named('Delete'), await named('Cancel'), await named('Save')]
    expect(remove.x + remove.width).toBeLessThan(cancel.x - 100)
    expect(cancel.x).toBeLessThan(save.x)
  })
})

test.describe('Table', () => {
  test('keeps the hairline under a sticky heading while the rows scroll under it', async ({ page }) => {
    // kilna drew `border-b border-line` on its heading row. Under
    // border-collapse that border is the table's, not the row's: the heading
    // stuck and the line scrolled away with the first row.
    await page.goto('./table')
    const region = page.getByRole('region', { name: 'Recent works' })
    const head = region.locator('thead')
    await region.evaluate((element) => {
      element.scrollTop = 120
    })
    const [frame, stuck] = [await box(region), await box(head)]
    expect(Math.abs(stuck.y - frame.y), 'the heading did not stick').toBeLessThanOrEqual(1)

    const drawn = await head.evaluate((thead) => ({
      rows: [...thead.querySelectorAll('tr')].map((row) => getComputedStyle(row).borderBottomWidth),
      cells: [...thead.querySelectorAll('th')].map((cell) => {
        const style = getComputedStyle(cell)
        return [style.backgroundImage.startsWith('linear-gradient'), style.backgroundSize, style.backgroundPositionY]
      }),
    }))
    // No border on the row: it would stay behind, and at rest it doubles the line.
    expect(drawn.rows.every((width) => width === '0px'), 'a heading row still draws a border').toBe(true)
    // Every cell paints the line at its own foot, so it moves with the cell.
    for (const cell of drawn.cells) expect(cell).toEqual([true, '100% 1px', '100%'])
  })
})

test.describe('ScrollArea', () => {
  test('masks only what overflows, and closes the glass under its mask', async ({ page }) => {
    // A mask starts a view of its own for everything inside it, and the blur of
    // a glass panel there has nothing to work on: the content behind stood
    // sharp under the panel's words. lyrid's column of panels over its map was
    // where it was seen, faded for the day it would overflow and masked always.
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.goto('./scroll-area')
    const viewport = page.getByRole('group', { name: 'Recent activity, faded' })
    const state = () =>
      viewport.evaluate((element) => {
        const panel = element.querySelector('.glass') ?? element.querySelector('li')!.appendChild(document.createElement('div'))
        panel.className = 'glass'
        const raise = panel.appendChild(document.createElement('i'))
        raise.style.backgroundColor = 'var(--raise)'
        const found = {
          mask: getComputedStyle(element).maskImage.includes('linear-gradient'),
          closed: getComputedStyle(panel).backgroundColor === getComputedStyle(raise).backgroundColor,
        }
        raise.remove()
        return found
      })
    await expect.poll(state).toEqual({ mask: true, closed: true })

    // On paper everything is laid out, so the last lines are not faded away. A
    // printer lays the page out without running its script, so the mark of an
    // overflow is still there: put back here, where the script does run, and
    // taken away again - a mark the component did not make is one it never
    // removes.
    await page.emulateMedia({ media: 'print' })
    const printed = await viewport.evaluate((element) => {
      const own = element.hasAttribute('data-has-overflow-y')
      element.setAttribute('data-has-overflow-y', '')
      const mask = getComputedStyle(element).maskImage
      if (!own) element.removeAttribute('data-has-overflow-y')
      return mask
    })
    expect(printed).toBe('none')
    await page.emulateMedia({ media: 'screen' })
    await expect.poll(state).toEqual({ mask: true, closed: true })

    await viewport.evaluate((element) => element.querySelectorAll('li:not(:first-child)').forEach((row) => row.remove()))
    await expect.poll(state).toEqual({ mask: false, closed: false })
  })
})

test.describe('Baseline', () => {
  test('stands on the plot at its value, among the bars and not above them', async ({ page }) => {
    // kasl-server measured a median twenty-two pixels high at 390px (the frame's
    // labels counted as plot) and a rule half a label above its number. The
    // stand's median row: 38.5 against a ceiling of 45.
    await page.goto('./bar-chart')
    const track = probe(page, 'median-chart').locator(':scope > div > div').first()
    const plot = await box(track)
    const rule = await box(probe(page, 'median').locator('.h-px'))
    const expected = plot.y + plot.height - (38.5 / 45) * plot.height
    expect(Math.abs(rule.y + rule.height / 2 - expected), 'the rule is off its value').toBeLessThanOrEqual(1)
  })
})

test.describe('Drawer', () => {
  test('lands on the edge it is asked for', async ({ page }) => {
    // A right-hand drawer opened on the left for releases: the edge was
    // chosen on a frame whose child filled its width. The stand photographs
    // overlays closed, so only a measure of an open one can see it.
    await page.setViewportSize({ width: 1200, height: 800 })
    await page.goto('./drawer')
    for (const [trigger, edge] of [
      ['The assistant', 'right'],
      ['From the bottom', 'bottom'],
    ] as const) {
      await page.getByRole('button', { name: trigger, exact: true }).click()
      const drawer = page.getByRole('dialog')
      await expect(drawer).toBeVisible()
      // Measured once it has slid in: the box mid-transition is somewhere
      // between the edge and off the screen.
      await expect
        .poll(async () => {
          const at = await box(drawer)
          return edge === 'right' ? Math.round(at.x + at.width) : Math.round(at.y + at.height)
        }, trigger)
        .toBe(edge === 'right' ? 1200 : 800)
      const at = await box(drawer)
      if (edge === 'right') expect(at.x, `${trigger} reaches the left edge`).toBeGreaterThan(400)
      else expect(at.y, `${trigger} reaches the top`).toBeGreaterThan(300)
      await page.keyboard.press('Escape')
      await expect(drawer).toBeHidden()
    }
  })

  test('lets a mouse select its text, rather than swipe it shut', async ({ page }) => {
    // A press anywhere in the panel used to start a swipe and take the
    // pointer with it: dragging along a line moved the drawer, and far enough
    // closed it.
    await page.setViewportSize({ width: 1200, height: 800 })
    await page.goto('./drawer')
    await page.getByRole('button', { name: 'The assistant', exact: true }).click()
    const drawer = page.getByRole('dialog')
    await expect.poll(async () => Math.round((await box(drawer)).x + (await box(drawer)).width)).toBe(1200)
    const before = await box(drawer)
    const line = await box(drawer.getByText('Here is a first pass, three short paragraphs.'))

    await page.mouse.move(line.x + 2, line.y + 8)
    await page.mouse.down()
    await page.mouse.move(line.x + 60, line.y + 8, { steps: 5 })
    await page.mouse.move(line.x + 220, line.y + 8, { steps: 10 })
    expect((await box(drawer)).x, 'the panel went with the pointer').toBe(before.x)
    await page.mouse.up()
    expect(await page.evaluate(() => getSelection()?.toString())).toContain('Here is')
    await expect(drawer).toBeVisible()
  })
})

test.describe('CommandPalette', () => {
  test('hangs in the middle of the window, a fifth of the way down', async ({ page }) => {
    await page.setViewportSize({ width: 1200, height: 800 })
    await page.goto('./command-palette')
    await page.getByRole('button', { name: 'Open the palette' }).click()
    const palette = page.getByRole('dialog', { name: 'Commands' })
    await expect(palette).toBeVisible()
    await expect
      .poll(async () => {
        const at = await box(palette)
        return [Math.round(at.x + at.width / 2), Math.round(at.y)]
      })
      .toEqual([600, 144])
  })
})

test.describe('Combobox', () => {
  test('spends no room on the empty message while something matched', async ({ page }) => {
    // The message stays mounted for its announcement, and its padding stood
    // as a 24px gap above every list that did match.
    await page.goto('./combobox')
    await page.getByRole('combobox', { name: 'Fruit', exact: true }).fill('ap')
    const list = page.getByRole('listbox')
    await expect(list.getByRole('option')).toHaveCount(2)
    const first = await box(list.getByRole('option').first())
    // From the popup's edge, not the list's: the message stands above the
    // list, inside the popup - the nearest ancestor that draws a border.
    const top = await list.evaluate((element) => {
      let node: Element | null = element
      while (node && getComputedStyle(node).borderTopWidth === '0px') node = node.parentElement
      return node?.getBoundingClientRect().top ?? Number.NaN
    })
    expect(first.y - top, 'a gap above the first row').toBeLessThanOrEqual(8)
  })
})

test.describe('Layer', () => {
  test('a select in a dialog opens above the dialog, and a reader reaches it', async ({ page }) => {
    await page.goto('./dialog')
    await page.getByRole('button', { name: 'Edit the style' }).click()
    await probe(page, 'dialog-select').click()
    const list = page.getByRole('listbox')
    await expect(list).toBeVisible()
    expect(await zIndexOf(list)).toBe(61)
    expect(await onTop(list)).toBe(true)
    expect(await hiddenFromReaders(list)).toBe(false)
  })

  test('a menu in a drawer opens above the drawer, and a reader reaches it', async ({ page }) => {
    await page.goto('./drawer')
    await page.getByRole('button', { name: 'The assistant' }).click()
    await expect(page.getByRole('dialog', { name: 'The assistant' })).toBeVisible()
    await probe(page, 'drawer-menu').click()
    const menu = page.getByRole('menu')
    await expect(menu).toBeVisible()
    expect(await zIndexOf(menu)).toBe(61)
    expect(await onTop(menu)).toBe(true)
    expect(await hiddenFromReaders(menu)).toBe(false)
  })

  test('a select in a popover rides one rung above the popover', async ({ page }) => {
    await page.goto('./layer')
    await page.getByRole('button', { name: 'Filter' }).click()
    await probe(page, 'layer-popover-select').click()
    const list = page.getByRole('listbox')
    await expect(list).toBeVisible()
    expect(await zIndexOf(page.getByRole('dialog', { name: 'Filter by status' }))).toBe(40)
    expect(await zIndexOf(list)).toBe(41)
    expect(await onTop(list)).toBe(true)
  })

  test('a layer inside a layer keeps climbing', async ({ page }) => {
    // A cycle in the custom properties would make them invalid and send the
    // z-index back to auto - which is why the floor is worked out on one node
    // and published on another. The numbers here are what proves it.
    await page.goto('./layer')
    await page.getByRole('button', { name: 'Schedule the release' }).click()
    await probe(page, 'layer-nested-popover').click()
    const popover = page.getByRole('dialog', { name: 'Options' })
    await expect(popover).toBeVisible()
    await probe(page, 'layer-nested-select').click()
    const list = page.getByRole('listbox')
    await expect(list).toBeVisible()
    expect(await zIndexOf(page.getByRole('dialog', { name: 'Schedule the release' }))).toBe(60)
    expect(await zIndexOf(popover)).toBe(61)
    expect(await zIndexOf(list)).toBe(62)
    expect(await onTop(list)).toBe(true)
    expect(await hiddenFromReaders(list)).toBe(false)
    expect(await hiddenFromReaders(popover)).toBe(false)
  })
})
