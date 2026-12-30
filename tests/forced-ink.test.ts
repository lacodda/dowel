import { type Browser, chromium } from '@playwright/test'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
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
