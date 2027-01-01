import { expect, test, type Page } from '@playwright/test'
import { SECTION_IDS } from '../../stand/src/section-ids'

/*
 * The stand under Windows' contrast themes - `forced-colors: active`.
 *
 * There the system replaces the palette: every background becomes its Canvas
 * (keeping only the alpha), every text, border and outline its CanvasText,
 * every shadow nothing. The tokens stop mattering; what breaks is structure.
 * A mark drawn only by its fill - a switch's thumb, a radio's dot, a bar, a
 * heatmap's square - is Canvas on Canvas and gone. A state drawn only by a
 * fill or a weight - the checked radio, the chosen segment, the selected tab -
 * looks like its neighbour. A focus drawn as a shadow vanishes.
 *
 * The line is Windows-first, so this is the contrast mode its readers
 * actually have. Each section is opened as drawn, and what carries meaning is
 * found there; then the page is switched to forced colours in place and each
 * of those things has to still be seen:
 *
 * - a mark - an element with a fill and nothing of its own to read or see
 *   inside it - has an edge the system paints, or keeps a colour it chose
 *   (a system colour, or `forced-color-adjust: none` where the colour is the
 *   datum);
 * - a state - checked, selected, pressed, current - is painted differently
 *   from a neighbour of the same kind without it, by something other than
 *   weight;
 * - every stop of the keyboard, once reached, is painted differently from
 *   how it was before it was reached.
 *
 * Chromium paints the emulated mode the way Windows does - the same forcing,
 * with its own palette - so the browser that takes the pictures can say this.
 */

const MOMENT = new Date('2026-09-09T12:00:00Z')

test.describe.configure({ mode: 'parallel' })

/** Everything the page needs to answer, installed once per page as
 * `window.forced`. One function, because a page evaluates source text: the
 * helpers have to travel with it. */
function install() {
  const root = document.querySelector<HTMLElement>('main [data-stand-section]')!

  const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!
  canvas.canvas.width = canvas.canvas.height = 1
  const cache = new Map<string, [number, number, number, number]>()
  /** Any CSS colour as sRGB channels and an alpha, the way a canvas paints it. */
  const rgba = (value: string) => {
    let found = cache.get(value)
    if (!found) {
      canvas.clearRect(0, 0, 1, 1)
      canvas.fillStyle = 'transparent'
      canvas.fillStyle = value
      canvas.fillRect(0, 0, 1, 1)
      const [r, g, b, a] = canvas.getImageData(0, 0, 1, 1).data
      found = [r!, g!, b!, a! / 255]
      cache.set(value, found)
    }
    return found
  }
  const sameRgb = (a: string, b: string) => rgba(a).slice(0, 3).join() === rgba(b).slice(0, 3).join()

  /** The system's ground, as this page resolves it. */
  const system = (keyword: string) => {
    const probe = document.body.appendChild(document.createElement('i'))
    probe.style.backgroundColor = keyword
    const value = getComputedStyle(probe).backgroundColor
    probe.remove()
    return value
  }

  /** On screen and big enough to be seen - a hairline is, at one pixel by a
   * hundred; text kept for a reader alone is cut to a single pixel and is
   * not. */
  const shown = (element: Element) => {
    if (!element.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false
    const box = element.getBoundingClientRect()
    return box.width >= 1 && box.height >= 1 && box.width * box.height > 1
  }

  /** Something inside the element a reader sees whatever the colours: text,
   * a picture, a field. */
  const hasContent = (element: Element) => {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT)
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (node.textContent!.trim() && node.parentElement && shown(node.parentElement)) return true
    }
    return [...element.querySelectorAll('img, svg, canvas, video, input, textarea, select')].some(shown)
  }

  const edge = (style: CSSStyleDeclaration) =>
    (['Top', 'Right', 'Bottom', 'Left'] as const)
      .filter((side) => {
        const width = Number.parseFloat(style.getPropertyValue(`border-${side.toLowerCase()}-width`))
        const line = style.getPropertyValue(`border-${side.toLowerCase()}-style`)
        return width >= 1 && line !== 'none' && line !== 'hidden'
      })
      .map((side) => `${side} ${style.getPropertyValue(`border-${side.toLowerCase()}-color`)}`)

  const outline = (style: CSSStyleDeclaration) =>
    style.outlineStyle !== 'none' && Number.parseFloat(style.outlineWidth) >= 1 ? `outline ${style.outlineColor}` : undefined

  /** The fill, when it is one a reader sees: not the system's ground at any
   * alpha. */
  const fill = (style: CSSStyleDeclaration, ground: string) => {
    if (style.backgroundImage !== 'none' && style.backgroundImage.includes('url(')) return 'picture'
    const [, , , alpha] = rgba(style.backgroundColor)
    if (alpha === 0) return undefined
    if (style.forcedColorAdjust === 'none' || !sameRgb(style.backgroundColor, ground)) return `fill ${style.backgroundColor}`
    return undefined
  }

  /** What is painted of an element and of what it holds, under forced
   * colours: edges, outlines, fills, ink, underlines, pictures - and not its
   * words, its size or its weight. Two of a kind with the same painting look
   * the same to a reader in a contrast theme. */
  const painting = (element: Element, ground: string, deep = true) => {
    const parts: string[] = []
    const visit = (node: Element, depth: number) => {
      if (!shown(node)) return
      const style = getComputedStyle(node)
      const own = [
        ...edge(style),
        outline(style),
        fill(style, ground),
        node instanceof SVGElement ? `svg ${style.fill} ${style.stroke}` : undefined,
        node.tagName === 'IMG' ? 'img' : undefined,
        [...node.childNodes].some((child) => child.nodeType === Node.TEXT_NODE && child.textContent!.trim())
          ? `ink ${style.color} ${style.textDecorationLine}`
          : undefined,
      ].filter(Boolean)
      if (own.length) parts.push(`${depth}:${own.join(';')}`)
      if (deep) for (const child of node.children) visit(child, depth + 1)
    }
    visit(element, 0)
    return parts.join('|')
  }

  /** A short name for an element in a report: its tag, role and first
   * classes, and the example on the stand it is drawn in. */
  const name = (element: Element) => {
    const role = element.getAttribute('role')
    const classes = (element.getAttribute('class') ?? '').split(/\s+/).filter(Boolean).slice(0, 5).join('.')
    const row = element.closest('[data-stand-row]')?.getAttribute('data-stand-row')
    return `${element.tagName.toLowerCase()}${role ? `[role=${role}]` : ''}${classes ? `.${classes}` : ''}${row ? ` in "${row}"` : ''}`
  }

  const STATES = [
    ['aria-checked', (v: string | null) => v === 'true' || v === 'mixed'],
    ['aria-selected', (v: string | null) => v === 'true'],
    ['aria-pressed', (v: string | null) => v === 'true'],
    ['aria-current', (v: string | null) => v !== null && v !== 'false'],
    // Not a reader's attribute, and a state all the same: the day something
    // being carried would land on.
    ['data-drop-target', (v: string | null) => v !== null],
  ] as const
  const disabled = (element: Element) =>
    element.matches(':disabled, [aria-disabled="true"], [data-disabled]') ? 'disabled' : 'enabled'

  /** Every transition run to its end: a control that fades in when its tile
   * takes the focus is measured as it will look, not half way there. An
   * endless animation - a skeleton's pulse - cannot finish and is left. */
  const settle = () => {
    for (const animation of document.getAnimations()) {
      try {
        animation.finish()
      } catch {
        // infinite
      }
    }
  }

  /** The first classes of an element, which a neighbour of its kind shares:
   * the base of its class list, before its state adds to it. */
  const base = (element: Element) => (element.getAttribute('class') ?? '').split(/\s+/).filter(Boolean).slice(0, 3).join(' ')

  const TABBABLE =
    'a[href], button, input:not([type="hidden"]), select, textarea, summary, [tabindex], [contenteditable="true"]'

  const forced = {
    /** As drawn: tag every mark, and every stop the keyboard may reach, with
     * how it was painted before anything was focused. */
    survey() {
      settle()
      let marks = 0
      for (const element of root.querySelectorAll<HTMLElement>('*')) {
        if (element instanceof SVGElement || element.closest('svg')) continue
        if (!shown(element)) continue
        const style = getComputedStyle(element)
        const [, , , alpha] = rgba(style.backgroundColor)
        if (alpha === 0 && style.backgroundImage === 'none') continue
        if (hasContent(element)) continue
        element.dataset.forcedMark = String(marks++)
      }
      return marks
    },

    /** Under forced colours: the marks no edge or fill of their own shows. */
    lostMarks() {
      settle()
      const ground = system('Canvas')
      return [...root.querySelectorAll<HTMLElement>('[data-forced-mark]')]
        .filter((element) => shown(element))
        .filter((element) => {
          const style = getComputedStyle(element)
          return edge(style).length === 0 && !outline(style) && !fill(style, ground)
        })
        .map(name)
    },

    /** What an element is built of, its words left out: two of one shape
     * differ only in how they are painted. */
    shape(element: Element): string {
      return `${element.tagName}(${[...element.children].filter(shown).map((child) => forced.shape(child)).join()})`
    },

    /** Under forced colours: each state set beside a neighbour of its kind
     * without it, painted the same as that neighbour.
     *
     * A neighbour of the same shape is looked for first. The nearest one used
     * to do, and in a month that is a day with other lines on it: the lines
     * differed, so the two were painted differently, and a today nobody could
     * tell from the day beside it passed for one that could be seen. */
    lostStates() {
      settle()
      const ground = system('Canvas')
      const lost: string[] = []
      let compared = 0
      for (const [attribute, on] of STATES) {
        for (const element of root.querySelectorAll(`[${attribute}]`)) {
          if (!on(element.getAttribute(attribute)) || !shown(element)) continue
          const kind = (candidate: Element) =>
            candidate !== element &&
            candidate.tagName === element.tagName &&
            candidate.getAttribute('role') === element.getAttribute('role') &&
            base(candidate) === base(element) &&
            !on(candidate.getAttribute(attribute)) &&
            disabled(candidate) === disabled(element) &&
            shown(candidate)
          let nearest: Element | undefined
          let alike: Element | undefined
          for (let scope = element.parentElement, up = 0; scope && up < 4 && !alike; scope = scope.parentElement, up++) {
            const kin = [...scope.querySelectorAll(element.tagName)].filter(kind)
            nearest ??= kin[0]
            alike = kin.find((candidate) => forced.shape(candidate) === forced.shape(element))
            if (scope === root) break
          }
          const neighbour = alike ?? nearest
          if (!neighbour) continue
          compared += 1
          if (painting(element, ground) === painting(neighbour, ground)) lost.push(`${attribute}: ${name(element)}`)
        }
      }
      return { lost, compared }
    },

    /** Before the walk: how every stop is painted, it and what holds it. */
    rest() {
      settle()
      const ground = system('Canvas')
      let stops = 0
      for (const element of root.querySelectorAll<HTMLElement>(TABBABLE)) {
        element.dataset.forcedStop = String(stops++)
        element.dataset.forcedRest = forced.chain(element, ground)
      }
      const start = document.createElement('span')
      start.tabIndex = -1
      start.dataset.forcedStart = ''
      root.prepend(start)
      start.focus()
      return stops
    },

    /** An element painted with everything that holds it, up to the section:
     * a field may draw its focus on the box around it. */
    chain(element: Element, ground = system('Canvas')) {
      const parts = [painting(element, ground)]
      for (let up = element.parentElement; up && up !== root; up = up.parentElement) parts.push(painting(up, ground, false))
      return parts.join(' / ')
    },

    /** The stop the keyboard is on: whether it is in the section, and
     * whether it is painted differently from before it was reached. */
    stop() {
      settle()
      const active = document.activeElement
      if (!active || !root.contains(active) || active.hasAttribute('data-forced-start')) return undefined
      const rest = (active as HTMLElement).dataset?.forcedRest
      return { name: name(active), id: (active as HTMLElement).dataset?.forcedStop ?? name(active), seen: rest !== undefined && rest !== forced.chain(active) }
    },
  }
  ;(window as unknown as { forced: typeof forced }).forced = forced
}

type Forced = {
  survey(): number
  lostMarks(): string[]
  lostStates(): { lost: string[]; compared: number }
  rest(): number
  stop(): { name: string; id: string; seen: boolean } | undefined
}
const call = <K extends keyof Forced>(page: Page, key: K) =>
  page.evaluate((k) => (window as unknown as { forced: Forced }).forced[k](), key) as Promise<ReturnType<Forced[K]>>

/** The same finding once, with how many times it was made: a heatmap has
 * hundreds of squares, and one line says what is wrong with all of them. */
function tally(found: string[]): string[] {
  const counts = new Map<string, number>()
  for (const line of found) counts.set(line, (counts.get(line) ?? 0) + 1)
  return [...counts].map(([line, count]) => (count > 1 ? `${line} (x${count})` : line))
}

/** At most this many stops are walked in one section; the longest section
 * has fewer. A walk that reaches it is a trap, not a long section. */
const MAX_STOPS = 80

for (const id of SECTION_IDS) {
  test(`${id} is still seen under forced colours`, async ({ page }) => {
    test.setTimeout(90_000)
    await page.clock.setFixedTime(MOMENT)
    await page.addInitScript(() => window.localStorage.setItem('dowel.stand.theme', 'light'))
    await page.goto(`./${id}`)
    await page.waitForLoadState('networkidle')
    await page.evaluate(install)

    const marks = await call(page, 'survey')
    await page.emulateMedia({ forcedColors: 'active' })
    expect(await page.evaluate(() => matchMedia('(forced-colors: active)').matches)).toBe(true)

    const problems: string[] = []
    problems.push(...(await call(page, 'lostMarks')).map((mark) => `a mark is gone: ${mark}`))
    const states = await call(page, 'lostStates')
    problems.push(...states.lost.map((state) => `a state looks like its neighbour: ${state}`))

    const stops = await call(page, 'rest')
    const walked = new Set<string>()
    for (let step = 0; step < MAX_STOPS; step++) {
      await page.keyboard.press('Tab')
      const stop = await call(page, 'stop')
      if (!stop || walked.has(stop.id)) break
      walked.add(stop.id)
      if (!stop.seen) problems.push(`focus is not seen: ${stop.name}`)
    }
    expect(walked.size, `${id}: the walk did not end`).toBeLessThan(MAX_STOPS)

    test.info().annotations.push({ type: 'walked', description: `${marks} marks, ${states.compared} states, ${walked.size} of ${stops} stops` })
    expect(tally(problems), `${id} under forced colours`).toEqual([])
  })
}

test('the day a release would land on is seen under forced colours', async ({ page }) => {
  // A state no section rests in: something has to be picked up and carried.
  await page.clock.setFixedTime(MOMENT)
  await page.addInitScript(() => window.localStorage.setItem('dowel.stand.theme', 'light'))
  await page.goto('./big-calendar')
  await page.waitForLoadState('networkidle')
  await page.evaluate(install)
  await page.emulateMedia({ forcedColors: 'active' })

  await page.getByRole('button', { name: 'Salt road', exact: true }).first().click()
  const day = page.locator('[data-day="2026-09-24"]').first()
  await day.hover()
  await expect(day).toHaveAttribute('data-drop-target', '')

  const { lost } = await call(page, 'lostStates')
  expect(lost).toEqual([])
  // And what is said on it can be read: the hint is in the selection's own
  // pair, not the theme's ink on the system's ground.
  const pair = await day.locator('p').evaluate((hint) => {
    const { color, backgroundColor } = getComputedStyle(hint)
    const probe = document.body.appendChild(document.createElement('i'))
    probe.style.cssText = 'color: HighlightText; background-color: Highlight'
    const system = getComputedStyle(probe)
    return { drawn: [color, backgroundColor], system: [system.color, system.backgroundColor] }
  })
  expect(pair.drawn).toEqual(pair.system)
})
