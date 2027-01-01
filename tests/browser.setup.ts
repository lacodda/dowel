import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import ts from 'typescript'
import type { TestProject } from 'vitest/node'
import { lineProducts } from '../packages/dowel/src/line'
import { withAliases } from '../tools/build-aliases.mjs'
import { RENAMED } from './deprecated.fixture'
import { compiled, motionSources, motionStrings } from './motion'
import { CEILING_ROOM, CEILING_WINDOW, surfaces, type CeilingMeasure, type Surface } from './ceilings'

/*
 * Every browser the suite needs, launched once and before any worker starts.
 *
 * The palettes are written by Chromium, and three tests used to launch it on
 * their own - in the middle of a run where four workers each carry a jsdom and
 * an axe. On a machine short of memory the browser starved them, and eight axe
 * checks hit the five-second timeout with no component wrong: the gate reported
 * the load on the machine, not the state of the code. Here the browser runs
 * alone, and the tests only read what it answered.
 */

/** Opaque colours painted into a canvas, per product and theme: token -> RGBA. */
export type Painted = Record<string, Record<'dark' | 'light', Record<string, number[]>>>

/** The products the canvas check paints; one per region of the hue circle. */
export const paintedProducts = ['nitid', 'kasl', 'hilvan']

const root = resolve(import.meta.dirname, '..')

export default async function setup(project: TestProject) {
  // Into a directory of its own: the release gate reads `dist` in a parallel
  // worker, and on Windows a file cannot be replaced while another process has
  // it open.
  const dir = mkdtempSync(resolve(tmpdir(), 'dowel-tokens-'))
  execFileSync('node', ['tools/build-tokens.mjs', dir], { cwd: root })
  project.provide('tokensDir', dir)
  project.provide('palettesDir', resolve(dir, 'palettes'))
  project.provide('painted', await paint(resolve(dir, 'palettes')))
  project.provide('motion', await measureMotion())
  project.provide('ceilings', await measureCeilings())
  project.provide('scrollbars', await measureScrollbars())
  project.provide('aliases', await measureAliases())
  return () => rmSync(dir, { recursive: true, force: true })
}

/*
 * The browser answers in `oklab()` for a mix, and the build script converts
 * that to sRGB itself. The browser is asked again here by a different route -
 * it paints each opaque colour into a canvas, converting it on its own - so a
 * wrong matrix or sign in the script's conversion shows up as a pixel that
 * disagrees, not as a plausible colour nobody questions.
 */
async function paint(dir: string): Promise<Painted> {
  const { chromium } = await import('@playwright/test')
  const theme = readFileSync(resolve(root, 'packages/dowel/src/theme.css'), 'utf8')
  const written = new Set(readdirSync(dir))
  // The colours are read the way a product drawing on a canvas is told to, so
  // what the package says of itself is measured with the palettes.
  const source = readFileSync(resolve(root, 'packages/dowel/src/resolve-color.ts'), 'utf8')
  const resolveColor = ts
    .transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } })
    .outputText.replace(/^export /gm, '')
  const browser = await chromium.launch()
  const painted: Painted = {}
  try {
    const page = await browser.newPage()
    for (const { name, accent } of lineProducts.filter((p) => paintedProducts.includes(p.name))) {
      // A product the build left out is the palette test's failure to report,
      // with a name, rather than a crash here with none.
      if (!written.has(`${name}.json`)) continue
      const palette = JSON.parse(readFileSync(resolve(dir, `${name}.json`), 'utf8'))
      painted[name] = { dark: {}, light: {} }
      for (const mode of ['dark', 'light'] as const) {
        await page.emulateMedia({ colorScheme: mode })
        await page.setContent(
          `<html class="${mode}"><head><style>${theme}</style><style>:root{--accent-base:${accent}}</style></head><body></body></html>`,
        )
        await page.addScriptTag({ content: resolveColor })
        const colours: Record<string, { $value: string }> = palette.color[mode]
        const opaque = Object.keys(colours).filter((token) => colours[token]!.$value.length === 7)
        painted[name][mode] = await page.evaluate((tokens) => {
          const canvas = document.createElement('canvas')
          canvas.width = canvas.height = 1
          const context = canvas.getContext('2d')!
          const { resolveColor } = window as unknown as { resolveColor: (token: string) => string }
          return Object.fromEntries(
            tokens.map((token) => {
              // The computed colour, in whatever space the browser keeps it,
              // goes to the canvas; the canvas does its own conversion to the
              // sRGB pixel. A value the canvas refuses is assigned silently
              // and leaves the sentinel in place - reported, not passed.
              context.fillStyle = '#010203'
              context.fillStyle = resolveColor(token)
              if (context.fillStyle === '#010203') return [token, [-1, -1, -1]]
              context.clearRect(0, 0, 1, 1)
              context.fillRect(0, 0, 1, 1)
              return [token, [...context.getImageData(0, 0, 1, 1).data]]
            }),
          )
        }, opaque)
      }
    }
  } finally {
    await browser.close()
  }
  return painted
}

/** What the browser computed for one string of motion classes, with and
 * without a reader's request for less motion. */
export interface MotionMeasure {
  file: string
  classes: string[]
  reduce: ComputedMotion
  full: ComputedMotion
}

export interface ComputedMotion {
  transitionDuration: string
  animationName: string
  animationDuration: string
  animationIterationCount: string
}

/*
 * Every string of motion classes the set writes, on an element of its own,
 * in a page carrying the theme and Tailwind's output for exactly those
 * classes - then asked what it computes, once as a reader who wants motion and
 * once as one who asked for less. jsdom resolves no custom property and no
 * media query, so this is the only place the theme's rule is seen working
 * rather than seen written.
 */
async function measureMotion(): Promise<MotionMeasure[]> {
  const strings = motionSources().flatMap((source) =>
    motionStrings(source).map((classes) => ({ file: source.file, classes })),
  )
  const css = await compiled([...new Set(strings.flatMap((string) => string.classes))])
  const attribute = (text: string) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;')
  const body = strings.map((string, at) => `<i data-at="${at}" class="${attribute(string.classes.join(' '))}"></i>`).join('')

  const { chromium } = await import('@playwright/test')
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage()
    await page.setContent(`<html><head><style>${css}</style></head><body>${body}</body></html>`)
    const read = () =>
      page.evaluate(() =>
        [...document.querySelectorAll('i[data-at]')].map((element) => {
          const style = getComputedStyle(element)
          return {
            transitionDuration: style.transitionDuration,
            animationName: style.animationName,
            animationDuration: style.animationDuration,
            animationIterationCount: style.animationIterationCount,
          }
        }),
      )
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const reduce = await read()
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    const full = await read()
    return strings.map((string, at) => ({ ...string, reduce: reduce[at]!, full: full[at]! }))
  } finally {
    await browser.close()
  }
}

/*
 * Every surface the set draws over the page, in every shape, laid out by a
 * real browser around a block of content far larger than any window. jsdom
 * lays nothing out, so the classes alone say a ceiling was written; only here
 * is it seen holding - a `max-h-[var(--available-heigth)]` compiles, and
 * stops nothing.
 */
async function measureCeilings(): Promise<CeilingMeasure[] | { error: string }> {
  let found: Surface[]
  try {
    found = surfaces()
  } catch (error) {
    return { error: String(error) }
  }
  const css = await compiled([
    ...new Set(found.flatMap((surface) => surface.shapes.flatMap((shape) => [...shape.layers.flatMap((layer) => layer.classes), ...(shape.body ?? []), ...(shape.viewport ?? [])]))),
  ])
  const attribute = (classes: string[]) => classes.join(' ').replace(/&/g, '&amp;').replace(/"/g, '&quot;')
  // What a positioner publishes, set where Base UI sets it.
  const room = `position:absolute;left:0;top:0;--available-width:${CEILING_ROOM.width}px;--available-height:${CEILING_ROOM.height}px;--anchor-width:120px;--anchor-height:32px`
  const content = '<div style="width:3000px;height:3000px"></div>'

  const { chromium } = await import('@playwright/test')
  const browser = await chromium.launch()
  const measures: CeilingMeasure[] = []
  try {
    const page = await browser.newPage({ viewport: CEILING_WINDOW })
    for (const surface of found) {
      for (const shape of surface.shapes) {
        // A body that is a ScrollArea scrolls in its viewport, which Base UI
        // gives `overflow: scroll` inline.
        const scrolled = shape.viewport
          ? `<div data-scroller class="${attribute(shape.viewport)}" style="overflow:scroll">${content}</div>`
          : content
        const inner = shape.body ? `<div data-body class="${attribute(shape.body)}">${scrolled}</div>` : content
        const html = shape.layers.reduceRight((within, layer, at) => {
          const last = at === shape.layers.length - 1
          const style = layer.part === 'Positioner' ? ` style="${room}"` : ''
          return `<div${last ? ' data-surface' : ''} class="${attribute(layer.classes)}"${style}>${within}</div>`
        }, inner)
        await page.setContent(`<html><head><style>${css}</style></head><body>${html}</body></html>`)
        const read = await page.evaluate(() => {
          const surface = document.querySelector('[data-surface]')!
          const body = document.querySelector('[data-body]')
          const scroller = document.querySelector('[data-scroller]') ?? body ?? surface
          const rect = surface.getBoundingClientRect()
          const own = getComputedStyle(surface)
          const style = getComputedStyle(scroller)
          return {
            box: { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
            overflow: { x: own.overflowX, y: own.overflowY },
            scroller: body ? ('body' as const) : ('surface' as const),
            scroll: {
              overflowY: style.overflowY,
              overscrollY: style.overscrollBehaviorY,
              scrolls: scroller.scrollHeight > scroller.clientHeight,
            },
          }
        })
        measures.push({ file: surface.file, line: surface.line, variant: shape.variant, anchored: surface.anchored, ...read })
      }
    }
  } finally {
    await browser.close()
  }
  return measures
}

/** What the theme's scrollbars come to in a browser. */
export interface ScrollbarMeasure {
  plain: { scrollbarWidth: string; gutter: number }
  utility: { scrollbarWidth: string; gutter: number }
  baseUi: { scrollbarWidth: string; gutter: number }
  sweepRunning: boolean
}

/*
 * With the bars shown. Playwright passes `--hide-scrollbars` by default, under
 * which every scroller measures zero whatever the stylesheet says.
 */
async function measureScrollbars(): Promise<ScrollbarMeasure> {
  const css = await compiled(['[scrollbar-width:none]'])
  const scroller = (id: string, classes = '') =>
    `<div id="${id}" class="${classes}" style="width:200px;height:100px;overflow:auto"><div style="height:800px"></div></div>`

  const { chromium } = await import('@playwright/test')
  const browser = await chromium.launch({ ignoreDefaultArgs: ['--hide-scrollbars'] })
  try {
    const page = await browser.newPage()
    await page.setContent(
      `<html><head><style>${css}</style></head><body>` +
        scroller('plain') +
        scroller('utility', '[scrollbar-width:none]') +
        scroller('baseUi', 'base-ui-disable-scrollbar') +
        `<i id="sweep" style="position:absolute;animation:dowel-splash-sweep 1s infinite"></i>` +
        `</body></html>`,
    )
    return await page.evaluate(() => {
      const read = (id: string) => {
        const element = document.getElementById(id)!
        return {
          scrollbarWidth: getComputedStyle(element).scrollbarWidth,
          gutter: element.offsetWidth - element.clientWidth,
        }
      }
      return {
        plain: read('plain'),
        utility: read('utility'),
        baseUi: read('baseUi'),
        // An animation naming keyframes nobody declared does not run at all.
        sweepRunning: document.getElementById('sweep')!.getAnimations().length === 1,
      }
    })
  } finally {
    await browser.close()
  }
}

/** A renamed name against the name it became, per theme. */
export interface AliasMeasure {
  dark: { old: string[]; current: string[] }
  light: { old: string[]; current: string[] }
  /** One product's palette over the theme with the aliases in it. */
  palette: { color: Record<string, Record<string, { $value: string; $deprecated?: string }>> }
}

/*
 * The whole way from a row of the table to a browser, on the fixture's renames:
 * the same theme with its block filled in, through the real compiler.
 */
async function measureAliases(): Promise<AliasMeasure> {
  const theme = withAliases(RENAMED, readFileSync(resolve(root, 'packages/dowel/src/theme.css'), 'utf8'))
  const css = await compiled(['bg-was-raise', 'bg-raise', 'h-was-control', 'h-control', 'w-was-rail', 'w-rail'], theme)
  const { palettes } = await import('../tools/tokens/palettes.mjs')
  const palette = (await palettes(theme, lineProducts.slice(0, 1), '0.0.0', RENAMED))[lineProducts[0]!.name]!

  const { chromium } = await import('@playwright/test')
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage()
    const read = async (mode: 'dark' | 'light') => {
      await page.emulateMedia({ colorScheme: mode })
      await page.setContent(
        `<html class="${mode}"><head><style>${css}</style></head><body>` +
          `<i id="old" class="block bg-was-raise h-was-control w-was-rail" style="color:var(--was-raise);min-width:var(--was-row)"></i>` +
          `<i id="current" class="block bg-raise h-control w-rail" style="color:var(--raise);min-width:var(--row-control)"></i>` +
          `</body></html>`,
      )
      return page.evaluate(() => {
        const measured = (id: string) => {
          const style = getComputedStyle(document.getElementById(id)!)
          return [style.backgroundColor, style.height, style.width, style.color, style.minWidth]
        }
        return { old: measured('old'), current: measured('current') }
      })
    }
    return { dark: await read('dark'), light: await read('light'), palette }
  } finally {
    await browser.close()
  }
}

declare module 'vitest' {
  export interface ProvidedContext {
    aliases: AliasMeasure
    /** Every form `tools/build-tokens.mjs` writes, built for this run. */
    tokensDir: string
    palettesDir: string
    painted: Painted
    motion: MotionMeasure[]
    ceilings: CeilingMeasure[] | { error: string }
    scrollbars: ScrollbarMeasure
  }
}
