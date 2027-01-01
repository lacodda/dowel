import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import ts from 'typescript'
import { beforeAll, describe, expect, it } from 'vitest'
import { lineProducts } from '../packages/dowel/src/line'
import { SECTION_IDS } from '../stand/src/section-ids'

/*
 * The registry, as a consumer's CLI reads it.
 *
 * A registry is a promise made to a command run in someone else's project, and
 * the ways it breaks are quiet: an item that names a dependency which does not
 * resolve, a theme decomposed into key-value pairs and reassembled wrong, a
 * file whose target lands outside the project. None of that shows up in a
 * build log - `shadcn add` simply fails in a stranger's terminal.
 *
 * These are the checks that can run without a network. The live install is a
 * separate instrument and was run by hand: `shadcn add` against the served
 * registry, into a clean project, both items, and the theme compared byte for
 * byte with the source.
 */

const root = resolve(import.meta.dirname, '..')
const registryDir = resolve(root, 'docs/public/r')

interface RegistryFile {
  path: string
  target?: string
  type: string
  content?: string
}

interface RegistryItem {
  $schema?: string
  name: string
  type: string
  title?: string
  description?: string
  extends?: string
  dependencies?: string[]
  registryDependencies?: string[]
  files?: RegistryFile[]
  docs?: string
}

let items: RegistryItem[]
let catalogue: { name: string; homepage: string; items: RegistryItem[] }

/** Every file the registry serves, snapshot directories included, as paths
 * relative to `docs/public/r`. Flat `readdirSync` stopped being enough when
 * the pinned snapshot arrived: it hands back the directory name and reading
 * it throws, which is a failure that says nothing about the registry. */
function served(dir = registryDir, prefix = ''): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? served(resolve(dir, entry.name), `${prefix}${entry.name}/`)
      : [`${prefix}${entry.name}`],
  )
}

/** The registry as committed, before anything regenerates it. It is checked
 * in rather than built in CI - the docs workflow runs only `astro build` - so
 * what is committed is what gets deployed. */
const committed = new Map(served().map((file) => [file, readFileSync(resolve(registryDir, file), 'utf8')]))

/** The snapshot directory of the version being released: `r/v0.12`. */
const pinned = (() => {
  const [major, minor] = JSON.parse(readFileSync(resolve(root, 'packages/dowel/package.json'), 'utf8'))
    .version.split('.')
  return `v${major}.${minor}`
})()

let pinnedItems: RegistryItem[]

/** When the generator was started, less a margin for the clock: a file last
 * written before it was not written by it. */
let generatedFrom = 0

beforeAll(() => {
  generatedFrom = Date.now() - 2000
  execFileSync('node', ['tools/build-registry.mjs'], { cwd: root })
  const read = (file: string) => JSON.parse(readFileSync(resolve(registryDir, file), 'utf8'))
  catalogue = read('registry.json')
  /* `registry.json` is the catalogue, `schema.json` describes the items and
   * `history.json` says what each release changed in them - all served from
   * the same directory, and none is something a consumer installs. */
  const notAnItem = new Set(['registry.json', 'schema.json', 'history.json'])
  const isItem = (file: string) => !file.includes('/') && !notAnItem.has(file)
  items = served().filter(isItem).map(read)
  pinnedItems = served()
    .filter((file) => file.startsWith(`${pinned}/`) && !notAnItem.has(file.slice(pinned.length + 1)))
    .map(read)
})

/** Line endings are not content. A checkout on Windows can hand back CRLF for
 * a file the generator wrote with LF, and comparing those byte for byte fails
 * on one operating system and passes on the other - which says nothing about
 * whether the registry is current. */
const sameText = (text: string) => text.replace(/\r\n/g, '\n')

describe('what is deployed', () => {
  it('is what the generator produces now', () => {
    // The registry is served from `docs/public`, which the docs workflow
    // publishes as-is: it never runs this generator. So a theme edited without
    // rebuilding the registry would ship a stale theme to every consumer,
    // while every other check passed.
    const files = served()
    // Only what the generator wrote in this run is read again. A released
    // snapshot is left untouched by it, so a file it did not write is, by
    // construction, the file that was committed - and the snapshots are most
    // of the directory, growing by a hundred and fifty files a release.
    const current = new Map(
      files
        .filter((file) => statSync(resolve(registryDir, file)).mtimeMs >= generatedFrom)
        .map((file) => [file, readFileSync(resolve(registryDir, file), 'utf8')]),
    )

    expect(current.size, 'the generator wrote nothing - is the clock right?').toBeGreaterThan(0)
    expect([...files].sort(), 'the registry gained or lost an item').toEqual(
      [...committed.keys()].sort(),
    )
    /* One assertion over the whole directory, not one per file. Every
     * release adds a snapshot of the registry beside it - two and a half
     * thousand files by v0.37 - and a check per file crossed the test's five
     * seconds on a busy machine. Equal strings are compared before the line
     * endings are normalised, so the common case costs one comparison. */
    const stale = [...current]
      .filter(([file, content]) => {
        const was = committed.get(file) ?? ''
        return was !== content && sameText(was) !== sameText(content)
      })
      .map(([file]) => file)
    expect(stale, 'stale; run `pnpm build`').toEqual([])
  })
})

describe('the catalogue', () => {
  it('lists every item that is served', () => {
    expect(catalogue.items.map((item) => item.name).sort()).toEqual(items.map((item) => item.name).sort())
  })

  it('points at the site that serves it', () => {
    expect(catalogue.homepage).toBe('https://lacodda.github.io/dowel')
  })
})

describe('every item', () => {
  it('has the two fields the schema requires', () => {
    for (const item of items) {
      expect(item.name, 'an item has no name').toBeTruthy()
      expect(item.type, `\`${item.name}\` has no type`).toMatch(/^registry:/)
    }
  })

  it('says what it is, for the CLI to print', () => {
    for (const item of items) {
      expect(item.title, `\`${item.name}\` has no title`).toBeTruthy()
      expect(item.description, `\`${item.name}\` has no description`).toBeTruthy()
    }
  })

  it('arrives with every comment it was written with', () => {
    /*
     * `shadcn add` runs a component through ts-morph and writes back
     * `sourceFile.getText()` - which starts at the file's first token, so a
     * comment above it is dropped. Seven modules opened with their description
     * and arrived without it, found in v0.34 when a fresh install of BigCalendar
     * failed the copy check of a project lyrn had just made: calendar-math, as
     * installed, differed from the registry's own calendar-math.
     *
     * The CLI's rule is copied here exactly, with the compiler the CLI uses:
     * whatever stands before the first token of a file the registry serves.
     */
    const dropped: string[] = []
    for (const item of items.filter((entry) => entry.type === 'registry:ui')) {
      for (const file of item.files ?? []) {
        const content = file.content ?? ''
        const source = ts.createSourceFile(file.path, content, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
        const lost = content.slice(0, source.getStart()).trim()
        if (lost !== '') dropped.push(`${file.path}: ${lost.split('\n')[0]}`)
      }
    }
    expect(dropped, `shadcn add would drop the opening comment of:\n  ${dropped.join('\n  ')}`).toEqual([])
  })

  /*
   * The title is what `shadcn add` prints and what a catalogue listing this
   * registry shows, so it is the shopfront. It was written by capitalising
   * the file name, which gave "Bar-chart", "Window-frame", "Status-dot" and
   * "Skeleton-of" from the first multi-word primitive onwards - found by
   * reading the published registry, not by any gate.
   *
   * Checking for a hyphen would catch that one bug and nothing else, so the
   * gate asks the stronger question: does the file export a component by
   * exactly this name? Where it does, the title is provably the identifier a
   * consumer types in their JSX and cannot drift from it. Where it does not,
   * the file is a module of parts rather than one component, and the set of
   * those is listed below so that it stays a decision.
   */
  const PART_MODULES = new Set([
    // Pure functions, imported by the component that draws with them.
    'calendar-math',
    'line-scale',
    'table-sort',
    'tree-rows',
    'json-rows',
    'activity-weeks',
    'diff-lines',
    'track-segments',
    // Several exports used together, with no single root: the four halves of
    // a window's own frame, the provider and the thing it provides.
    'window-frame',
    'shortcut',
    // A store and the hooks into it: no single root to be named after.
    'commands',
    'reorderable-list',
    'tier',
    'layer',
    // A hook and the pure step under it - the rules a field is typed by.
    'field-draft',
    // A schema read as fields, and a value held to them: what SchemaFields
    // draws with, and what a product asks before it saves.
    'schema-shape',
    'schema-check',
    // Not a component but the source one listens to: `windowDrop`, the
    // window's drops that FileDrop subscribes to on the desktop.
    'window-drop',
    // The hook under FileDrop's desktop half, for what takes files and is not
    // a zone.
    'desktop-drop',
  ])

  it('names a component the way a consumer types it', () => {
    const missing: string[] = []
    for (const item of items) {
      if (item.type !== 'registry:ui') continue
      const source = readFileSync(resolve(root, 'registry/ui', `${item.name}.tsx`), 'utf8')
      // Anchored on the export keyword, so a mention in a comment or in a
      // type cannot stand in for a declaration.
      const declared = new RegExp(String.raw`^export (?:function|const|class) ${item.title}\b`, 'm')
      if (declared.test(source)) continue
      if (PART_MODULES.has(item.name)) continue
      missing.push(`${item.name} is titled \`${item.title}\`, which it does not export`)
    }
    expect(missing, missing.join('; ')).toEqual([])
  })

  it('lists no part module that has since grown a root export', () => {
    // The other direction: a listed exception that stopped being one is a
    // line of permission nobody needs, and the list is only useful while
    // every name on it is still earning its place.
    const stale = [...PART_MODULES].filter((name) => {
      const source = readFileSync(resolve(root, 'registry/ui', `${name}.tsx`), 'utf8')
      const title = name
        .split('-')
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join('')
      return new RegExp(String.raw`^export (?:function|const|class) ${title}\b`, 'm').test(source)
    })
    expect(stale, `${stale.join(', ')} exports its own name now - drop it from PART_MODULES`).toEqual([])
  })

  it('writes only inside the consumer project', () => {
    // Two safe forms. `~/` is the project root, for files that have no
    // conventional home - the theme, the accents. `@ui/` and its siblings are
    // shadcn's aliases, resolved from the consumer's own `components.json`,
    // which is where a component belongs: whatever directory that project
    // already keeps its components in.
    const safe = /^(~|@components|@ui|@lib|@hooks)\//
    for (const item of items) {
      for (const file of item.files ?? []) {
        expect(file.target, `\`${item.name}\` has a file with no target`).toBeDefined()
        expect(safe.test(file.target!), `\`${item.name}\` writes to \`${file.target}\``).toBe(true)
        expect(file.target, `\`${item.name}\` climbs out of the project`).not.toContain('..')
      }
    }
  })

  it('names a sibling by its full URL, never by a bare name', () => {
    // A bare name means *shadcn's* component: the CLI resolves plain names
    // against shadcn/ui. Declaring `input` installed a stranger's Input beside
    // ours, and the textarea could not find the `fieldClasses` it imports.
    for (const item of items) {
      for (const dependency of item.registryDependencies ?? []) {
        expect(
          dependency.startsWith('https://lacodda.github.io/dowel/r/'),
          `\`${item.name}\` depends on \`${dependency}\` - a bare name resolves to shadcn's registry`,
        ).toBe(true)
      }
    }
  })

  it('asks for the versions its text was written against', () => {
    /* A copy may use what last month's Base UI brought, and a name without a
     * version is met by whatever the product has had for a year. */
    const { devDependencies, dependencies } = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'))
    const { version } = JSON.parse(readFileSync(resolve(root, 'packages/dowel/package.json'), 'utf8'))
    const range = { ...dependencies, ...devDependencies }['@base-ui/react']
    const asked = items.flatMap((item) => item.dependencies ?? [])
    const of = (name: string) => [...new Set(asked.filter((one) => one === name || one.startsWith(`${name}@`)))]
    expect(of('dowel-ui')).toEqual([`dowel-ui@^${version}`])
    expect(of('@base-ui/react')).toEqual([`@base-ui/react@${range}`])
  })

  it('names only siblings that exist', () => {
    // A dependency on a component that is not in the registry is an install
    // that fails halfway, leaving the consumer with part of what they asked
    // for.
    const names = new Set(items.map((item) => item.name))
    for (const item of items) {
      for (const dependency of item.registryDependencies ?? []) {
        const name = dependency.split('/').pop()!.replace(/\.json$/, '')
        expect(names, `\`${item.name}\` depends on \`${name}\`, which is not in the registry`).toContain(name)
      }
    }
  })
})

describe('every component is four files', () => {
  // A component here is the component, a test, a page on the stand and the
  // demo island that page renders. Miss one and it half-exists: untested, or
  // undocumented, or documented by a screenshot that will drift. This is the
  // rule `pnpm new-component` exists to keep, and rules like that decay.
  const components = readdirSync(resolve(root, 'registry/ui'))
    .filter((file) => file.endsWith('.tsx') && !file.endsWith('.test.tsx'))
    .map((file) => file.replace(/\.tsx$/, ''))

  it('has at least one', () => {
    expect(components.length).toBeGreaterThan(0)
  })

  it.each(components)('%s has a test', (name) => {
    expect(existsSync(resolve(root, `registry/ui/${name}.test.tsx`))).toBe(true)
  })

  /*
   * Every component that renders anything runs axe.
   *
   * The rule existed and nothing held it: four primitives written in v0.25 all
   * skipped the accessibility gate, and the suite stayed green - which is the
   * same silence the gate itself exists to break. A rule kept by memory is a
   * rule that lapses on the day somebody is in a hurry.
   *
   * The exceptions are the modules with no React in them - `diff-lines`,
   * `tree-rows`, `table-sort` and their kind. They produce numbers, not DOM,
   * and there is nothing for axe to look at.
   */
  const rendersDom = (name: string) => {
    const source = readFileSync(resolve(root, `registry/ui/${name}.tsx`), 'utf8')
    return /return \(\s*</.test(source) || /=> </.test(source) || /<[A-Za-z][^>]*\/>/.test(source)
  }

  /* Written before this gate was, and not retrofitted here: adding axe to a
   * component is a change to that component's test, which belongs with a
   * version that touches it. Named rather than silently skipped, so the debt
   * is visible and the list only ever shrinks. */
  const WITHOUT_AXE_YET = new Set(['error-boundary', 'number-format', 'page-size', 'relative-time'])

  it.each(components)('%s runs the accessibility gate', (name) => {
    if (!rendersDom(name) || WITHOUT_AXE_YET.has(name)) return
    const test = readFileSync(resolve(root, `registry/ui/${name}.test.tsx`), 'utf8')
    expect(
      test,
      `\`${name}\` renders DOM and never runs axe; add \`expectNoA11yViolations\``,
    ).toContain('expectNoA11yViolations')
  })

  it('names no component in the axe exemption list that already has it', () => {
    // The list is a debt, so it must not quietly hold a name that is paid off.
    for (const name of WITHOUT_AXE_YET) {
      const test = readFileSync(resolve(root, `registry/ui/${name}.test.tsx`), 'utf8')
      expect(
        test.includes('expectNoA11yViolations'),
        `\`${name}\` runs axe now; take it out of the exemption list`,
      ).toBe(false)
    }
  })

  it.each(components)('%s has a page on the stand', (name) => {
    expect(existsSync(resolve(root, `docs/src/content/docs/components/${name}.mdx`))).toBe(true)
  })

  it.each(components)('%s has frontmatter a build can parse', (name) => {
    // A colon in a description is a key separator to YAML, and the page fails
    // to build - after the tests have all passed, because nothing here reads
    // the frontmatter.
    const page = readFileSync(resolve(root, `docs/src/content/docs/components/${name}.mdx`), 'utf8')
    const frontmatter = page.match(/^---\n([\s\S]*?)\n---/)
    expect(frontmatter, `\`${name}\` has no frontmatter`).not.toBeNull()

    for (const line of frontmatter![1]!.split('\n')) {
      const value = line.slice(line.indexOf(':') + 1).trim()
      const quoted = /^['"].*['"]$/.test(value)
      expect(
        quoted || !value.includes(': '),
        `\`${name}\`: \`${line}\` needs quoting - YAML reads the second colon as a key`,
      ).toBe(true)
    }
  })

  it.each(components)('%s points at the live stand', (name) => {
    // The page explains; the stand shows. A page with no way through to the
    // live component is a page describing something the reader cannot see.
    const page = readFileSync(resolve(root, `docs/src/content/docs/components/${name}.mdx`), 'utf8')
    expect(page, `\`${name}\` does not link to the stand`).toContain(`<Stand component="${name}"`)
  })

  it.each(components)('%s has a section on the stand', (name) => {
    // The link goes to an anchor, and an anchor that does not exist is a link
    // to the top of the page pretending to be a link to the component. What the
    // list names, the catalogue draws: it is typed by the list.
    expect(SECTION_IDS, `the stand has no \`${name}\` section`).toContain(name)
  })

  it.each(components)('%s is in the registry', (name) => {
    expect(items.map((item) => item.name)).toContain(name)
  })
})

describe('what the registry is built from', () => {
  it('is committed, all of it', () => {
    /* Every source the generator reads has to be in the repository, and this
     * is not the obvious tautology it looks like.
     *
     * `AGENTS.md` - the briefing dowel ships as an item - was matched by a
     * global ignore rule meant to keep AI-assistant files out of every
     * repository. `git add -A` skipped it in silence, `git status` showed
     * nothing, and all 836 tests passed, because the file was on the author's
     * disk. CI on both platforms was the first thing to notice, by which time
     * it was on `main`.
     *
     * Anything whose bytes end up inside a registry item belongs here. */
    const sources = ['registry/files/AGENTS.md', 'packages/dowel/src/theme.css', 'packages/dowel/src/line.ts']

    for (const path of sources) {
      expect(existsSync(resolve(root, path)), `\`${path}\` is missing`).toBe(true)

      const tracked = execFileSync('git', ['ls-files', '--', path], { cwd: root, encoding: 'utf8' }).trim()
      expect(
        tracked,
        `\`${path}\` is not tracked by git - the registry builds from it, so everyone else's build fails`,
      ).toBe(path)
    }
  })

  it('has every component file committed', () => {
    // The same failure, for the files that arrive by directory listing rather
    // than by name: a component present locally and ignored would be served
    // by the author's build and by nobody else's.
    const listed = readdirSync(resolve(root, 'registry/ui')).filter((file) => file.endsWith('.tsx'))
    const tracked = new Set(
      execFileSync('git', ['ls-files', '--', 'registry/ui'], { cwd: root, encoding: 'utf8' })
        .trim()
        .split('\n')
        .map((path) => path.replace('registry/ui/', '')),
    )
    for (const file of listed) {
      expect(tracked, `\`registry/ui/${file}\` is not tracked by git`).toContain(file)
    }
  })
})

describe('the presets', () => {
  /*
   * A preset is a `registry:style` that carries no files - its whole content is
   * a list of components to install.
   *
   * Identified by that rather than by name. The first version of this said
   * "every style except `theme`", which was true while the theme was the only
   * stylesheet here and quietly wrong the moment `prose` arrived: a stylesheet
   * was then asked to be a set of at least two components, and failed three
   * checks that did not apply to it. Naming the exceptions makes the gate a
   * list to maintain; asking what the item *is* does not.
   */
  const presets = () => items.filter((item) => item.type === 'registry:style' && !item.files?.length)

  it('the stylesheets are not mistaken for sets', () => {
    // The other half of the rule above, so the classification cannot quietly
    // empty itself: a style that DOES carry files is a stylesheet, and there
    // is at least one.
    const stylesheets = items.filter((item) => item.type === 'registry:style' && item.files?.length)
    expect(stylesheets.map((item) => item.name).sort()).toEqual(['prose', 'theme'])
  })

  it('there are some', () => {
    // Guards every check below: `filter` over nothing passes each of them
    // while proving nothing at all.
    expect(presets().length).toBeGreaterThan(0)
  })

  it('carries no file of its own', () => {
    // A preset is a starting point, not a bundle to stay subscribed to. It
    // resolves into the same per-component installs the reader could have
    // typed, and nothing of the preset survives in the consumer's project - so
    // removing a component afterwards is an ordinary edit, with no set to
    // disagree with.
    for (const preset of presets()) {
      expect(preset.files ?? [], `\`${preset.name}\` ships a file of its own`).toEqual([])
    }
  })

  it('starts from nothing, like the theme', () => {
    // Without `extends: none` a set of dowel components drags shadcn's stock
    // palette in underneath - the palette the theme exists to drop.
    for (const preset of presets()) {
      expect(preset.extends, `\`${preset.name}\` inherits shadcn's defaults`).toBe('none')
    }
  })

  it('names only components, and at least two of them', () => {
    // One component is not a set; it is a component with a second name, and a
    // reader who installs it gets less than the singular command would give.
    const componentNames = new Set(items.filter((item) => item.type === 'registry:ui').map((item) => item.name))
    for (const preset of presets()) {
      const named = (preset.registryDependencies ?? []).map((url) => url.split('/').pop()!.replace(/\.json$/, ''))
      expect(named.length, `\`${preset.name}\` is not a set`).toBeGreaterThan(1)
      for (const name of named) {
        expect(componentNames, `\`${preset.name}\` names \`${name}\`, which is not a component`).toContain(name)
      }
    }
  })

  it('lists what a component of it pulls in, rather than leaving it implied', () => {
    // The CLI resolves siblings recursively either way, so this is about the
    // set being *read*: `shadcn list` prints these names, and a set whose
    // printed contents differ from what lands on disk has to be traced through
    // three files to understand.
    const byName = new Map(items.map((item) => [item.name, item]))
    for (const preset of presets()) {
      const named = new Set(
        (preset.registryDependencies ?? []).map((url) => url.split('/').pop()!.replace(/\.json$/, '')),
      )
      for (const name of named) {
        for (const sibling of byName.get(name)?.registryDependencies ?? []) {
          const siblingName = sibling.split('/').pop()!.replace(/\.json$/, '')
          expect(named, `\`${preset.name}\` installs \`${siblingName}\` via \`${name}\` without listing it`).toContain(
            siblingName,
          )
        }
      }
    }
  })
})

describe('the pinned snapshot', () => {
  /* A registry is not a package: nothing in a consumer's lockfile records
   * which version of a component was copied in, so "install what I installed"
   * has no answer unless a version of the registry stays put. `/r/` is always
   * the newest thing built; `/r/v0.12/` never changes again. */

  it('serves a subset of what the registry serves, never something else', () => {
    /* A subset rather than the same set, and the difference is the point.
     * A snapshot is frozen at its minor: components added afterwards are
     * legitimately absent from it, and demanding parity would force the
     * snapshot to be rewritten - the one thing it exists not to do.
     *
     * This assertion used to demand equality, and it passed only because the
     * builder did rewrite the snapshot on every build. v0.16 found that: four
     * new components had written themselves into the already-published v0.15.
     * What must still hold is that the snapshot invents nothing - every item
     * in it is a real item of this registry, under its own name. */
    const live = new Set(items.map((item) => item.name))
    for (const item of pinnedItems) {
      expect(live, `the snapshot serves \`${item.name}\`, which the registry does not`).toContain(item.name)
    }
  })

  it('keeps what it shipped, even after a component changes', () => {
    /* The snapshot is not compared against today's files, because a component
     * edited after the release is *supposed* to differ from its pinned copy -
     * that is what pinning bought. What has to hold is that each pinned item
     * is a complete, installable thing on its own. */
    for (const item of pinnedItems) {
      if (item.type === 'registry:style' || item.type === 'registry:item') continue
      const files = item.files ?? []
      if (files.length === 0) continue
      for (const file of files) {
        expect(
          typeof file.content === 'string' && file.content.length > 0,
          `pinned \`${item.name}\` carries an empty \`${file.path}\`, so installing it writes nothing`,
        ).toBe(true)
      }
    }
  })

  it('points inside itself, never back at the moving registry', () => {
    // This is the whole reason the snapshot exists. A pinned Textarea whose
    // sibling URL is unpinned installs today's Input beside a year-old
    // Textarea - the one arrangement the snapshot was supposed to rule out.
    for (const item of pinnedItems) {
      for (const dependency of item.registryDependencies ?? []) {
        expect(
          dependency.startsWith(`https://lacodda.github.io/dowel/r/${pinned}/`),
          `pinned \`${item.name}\` depends on \`${dependency}\`, which moves`,
        ).toBe(true)
      }
    }
  })

  it('is not rewritten once it has been released', () => {
    /* The invariant the whole snapshot rests on, and the one no assertion
     * about file contents can reach: these tests run the generator themselves
     * in `beforeAll`, so by the time they read the directory a rewrite has
     * already happened and looks like the truth.
     *
     * git is where the answer lives. If a tag exists for this snapshot's
     * minor, the released tree is the authority, and the working tree must
     * still agree with it. A mutation that removed the write-once guard
     * survived every other assertion here and is caught by this one.
     *
     * Before the first release of a minor there is no tag, and nothing to
     * compare against - the snapshot is being written for the first time,
     * which is exactly when it is allowed to change. */
    const tags = execFileSync('git', ['tag', '--list', `${pinned}.*`], { cwd: root, encoding: 'utf8' })
      .split('\n')
      .filter(Boolean)
    if (tags.length === 0) return

    const released = tags.sort().at(-1)!
    const changed = execFileSync(
      'git',
      ['diff', '--name-only', released, '--', `docs/public/r/${pinned}/`],
      { cwd: root, encoding: 'utf8' },
    ).trim()

    expect(
      changed,
      `the ${pinned} snapshot has changed since ${released}:\n${changed}\n\n` +
        'A published snapshot is the one thing in the registry that never moves - ' +
        'a consumer pinned to it would silently receive something else.',
    ).toBe('')

    const untracked = execFileSync(
      'git',
      ['ls-files', '--others', '--exclude-standard', `docs/public/r/${pinned}/`],
      { cwd: root, encoding: 'utf8' },
    ).trim()

    expect(
      untracked,
      `the ${pinned} snapshot has gained files since ${released}:\n${untracked}`,
    ).toBe('')
  })

  it('is named for the version being released', () => {
    // The snapshot is written once per minor, at release. A directory named
    // for a version other than this one means the release was cut without
    // rebuilding, and the version it claims to pin was never in it.
    expect(existsSync(resolve(registryDir, pinned))).toBe(true)
  })
})

describe('the theme item', () => {
  const theme = () => items.find((item) => item.name === 'theme')!

  it('starts from nothing rather than from shadcn defaults', () => {
    // dowel is not shadcn/ui with different colours: it drops the stock
    // palette on purpose, and inheriting the defaults would put back exactly
    // what the theme removes.
    expect(theme().extends).toBe('none')
  })

  it('ships the stylesheet whole', () => {
    // Not as `cssVars`. The theme is `color-mix()` over a product's accent,
    // relative colour, a Tailwind `@theme` block and two media queries;
    // decomposed into flat key-value pairs it would stop being the file that
    // was tested.
    const source = readFileSync(resolve(root, 'packages/dowel/src/theme.css'), 'utf8')
    const shipped = theme().files?.[0]?.content
    expect(shipped, 'the theme item carries no file').toBeDefined()
    expect(shipped).toBe(source)
  })

  it('tells the reader what to do with it', () => {
    expect(theme().docs).toContain('--accent-base')
  })
})

describe('the accents', () => {
  it('has one per product of the line', () => {
    const shipped = new Set(items.filter((item) => item.name.startsWith('accent-')).map((item) => item.name))
    for (const { name } of lineProducts) {
      expect(shipped, `\`${name}\` has no accent item`).toContain(`accent-${name}`)
    }
    expect(shipped.size).toBe(lineProducts.length)
  })

  it('carries the colour the registry states', () => {
    for (const { name, accent } of lineProducts) {
      const item = items.find((entry) => entry.name === `accent-${name}`)!
      expect(item.files?.[0]?.content, `\`${name}\` does not set its own colour`).toContain(
        `--accent-base: ${accent};`,
      )
    }
  })

  it('sets the accent and nothing else', () => {
    // The theme derives the rest. An accent file that also stated
    // `--on-accent` would be a product overriding the one thing this system
    // exists to work out.
    for (const { name } of lineProducts) {
      const item = items.find((entry) => entry.name === `accent-${name}`)!
      const declarations = [...(item.files?.[0]?.content ?? '').matchAll(/^\s*(--[\w-]+)\s*:/gm)].map((m) => m[1])
      expect(declarations, `\`${name}\` declares more than its colour`).toEqual(['--accent-base'])
    }
  })
})

describe('the two sites point at each other', () => {
  it('the documentation offers the stand on every page', () => {
    // In the sidebar rather than in prose: a link that has to be remembered
    // per page is a link that will be missing from most of them.
    const config = readFileSync(resolve(root, 'docs/astro.config.mjs'), 'utf8')
    expect(config, 'no link to the stand in the site navigation').toContain("link: '/stand/'")
  })

  it('a page links to its component on the stand, not to the front page', () => {
    // `/dowel/stand/#button` opened the overview for several versions: the
    // stand routes by path, and an anchor at its root names nothing. Every
    // "See it live" on the site went to the same front page and the test
    // above went on passing, because it checked that a link exists.
    const door = readFileSync(resolve(root, 'docs/src/components/Stand.astro'), 'utf8')
    const href = door.match(/const href = `([^`]+)`/)?.[1]
    expect(href, 'Stand.astro no longer builds its href').toBeDefined()
    expect(href).toBe('/dowel/stand/${component}')
  })

  it('the stand offers the documentation', () => {
    const app = readFileSync(resolve(root, 'stand/src/App.tsx'), 'utf8')
    expect(app, 'the stand has no way back to the documentation').toContain('documentation')
  })

  it('the readme names both', () => {
    const readme = readFileSync(resolve(root, 'README.md'), 'utf8')
    expect(readme, 'the readme does not link the documentation').toContain(
      'https://lacodda.github.io/dowel/)',
    )
    expect(readme, 'the readme does not link the stand').toContain(
      'https://lacodda.github.io/dowel/stand/',
    )
  })
})
