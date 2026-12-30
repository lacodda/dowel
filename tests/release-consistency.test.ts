import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { describe, expect, inject, it } from 'vitest'
import {
  lineProducts,
  elevationTokens,
  layerTokens,
  motionTokens,
  radiusTokens,
  typeTokens,
} from '../packages/dowel/src/index'

/*
 * The storefront gate.
 *
 * dowel is described in several places at once - the package manifest, the
 * README that npm shows, the docs site, the registry - and a release is only
 * coherent if they agree. Checking that by eye at tag time is exactly the
 * ritual that gets skipped when a release is in a hurry, so it runs as an
 * ordinary test instead.
 */

const root = resolve(import.meta.dirname, '..')
const read = (path: string) => readFileSync(resolve(root, path), 'utf8')
const json = (path: string) => JSON.parse(read(path))

const pkg = json('packages/dowel/package.json')
const rootReadme = read('README.md')

describe('one description', () => {
  it('is the same in the package and on the docs site', () => {
    const config = read('docs/astro.config.mjs')
    expect(config).toContain(pkg.description)
  })

  it('is the same in the package and in the README', () => {
    // The README leads with it, so the npm page and the repository open with
    // the same sentence.
    expect(rootReadme).toContain(pkg.description)
  })
})

describe('one README', () => {
  it('has no second copy committed in the package', () => {
    // `prepack` copies the root README in at publish time, so a copy in the
    // working tree is expected right after a publish and means nothing. What
    // must never exist is a *tracked* one: that is the copy that goes stale
    // while the root file moves on.
    const tracked = execFileSync('git', ['ls-files', 'packages/*/README.md'], {
      cwd: root,
      encoding: 'utf8',
    }).trim()
    expect(tracked, 'a README is committed inside a package; there is one README, at the root').toBe('')
  })

  it('links absolutely, because npm renders it off-site', () => {
    // A relative link works in the repository and 404s on npm.
    const links = [...rootReadme.matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1]!)
    for (const link of links) {
      const isAbsolute = /^(https?:|#)/.test(link)
      expect(isAbsolute, `\`${link}\` is relative; npm renders the README off-site`).toBe(true)
    }
  })
})

describe('version', () => {
  it('is not the scaffold placeholder', () => {
    expect(pkg.version).not.toBe('0.0.0')
  })

  it('is a plain semantic version', () => {
    expect(pkg.version).toMatch(/^\d+\.\d+\.\d+$/)
  })
})

describe('what the package ships', () => {
  it('exports the theme at the path the docs tell people to import', () => {
    expect(pkg.exports['./theme.css']).toBeDefined()
    expect(read('docs/src/content/docs/reference/tokens.mdx')).toContain("import 'dowel-ui/theme.css'")
  })

  it('ships the files those exports point at', () => {
    // `files` decides what npm actually uploads: an export that points outside
    // it resolves to nothing once installed.
    const shipped: string[] = pkg.files
    const targets = Object.values(pkg.exports as Record<string, unknown>).flatMap((entry) =>
      typeof entry === 'string' ? [entry] : Object.values(entry as Record<string, string>),
    )
    for (const target of targets) {
      const top = target.replace(/^\.\//, '').split('/')[0]!
      expect(shipped, `\`${target}\` is exported but \`${top}\` is not in \`files\``).toContain(top)
    }
  })

  it('ships an entry point Node can actually import', () => {
    // Node, in its own process, on purpose. Importing from inside vitest
    // proves nothing: Vite resolves the specifier, and an extensionless
    // relative import - which typechecks under `moduleResolution: bundler`
    // and which `tsc` emits unchanged - works there and fails in the one
    // place it matters, someone else's `import`. v0.3.0 shipped exactly that.
    const entry = resolve(root, 'packages/dowel/dist/index.js')
    if (!existsSync(entry)) return

    const probe = [
      `const m = await import(${JSON.stringify(pathToFileURL(entry).href)});`,
      'if (!m.lineProducts?.length) throw new Error("lineProducts is empty");',
      'if (typeof m.useTheme !== "function") throw new Error("useTheme is missing");',
      'if (typeof m.token !== "function") throw new Error("token is missing");',
    ].join('\n')

    expect(() => execFileSync('node', ['--input-type=module', '-e', probe], { stdio: 'pipe' })).not.toThrow()
  })

  it('ships no test code', () => {
    // `tsc` compiles whatever it is not told to exclude, and a new test file
    // in an extension the exclude list missed lands in `dist` and then on npm.
    const dist = resolve(root, 'packages/dowel/dist')
    if (!existsSync(dist)) return

    const stray = readdirSync(dist).filter((file) => /\.test\./.test(file))
    expect(stray, 'test files are being built into the package').toEqual([])
  })

  it('asks a product for nothing a page does not run', () => {
    // The whole list, so a new one is a decision taken here. `eslint` sat in
    // the peers, optional: pnpm resolves that from the product's dev
    // dependencies and `pnpm audit --prod` then walks it as production. On
    // 01.11 an advisory in its minimatch turned the audit of the line red.
    expect(Object.keys(pkg.dependencies ?? {}).sort()).toEqual(['clsx', 'tailwind-merge'])
    expect(Object.keys(pkg.peerDependencies ?? {}).sort()).toEqual(['react', 'react-dom'])
    expect(pkg.peerDependenciesMeta).toBeUndefined()
    expect(pkg.optionalDependencies).toBeUndefined()
  })

  it('never reaches for the linter or the bundler from what it ships', () => {
    // With no dependency to resolve it through, a run-time import would fail
    // in a product, and a type import would turn `dowel-ui/eslint` or
    // `dowel-ui/vite` into an unresolved module wherever the package manager
    // does not hoist it.
    const dist = resolve(root, 'packages/dowel/dist')
    expect(existsSync(dist), 'the package has not been built').toBe(true)

    const shipped = readdirSync(dist, { recursive: true, encoding: 'utf8' }).filter((file) => /\.(?:js|d\.ts)$/.test(file))
    expect(shipped.length).toBeGreaterThan(0)
    const reaching = shipped.filter((file) =>
      /(?:from\s+|import\(\s*|require\(\s*)['"](?:eslint|vite)(?:\/[^'"]*)?['"]/.test(readFileSync(resolve(dist, file), 'utf8')),
    )
    expect(reaching).toEqual([])
  })

  it('ships an accent for every product of the line', () => {
    // A product in the registry with no accent file is a product whose
    // documented one-line import does not resolve.
    const dir = resolve(root, 'packages/dowel/dist/accents')
    if (!existsSync(dir)) return

    const shipped = new Set(readdirSync(dir))
    for (const { name } of lineProducts) {
      expect(shipped, `\`${name}\` has no accent file`).toContain(`${name}.css`)
    }
  })

  it('ships the catalogue, at the version the package is', () => {
    // Not to install from - `shadcn add` wants a URL. It answers "what is in
    // this registry" for a reader that has the package and not the network: a
    // namespace in `components.json`, a script checking whether a component
    // exists, an agent handed the dependency instead of the docs site.
    //
    // A stale copy would be worse than none: it would name components the
    // installed version does not have. So it is compared against the registry
    // this build produced, not merely required to exist.
    const shipped = resolve(root, 'packages/dowel/dist/registry.json')
    if (!existsSync(shipped)) return

    const text = (value: string) => value.replace(/\r\n/g, '\n')
    expect(
      text(readFileSync(shipped, 'utf8')),
      'the catalogue in the package is not the one being served',
    ).toBe(text(read('docs/public/r/registry.json')))
  })

  it('ships a theme and a token file that agree with the source', () => {
    // `dist` is what npm uploads, and it is built rather than committed - so
    // it can be older than the theme it was generated from. A release that
    // shipped last week's tokens would look right in every other check.
    const dist = resolve(root, 'packages/dowel/dist')
    if (!existsSync(dist)) {
      // Nothing built yet: `pnpm build` runs before publishing, and the tests
      // that follow the build are where this bites.
      return
    }

    // Line endings are not content: a Windows checkout can hand back CRLF for
    // a file written with LF, and a byte comparison then fails on one
    // operating system while passing on the other.
    const text = (value: string) => value.replace(/\r\n/g, '\n')

    expect(
      text(readFileSync(resolve(dist, 'theme.css'), 'utf8')),
      'the built theme is not the source theme',
    ).toBe(text(read('packages/dowel/src/theme.css')))

    // Every form the token generator writes, against what it writes for this
    // run - aside, by the global setup, rather than over `dist`, which another
    // worker may be reading. The palettes and the Rust carry the package
    // version, so a build from before the bump is caught as well as a build
    // from before a theme change.
    const fresh = inject('tokensDir')
    expect(text(readFileSync(resolve(dist, 'tokens.json'), 'utf8')), 'the built tokens are stale').toBe(
      text(readFileSync(resolve(fresh, 'tokens.json'), 'utf8')),
    )
    for (const form of ['accents', 'palettes', 'rust']) {
      const built = resolve(dist, form)
      expect(existsSync(built), `the build wrote no ${form}/`).toBe(true)
      expect(readdirSync(built).sort(), `the built ${form} name other products`).toEqual(
        readdirSync(resolve(fresh, form)).sort(),
      )
      for (const file of readdirSync(resolve(fresh, form))) {
        expect(text(readFileSync(resolve(built, file), 'utf8')), `the built ${form}/${file} is stale`).toBe(
          text(readFileSync(resolve(fresh, form, file), 'utf8')),
        )
      }
    }
  }, 60_000)
})

describe('the docs never promise a version npm cannot serve', () => {
  // Every registry item pins `dowel-ui@^<the manifest's version>`. Deployed on
  // the push that raised it, the site's own install command failed until the
  // tag's publish caught up (ETARGET, v0.29.1).
  it('deploys only once npm has the manifest version', () => {
    const docs = read('.github/workflows/docs.yml')
    expect(docs).toMatch(/npm view "dowel-ui@\$version"/)
    expect(docs).toMatch(/needs: npm\s+if: \$\{\{ needs\.npm\.outputs\.ready == 'true' \}\}/)
  })

  it('is sent out by the publish, after npm has the version', () => {
    const publish = read('.github/workflows/publish.yml')
    const docsJob = publish.slice(publish.indexOf('\n  docs:'))
    expect(docsJob).toMatch(/needs: npm/)
    expect(docsJob).toMatch(/gh workflow run docs\.yml/)
    expect(docsJob).toMatch(/actions: write/)
    expect(read('.github/workflows/docs.yml')).toMatch(/workflow_dispatch:/)
  })
})

describe('the docs do not claim an old version', () => {
  it('states the current one where it states one at all', () => {
    /* The site's front page carried "v0.4.0" through eight releases, naming
     * one primitive when there were twenty-six. Nobody reads their own front
     * page, and no check looked at it: the release ritual verifies the
     * manifests, the registry and the CHANGELOG, none of which is prose.
     *
     * So any page that names a `vX.Y.Z` at all has to name this one. A page
     * that mentions no version is fine - the rule is against a *stale* claim,
     * not a missing one.
     *
     * The README joined this list after the same thing happened to it: while
     * the gate watched two pages under `docs/`, the README's own status line
     * sat at v0.11.1 for four releases, still saying the first product of the
     * line was the only one on the system. A gate that names its files by
     * hand only ever covers the files someone remembered - which is why the
     * one place a reader is most likely to look was the one place unwatched. */
    const pages = [
      'README.md',
      'docs/src/content/docs/index.mdx',
      'docs/src/content/docs/getting-started.md',
    ]
    for (const path of pages) {
      const versions = [...read(path).matchAll(/\bv(\d+\.\d+\.\d+)\b/g)].map((m) => m[1]!)
      for (const version of versions) {
        expect(version, `\`${path}\` still claims v${version}; the package is ${pkg.version}`).toBe(
          pkg.version,
        )
      }
    }
  })

  it('is not typed by hand on the stand', () => {
    /* The stand shows the version it was built from, which makes it one more
     * place a stale number can sit - and the failure above is exactly what
     * happens when a version is written down twice.
     *
     * So it is not written down: Vite substitutes `__DOWEL_VERSION__` out of
     * the package manifest at build time. This checks the wiring rather than
     * the number, because the number is not there to check - a refactor that
     * replaced it with a literal would pass every other test in this file
     * while reintroducing the drift they exist to prevent. */
    const app = read('stand/src/App.tsx')
    expect(app, 'the stand should show the injected version').toContain('__DOWEL_VERSION__')

    const literal = new RegExp(`v${pkg.version.replace(/\./g, '\\.')}`)
    expect(
      literal.test(app),
      'the stand hardcodes the version; it should render `__DOWEL_VERSION__` instead',
    ).toBe(false)

    // And the substitution has to be configured, or the identifier is simply
    // undefined at runtime - which is how it first failed under the test
    // runner, where no Vite build had defined it.
    expect(read('stand/vite.config.ts')).toContain('__DOWEL_VERSION__')
    expect(read('vitest.config.ts')).toContain('__DOWEL_VERSION__')
  })
})

describe('the docs do not miscount the primitives', () => {
  it('states the number there are, wherever it states one', () => {
    /* Second verse of the stale-version defect, and it slipped past that gate
     * because a count is not a `vX.Y.Z`. The README, the site's front page and
     * the vocabulary page all say how many primitives there are, and all three
     * still said twenty-six when there were thirty.
     *
     * Only a number written as a word is checked, and only next to the word
     * it counts. "twenty-six hits" on the anti-patterns page is a fact about a
     * lint run on kilna, not a count of components, and must not be dragged
     * along by this. */
    const WORDS: Record<number, string> = {
      20: 'twenty', 21: 'twenty-one', 22: 'twenty-two', 23: 'twenty-three',
      24: 'twenty-four', 25: 'twenty-five', 26: 'twenty-six', 27: 'twenty-seven',
      28: 'twenty-eight', 29: 'twenty-nine', 30: 'thirty', 31: 'thirty-one',
      32: 'thirty-two', 33: 'thirty-three', 34: 'thirty-four', 35: 'thirty-five',
      36: 'thirty-six', 37: 'thirty-seven', 38: 'thirty-eight', 39: 'thirty-nine',
      40: 'forty', 41: 'forty-one', 42: 'forty-two', 43: 'forty-three',
      44: 'forty-four', 45: 'forty-five', 46: 'forty-six', 47: 'forty-seven',
      48: 'forty-eight', 49: 'forty-nine', 50: 'fifty', 51: 'fifty-one',
      52: 'fifty-two', 53: 'fifty-three', 54: 'fifty-four', 55: 'fifty-five',
      56: 'fifty-six', 57: 'fifty-seven', 58: 'fifty-eight', 59: 'fifty-nine',
      60: 'sixty', 61: 'sixty-one', 62: 'sixty-two', 63: 'sixty-three',
      64: 'sixty-four', 65: 'sixty-five', 66: 'sixty-six', 67: 'sixty-seven',
      68: 'sixty-eight', 69: 'sixty-nine', 70: 'seventy', 71: 'seventy-one',
      72: 'seventy-two', 73: 'seventy-three', 74: 'seventy-four',
      75: 'seventy-five', 76: 'seventy-six', 77: 'seventy-seven',
      78: 'seventy-eight', 79: 'seventy-nine', 80: 'eighty', 81: 'eighty-one',
      82: 'eighty-two', 83: 'eighty-three', 84: 'eighty-four',
      85: 'eighty-five', 86: 'eighty-six', 87: 'eighty-seven',
      88: 'eighty-eight', 89: 'eighty-nine', 90: 'ninety',
      91: 'ninety-one', 92: 'ninety-two', 93: 'ninety-three',
      94: 'ninety-four', 95: 'ninety-five', 96: 'ninety-six',
      97: 'ninety-seven', 98: 'ninety-eight', 99: 'ninety-nine',
      100: 'a hundred',
    }
    // Past a hundred the words are "a hundred and" plus the words above, and
    // the table grows by itself rather than by hand every release.
    const UNDER_TWENTY = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
      'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen']
    for (let n = 101; n < 200; n++) {
      const rest = n - 100
      WORDS[n] = `a hundred and ${rest < 20 ? UNDER_TWENTY[rest - 1] : WORDS[rest]}`
    }

    const count = readdirSync(resolve(root, 'registry/ui')).filter(
      (file) => file.endsWith('.tsx') && !file.endsWith('.test.tsx'),
    ).length

    const expectedWord = WORDS[count]
    expect(expectedWord, `no word for ${count} primitives - extend the table`).toBeDefined()

    /* A number-word immediately before "components", "primitives", or "of
     * them" is a count of these. Anything else is somebody counting something
     * else. "A hundred and five" is several words, and a pattern taking one
     * word would read it as "five", find no such count in the table and pass
     * it by - so the hundreds are matched whole. */
    const pattern = /\b((?:a hundred and )?[a-z]+(?:-[a-z]+)?)\s+(?:components|primitives|of them)\b/gi

    const pages = [
      'README.md',
      'docs/src/content/docs/index.mdx',
      'docs/src/content/docs/concepts/vocabulary.mdx',
    ]
    const known = new Set(Object.values(WORDS))

    for (const path of pages) {
      for (const match of read(path).matchAll(pattern)) {
        const word = match[1]!.toLowerCase()
        if (!known.has(word)) continue
        expect(
          word,
          `\`${path}\` says "${match[0]}" and there are ${count}`,
        ).toBe(expectedWord)
      }
    }
  })
})

describe('the docs do not miscount the products of the line', () => {
  it('states the number of accents there are, wherever it states one', () => {
    /* Third verse of the same defect, and it went unnoticed for four days:
     * five products were founded and given accents in v0.20.2, and six pages
     * went on saying "fourteen" while the registry served nineteen.
     *
     * The count that matters is the one the registry publishes, so it is read
     * from `line.ts` rather than from a number kept in step by hand.
     *
     * The ADR is deliberately not checked. `docs/adr/0003` says fourteen
     * because there were fourteen when it was decided; a record of a decision
     * is not a claim about today, and rewriting it would be the opposite of
     * what an ADR is for. */
    const WORDS: Record<number, string> = {
      12: 'twelve', 13: 'thirteen', 14: 'fourteen', 15: 'fifteen',
      16: 'sixteen', 17: 'seventeen', 18: 'eighteen', 19: 'nineteen',
      20: 'twenty', 21: 'twenty-one', 22: 'twenty-two', 23: 'twenty-three',
      24: 'twenty-four', 25: 'twenty-five',
    }

    const count = [...read('packages/dowel/src/line.ts').matchAll(/\{ name: '/g)].length
    const expectedWord = WORDS[count]
    expect(expectedWord, `no word for ${count} products - extend the table`).toBeDefined()

    /* A number-word immediately before "products", "accents" or "of them" is a
     * count of these. Past tense is left alone: the anti-patterns page says
     * what was true before the derivation was fixed. */
    const pattern = /\b([a-z]+(?:-[a-z]+)?)\s+(?:products|accents|product accents)\b/gi
    const known = new Set(Object.values(WORDS))

    const pages = [
      'README.md',
      'docs/src/content/docs/index.mdx',
      'docs/src/content/docs/concepts/vocabulary.mdx',
      'docs/src/content/docs/guides/gates.mdx',
      'docs/src/content/docs/guides/registry.mdx',
      'docs/src/content/docs/components/color-field.mdx',
    ]

    for (const path of pages) {
      const text = read(path)
      for (const match of text.matchAll(pattern)) {
        const word = match[1]!.toLowerCase()
        if (!known.has(word)) continue
        // "twelve of the line's fourteen products" is a fact about a measurement,
        // not a count - the number being checked is the one right before the noun.
        if (/\bof the\b[^.]*$/.test(text.slice(Math.max(0, match.index - 40), match.index))) continue
        expect(
          word,
          `\`${path}\` says "${match[0]}" and there are ${count}`,
        ).toBe(expectedWord)
      }
    }
  })
})

describe('the docs show what the theme has', () => {
  it('documents every colour token the theme declares', () => {
    const theme = read('packages/dowel/src/theme.css')
    const page = read('docs/src/content/docs/reference/tokens.mdx')

    // Names mapped into Tailwind are the colour vocabulary; each one should be
    // findable on the token page.
    const mapped = [...theme.matchAll(/--color-([\w-]+): var\(--[\w-]+\);/g)].map((m) => m[1]!)
    for (const name of mapped) {
      expect(page, `\`${name}\` is in the theme but not on the token page`).toContain(`'${name}'`)
    }
  })

  it('documents every scale step the theme declares', () => {
    // A step added to the theme and not to the page is a value nobody knows
    // exists, which is the same as not having it.
    const page = read('docs/src/content/docs/reference/scales.mdx')
    const steps = [
      ...radiusTokens.filter((name) => name !== 'radius-inner'),
      ...typeTokens.filter((name) => !name.startsWith('font-sans') && !name.startsWith('font-mono')),
      ...motionTokens,
      ...layerTokens,
      ...elevationTokens,
    ]
    for (const name of steps) {
      expect(page, `\`${name}\` is in the theme but not on the scales page`).toContain(`'${name}'`)
    }
  })
})
