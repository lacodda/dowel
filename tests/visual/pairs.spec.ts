import { expect, test, type Page } from '@playwright/test'
import { contrastPromises, promiseName } from '../../packages/dowel/src/contrast'
import { SECTION_IDS } from '../../stand/src/section-ids'

/*
 * Every word the stand draws is a pair the theme promises, at a step of the
 * type scale.
 *
 * axe measures what is on screen, which is the stand's one accent in one
 * theme at a time; the palette gate holds every promised pair, at every step
 * of the scale, for every product of the line. Between them sits the pair
 * nobody promised - `faint` set on a selected row, a status word on a tinted
 * panel an ancestor paints - which clears axe in the stand's accent and is
 * measured for no other product. The class gate (tests/inks.test.ts) finds
 * such a pair when one class list writes both colours; this finds the rest,
 * where they are drawn.
 *
 * For every visible word, in both themes: its ink is resolved back to the
 * token it was drawn in, its ground to the nearest fill under it (and, for a
 * translucent fill, the surface under that), and the two have to be a pair
 * `contrastPromises` names. Under `glass` nothing is looked for: the promise
 * holds over whatever is there. Its size has to be a step of the scale or above -
 * the floor the palette gate measures from. A word that is disabled, or
 * faded with the element it is in, is not held: WCAG exempts the first, and
 * the second is a moment of a transition.
 *
 * A colour no token resolves to - a series colour on a chart, a picture's own
 * pixels, a fill thinned by an alpha - says nothing about a promise and is
 * counted, not judged.
 */

const MOMENT = new Date('2026-09-09T12:00:00Z')

/** The smallest step of the type scale, `text-2xs`. */
const SMALLEST = 10

test.describe.configure({ mode: 'parallel' })

const promises = [...contrastPromises('normal')]
const promised = promises.map((promise) => promiseName({ ...promise, behind: undefined }))
/** Every token a promise names, in either mode: what a colour on screen can be
 * resolved back to. */
const tokens = [...new Set([...promises, ...contrastPromises('more')].flatMap((p) => [p.ink, p.ground, ...(p.over ? [p.over] : [])]))]

interface Found {
  words: number
  unknown: number
  strays: string[]
  small: string[]
}

function survey({ tokens, promised, smallest }: { tokens: string[]; promised: string[]; smallest: number }): Found {
  const root = document.querySelector<HTMLElement>('main [data-stand-section]')!
  const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!
  canvas.canvas.width = canvas.canvas.height = 1
  /** A colour as the canvas paints it - one key for `#fff`, `rgb()` and an
   * `oklch()` alike. */
  const key = (value: string) => {
    canvas.clearRect(0, 0, 1, 1)
    canvas.fillStyle = 'transparent'
    canvas.fillStyle = value
    canvas.fillRect(0, 0, 1, 1)
    return [...canvas.getImageData(0, 0, 1, 1).data].join(',')
  }
  const alpha = (value: string) => Number(key(value).split(',')[3]) / 255

  // Each token resolved where the section is drawn, through the same property
  // a word's ink is read from. Two tokens may share a value - `raise` and
  // `on-accent` are both white in the light theme - so a value names a set.
  const probe = document.createElement('span')
  root.append(probe)
  const named = new Map<string, Set<string>>()
  for (const token of tokens) {
    probe.style.color = `var(--${token})`
    const value = key(getComputedStyle(probe).color)
    named.set(value, (named.get(value) ?? new Set()).add(token))
  }
  probe.remove()
  const promise = new Set(promised)

  const quiet = (element: Element) => {
    for (let node: Element | null = element; node && node !== document.body; node = node.parentElement) {
      if (Number(getComputedStyle(node).opacity) < 1) return true
      if (node.matches(':disabled, [aria-disabled="true"], [data-disabled]')) return true
    }
    return false
  }
  /** The fill a word stands on: the nearest painted ancestor, and the opaque
   * one under it when that is translucent. A picture under it is unknown. */
  const groundOf = (element: Element): { ground: string; over?: string } | undefined => {
    let translucent: string | undefined
    for (let node: Element | null = element; node; node = node.parentElement) {
      const style = getComputedStyle(node)
      if (style.backgroundImage !== 'none') return undefined
      const fill = style.backgroundColor
      const a = alpha(fill)
      if (a === 0) continue
      if (a === 1 || named.get(key(fill))?.has('glass')) return translucent ? { ground: translucent, over: key(fill) } : { ground: key(fill) }
      if (translucent) return undefined
      translucent = key(fill)
    }
    return undefined
  }
  const name = (element: Element) => {
    const classes = (element.getAttribute('class') ?? '').split(/\s+/).filter(Boolean).slice(0, 5).join('.')
    const row = element.closest('[data-stand-row]')?.getAttribute('data-stand-row')
    return `${element.tagName.toLowerCase()}${classes ? `.${classes}` : ''}${row ? ` in "${row}"` : ''}`
  }

  const found: Found = { words: 0, unknown: 0, strays: [], small: [] }
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  for (let text = walker.nextNode(); text; text = walker.nextNode()) {
    if (!text.textContent?.trim()) continue
    const element = text.parentElement!
    if (element.closest('svg, [aria-hidden="true"]')) continue
    if (!element.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue
    const box = element.getBoundingClientRect()
    if (box.width <= 1 || box.height <= 1) continue
    if (quiet(element)) continue
    found.words++

    const style = getComputedStyle(element)
    const size = Number.parseFloat(style.fontSize)
    if (size < smallest) found.small.push(`${size}px: ${name(element)}`)

    const inks = named.get(key(style.color))
    const ground = groundOf(element)
    const grounds = ground && named.get(ground.ground)
    const overs = ground?.over ? named.get(ground.over) : undefined
    if (!inks || !grounds || (ground?.over && !overs)) {
      found.unknown++
      continue
    }
    const pairs = [...inks].flatMap((ink) =>
      [...grounds].flatMap((g) => (overs ? [...overs].map((o) => `${ink} on ${g} over ${o}`) : [`${ink} on ${g}`])),
    )
    if (!pairs.some((pair) => promise.has(pair))) found.strays.push(`${pairs.join(' | ')}: ${name(element)}`)
  }
  return found
}

/** The same finding once, with how many times it was made. */
function tally(found: string[]): string[] {
  const counts = new Map<string, number>()
  for (const line of found) counts.set(line, (counts.get(line) ?? 0) + 1)
  return [...counts].map(([line, count]) => (count > 1 ? `${line} (x${count})` : line))
}

async function open(page: Page, id: string, theme: 'dark' | 'light') {
  await page.clock.setFixedTime(MOMENT)
  await page.addInitScript((value) => window.localStorage.setItem('dowel.stand.theme', value), theme)
  await page.goto(`./${id}`)
  await page.waitForLoadState('networkidle')
  await expect(page.locator('html')).toHaveClass(new RegExp(theme))
  // Every transition run to its end, so a word is read in the colour it rests in.
  await page.evaluate(() => {
    for (const animation of document.getAnimations()) {
      try {
        animation.finish()
      } catch {
        // infinite
      }
    }
  })
}

for (const id of SECTION_IDS) {
  for (const theme of ['dark', 'light'] as const) {
    test(`${id} draws only promised pairs, ${theme}`, async ({ page }) => {
      await open(page, id, theme)
      const found = await page.evaluate(survey, { tokens, promised, smallest: SMALLEST })
      test.info().annotations.push({ type: 'read', description: `${found.words} words, ${found.unknown} in colours no token names` })
      expect(tally(found.small), `${id}, ${theme}: below the scale`).toEqual([])
      expect(tally(found.strays), `${id}, ${theme}: promise the pair in contrast.ts, or draw a promised ink`).toEqual([])
    })
  }
}
