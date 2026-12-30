import { lineProducts } from './line.js'
import { markLevel, marks, type MarkName } from './marks.js'

/*
 * What the page shows before the bundle: the static half of `Splash`.
 *
 * React cannot be the first thing a window draws, because React is what is
 * still loading. So the page paints the same picture in inline CSS, and
 * `Splash` takes over from it on the first render. Written by hand that half
 * was a second copy of everything - the grounds, the accent, the mark, the
 * sizes - and nothing held it to the first: one product's page painted the
 * grounds of the theme it had a year before, and its window changed colour as
 * it opened.
 *
 * Here it is built from what the other half is drawn from: the colours out of
 * the product's resolved palette, the sizes and faces out of the tokens, the
 * mark out of the line's masters, the words out of the object `Splash` is
 * given. `tests/splash-page.test.ts` lays both halves out in a browser and
 * compares them pixel by pixel.
 *
 * This file is the picture; `vite.ts` is the plugin that puts it in the page.
 */

/** The lines of the splash, as `Splash` takes them. One object for both
 * halves: a word only one of them draws moves the picture by a line when the
 * other takes over. */
export interface SplashWords {
  /** The product's name; the name in the line when left out. */
  name?: string
  /** The line under the name. */
  tagline?: string
  /** What the application is doing. An empty string holds the line's place
   * for words only the application can say. */
  status?: string
  /** One thing worth knowing. An empty string holds its place. */
  tip?: string
}

export interface SplashPicture {
  /** A product of the line: whose palette, and whose mark. */
  product: string
  words?: SplashWords
  /** Drawn as given: the `v` is the product's to add. */
  version?: string
}

/** The parts of a palette and of `tokens.json` the picture is painted with. */
export interface SplashSources {
  palette: { color: Record<string, unknown> }
  tokens: Record<string, unknown>
}

/** The size the mark is drawn at, in CSS pixels: `size-14`. */
const MARK_SIZE = 56

/** The colours the static half paints with. */
const COLOURS = ['bg', 'text', 'dim', 'faint', 'line', 'accent'] as const

interface Length {
  value: number
  unit: string
}

const length = ({ value, unit }: Length) => `${value}${unit}`

/** What a token's `$value` is, or a failure naming the token: a splash with
 * `undefined` in its CSS is a splash the browser drops a rule of. */
function token<T>(tree: unknown, ...path: string[]): T {
  let at = tree as Record<string, unknown> | undefined
  for (const key of path) at = at?.[key] as Record<string, unknown> | undefined
  if (at?.$value === undefined) throw new Error(`dowel-ui: there is no token \`${path.join('.')}\` to paint the splash with`)
  return at.$value as T
}

/** Text as the text of an element. */
function text(words: string): string {
  return words.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

/** The product, or a failure that says which there are. */
export function splashProduct(name: string): string {
  if (!lineProducts.some((product) => product.name === name)) {
    throw new Error(`dowel-ui: no product of the line is called \`${name}\`. There are: ${lineProducts.map((p) => p.name).join(', ')}`)
  }
  return name
}

/** The rules of the static half. */
export function splashStyle({ palette, tokens }: SplashSources): string {
  const step = (name: string) => {
    const { fontSize, lineHeight } = token<{ fontSize: Length; lineHeight: Length }>(tokens, 'typography', name)
    return `font-size:${length(fontSize)};line-height:${length(lineHeight)}`
  }
  const face = (name: string) =>
    token<string[]>(tokens, 'fontFamily', name)
      .map((family) => (/^[\w-]+$/.test(family) ? family : `'${family}'`))
      .join(',')
  const colours = (group: string) =>
    COLOURS.map((name) => `--splash-${name}:${token<string>(palette.color, group, name)}`).join(';')
  // The theme's own colour from the moment there is a theme - with every pin
  // the person has made - and the palette's until then.
  const colour = (name: (typeof COLOURS)[number]) => `var(--${name},var(--splash-${name}))`

  return [
    `html{color-scheme:dark;${colours('dark')};background:${colour('bg')};color:${colour('text')}}`,
    `@media (prefers-color-scheme:light){html:not(.dark){color-scheme:light;${colours('light')}}}`,
    `html.light{color-scheme:light;${colours('light')}}`,
    `@media (prefers-contrast:more){html{${colours('dark-contrast-more')}}html.light{${colours('light-contrast-more')}}}`,
    `@media (prefers-contrast:more) and (prefers-color-scheme:light){html:not(.dark){${colours('light-contrast-more')}}}`,
    // A ground of its own though the page has the same one: text over a layer
    // with none is smoothed in greys, over one that has it in the screen's
    // subpixels, and the letters would shiver as `Splash` takes over.
    `#splash{position:fixed;inset:0;background:${colour('bg')};display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.625rem;padding:0 1.5rem;text-align:center;font-family:${face('sans')};-webkit-font-smoothing:antialiased;-webkit-user-select:none;user-select:none}`,
    `#splash .mark{flex:none;width:${MARK_SIZE}px;height:${MARK_SIZE}px;margin-bottom:.375rem}`,
    `#splash .name{${step('2xl')};font-weight:${token<number>(tokens, 'fontWeight', 'semibold')};letter-spacing:.02em}`,
    `#splash .tagline{${step('base')};color:${colour('dim')}}`,
    `#splash .version{margin-top:.375rem;font-family:${face('mono')};${step('xs')};color:${colour('faint')}}`,
    `#splash .bar{position:relative;flex:none;width:10rem;height:.125rem;margin-top:1rem;border-radius:999px;background:${colour('line')};overflow:hidden}`,
    `#splash .bar::after{content:'';position:absolute;top:0;left:-40%;width:40%;height:100%;border-radius:999px;background:${colour('accent')};animation:splash-sweep 1.1s ease-in-out infinite}`,
    `@keyframes splash-sweep{to{left:100%}}`,
    `#splash .status{margin:.75rem 0 0;${step('sm')};color:${colour('dim')}}`,
    `#splash .tip{margin:0;${step('xs')};color:${colour('faint')}}`,
    `@media (prefers-reduced-motion:reduce){#splash .bar::after{animation:none;left:0;width:100%}}`,
    // A bar drawn by its fill alone is no bar where the system picks the fills.
    `@media (forced-colors:active){#splash .bar{outline:1px solid CanvasText;outline-offset:-1px}#splash .bar::after{forced-color-adjust:none;background:CanvasText}}`,
  ].join('\n')
}

/** What is inside `<div id="splash">`: the parts `Splash` draws, in its order,
 * and only those it would draw. */
export function splashMarkup({ product, words = {}, version }: SplashPicture): string {
  const mark = marks[splashProduct(product) as MarkName][markLevel(MARK_SIZE)].replaceAll('{{id}}', 'splash-mark')
  // An empty line is a line held for words that come later.
  const line = (name: string, said: string | undefined) => (said === undefined ? '' : `<p class="${name}">${text(said) || '&nbsp;'}</p>`)
  return [
    `<svg class="mark" viewBox="0 0 100 100">${mark}</svg>`,
    `<div class="name">${text(words.name ?? product)}</div>`,
    words.tagline ? `<div class="tagline">${text(words.tagline)}</div>` : '',
    version ? `<div class="version">${text(version)}</div>` : '',
    '<div class="bar"></div>',
    line('status', words.status),
    line('tip', words.tip),
  ].join('')
}

/** Everything the page may ask for by name: what was said, and the colours of
 * both themes as `dark.<token>` and `light.<token>`. */
export function pageValues({ product, words = {}, version }: SplashPicture, { palette }: SplashSources): Map<string, string> {
  const values = new Map<string, string>()
  const said = { name: words.name ?? splashProduct(product), tagline: words.tagline, version }
  for (const [name, value] of Object.entries(said)) if (value !== undefined) values.set(name, text(value))
  for (const theme of ['dark', 'light'] as const) {
    for (const name of Object.keys(palette.color[theme] as object)) {
      values.set(`${theme}.${name}`, token<string>(palette.color, theme, name))
    }
  }
  return values
}

/**
 * The page with every `{{name}}` in it filled.
 *
 * A name nobody knows fails the build: left alone, the braces would be drawn
 * in the window, or a colour made of them would be dropped without a word.
 */
export function fillPage(html: string, values: ReadonlyMap<string, string>): string {
  if (/\sid=(["'])splash\1/.test(html)) {
    throw new Error('dowel-ui: the page draws a splash of its own, and splashPage() writes one. Remove `<div id="splash">` and its styles.')
  }
  const filled = html.replace(/\{\{([\w.-]+)\}\}/g, (_, name: string) => {
    const value = values.get(name)
    if (value === undefined) throw new Error(`dowel-ui: the page asks for {{${name}}}, which splashPage() was not given and the palette does not have`)
    return value
  })
  const left = /\{\{.{0,24}/.exec(filled)
  if (left) throw new Error(`dowel-ui: the page has \`${left[0]}\`, which is not a name: write it as {{name}}, without spaces`)
  return filled
}
