import { describe, expect, it } from 'vitest'
import { marks } from './marks.js'
import { fillPage, pageValues, splashMarkup, splashStyle, type SplashPicture, type SplashSources } from './splash-page.js'

/*
 * What the static half of the splash says and is painted with.
 *
 * That it is the picture `Splash` draws is asked in a browser, by
 * `tests/splash-page.test.ts`. Here the colours and sizes are invented, each
 * one different, so a rule that takes another's is seen.
 */

const COLOURS = ['bg', 'text', 'dim', 'faint', 'line', 'accent']
const GROUPS = ['dark', 'light', 'dark-contrast-more', 'light-contrast-more']
const colourOf = (group: string, name: string) => `#${GROUPS.indexOf(group)}${COLOURS.indexOf(name)}abcd`
const step = (fontSize: number, lineHeight: number) => ({
  $value: { fontSize: { value: fontSize, unit: 'px' }, lineHeight: { value: lineHeight, unit: 'px' } },
})

const SOURCES: SplashSources = {
  palette: {
    color: Object.fromEntries(
      GROUPS.map((group) => [group, Object.fromEntries(COLOURS.map((name) => [name, { $value: colourOf(group, name) }]))]),
    ),
  },
  tokens: {
    typography: { xs: step(11, 15), sm: step(12, 16), base: step(14, 20), '2xl': step(21, 28) },
    fontFamily: { sans: { $value: ['Sans One', 'sans-serif'] }, mono: { $value: ['Mono One', 'ui-monospace', 'monospace'] } },
    fontWeight: { semibold: { $value: 600 } },
  },
}

const FULL: SplashPicture = {
  product: 'kilna',
  words: { tagline: 'From raw idea to shipped work.', status: 'Opening…', tip: 'Ctrl+K finds anything.' },
  version: 'v1.6.0',
}

/** What stands between the braces of one rule. */
const rule = (style: string, selector: string) => {
  const line = style.split('\n').find((one) => one.startsWith(`${selector}{`))
  if (line === undefined) throw new Error(`no rule for ${selector}`)
  return line.slice(selector.length + 1, -1)
}

describe('the rules of the static half', () => {
  // Made inside each test and not beside them: a mutation run credits a line
  // to the tests that were running when it ran.
  const style = () => splashStyle(SOURCES)
  const painted = (group: string) => COLOURS.map((name) => `--splash-${name}:${colourOf(group, name)}`).join(';')

  it('paints the page in the palette until there is a theme, and in the theme from then on', () => {
    expect(rule(style(), 'html')).toBe(
      `color-scheme:dark;${painted('dark')};background:var(--bg,var(--splash-bg));color:var(--text,var(--splash-text))`,
    )
    expect(rule(style(), '@media (prefers-color-scheme:light)')).toBe(`html:not(.dark){color-scheme:light;${painted('light')}}`)
    expect(rule(style(), 'html.light')).toBe(`color-scheme:light;${painted('light')}`)
  })

  it('takes the palette of more contrast for both themes, whichever way each was chosen', () => {
    expect(rule(style(), '@media (prefers-contrast:more)')).toBe(
      `html{${painted('dark-contrast-more')}}html.light{${painted('light-contrast-more')}}`,
    )
    expect(rule(style(), '@media (prefers-contrast:more) and (prefers-color-scheme:light)')).toBe(
      `html:not(.dark){${painted('light-contrast-more')}}`,
    )
  })

  it('sets each line at its own step, in its own ink and face', () => {
    expect(rule(style(), '#splash')).toContain("font-family:'Sans One',sans-serif")
    expect(rule(style(), '#splash')).toContain('background:var(--bg,var(--splash-bg))')
    expect(rule(style(), '#splash .name')).toContain('font-size:21px;line-height:28px;font-weight:600')
    expect(rule(style(), '#splash .tagline')).toBe('font-size:14px;line-height:20px;color:var(--dim,var(--splash-dim))')
    expect(rule(style(), '#splash .version')).toContain("font-family:'Mono One',ui-monospace,monospace;font-size:11px;line-height:15px")
    expect(rule(style(), '#splash .version')).toContain('color:var(--faint,var(--splash-faint))')
    expect(rule(style(), '#splash .status')).toContain('font-size:12px;line-height:16px;color:var(--dim,var(--splash-dim))')
    expect(rule(style(), '#splash .tip')).toContain('font-size:11px;line-height:15px;color:var(--faint,var(--splash-faint))')
    expect(rule(style(), '#splash .bar')).toContain('background:var(--line,var(--splash-line))')
    expect(rule(style(), '#splash .bar::after')).toContain('background:var(--accent,var(--splash-accent))')
  })

  it('holds still for whoever asked for less motion, and is seen where the system picks the fills', () => {
    expect(rule(style(), '@media (prefers-reduced-motion:reduce)')).toContain('animation:none')
    expect(rule(style(), '@media (forced-colors:active)')).toContain('CanvasText')
    expect(rule(style(), '@keyframes splash-sweep')).toBe('to{left:100%}')
  })

  it('fails on a token that is not there, rather than writing `undefined`', () => {
    const { palette, tokens } = SOURCES
    expect(style()).not.toMatch(/undefined|NaN|\[object/)
    expect(() => splashStyle({ palette, tokens: { ...tokens, typography: {} } })).toThrow(/`typography\.2xl`/)
    expect(() => splashStyle({ palette, tokens: {} })).toThrow(/no token `fontFamily\.sans`/)
    expect(() => splashStyle({ palette: { color: { ...palette.color, light: {} } }, tokens })).toThrow(/light\.bg/)
  })
})

describe('what the static half says', () => {
  it('draws the parts in their order', () => {
    expect(splashMarkup(FULL)).toBe(
      `<svg class="mark" viewBox="0 0 100 100">${marks.kilna.M}</svg>` +
        '<div class="name">kilna</div>' +
        '<div class="tagline">From raw idea to shipped work.</div>' +
        '<div class="version">v1.6.0</div>' +
        '<div class="bar"></div>' +
        '<p class="status">Opening…</p>' +
        '<p class="tip">Ctrl+K finds anything.</p>',
    )
  })

  it('draws no line it was not given, and holds one it was given empty', () => {
    expect(splashMarkup({ product: 'midda' })).toBe(
      `<svg class="mark" viewBox="0 0 100 100">${marks.midda.M}</svg><div class="name">midda</div><div class="bar"></div>`,
    )
    const held = splashMarkup({ product: 'midda', words: { tagline: '', status: '', tip: '' }, version: '' })
    expect(held).toContain('<div class="name">midda</div><div class="bar"></div><p class="status">&nbsp;</p><p class="tip">&nbsp;</p>')
  })

  it('leaves no gradient placeholder in a two-colour mark', () => {
    expect(marks.rigger.M).toContain('{{id}}')
    const markup = splashMarkup({ product: 'rigger' })
    expect(markup).not.toContain('{{')
    expect(markup).toContain('url(#')
    expect(markup).toContain('splash-mark')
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
    expect(() => splashMarkup({ product: 'klina' })).toThrow(/called `klina`\. There are: .*kilna, .*rigger/)
  })
})

describe('the names in the page', () => {
  const values = () => pageValues(FULL, SOURCES)

  it('fills the words and the colours of both themes', () => {
    expect(fillPage('<title>{{name}} {{version}}</title><meta content="{{tagline}}"><meta content="{{dark.bg}}"><meta content="{{light.accent}}">', values())).toBe(
      `<title>kilna v1.6.0</title><meta content="From raw idea to shipped work."><meta content="${colourOf('dark', 'bg')}"><meta content="${colourOf('light', 'accent')}">`,
    )
  })

  it('writes the name the product gives itself, as text', () => {
    const named = pageValues({ product: 'kilna', words: { name: 'Kiln & co' } }, SOURCES)
    expect(fillPage('<title>{{name}}</title>', named)).toBe('<title>Kiln &amp; co</title>')
    expect(() => pageValues({ product: 'klina' }, SOURCES)).toThrow(/klina/)
  })

  it('fails on a name nobody knows, and on one nobody said', () => {
    expect(() => fillPage('{{nmae}}', values())).toThrow(/asks for \{\{nmae\}\}/)
    expect(() => fillPage('{{version}}', pageValues({ product: 'kilna' }, SOURCES))).toThrow(/\{\{version\}\}/)
  })

  it('fails on braces it cannot read as a name', () => {
    expect(() => fillPage('<p>{{ name }}</p>', values())).toThrow(/has `\{\{ name \}\}/)
  })

  it('fails on a page that still draws one by hand', () => {
    expect(() => fillPage(`<div class="x" id='splash'></div>`, values())).toThrow(/of its own/)
    expect(() => fillPage(`<div id="splash"></div>`, values())).toThrow(/of its own/)
    expect(fillPage('<div data-id="splash"></div>', values())).toContain('data-id')
  })
})
