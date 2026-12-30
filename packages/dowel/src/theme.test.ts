import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { allTokens, colorTokens, token } from './index'

const css = readFileSync(fileURLToPath(new URL('./theme.css', import.meta.url)), 'utf8')

/** Declarations of a custom property, as `--name: value`. A property is only
 * counted where it is being defined, not where it is read through `var()`. */
function declarationsOf(name: string): string[] {
  const pattern = new RegExp(`(?<![\\w-])${name}\\s*:\\s*([^;]+);`, 'g')
  return [...css.matchAll(pattern)].map((m) => m[1]!.trim())
}

const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, '')

/** The body of a block, found by matching braces from its selector. A regexp
 * cannot do this: `@media` blocks nest declarations, so the closing brace of a
 * rule is not the first one after it. Comments are stripped first - the theme
 * explains itself in prose that mentions selectors and contains braces. */
function blockBody(selector: string): string {
  const start = withoutComments.indexOf(selector)
  expect(start, `block \`${selector}\` is missing`).toBeGreaterThan(-1)
  const open = withoutComments.indexOf('{', start)
  let depth = 0
  for (let i = open; i < withoutComments.length; i++) {
    if (withoutComments[i] === '{') depth++
    else if (withoutComments[i] === '}') {
      depth--
      if (depth === 0) return withoutComments.slice(open + 1, i)
    }
  }
  throw new Error(`block \`${selector}\` is not closed`)
}

describe('token vocabulary', () => {
  it('declares every token the package names', () => {
    for (const name of allTokens) {
      expect(declarationsOf(token(name)).length, `\`${token(name)}\` is never declared`).toBeGreaterThan(0)
    }
  })

  it('names every token the theme declares', () => {
    const known = new Set<string>(allTokens.map(token))
    const declared = [...css.matchAll(/^\s*(--[\w-]+)\s*:/gm)]
      .map((m) => m[1]!)
      // `--color-*` entries map the vocabulary onto Tailwind utilities rather
      // than adding to it, and `--text-…--line-height` is Tailwind's way of
      // attaching a line height to a size - part of that token, not another.
      // `--transition-duration-*` and the default duration name the
      // `--duration-*` steps for Tailwind, as `--color-*` names the colours.
      .filter((name) => !name.startsWith('--color-') && !name.endsWith('--line-height'))
      .filter((name) => !name.startsWith('--transition-duration-') && name !== '--default-transition-duration')
      // Base UI's own, reset in the rule the theme carries for it.
      .filter((name) => !name.startsWith('--scroll-area-'))

    for (const name of declared) {
      expect(known, `\`${name}\` is declared but not exported by the package`).toContain(name)
    }
  })

  it('exposes every colour token to Tailwind', () => {
    const theme = blockBody('@theme inline')
    for (const name of colorTokens) {
      expect(theme, `\`${name}\` has no \`--color-\` mapping`).toContain(`--color-${name}: var(--${name});`)
    }
  })

  it('drops the stock palette so raw colour utilities cannot compile', () => {
    expect(blockBody('@theme inline')).toContain('--color-*: initial;')
  })
})

describe('themes', () => {
  it('defines the dark theme on the bare root, so it is the default', () => {
    const root = blockBody(':root {')
    expect(root).toContain('color-scheme: dark;')
  })

  it('pins the light theme by class and follows the system without one', () => {
    expect(blockBody(':root.light')).toContain('color-scheme: light;')
    expect(blockBody('@media (prefers-color-scheme: light)')).toContain(':root:not(.dark)')
  })

  it('gives the class-pinned and system light themes the same values', () => {
    // Two selectors, one theme: a value that changed in one place and not the
    // other would make a product look different depending on the OS setting.
    const pinned = blockBody(':root.light')
    const system = blockBody('@media (prefers-color-scheme: light)')

    const values = (body: string) =>
      Object.fromEntries(
        [...body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1]!, m[2]!.trim()]),
      )

    expect(values(pinned)).toEqual(values(system))
  })

  it('prints the light theme on paper, pinned dark or not', () => {
    // At the pins' own weight, so neither `.dark` nor the system's light block
    // wins on paper; the values are the light theme's, value for value, but
    // for the paper's white, the shadows a sheet has no light for, and the
    // glass, which is closed: a printer blurs nothing.
    const paper = blockBody('@media print')
    expect(paper).toMatch(/:root:not\(\.dark\),\s*:root\.dark\s*\{/)
    expect(paper).toContain('color-scheme: light;')
    expect(paper).toContain('print-color-adjust: exact;')

    const values = (body: string) =>
      Object.fromEntries([...body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1]!, m[2]!.trim()]))
    const paperValues = values(paper)
    const { '--glass-cover': cover, ...light } = values(blockBody(':root.light'))
    expect(cover).toMatch(/^\d+%$/)
    expect(paperValues).toEqual({
      ...light,
      '--bg': '#ffffff',
      '--glass': 'var(--raise)',
      '--shadow-lift': 'none',
      '--shadow-raise': 'none',
      '--shadow-float': 'none',
    })
  })

  it('pins more contrast by class and follows the system without one, with the same values', () => {
    const system = blockBody('@media (prefers-contrast: more)')
    expect(system).toContain(':root:not(.contrast-normal)')
    const values = (body: string) =>
      Object.fromEntries([...body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1]!, m[2]!.trim()]))
    expect(values(system)).toEqual(values(blockBody(':root.contrast-more')))
    expect(Object.keys(values(system)).sort()).toEqual(['--dim', '--edge', '--faint', '--glass', '--line', '--line-2'])
  })

  it('closes the glass for whoever asked to see less through it', () => {
    // Each of these is a reader's own setting, so it outranks a product's
    // `--glass-cover`: the glass itself is replaced, not how much it covers.
    expect(blockBody(':root {')).toMatch(/--glass: color-mix\(in srgb, var\(--raise\) var\(--glass-cover\), transparent\);/)
    expect(blockBody('@media (prefers-contrast: more)')).toContain('--glass: var(--raise);')
    const still = blockBody('@media (prefers-reduced-transparency: reduce)')
    expect(still).toMatch(/:root:not\(\.dark\),\s*:root\.dark\s*\{/)
    expect(still).toContain('--glass: var(--raise);')
    expect(blockBody('@media (forced-colors: active)')).toContain('--glass: Canvas;')
  })

  it('lays print over the themes and more contrast over all three', () => {
    // Same weight everywhere, so the order is the cascade: a block earlier in
    // the file loses to a later one on every token both declare.
    const at = (selector: string) => withoutComments.indexOf(selector)
    expect(at('@media print')).toBeGreaterThan(at(':root.light'))
    expect(at('@media (prefers-contrast: more)')).toBeGreaterThan(at('@media print'))
    expect(at(':root.contrast-more')).toBeGreaterThan(at('@media print'))
  })

  it('redefines every theme-dependent colour in the light theme', () => {
    // A colour defined only in the dark theme would survive into the light one
    // and read as a bug on a white ground. Translucent surfaces and the
    // accent-derived tokens are the ones that must swap.
    const light = blockBody(':root.light')
    for (const name of ['bg', 'raise', 'soft', 'softer', 'glass-cover', 'line', 'line-2', 'edge', 'text', 'dim', 'faint', 'accent', 'accent-2', 'accent-soft', 'good', 'warn', 'bad', 'info', 'shadow-raise']) {
      expect(light, `\`--${name}\` does not swap in the light theme`).toContain(`--${name}:`)
    }
  })
})

describe('accent', () => {
  it('derives the accent from the single product parameter', () => {
    // The point of the parameter: a product sets `--accent-base` and the rest
    // of the accent family follows. Any of these written as a literal colour
    // would silently ignore the product's hue.
    // `--accent-2` may follow it through `--accent`, which the dark theme
    // lifts to a floor; `--accent` itself always reads the base.
    for (const value of declarationsOf('--accent')) {
      expect(value, '`--accent` does not follow `--accent-base`').toContain('var(--accent-base)')
    }
    for (const name of ['accent-2', 'accent-soft']) {
      for (const value of declarationsOf(`--${name}`)) {
        expect(value, `\`--${name}\` does not follow \`--accent-base\``).toMatch(/var\(--accent(-base)?\)/)
      }
    }
  })

  it('lifts a dark accent to a lightness that reads, and leaves a light one alone', () => {
    // A floor, not a pin: `max(l, …)` keeps the registry's colour for every
    // accent already light enough, which a fixed lightness would not.
    expect(blockBody(':root {')).toMatch(/--accent: oklch\(from var\(--accent-base\) max\(l, 0\.\d+\) c h\);/)
  })

  it('tints the neutrals with the product hue', () => {
    // Directly, or through `--text` and `--bg`, which are: more contrast mixes
    // its inks from those. Two exceptions, each in its own block alone: the
    // paper's white in print, and the system's ink under forced colours.
    const paper = blockBody('@media print')
    const forced = blockBody('@media (forced-colors: active) {\n  :root')
    for (const name of ['bg', 'text', 'dim', 'faint']) {
      for (const value of declarationsOf(`--${name}`)) {
        if (value === '#ffffff' && paper.includes(`--${name}: #ffffff;`)) continue
        if (value === 'CanvasText' && forced.includes(`--${name}: CanvasText;`)) continue
        expect(value, `\`--${name}\` is not tinted with \`--neutral-base\``).toMatch(/var\(--neutral-base\)|var\(--text\)/)
      }
    }
  })

  it('works out `on-accent` rather than letting a product state it', () => {
    // The brand-line S-tile rule: a light accent takes dark glyphs, a dark one
    // white. Hard-coding `#fff` here is what the live products had to do, and
    // is exactly what this theme replaces.
    const declared = declarationsOf('--on-accent')
    expect(declared.length).toBeGreaterThan(0)
    for (const value of declared) {
      expect(value).toMatch(/contrast-color|oklch\(from/)
    }
  })

  it('keeps status colours out of the product accent', () => {
    // `good` that shifted per product would stop meaning good.
    for (const name of ['good', 'warn', 'bad', 'info']) {
      for (const value of declarationsOf(`--${name}`)) {
        expect(value, `\`--${name}\` must not follow the accent`).not.toContain('accent')
      }
    }
  })
})

describe('scales', () => {
  // Durations and stacking order are custom properties rather than Tailwind
  // namespaces - `duration-*` takes a literal number and there is no z-index
  // namespace at all - so the compiler cannot vouch for them. They are checked
  // here; everything that does become a utility is checked by compiling it.

  it('orders the stacking scale strictly upwards', () => {
    // The names are a promise about what covers what. A step out of order
    // would put a menu over a modal, which is exactly the bug the products hit
    // when the command palette had to invent z-70 to clear z-50.
    const layers = ['popup', 'sticky', 'menu', 'floating', 'overlay', 'modal', 'palette', 'toast']
    const values = layers.map((name) => {
      const declared = declarationsOf(`--z-${name}`)
      expect(declared.length, `\`--z-${name}\` is missing`).toBe(1)
      return Number(declared[0])
    })

    for (let i = 1; i < values.length; i++) {
      expect(values[i], `\`${layers[i]}\` does not sit above \`${layers[i - 1]}\``).toBeGreaterThan(values[i - 1]!)
    }
  })

  it('orders the durations from quick to slow', () => {
    const ms = (name: string) => {
      const declared = declarationsOf(`--duration-${name}`)
      expect(declared.length, `\`--duration-${name}\` is missing`).toBe(1)
      return Number(declared[0]!.replace('ms', ''))
    }
    expect(ms('quick')).toBeLessThan(ms('base'))
    expect(ms('base')).toBeLessThan(ms('slow'))
  })

  it('keeps every elevation step in every theme', () => {
    // A shadow that exists only in the dark theme leaves a light screen with
    // no elevation at all, and nothing on the page says so.
    for (const step of ['lift', 'raise', 'float']) {
      expect(blockBody(':root {'), `dark theme has no \`--shadow-${step}\``).toContain(`--shadow-${step}:`)
      expect(blockBody(':root.light'), `light theme has no \`--shadow-${step}\``).toContain(`--shadow-${step}:`)
    }
  })
})

describe('base layer', () => {
  it('honours reduced motion', () => {
    expect(css).toContain('@media (prefers-reduced-motion: reduce)')
  })

  it('keeps a row, a figure and a heading whole across a printed page, in a layer a product can undo', () => {
    const layered = withoutComments.slice(withoutComments.indexOf('@layer base'))
    const paper = layered.slice(layered.indexOf('@media print'))
    expect(paper).toMatch(/tr,[\s\S]*?break-inside: avoid;/)
    expect(paper).toMatch(/h1,[\s\S]*?break-after: avoid;/)
  })

  it('draws the focus ring in the accent', () => {
    expect(blockBody(':focus-visible')).toContain('var(--accent)')
  })

  it('sets the page in the base step, not the browser default', () => {
    // Without it, text nobody gave a class inherited 16px - a step and a half
    // above the 12px beside it, in every product of the line.
    const body = blockBody('\nbody {')
    expect(body).toContain('font-size: var(--text-base);')
    // A ratio, so an element that sets only its own size inherits a line
    // height in proportion to it rather than the body's 20px - and the ratio
    // is the base step's own pair, not a number of its own.
    const ratio = body.match(/line-height: calc\((\d+) \/ (\d+)\);/)
    expect(ratio, 'the line height is not a ratio').not.toBeNull()
    const size = Number(declarationsOf('--text-base')[0]!.replace('px', ''))
    const line = Number(declarationsOf('--text-base--line-height')[0]!.replace('px', ''))
    expect([Number(ratio![1]), Number(ratio![2])]).toEqual([line, size])
  })

  it("draws lucide's lines at the line's weight, and only where lucide chose none", () => {
    expect(declarationsOf('--icon-stroke')).toEqual(['1.75'])
    // Keyed on lucide's default attribute, so an icon given its own width -
    // or one lucide computed for `absoluteStrokeWidth` - keeps it.
    const layered = blockBody('@layer base {\n  svg.lucide')
    expect(layered).toMatch(/svg\.lucide\[stroke-width='2'\]\s*\{\s*stroke-width: var\(--icon-stroke\);/)
    // Unlayered, it would beat a `stroke-*` utility written on the icon.
    expect(withoutComments).not.toMatch(/^svg\.lucide/m)
  })
})

/*
 * Scrollbars: what the rules say. What a browser does with them is measured in
 * `tests/scrollbars.test.ts`, with the bars shown.
 */
describe('scrollbars', () => {
  it('stays in a layer, so a utility can say otherwise', () => {
    // Chromium cannot show this one: with the standard properties guarded it
    // reads the utility either way. Firefox is where the `*` would win.
    const layer = blockBody('@layer base {\n  @supports not selector(::-webkit-scrollbar)')
    expect(layer).toContain('&::-webkit-scrollbar {')
    expect(layer).toContain('.base-ui-disable-scrollbar {')
  })

  it('keeps the standard properties from the browsers that read the -webkit rules', () => {
    // The standard property is what Firefox honours; the -webkit rules below
    // are what Chromium and the WebViews lay out. Set on the same element, the
    // standard one switches the others off in Chromium, so a browser gets one.
    const rule = blockBody('@supports not selector(::-webkit-scrollbar)')
    expect(rule, 'the standard scrollbar property is missing').toContain('scrollbar-width: thin')
    expect(rule, 'the standard track is painted rather than left alone').toContain('transparent')
  })

  it('paints the thumb from a token, never a literal colour', () => {
    // The bar is chrome, and chrome in this system comes from the vocabulary:
    // a product that changes its neutral tint gets a matching bar for free.
    const thumb = blockBody('&::-webkit-scrollbar-thumb {')
    expect(thumb).toContain('var(--')
    expect(thumb, 'the thumb hardcodes a colour').not.toMatch(/#[0-9a-f]{3,8}\b/i)
  })

  it('leaves the track and the corner unpainted', () => {
    // An overlay bar is drawn over the content. A painted track is a gutter
    // with a colour, which is the classic bar with extra steps.
    expect(blockBody('&::-webkit-scrollbar-track {')).toContain('transparent')
    expect(blockBody('&::-webkit-scrollbar-corner {')).toContain('transparent')
  })

  it('removes the step arrows', () => {
    // The one part of a classic scrollbar nobody uses, and Chromium draws it
    // by default.
    expect(blockBody('&::-webkit-scrollbar-button {')).toContain('display: none')
  })

  it('insets the thumb without shrinking what can be grabbed', () => {
    // A transparent border clipped away from the background makes the visible
    // thumb narrower than the strip while the whole strip stays a hit target.
    // Without the clip the border is painted and the inset does nothing.
    const thumb = blockBody('&::-webkit-scrollbar-thumb {')
    expect(thumb).toMatch(/border:\s*\d+px solid transparent/)
    expect(thumb, 'the transparent border is painted, so it insets nothing').toMatch(
      /background-clip:\s*(content|padding)-box/,
    )
  })

  it('gives the thumb a floor so it cannot become a hairline', () => {
    // On a very long document the thumb is proportional to the viewport and
    // collapses to a few pixels — visible, but not something a pointer can
    // catch.
    expect(blockBody('&::-webkit-scrollbar-thumb {')).toContain('min-height')
  })
})
