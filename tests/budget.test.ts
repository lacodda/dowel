import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { BUDGETS } from './budgets'

/*
 * What a primitive is allowed to cost, and what it is allowed to say.
 *
 * Both are budgets, and both exist for the same reason: a component library
 * decays by accretion, one reasonable addition at a time. Nobody ever decides
 * to make the Dialog drag in three packages or to hard-code a word - it
 * happens in a hurry, once, and then it is precedent.
 *
 * The numbers here are ceilings with room in them, not targets. A component
 * that grows past one is not necessarily wrong; it is required to be a
 * decision, made by editing its entry in `budgets.ts` with a reason.
 */

const root = resolve(import.meta.dirname, '..')
const componentDir = resolve(root, 'registry/ui')

const components = readdirSync(componentDir)
  .filter((file) => file.endsWith('.tsx') && !file.endsWith('.test.tsx'))
  .map((file) => ({
    name: file.replace(/\.tsx$/, ''),
    source: readFileSync(resolve(componentDir, file), 'utf8'),
  }))

/** The source with its comments removed.
 *
 * Comments are the point of this codebase - a primitive explains why it is
 * shaped the way it is - so measuring the file would tax exactly what should
 * be encouraged. What is measured is the code. */
function codeOnly(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^[ \t]*\/\/.*$/gm, '')
    .replace(/\n{2,}/g, '\n')
    .trim()
}

describe('what a primitive weighs', () => {
  /* Today's largest is Copyable at about 2.4 kB of code: a clipboard call, a
   * timer, two icons and a live region. That is the shape of an involved
   * primitive, and 4 kB leaves room for one to grow without a second look
   * while still catching a component that has quietly become a screen. */
  const CEILING = 4096

  /* A component allowed past it has its own number in `budgets.ts`, with the
   * reason. Adding one is the deliberate act the message below asks for. */

  it.each(components.map((c) => [c.name, c.source] as const))(
    '%s is under the ceiling',
    (name, source) => {
      const size = codeOnly(source).length
      const { ceiling: own, because } = BUDGETS[name] ?? {}
      const ceiling = own ?? CEILING
      expect(
        size,
        own !== undefined
          ? `\`${name}\` is ${size} bytes, over its raised ceiling of ${ceiling}. ` +
            `It was raised because: ${because}`
          : `\`${name}\` is ${size} bytes of code, over the ${CEILING} ceiling. ` +
            'Either it is doing two things and should be two components, or the ceiling ' +
            'needs raising in `budgets.ts` with a reason.',
      ).toBeLessThanOrEqual(ceiling)
    },
  )

  it('raises a ceiling only past the common one, and says why', () => {
    // A component that has since shrunk gives its ceiling back: left behind,
    // the number is room nobody decided on.
    const own = components.filter(({ name }) => BUDGETS[name]?.ceiling !== undefined)
    expect(own.filter(({ source }) => codeOnly(source).length <= CEILING).map(({ name }) => name)).toEqual([])
    expect(own.filter(({ name }) => (BUDGETS[name]!.because ?? '').length < 40).map(({ name }) => name)).toEqual([])
  })
})

describe('what a primitive drags in', () => {
  /*
   * The real weight of a component is not its own bytes - the largest here is
   * smaller than this comment's file - but what it makes a product install.
   *
   * So the dependency list is declared rather than observed. A component that
   * starts importing something new fails here, and adding it to its budget is
   * the decision. `dowel-ui` is not listed: every component imports `cn` from
   * it, and a product installing any of them already has the theme.
   */

  /** What the file imports: bare module specifiers minus React and the
   * package, plus any sibling component in this directory.
   *
   * A sibling counts as a dependency even though it costs no install. One
   * primitive importing another is what turns a set of components into a
   * graph, and a product copying a single file out of the registry has to be
   * told which other file comes with it. Reusing a neighbour's `cva` is
   * usually right - the alternative is two class lists that drift - but it is
   * a decision, so it is declared here like any other. */
  function importsOf(source: string): string[] {
    const found = new Set<string>()
    for (const match of source.matchAll(/from\s+'([^']+)'/g)) {
      const specifier = match[1]!
      if (specifier.startsWith('.')) {
        // `./menu` is the component named `menu`. Anything reaching further
        // out than a sibling is not a component and is not counted.
        const sibling = specifier.match(/^\.\/([\w-]+)$/)?.[1]
        if (sibling) found.add(sibling)
        continue
      }
      if (specifier === 'react' || specifier === 'react-dom') continue
      // The package, at its root or a subpath: `dowel-ui/marks` is the same
      // install as `dowel-ui`, not another cost.
      if (specifier === 'dowel-ui' || specifier.startsWith('dowel-ui/')) continue
      // `@scope/name/deep/path` counts as `@scope/name`.
      const parts = specifier.split('/')
      found.add(specifier.startsWith('@') ? parts.slice(0, 2).join('/') : parts[0]!)
    }
    return [...found].sort()
  }

  it('has a declared budget for every component', () => {
    // A new component must be added here deliberately, or its dependencies
    // would go unchecked from the day it lands.
    expect(components.map((c) => c.name).sort()).toEqual(Object.keys(BUDGETS).sort())
  })

  it.each(components.map((c) => [c.name, c.source] as const))(
    '%s imports only what it is allowed to',
    (name, source) => {
      const allowed = BUDGETS[name]?.imports ?? []
      const actual = importsOf(source)
      expect(
        actual,
        `\`${name}\` imports ${JSON.stringify(actual)}, and its budget is ${JSON.stringify(allowed)}. ` +
          'A new dependency is a cost every product pays - add it to its budget if it is worth paying.',
      ).toEqual([...allowed].sort())
    },
  )
})

describe('a primitive has no words of its own', () => {
  /*
   * A string written into a component is a string the product cannot
   * translate. It ships in English to every reader who does not read English,
   * and no amount of i18n in the product reaches it.
   *
   * So visible text arrives through props, always - and a prop that names
   * something for a screen reader has no default, because a default is the
   * same English string wearing a different hat.
   *
   * The check reads the JSX. Class lists, `aria-*` attribute names, key names
   * and the like are not user-facing text; what is caught is a literal that
   * would be rendered or announced.
   */

  /** Props whose value is a word in the ARIA vocabulary rather than a word in
   * a language. `role="status"` is not English any more than `type="button"`
   * is - nothing reads it aloud, no product translates it, and it is the
   * component's job to pick a sane one. What is still caught for these props
   * is nothing, so the list stays short and each entry has to earn its place. */
  const NOT_A_WORD = new Set([
    'role',
    /* `numeric` is `Intl.RelativeTimeFormat`'s own vocabulary: `'auto'` asks
     * for "yesterday" where the language has a word for it, `'always'` for "1
     * day ago". Nothing announces the value, no product translates it, and the
     * phrase it produces is in the reader's language either way - the whole
     * point of formatting through `Intl`. Leaving the prop required would make
     * every caller pick a spelling of a decision the component should have an
     * opinion about. */
    'numeric',
  ])

  /*
   * What the gate is actually about is text a reader sees, and two kinds of
   * string default are reliably not that.
   *
   * A CSS value - `var(--spacing-rail)`, `1px`, `100%` - is a length. It is
   * never read out, never translated, and making the prop required to avoid
   * it would mean every product of the line picks its own title bar height,
   * which is precisely the drift the token exists to end.
   *
   * A keyword the component itself declares - `'horizontal'` against
   * `orientation?: 'horizontal' | 'vertical'` - is an enum member, checked by
   * the compiler and never rendered. Recognised from the declaration rather
   * than from a list of allowed words: a list would have to grow for every
   * component, and each line of it would be a claim nobody re-checks. If the
   * union is there, the value is one of its members and the compiler agrees.
   */
  const CSS_VALUE = /^(var\(|calc\(|-?\d)|^(auto|none|inherit|currentColor)$/

  /** Whether the component declares this prop as a union of string literals
   * that includes this value - which makes the value an enum member rather
   * than a word. */
  function isDeclaredKeyword(source: string, prop: string, value: string): boolean {
    // `prop?:` and not `prop:` - an optional property in an interface is the
    // one that can have a default. Matching the looser form found `cva`'s
    // variant block, which is a different `orientation:` entirely, and the
    // first match of several is almost always the wrong one.
    const declared = source.match(new RegExp(String.raw`\b${prop}\?:\s*([^\n;]+)`))?.[1]
    return declared !== undefined && declared.includes(`'${value}'`)
  }

  /** String defaults in a destructured props list: `label = 'Copy'`. */
  function stringDefaults(source: string): string[] {
    const body = source.match(/export function \w+\(\{([\s\S]*?)\}:/)?.[1] ?? ''
    return [...body.matchAll(/(\w+)\s*=\s*'([^']*)'/g)]
      .filter(([, prop, value]) => /[A-Za-z]{2}/.test(value!) && !NOT_A_WORD.has(prop!))
      .filter(([, , value]) => !CSS_VALUE.test(value!))
      .filter(([, prop, value]) => !isDeclaredKeyword(source, prop!, value!))
      .map(([, prop, value]) => `${prop} = '${value}'`)
  }

  it.each(components.map((c) => [c.name, c.source] as const))(
    '%s puts no English in a prop default',
    (name, source) => {
      const found = stringDefaults(source)
      expect(
        found,
        `\`${name}\` defaults ${found.join(', ')}. A default word is the product's to give: ` +
          'make the prop required instead, so a product that forgets it fails to compile ' +
          'rather than shipping English.',
      ).toEqual([])
    },
  )

  /** Literals that are a data format's own keyword rather than a word in a
   * language. `null` drawn in a JSON viewer is what the document says, in the
   * spelling the JSON specification gives it: translating it would misquote
   * the data. The same argument as `role` above, and the list stays this short
   * for the same reason - "it is a technical term" is what every untranslated
   * string claims about itself. */
  const NOT_A_LANGUAGE = new Set(['null', 'true', 'false'])

  /** Text sitting directly in JSX: `<span>Copy</span>`. */
  function literalJsxText(source: string): string[] {
    // Two or more letters between tags, ignoring `{expressions}`.
    return [...source.matchAll(/>\s*([A-Za-z][A-Za-z ,.'!?-]{1,})\s*</g)]
      .map((match) => match[1]!.trim())
      .filter((text) => text.length > 1 && !NOT_A_LANGUAGE.has(text))
  }

  it.each(components.map((c) => [c.name, c.source] as const))(
    '%s renders no literal text',
    (name, source) => {
      const found = literalJsxText(source)
      expect(
        found,
        `\`${name}\` renders the literal text ${JSON.stringify(found)}. ` +
          'Text belongs to the product: take it as a prop.',
      ).toEqual([])
    },
  )
})
