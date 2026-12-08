import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

/*
 * The documentation site draws the line's scrollbars.
 *
 * Starlight does not load the theme, so the site carries a copy of the
 * theme's scrollbar rules in its own stylesheet, on Starlight's greys. A copy
 * drifts: the day the theme's thumb changes, the site would go on drawing the
 * old one, on the one site a reader comes to see the set's look. So the copy
 * is held to the theme here, rule for rule, with the two colours mapped.
 */

const root = resolve(import.meta.dirname, '..')
const read = (path: string) => readFileSync(resolve(root, path), 'utf8')

/** The rules of the block opened by `selector`, without comments or spacing. */
function block(css: string, selector: string): string {
  const start = css.indexOf(selector)
  expect(start, `${selector} is not in the stylesheet`).toBeGreaterThan(-1)
  let depth = 0
  let end = css.indexOf('{', start)
  for (let at = end; at < css.length; at++) {
    if (css[at] === '{') depth++
    if (css[at] === '}') depth--
    if (depth === 0) {
      end = at
      break
    }
  }
  return css
    .slice(start, end + 1)
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, '')
}

/** The theme's two colours, as the site spells them. */
const onTheSite = (rules: string) =>
  rules.replaceAll('var(--line-2)', 'var(--sl-color-gray-5)').replaceAll('var(--dim)', 'var(--sl-color-gray-3)')

const theme = read('packages/dowel/src/theme.css')
const site = read('docs/src/styles/brand.css')

describe('the documentation site', () => {
  it.each([
    "@supports not selector(::-webkit-scrollbar)",
    ":where(:root:not([data-scrollbars='overlay']) *)",
    ":root[data-scrollbars='overlay']",
  ])('draws the theme’s scrollbar rules for %s', (selector) => {
    expect(block(site, selector)).toBe(onTheSite(block(theme, selector)))
  })

  it('stands aside for the engine’s overlay bar the way a product does', () => {
    // Without the measuring, a Mac or a phone would draw the strip where it
    // draws a bar that takes no room.
    expect(read('docs/src/components/MarkdownContent.astro')).toMatch(/overlayScrollbars\(\)/)
  })
})
