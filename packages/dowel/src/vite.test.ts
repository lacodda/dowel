import { describe, expect, it, vi } from 'vitest'
import { splashPage } from './vite.js'

/*
 * The plugin, against files it is handed: the ones it reads lie beside it in
 * the package and not in the source. A real build with the real files is
 * `tests/splash-page.test.ts`.
 */

const reads = vi.hoisted((): string[] => [])
vi.mock('node:fs', () => ({
  readFileSync: (url: URL) => {
    const name = url.pathname.split('/src/').pop()!
    reads.push(name)
    const colours = Object.fromEntries(['bg', 'text', 'dim', 'faint', 'line', 'accent'].map((colour) => [colour, { $value: `#${colour}` }]))
    const step = { $value: { fontSize: { value: 1, unit: 'px' }, lineHeight: { value: 2, unit: 'px' } } }
    return JSON.stringify(
      name === 'tokens.json'
        ? {
            typography: { xs: step, sm: step, base: step, '2xl': step },
            fontFamily: { sans: { $value: ['sans-serif'] }, mono: { $value: ['monospace'] } },
            fontWeight: { semibold: { $value: 600 } },
          }
        : { color: { dark: colours, light: colours, 'dark-contrast-more': colours, 'light-contrast-more': colours } },
    )
  },
}))

const PAGE = '<!doctype html><title>{{name}} {{version}}</title><div id="root"></div>'

describe('splashPage', () => {
  it('puts the rules in the head and the picture before the application', () => {
    const plugin = splashPage({ product: 'kilna', version: 'v1.6.0', words: { status: 'Opening…' } })
    expect(plugin.name).toBe('dowel:splash-page')
    expect(plugin.transformIndexHtml.order).toBe('pre')
    expect(reads).toEqual(['palettes/kilna.json', 'tokens.json'])

    const page = plugin.transformIndexHtml.handler(PAGE, { path: '/index.html' })
    if (typeof page === 'string') throw new Error('the page was left as it was')
    expect(page.html).toBe(PAGE.replace('{{name}} {{version}}', 'kilna v1.6.0'))
    const [style, picture] = page.tags
    expect(page.tags).toHaveLength(2)
    expect(style).toMatchObject({ tag: 'style', injectTo: 'head' })
    expect(style!.children).toContain('#splash .bar{')
    expect(picture).toMatchObject({ tag: 'div', attrs: { id: 'splash', 'aria-hidden': 'true' }, injectTo: 'body-prepend' })
    expect(picture!.children).toContain('Opening…')
  })

  it('leaves every page but its own as it was', () => {
    const { handler } = splashPage({ product: 'kilna', page: '/app.html' }).transformIndexHtml
    expect(handler(PAGE, { path: '/index.html' })).toBe(PAGE)
    expect(handler('<title>{{name}}</title>', { path: '/app.html' })).toHaveProperty('html', '<title>kilna</title>')
  })

  it('stops at a product the line does not have, before it looks for its palette', () => {
    reads.length = 0
    expect(() => splashPage({ product: 'klina' })).toThrow(/`klina`/)
    expect(reads).toEqual([])
  })
})
