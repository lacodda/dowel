import { type Browser, chromium } from '@playwright/test'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { buttonVariants } from '../registry/ui/button'
import { spinnerVariants } from '../registry/ui/spinner'
import { compileClasses } from './compile'

/*
 * A mark filled with ink is filled with the system's.
 *
 * `forced-fill` takes a thumb, a dot or a rule out of the forcing and fills it
 * with `currentColor` - and what an element inherits is the colour its parent
 * asked for, not the one the system painted it with. With the light theme
 * pinned on a dark contrast theme that was dark ink on black: the switch, the
 * radio and the chosen tab had no mark at all. The walk over the stand
 * (`tests/visual/forced-colors.spec.ts`) follows the system's theme, where the
 * two inks agree, and could not see it.
 */

const INKS = ['text-text', 'text-dim', 'text-faint']

describe('a mark under forced colours', { timeout: 60_000 }, () => {
  let browser: Browser
  let css: string
  beforeAll(async () => {
    browser = await chromium.launch()
    css = await compileClasses([...INKS, 'forced-fill', 'forced-selected', 'bg-accent'])
  })
  afterAll(() => browser.close())

  const paint = async (scheme: 'light' | 'dark', pinned: string, parent: string) => {
    const page = await browser.newPage()
    try {
      await page.emulateMedia({ forcedColors: 'active', colorScheme: scheme })
      await page.setContent(
        `<!doctype html><html class="${pinned}"><head><style>${css}</style></head><body>` +
          `<div class="${parent}"><i id="mark" class="bg-accent forced-fill"></i></div>` +
          `<i id="ink" style="background:CanvasText;forced-color-adjust:none"></i>` +
          `<i id="chosen" style="background:HighlightText;forced-color-adjust:none"></i></body></html>`,
      )
      return await page.evaluate(() => {
        const ground = (id: string) => getComputedStyle(document.getElementById(id)!).backgroundColor
        return { mark: ground('mark'), ink: ground('ink'), chosen: ground('chosen') }
      })
    } finally {
      await page.close()
    }
  }

  it.each(
    (['light', 'dark'] as const).flatMap((scheme) =>
      ['', 'light', 'dark', 'dark contrast-more', 'light contrast-more'].map((pinned) => [scheme, pinned || 'nothing', pinned] as const),
    ),
  )('is the ink of a %s contrast theme with %s pinned', async (scheme, _, pinned) => {
    for (const parent of INKS) {
      const { mark, ink } = await paint(scheme, pinned, parent)
      expect(mark, parent).toBe(ink)
    }
  })

  it('is the ink of a selection inside one', async () => {
    const { mark, ink, chosen } = await paint('dark', 'light', 'forced-selected')
    expect(chosen).not.toBe(ink)
    expect(mark).toBe(chosen)
  })
})

/*
 * What a fill or a clear side draws, and the system does not.
 */
describe('a shape under forced colours', { timeout: 60_000 }, () => {
  let browser: Browser
  beforeAll(async () => {
    browser = await chromium.launch()
  })
  afterAll(() => browser.close())

  const drawn = async (classes: string, forcedColors: 'active' | 'none', scheme: 'light' | 'dark' = 'dark') => {
    const page = await browser.newPage()
    try {
      await page.emulateMedia({ forcedColors, colorScheme: scheme })
      const css = await compileClasses(classes.split(' '))
      await page.setContent(`<!doctype html><style>${css}</style><button type="button" class="${classes}">Update</button><i id="ink" style="border:1px solid CanvasText"></i>`)
      return await page.evaluate(() => {
        const style = getComputedStyle(document.querySelector('button')!)
        const clear = (colour: string) => /, 0\)$|\/ 0\)$/.test(colour)
        return {
          filled: !clear(style.backgroundColor),
          border: Number.parseFloat(style.borderTopWidth),
          sides: [style.borderTopColor, style.borderBottomColor, style.borderLeftColor],
          gap: clear(style.borderRightColor),
          ink: getComputedStyle(document.getElementById('ink')!).borderTopColor,
        }
      })
    } finally {
      await page.close()
    }
  }

  it.each(['primary', 'ghost', 'soft', 'danger', 'danger-ghost', 'icon'] as const)(
    'a %s button that is a box is still one',
    async (variant) => {
      const classes = buttonVariants({ variant })
      const usual = await drawn(classes, 'none')
      const forced = await drawn(classes, 'active')
      expect(forced.border).toBe(usual.filled || usual.border > 0 ? 1 : 0)
      // And only there: a border on a filled button is not the line's.
      if (usual.filled) expect(usual.border).toBe(0)
    },
  )

  it.each(['light', 'dark'] as const)('a spinner keeps the gap it is seen to turn by, in a %s theme', async (scheme) => {
    for (const tone of ['current', 'dim', 'accent'] as const) {
      const { gap, sides, ink } = await drawn(`${spinnerVariants({ tone })} border-r-transparent`, 'active', scheme)
      expect(gap, tone).toBe(true)
      expect(sides, tone).toEqual([ink, ink, ink])
    }
  })
})
