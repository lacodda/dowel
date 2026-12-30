import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import { type Browser, chromium } from '@playwright/test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { build } from 'vite'
import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest'
import { lineProducts } from '../packages/dowel/src/line'
import { markLevel, marks, type MarkName } from '../packages/dowel/src/marks'
import { fillPage, pageValues, splashMarkup, splashStyle, type SplashPicture, type SplashSources } from '../packages/dowel/src/splash-page'
import { ProductMark } from '../registry/ui/product-mark'
import { Splash } from '../registry/ui/splash'
import { compileClasses } from './compile'

/*
 * The two halves of the splash are one picture.
 *
 * The page draws it before the bundle and React draws it after, and a person
 * watching sees whatever differs as a jump. Reading the sizes in two files is
 * how they came apart in every product that wrote the page by hand, so both
 * are laid out here by a browser and compared as pictures.
 */

const read = (path: string) => JSON.parse(readFileSync(path, 'utf8'))
const sourcesOf = (product: string): SplashSources => ({
  palette: read(resolve(inject('palettesDir'), `${product}.json`)),
  tokens: read(resolve(inject('tokensDir'), 'tokens.json')),
})

const FULL: SplashPicture = {
  product: 'kilna',
  words: {
    tagline: 'From raw idea to shipped work.',
    status: 'Opening the workspace…',
    tip: 'Ctrl+K finds anything: a title, a line & a note.',
  },
  version: 'v1.6.0',
}

describe('the picture both halves draw', { timeout: 90_000 }, () => {
  let browser: Browser
  beforeAll(async () => {
    browser = await chromium.launch()
  })
  afterAll(() => browser.close())

  const staticPage = (picture: SplashPicture) =>
    `<!doctype html><html><head><style>${splashStyle(sourcesOf(picture.product))}</style></head>` +
    `<body><div id="splash" aria-hidden="true">${splashMarkup(picture)}</div></body></html>`

  const reactPage = async ({ product, words = {}, version }: SplashPicture) => {
    const { name = product, ...lines } = words
    const markup = renderToStaticMarkup(
      createElement(Splash, { mark: createElement(ProductMark, { product: product as MarkName, size: 56 }), name, version, ...lines }),
    )
    const classes = [...markup.matchAll(/class="([^"]*)"/g)].flatMap((match) => match[1]!.replaceAll('&gt;', '>').replaceAll('&amp;', '&').split(' '))
    const accent = lineProducts.find((one) => one.name === product)!.accent
    return `<!doctype html><html><head><style>${await compileClasses(classes)}</style><style>:root{--accent-base:${accent}}</style></head><body>${markup}</body></html>`
  }

  type Media = NonNullable<Parameters<Awaited<ReturnType<Browser['newPage']>>['emulateMedia']>[0]>
  const picture = async (html: string, media: Media, width: number) => {
    const page = await browser.newPage({ viewport: { width, height: 500 } })
    try {
      // Less motion, so the bar stands full in both rather than wherever the
      // sweep had got to. That it sweeps alike is asked separately.
      await page.emulateMedia({ reducedMotion: 'reduce', ...media })
      await page.setContent(html)
      return {
        shot: (await page.screenshot()).toString('base64'),
        // What a failure is read by: which of the parts is where.
        boxes: await page.evaluate(() =>
          [...document.querySelectorAll('svg, #splash > :not(svg), [role=status] > :not(:has(> svg))')].map((part) => {
            const { x, y, width, height } = part.getBoundingClientRect()
            return { says: part.textContent!.trim().slice(0, 20), x, y, width, height }
          }),
        ),
      }
    } finally {
      await page.close()
    }
  }

  /** How far apart two pictures are: the largest step of any channel of any
   * pixel. Asked of a canvas, which reads a PNG without another package. */
  const apart = async (one: string, other: string): Promise<number> => {
    const page = await browser.newPage()
    try {
      return await page.evaluate(
        async (shots) => {
          const [a, b] = await Promise.all(
            shots.map(async (shot) => {
              const image = new Image()
              image.src = `data:image/png;base64,${shot}`
              await image.decode()
              const canvas = new OffscreenCanvas(image.width, image.height)
              const context = canvas.getContext('2d')!
              context.drawImage(image, 0, 0)
              return context.getImageData(0, 0, image.width, image.height).data
            }),
          )
          return a!.reduce((most, value, at) => Math.max(most, Math.abs(value - b![at]!)), 0)
        },
        [one, other],
      )
    } finally {
      await page.close()
    }
  }

  const cases: [string, SplashPicture, Media, number][] = [
    ['in the dark theme', FULL, { colorScheme: 'dark' }, 900],
    ['in the light theme', FULL, { colorScheme: 'light' }, 900],
    ['in the dark theme under more contrast', FULL, { colorScheme: 'dark', contrast: 'more' }, 900],
    ['in the light theme under more contrast', FULL, { colorScheme: 'light', contrast: 'more' }, 900],
    ['under forced colours', FULL, { forcedColors: 'active' }, 900],
    ['under forced colours in the dark', FULL, { forcedColors: 'active', colorScheme: 'dark' }, 900],
    ['in a window the words do not fit', FULL, { colorScheme: 'dark' }, 220],
    ['with a two-colour mark', { ...FULL, product: 'rigger' }, { colorScheme: 'light' }, 900],
    ['with the lines held for later', { ...FULL, words: { tagline: 'Words later.', status: '', tip: '' } }, { colorScheme: 'dark' }, 900],
    ['with the name alone', { product: 'midda' }, { colorScheme: 'dark' }, 900],
  ]

  it.each(cases)('is the same %s', async (_, picked, media, width) => {
    const [page, react] = [await picture(staticPage(picked), media, width), await picture(await reactPage(picked), media, width)]
    expect(page.boxes.length).toBeGreaterThan(2)
    expect(page.boxes).toEqual(react.boxes)
    // Not zero: a palette is a colour rounded to a byte, and the theme's own
    // is mixed by the browser as it paints. One step, and no eye sees one.
    expect(await apart(page.shot, react.shot), 'the boxes agree and the pictures do not').toBeLessThanOrEqual(1)
  })

  it('sweeps at the same pace', async () => {
    const pace = async (html: string, bar: string, pseudo?: string) => {
      const page = await browser.newPage()
      await page.setContent(html)
      return page.evaluate(
        ([selector, part]) => {
          const style = getComputedStyle(document.querySelector(selector!)!, part)
          const [animation] = document.getAnimations()
          const frames = (animation!.effect as KeyframeEffect).getKeyframes().map(({ offset, left }) => ({ offset, left }))
          return { duration: style.animationDuration, easing: style.animationTimingFunction, count: style.animationIterationCount, left: style.left.length > 0, frames }
        },
        [bar, pseudo] as const,
      )
    }
    expect(await pace(staticPage(FULL), '#splash .bar', '::after')).toEqual(await pace(await reactPage(FULL), '[data-sweep]'))
  })

  it('takes the theme the person pinned, before and after the stylesheet is there', async () => {
    const page = await browser.newPage()
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.setContent(staticPage(FULL))
    const ground = () => page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor)
    const hex = (theme: string) => {
      const value = (sourcesOf('kilna').palette.color[theme] as Record<string, { $value: string }>).bg!.$value
      return `rgb(${[1, 3, 5].map((at) => Number.parseInt(value.slice(at, at + 2), 16)).join(', ')})`
    }
    expect(await ground()).toBe(hex('dark'))
    await page.evaluate(() => document.documentElement.classList.add('light'))
    expect(await ground()).toBe(hex('light'))
    await page.emulateMedia({ colorScheme: 'light' })
    await page.evaluate(() => (document.documentElement.className = 'dark'))
    expect(await ground()).toBe(hex('dark'))
    // The theme's own, once there is one.
    await page.addStyleTag({ content: ':root{--bg:rgb(1, 2, 3)}' })
    expect(await ground()).toBe('rgb(1, 2, 3)')
  })
})

describe('what the static half says', () => {
  it('draws the mark of the product, from the masters, at its level for the size', () => {
    expect(markLevel(56)).toBe('M')
    expect(splashMarkup(FULL)).toContain(marks.kilna.M)
  })

  it('leaves no gradient placeholder in a two-colour mark', () => {
    expect(marks.rigger.M).toContain('{{id}}')
    expect(splashMarkup({ product: 'rigger' })).not.toContain('{{')
  })

  it('writes words as text, not as markup', () => {
    const markup = splashMarkup({ product: 'kilna', words: { name: 'a<b>', tagline: 'R&D', status: '<i>', tip: '"q"' }, version: '<1>' })
    expect(markup).toContain('<div class="name">a&lt;b&gt;</div>')
    expect(markup).toContain('<div class="tagline">R&amp;D</div>')
    expect(markup).toContain('<div class="version">&lt;1&gt;</div>')
    expect(markup).toContain('<p class="status">&lt;i&gt;</p>')
    expect(markup).toContain('<p class="tip">"q"</p>')
  })

  it('names the products there are when asked for another', () => {
    expect(() => splashMarkup({ product: 'klina' })).toThrow(/`klina`.*kilna/s)
  })

  it('fails on a token that is not there, rather than writing `undefined`', () => {
    const { palette, tokens } = sourcesOf('kilna')
    expect(splashStyle({ palette, tokens })).not.toMatch(/undefined|NaN|\[object/)
    expect(() => splashStyle({ palette, tokens: { ...tokens, typography: {} } })).toThrow(/typography\.2xl/)
    expect(() => splashStyle({ palette: { color: { ...palette.color, light: {} } }, tokens })).toThrow(/light\.bg/)
  })
})

describe('the names in the page', () => {
  const values = () => pageValues(FULL, sourcesOf('kilna'))

  it('fills the words and the colours of both themes', () => {
    const page = fillPage(
      '<title>{{name}} {{version}}</title><meta name="description" content="{{tagline}}"><meta content="{{dark.bg}}"><meta content="{{light.accent}}">',
      values(),
    )
    const colour = sourcesOf('kilna').palette.color as Record<string, Record<string, { $value: string }>>
    expect(page).toBe(
      `<title>kilna v1.6.0</title><meta name="description" content="From raw idea to shipped work."><meta content="${colour.dark!.bg!.$value}"><meta content="${colour.light!.accent!.$value}">`,
    )
  })

  it('fails on a name nobody knows, and on one nobody said', () => {
    expect(() => fillPage('{{nmae}}', values())).toThrow(/\{\{nmae\}\}/)
    expect(() => fillPage('{{version}}', pageValues({ product: 'kilna' }, sourcesOf('kilna')))).toThrow(/\{\{version\}\}/)
  })

  it('fails on braces it cannot read as a name', () => {
    expect(() => fillPage('<p>{{ name }}</p>', values())).toThrow(/\{\{ name \}\}/)
  })

  it('fails on a page that still draws one by hand', () => {
    expect(() => fillPage(`<div class="x" id='splash'></div>`, values())).toThrow(/of its own/)
    expect(fillPage('<div data-id="splash"></div>', values())).toContain('data-id')
  })
})

describe('the plugin, in a build', { timeout: 60_000 }, () => {
  // As a product gets it: compiled, beside the files it reads.
  const plugin = async () => (await import('../packages/dowel/dist/vite.js')).splashPage
  const dirs: string[] = []
  afterAll(() => dirs.forEach((dir) => rmSync(dir, { recursive: true, force: true })))

  const built = async (pages: Record<string, string>, options = {}) => {
    const dir = mkdtempSync(resolve(tmpdir(), 'dowel-splash-'))
    dirs.push(dir)
    for (const [name, html] of Object.entries(pages)) writeFileSync(resolve(dir, name), html)
    const splashPage = await plugin()
    await build({
      root: dir,
      configFile: false,
      logLevel: 'silent',
      plugins: [splashPage({ ...FULL, ...options })],
      build: { rolldownOptions: { input: Object.keys(pages).map((name) => resolve(dir, name)) } },
    })
    return (name: string) => readFileSync(resolve(dir, 'dist', name), 'utf8')
  }

  const PAGE = '<!doctype html><html><head><meta charset="utf-8"><title>{{name}}</title></head><body><div id="root"></div></body></html>'

  it('puts the picture before the application, and its styles after the encoding', async () => {
    const page = (await built({ 'index.html': PAGE }))('index.html')
    expect(page).toContain('<title>kilna</title>')
    expect(page).toContain('Opening the workspace…')
    expect(page.indexOf('id="splash"')).toBeGreaterThan(page.indexOf('<body>'))
    expect(page.indexOf('id="splash"')).toBeLessThan(page.indexOf('id="root"'))
    expect(page.indexOf('splash-sweep')).toBeGreaterThan(page.indexOf('charset'))
    expect(page.indexOf('splash-sweep')).toBeLessThan(page.indexOf('</head>'))
    expect(page).toMatch(/<div id="splash" aria-hidden="true">/)
  })

  it('leaves the other pages of a build alone', async () => {
    const other = PAGE.replace('{{name}}', 'About')
    const read = await built({ 'index.html': PAGE, 'about.html': other })
    expect(read('index.html')).toContain('id="splash"')
    expect(read('about.html')).not.toContain('splash')
  })

  it('goes into the page it was told to', async () => {
    const read = await built({ 'index.html': '<!doctype html><title>Site</title>', 'app.html': PAGE }, { page: '/app.html' })
    expect(read('app.html')).toContain('id="splash"')
    expect(read('index.html')).not.toContain('splash')
  })
})
