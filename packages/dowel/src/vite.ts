import { readFileSync } from 'node:fs'
import { fillPage, pageValues, splashMarkup, splashProduct, splashStyle, type SplashPicture, type SplashSources } from './splash-page.js'

export type { SplashPicture, SplashWords } from './splash-page.js'

/*
 * dowel at build time, for a product built with Vite.
 *
 * An entry of its own because it reads files and runs in Node: nothing here
 * belongs in a bundle.
 *
 * What it gives Vite is described here rather than imported from it. The
 * package asks a product for nothing a page does not run, and a type imported
 * from a package it does not name is unresolved wherever that package is not
 * hoisted. That the shape is still a plugin of Vite's is held by the types of
 * `tests/splash-page.test.ts`, which hands it to a build.
 */

/** An element Vite writes into the page. */
interface PageTag {
  tag: string
  attrs?: Record<string, string>
  children: string
  injectTo: 'head' | 'body-prepend'
}

/** A Vite plugin with the one hook this needs. */
export interface SplashPagePlugin {
  name: string
  transformIndexHtml: {
    order: 'pre'
    handler: (html: string, context: { path: string }) => string | { html: string; tags: PageTag[] }
  }
}

export interface SplashPageOptions extends SplashPicture {
  /** Which page of the build it goes into. A second window's page has nothing
   * to take the splash over, and would stay under it. */
  page?: string
}

const read = (path: string): unknown => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'))

/**
 * Writes the static half of `Splash` into the page: what the window shows
 * until the bundle has loaded.
 *
 *     splashPage({ product: 'kilna', words, version: `v${pkg.version}` })
 *
 * `words` is the object `<Splash>` is given, so both halves say the same. The
 * page itself needs nothing but its root element; a `{{name}}` in it is filled
 * as well - `{{name}}`, `{{version}}`, `{{dark.bg}}` - and one nobody knows
 * fails the build.
 */
export function splashPage({ page = '/index.html', ...picture }: SplashPageOptions): SplashPagePlugin {
  const product = splashProduct(picture.product)
  const sources: SplashSources = {
    palette: read(`./palettes/${product}.json`) as SplashSources['palette'],
    tokens: read('./tokens.json') as SplashSources['tokens'],
  }
  return {
    name: 'dowel:splash-page',
    transformIndexHtml: {
      // Before Vite reads the page: a `{{name}}` may stand in an attribute.
      order: 'pre',
      handler(html, { path }) {
        if (path !== page) return html
        return {
          html: fillPage(html, pageValues(picture, sources)),
          tags: [
            // At the end of the head, not its start: the page says its
            // encoding in the first kilobyte or the browser guesses it.
            { tag: 'style', children: splashStyle(sources), injectTo: 'head' },
            // Hidden from a reader: `Splash` is the one that speaks, and two
            // status regions saying one thing are read out twice.
            { tag: 'div', attrs: { id: 'splash', 'aria-hidden': 'true' }, children: splashMarkup(picture), injectTo: 'body-prepend' },
          ],
        }
      },
    },
  }
}
