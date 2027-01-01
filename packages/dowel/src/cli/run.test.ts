import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { main, run } from './index.js'
import { textId } from './standing.js'

/*
 * The commands end to end, over a real directory.
 *
 * The modules below `run` are tested on their own, and those tests are where
 * the logic lives. What only shows up here is what a person actually sees: the
 * exit code, and the sentence printed when a command has nothing to say. Both
 * of those were wrong at least once in a way no unit test could have caught,
 * because neither is a property of the scanner or the differ - they are
 * properties of the command wrapped around them.
 *
 * `run` returns its exit code instead of calling `process.exit` precisely so
 * this file can exist.
 */

let directory: string
let out: string[]

beforeEach(() => {
  directory = mkdtempSync(resolve(tmpdir(), 'dowel-cli-'))
  out = []
  vi.spyOn(process.stdout, 'write').mockImplementation((chunk) => {
    out.push(String(chunk))
    return true
  })
  vi.spyOn(process.stderr, 'write').mockImplementation((chunk) => {
    out.push(String(chunk))
    return true
  })
})

afterEach(() => {
  vi.restoreAllMocks()
  rmSync(directory, { recursive: true, force: true })
})

const printed = () => out.join('')

/** A file inside the temporary project. */
function file(path: string, contents: string): void {
  const full = resolve(directory, path)
  mkdirSync(resolve(full, '..'), { recursive: true })
  writeFileSync(full, contents)
}

/** A minimal installed `dowel-ui`, so the commands that read the catalogue
 * have one without the test depending on a real install. */
function installPackage(items: unknown[] = []): void {
  file('node_modules/dowel-ui/package.json', JSON.stringify({ name: 'dowel-ui', version: '0.14.0' }))
  file('node_modules/dowel-ui/dist/registry.json', JSON.stringify({ items }))
}

describe('exit codes', () => {
  it('is 0 when a project has nothing to migrate', () => {
    file('src/a.tsx', 'export const a = <div className="bg-raise" />')
    expect(run(['check', '--cwd', directory])).toBe(0)
  })

  it('is 1 when there is something to migrate', () => {
    file('src/a.tsx', 'export const a = <div className="bg-muted" />')
    expect(run(['check', '--cwd', directory])).toBe(1)
  })

  it('is 0 for a project whose only findings are names in both vocabularies', () => {
    /* The defect the first live run found, at the level a build would meet it:
     * a fully migrated project uses `--accent` everywhere, and an exit code
     * that called that a failure would make the check unusable in CI. */
    file('src/a.tsx', 'export const a = <div className="bg-accent text-accent" />')
    expect(run(['check', '--cwd', directory])).toBe(0)
    expect(printed()).toContain('both vocabularies')
  })

  it('folds `accent` into a line on a project that imports the theme', () => {
    // kilna's report ran to 241 lines of it, and anything else `check` had to
    // say was somewhere among them.
    file('src/styles.css', "@import 'dowel-ui/theme.css';\n")
    file('src/a.tsx', 'export const a = <div className="bg-accent text-accent" />')
    expect(run(['check', '--cwd', directory])).toBe(0)
    expect(printed()).toContain('Nothing to migrate')
    expect(printed()).toContain('2 uses of `accent`')
    expect(printed()).not.toContain('both vocabularies')
  })

  it('says the same thing to a machine', () => {
    file('src/styles.css', "@import 'dowel-ui/theme.css';\n")
    file('src/a.tsx', 'export const a = <div className="bg-accent" />')
    run(['check', '--cwd', directory, '--json'])
    expect(JSON.parse(printed())).toEqual({ findings: [], readAsDowels: 1 })
  })

  it('keeps asking about a project that does not import the theme', () => {
    file('src/styles.css', '@import "tailwindcss";\n')
    file('src/a.tsx', 'export const a = <div className="bg-accent" />')
    run(['check', '--cwd', directory])
    expect(printed()).toContain('both vocabularies')
    expect(printed()).not.toContain('read as dowel')
  })

  it('keeps reporting what only sounds like the accent', () => {
    // dowel has no `--accent-foreground`: on the theme it resolves to nothing,
    // which is the opposite of a name to stop asking about.
    file('src/styles.css', "@import 'dowel-ui/theme.css';\n")
    file('src/a.tsx', 'export const a = <div className="text-accent-foreground" />')
    run(['check', '--cwd', directory])
    expect(printed()).toContain('text-accent-foreground')
  })

  it('leaves `accent` out of what the codemod says it left alone, on the theme', () => {
    file('src/styles.css', "@import 'dowel-ui/theme.css';\n")
    file('src/a.tsx', 'export const a = <div className="bg-accent" />')
    run(['codemod', '--cwd', directory])
    expect(printed()).toContain('Nothing to rewrite')
    expect(printed()).not.toContain('Left alone')
  })

  it('is 2 for an unknown command', () => {
    expect(run(['bogus'])).toBe(2)
    expect(printed()).toContain('Unknown command')
  })

  it('is 2 with no command at all, and prints the usage', () => {
    expect(run([])).toBe(2)
    expect(printed()).toContain('migration tools')
  })

  it.each([['help'], ['--help'], ['-h'], ['update', '--write', '--help']])('is 0 for `%s %s %s`, which was asked for', (...argv) => {
    expect(run(argv.filter(Boolean))).toBe(0)
    expect(printed()).toMatch(/^dowel - migration tools/)
  })

  it('is 2 when the directory does not exist', () => {
    expect(run(['check', '--cwd', resolve(directory, 'nowhere')])).toBe(2)
  })
})

describe('diff with nothing to compare', () => {
  it('does not report agreement when no components are installed', () => {
    /* Found by running the published command against a project that had none.
     * "0 components match the registry" is true and reads as reassurance about
     * a comparison that never happened. */
    installPackage()
    expect(run(['diff', '--cwd', directory])).toBe(0)
    expect(printed()).toContain('nothing to compare')
    expect(printed()).not.toContain('match the registry')
  })

  it('still reports agreement when a component is installed and unchanged', () => {
    const source = "import { cn } from 'dowel-ui'\nexport const Button = () => null\n"
    installPackage([
      { name: 'button', type: 'registry:ui', files: [{ path: 'ui/button.tsx', content: source }] },
    ])
    file('src/ui/button.tsx', source)
    expect(run(['diff', '--cwd', directory])).toBe(0)
    expect(printed()).toContain('Unchanged')
  })

  it('shows the difference when the copy has been edited', () => {
    installPackage([
      {
        name: 'button',
        type: 'registry:ui',
        files: [{ path: 'ui/button.tsx', content: "import { cn } from 'dowel-ui'\nconst a = 1\n" }],
      },
    ])
    file('src/ui/button.tsx', "import { cn } from 'dowel-ui'\nconst a = 2\n")
    expect(run(['diff', '--cwd', directory])).toBe(0)
    expect(printed()).toContain('differs from the registry')
    // Which line is whose, since the two are the whole of what a merge reads.
    const lines = printed().split('\n')
    expect(lines).toContain('   + const a = 2')
    expect(lines.some((line) => line.startsWith('   - const a'))).toBe(true)
  })

  it('fails with 2 when asked for a component the project does not have', () => {
    installPackage([{ name: 'button', type: 'registry:ui', files: [] }])
    expect(run(['diff', 'dialog', '--cwd', directory])).toBe(2)
  })

  it('fails with 2 when the package is not installed at all', () => {
    expect(run(['diff', '--cwd', directory])).toBe(2)
    expect(printed()).toContain('No catalogue')
  })
})

describe('diff sees the whole directory of copies', () => {
  const component = "import { cn } from 'dowel-ui'\nimport { days } from './calendar-math'\nexport const Calendar = () => null\n"
  const helper = 'export function days() {\n  return 7\n}\n'

  function catalogue() {
    installPackage([
      { name: 'calendar', type: 'registry:ui', files: [{ path: 'ui/calendar.tsx', content: component }] },
      { name: 'calendar-math', type: 'registry:ui', files: [{ path: 'ui/calendar-math.tsx', content: helper }] },
    ])
  }

  it('compares a helper that imports nothing from the package', () => {
    // calendar-math is pure functions. Recognised by the package import alone,
    // it was never compared, and kilna's copy drifted with nothing saying so.
    catalogue()
    file('src/ui/calendar.tsx', component)
    file('src/ui/calendar-math.tsx', helper.replace('7', '8'))
    run(['diff', '--json', '--cwd', directory])
    const parsed = JSON.parse(printed()) as { changed: { name: string }[] }
    expect(parsed.changed.map((entry) => entry.name)).toEqual(['calendar-math'])
  })

  it('does not claim a file that only shares a name, away from the copies', () => {
    // The package import is what proves a copy; a helper borrows that proof
    // from the copies beside it, and a file with neither is the product's own.
    catalogue()
    file('src/ui/calendar.tsx', component)
    file('src/pages/calendar-math.tsx', 'export const page = 1\n')
    run(['diff', '--json', '--cwd', directory])
    expect((JSON.parse(printed()) as { changed: unknown[] }).changed).toEqual([])
  })

  it('names a file among the copies that has no twin in the registry', () => {
    catalogue()
    file('src/ui/calendar.tsx', component)
    file('src/ui/calendar-math.tsx', helper)
    file('src/ui/layer.tsx', 'export const layer = 1\n')
    expect(run(['diff', '--cwd', directory])).toBe(0)
    expect(printed()).toContain('Unchanged')
    expect(printed()).toContain('Not from the registry')
    expect(printed()).toContain('src/ui/layer.tsx')
  })

  it("leaves the product's own components and tests out of that list", () => {
    catalogue()
    file('src/ui/calendar.tsx', component)
    file('src/ui/calendar.test.tsx', 'test file\n')
    file('src/ui/AppSelect.tsx', 'export const AppSelect = 1\n')
    file('src/views/layer.tsx', 'export const layer = 1\n')
    run(['diff', '--json', '--cwd', directory])
    expect((JSON.parse(printed()) as { local: string[] }).local).toEqual([])
  })

  it('keeps the list out of an answer about one component', () => {
    catalogue()
    file('src/ui/calendar.tsx', component)
    file('src/ui/layer.tsx', 'export const layer = 1\n')
    run(['diff', 'calendar', '--cwd', directory])
    expect(printed()).not.toContain('Not from the registry')
  })
})

/** A release that left a text, as the package's history says it. */
const released = (version: string, text: string, summary = `release ${version}`) => ({
  version,
  changes: [{ type: 'feat', scope: 'ui', breaking: false, summary, date: '2027-01-01', commit: `${version}-${summary}`, text: textId(text).slice(0, 12) }],
})

describe('copies that are behind, and copies that are edited', () => {
  const button = (step: number) => `import { cn } from 'dowel-ui'\nexport const button = ${step}\n`
  const dialog = (step: number) => `import { cn } from 'dowel-ui'\nimport { layer } from './layer'\nexport const dialog = ${step}\n`
  const screen = (step: number) => `import { button } from '@/components/ui/button'\nexport const screen = ${step}\n`
  const layer = 'export const layer = 1\n'

  beforeEach(() => {
    installPackage([
      { name: 'button', type: 'registry:ui', files: [{ path: 'ui/button.tsx', content: button(2) }] },
      {
        name: 'dialog',
        type: 'registry:ui',
        dependencies: ['dowel-ui@^0.14.0', '@base-ui/react@^1.10.0'],
        registryDependencies: ['https://lacodda.github.io/dowel/r/layer.json'],
        files: [{ path: 'ui/dialog.tsx', content: dialog(2) }],
      },
      { name: 'layer', type: 'registry:ui', files: [{ path: 'ui/layer.tsx', content: layer }] },
      { name: 'login-screen', type: 'registry:block', files: [{ path: 'blocks/login-screen.tsx', content: screen(2) }] },
    ])
    file(
      'node_modules/dowel-ui/dist/history.json',
      JSON.stringify({
        button: [released('0.14.0', button(2), 'a second button'), released('0.9.0', button(1))],
        dialog: [released('0.14.0', dialog(2), 'a second dialog'), released('0.10.0', dialog(1))],
        'login-screen': [released('0.14.0', screen(2), 'a second screen'), released('0.11.0', screen(1))],
      }),
    )
  })
  const text = (path: string) => readFileSync(resolve(directory, path), 'utf8')

  it('says in diff which of them nobody changed, and folds those', () => {
    file('src/ui/button.tsx', button(1))
    file('src/ui/dialog.tsx', dialog(7))
    expect(run(['diff', '--cwd', directory])).toBe(0)
    expect(printed()).toMatch(/Behind.*\n {2}button untouched since 0\.9\.0/)
    expect(printed()).toContain('   + export const dialog = 7')
    expect(printed()).not.toContain('export const button')
    expect(printed()).toContain('1 can be taken again as they are: dowel update')
  })

  it('shows one that is behind when it is asked about by name', () => {
    file('src/ui/button.tsx', button(1))
    run(['diff', 'button', '--cwd', directory])
    expect(printed()).toContain('untouched since 0.9.0')
    expect(printed()).toContain('   + export const button = 1')
    expect(printed()).not.toContain('That is allowed')
  })

  it('writes nothing until it is asked to', () => {
    file('package.json', JSON.stringify({ dependencies: { '@base-ui/react': '^1.9.0' } }))
    file('node_modules/@base-ui/react/package.json', JSON.stringify({ version: '1.9.0' }))
    file('pnpm-lock.yaml', '')
    file('src/ui/button.tsx', button(1))
    file('src/ui/dialog.tsx', dialog(1))
    expect(run(['update', '--cwd', directory])).toBe(0)
    expect(printed()).toContain('2 copies against dowel-ui 0.14.0: 0 current, 2 behind, 0 edited here.')
    expect(printed()).toMatch(/button +as of 0\.9\.0/)
    expect(printed()).toMatch(/layer +for dialog: src\/ui\/layer\.tsx/)
    expect(printed()).toContain('0.14.0  feat: a second dialog (dialog)')
    expect(printed()).toContain('pnpm add @base-ui/react@^1.10.0')
    expect(printed()).toContain('Nothing was written')
    expect(text('src/ui/button.tsx')).toBe(button(1))
    expect(existsSync(resolve(directory, 'src/ui/layer.tsx'))).toBe(false)
  })

  it('writes the copies nobody changed and what they import, and no other file', () => {
    file('src/ui/button.tsx', button(9))
    file('src/ui/dialog.tsx', dialog(1))
    expect(run(['update', '--write', '--cwd', directory])).toBe(0)
    expect(text('src/ui/dialog.tsx')).toBe(dialog(2))
    expect(text('src/ui/layer.tsx')).toBe(layer)
    // The product's own work, and the one thing here that could be lost.
    expect(text('src/ui/button.tsx')).toBe(button(9))
    expect(printed()).toMatch(/Left alone.*\n {2}button +\+1 -1/)
    expect(printed()).toContain('Wrote 2 files')

    out.length = 0
    run(['update', '--cwd', directory])
    expect(printed()).toContain('2 current, 0 behind, 1 edited here')
  })

  it('keeps the line endings of the file it replaces', () => {
    file('src/ui/button.tsx', button(1).replace(/\n/g, '\r\n'))
    run(['update', '--write', '--cwd', directory])
    expect(text('src/ui/button.tsx')).toBe(button(2).replace(/\n/g, '\r\n'))
  })

  it("brings a block level, under the project's own alias", () => {
    file('components.json', JSON.stringify({ aliases: { ui: '~/shared/ui' } }))
    const aliased = (source: string) => source.replace('@/components/ui', '~/shared/ui')
    file('src/blocks/login-screen.tsx', aliased(screen(1)))
    run(['update', '--write', '--cwd', directory])
    expect(text('src/blocks/login-screen.tsx')).toBe(aliased(screen(2)))
  })

  it("leaves alone a screen of the product's own that only shares a block's name", () => {
    const own = "import { button } from '@/components/ui/button'\nexport const ours = 1\n"
    file('src/screens/login-screen.tsx', own)
    run(['update', '--write', '--cwd', directory])
    expect(printed()).toContain('No dowel components in this project')
    expect(text('src/screens/login-screen.tsx')).toBe(own)
  })

  it('reads as a whole', () => {
    // Every line a person decides by, in one picture: what is taken, what
    // comes with it, what is left to them, why, and what to type next.
    const names = ['alpha', 'beta', 'gamma', 'delta', 'epsilon']
    const text = (name: string, step: number) => `import { cn } from 'dowel-ui'\nexport const ${name} = ${step}\n`
    installPackage([
      ...names.map((name) => ({ name, type: 'registry:ui', files: [{ path: `ui/${name}.tsx`, content: text(name, 2) }] })),
      {
        name: 'dialog',
        type: 'registry:ui',
        dependencies: ['@base-ui/react@^1.10.0', 'motion'],
        registryDependencies: ['https://lacodda.github.io/dowel/r/layer.json'],
        files: [{ path: 'ui/dialog.tsx', content: dialog(2) }],
      },
      { name: 'layer', type: 'registry:ui', files: [{ path: 'ui/layer.tsx', content: layer }] },
    ])
    const all = released('0.14.0', '', 'one for all')
    const own = (version: string, text: string, rest: object) => {
      const release = released(version, text, 'taken out')
      return { ...release, changes: release.changes.map((change) => ({ ...change, ...rest })) }
    }
    file(
      'node_modules/dowel-ui/dist/history.json',
      JSON.stringify({
        ...Object.fromEntries(names.map((name) => [name, [all, released('0.9.0', text(name, 1))]])),
        dialog: [
          own('0.14.0', dialog(2), { type: 'refactor', breaking: true }),
          own('0.13.0', 'x', { type: 'refactor' }),
          released('0.10.0', dialog(1)),
        ],
      }),
    )
    for (const name of names) file(`src/ui/${name}.tsx`, text(name, name === 'beta' ? 7 : 1))
    file('src/ui/dialog.tsx', dialog(1))
    file('src/ui/extra.tsx', 'export const extra = 1\n')
    file('yarn.lock', '')
    file('package.json', JSON.stringify({ devDependencies: { '@base-ui/react': '^1.9.0' }, peerDependencies: { motion: '*' } }))
    file('node_modules/@base-ui/react/package.json', JSON.stringify({ version: '1.9.0' }))
    file('src/page.tsx', "import { DrawerPreview } from '@base-ui/react/drawer'\n")

    run(['update', '--cwd', directory])
    expect(printed()).toBe(`6 copies against dowel-ui 0.14.0: 0 current, 5 behind, 1 edited here.

Replace - nobody here has changed these
  alpha    as of 0.9.0
  delta    as of 0.9.0
  dialog   as of 0.10.0
  epsilon  as of 0.9.0
  gamma    as of 0.9.0

Add - what the new texts import
  layer    for dialog: src/ui/layer.tsx

Left alone - yours, with changes of your own: dowel diff <name>
  beta     +1 -1

What changed
  0.14.0  refactor!: taken out (dialog)
  0.14.0  feat: one for all (alpha, delta, epsilon, gamma)

Then
  yarn add @base-ui/react@^1.10.0
  npx dowel codemod --write   1 name that has moved

Nothing was written. Run again with --write.
`)

    out.length = 0
    run(['update', '--write', '--cwd', directory])
    expect(printed()).toContain('\nReplaced - nobody here has changed these\n')
    expect(printed()).toContain('\nAdded - what the new texts import\n')
    expect(printed()).toContain('Wrote 6 files. The type checker and the linter say what your own code makes of them.\n')

    out.length = 0
    rmSync(resolve(directory, 'src/page.tsx'))
    run(['update', '--cwd', directory])
    expect(printed()).toBe(`7 copies against dowel-ui 0.14.0: 6 current, 0 behind, 1 edited here.

Left alone - yours, with changes of your own: dowel diff <name>
  beta  +1 -1

Nothing to take again.
`)
  })

  it('names three of many, and says how many more', () => {
    const names = ['alpha', 'beta', 'gamma', 'delta', 'epsilon']
    const text = (name: string, step: number) => `import { cn } from 'dowel-ui'\nexport const ${name} = ${step}\n`
    installPackage(names.map((name) => ({ name, type: 'registry:ui', files: [{ path: `ui/${name}.tsx`, content: text(name, 2) }] })))
    file(
      'node_modules/dowel-ui/dist/history.json',
      JSON.stringify(Object.fromEntries(names.map((name) => [name, [released('0.14.0', 'x', 'one for all'), released('0.9.0', text(name, 1))]]))),
    )
    for (const name of names) file(`src/ui/${name}.tsx`, text(name, 1))
    run(['update', '--cwd', directory])
    expect(printed()).toContain('feat: one for all (alpha, beta, delta and 2 more)')
  })

  it('says when there is nothing to do, and no more', () => {
    file('src/ui/button.tsx', button(2))
    expect(run(['update', '--cwd', directory])).toBe(0)
    expect(printed()).toBe('1 copy against dowel-ui 0.14.0: 1 current, 0 behind, 0 edited here.\n\nEvery copy is current.\n')
  })

  it('counts no moved name in a copy it is about to replace', () => {
    const old = "import { cn } from 'dowel-ui'\nimport { DrawerPreview } from '@base-ui/react/drawer'\n"
    file('node_modules/dowel-ui/dist/history.json', JSON.stringify({ button: [released('0.14.0', button(2)), released('0.9.0', old)] }))
    file('src/ui/button.tsx', old)
    run(['update', '--cwd', directory])
    expect(printed()).not.toContain('Then')
  })

  it('says so when there is nowhere to put a component a screen needs', () => {
    installPackage([
      {
        name: 'login-screen',
        type: 'registry:block',
        registryDependencies: ['https://lacodda.github.io/dowel/r/button.json'],
        files: [{ path: 'blocks/login-screen.tsx', content: screen(2) }],
      },
      { name: 'button', type: 'registry:ui', files: [{ path: 'ui/button.tsx', content: button(2) }] },
    ])
    file('src/blocks/login-screen.tsx', screen(1))
    run(['update', '--write', '--cwd', directory])
    expect(printed()).toContain('button        for login-screen: no directory of copies to put it in: shadcn add it')
    expect(printed()).toContain('Wrote 1 file.')
  })

  it('reads the whole of diff, edited and behind', () => {
    file('src/ui/button.tsx', button(1))
    file('src/ui/dialog.tsx', dialog(7))
    file('src/ui/layer.tsx', layer)
    file('src/ui/own.tsx', 'export const own = 1\n')
    run(['diff', '--cwd', directory])
    expect(printed()).toBe(`
dialog - registry above, yours below
  @@ registry 1, yours 1 @@
     import { cn } from 'dowel-ui'
     import { layer } from './layer'
   - export const dialog = 2
   + export const dialog = 7
     

Behind - released texts nobody here has changed:
  button untouched since 0.9.0

2 of 3 components differ from the registry.
That is allowed - a copied component is yours. Nothing here merges anything.
1 can be taken again as they are: dowel update

Not from the registry - named like a copy, with no twin in the catalogue:
  src/ui/own.tsx
Yours to keep. A copy that imports one of these differs from the registry because of it.
`)
  })

  it('accounts for all of it to a machine', () => {
    file('src/ui/dialog.tsx', dialog(1))
    run(['update', '--json', '--cwd', directory])
    expect(JSON.parse(printed())).toMatchObject({
      version: '0.14.0',
      written: false,
      behind: [{ name: 'dialog', path: 'src/ui/dialog.tsx', since: '0.10.0' }],
      added: [{ name: 'layer', neededBy: ['dialog'] }],
      packages: ['@base-ui/react@^1.10.0'],
      renames: 0,
      changes: [{ version: '0.14.0', summary: 'a second dialog', names: ['dialog'] }],
    })
    // Whole files are what `--write` is for.
    expect(printed()).not.toContain('"text"')
  })

  it('fails with 2 for a name the project does not have, and for a package too old to say', () => {
    expect(run(['update', 'menu', 'tabs', '--cwd', directory])).toBe(2)
    expect(printed()).toBe('Not found: no component named menu, tabs in this project.\n')
    rmSync(resolve(directory, 'node_modules/dowel-ui/dist/history.json'))
    expect(run(['update', '--cwd', directory])).toBe(2)
    expect(printed()).toContain('No history')
    rmSync(resolve(directory, 'node_modules/dowel-ui'), { recursive: true })
    expect(run(['update', '--cwd', directory])).toBe(2)
    expect(printed()).toContain('No catalogue: dowel-ui is not installed here')
  })

  it('names the copies a newer release changed, and how to take it', async () => {
    file('src/ui/button.tsx', button(2))
    const ask = ((address: string) =>
      Promise.resolve(
        Response.json(address.includes('npmjs') ? { version: '0.16.0' } : { button: [released('0.16.0', 'x'), released('0.15.0', 'y')] }),
      )) as unknown as typeof fetch
    expect(await main(['outdated', '--cwd', directory], ask)).toBe(1)
    expect(printed()).toBe(`dowel-ui 0.16.0 is out, and 0.14.0 is installed here.

Changed since - 1 of the 1 copy here:
  button 0.15.0, 0.16.0

Then
  npm install dowel-ui@latest
  npx dowel update
`)

    out.length = 0
    expect(await main(['outdated', '--json', '--cwd', directory], ask)).toBe(1)
    expect(JSON.parse(printed())).toMatchObject({ installed: '0.14.0', published: '0.16.0', changed: [{ name: 'button' }] })
  })

  it('says when a newer release changed none of them', async () => {
    file('src/ui/dialog.tsx', dialog(2))
    file('src/ui/layer.tsx', layer)
    const ask = ((address: string) =>
      Promise.resolve(Response.json(address.includes('npmjs') ? { version: '0.16.0' } : { button: [released('0.16.0', 'x')] }))) as unknown as typeof fetch
    expect(await main(['outdated', '--cwd', directory], ask)).toBe(1)
    expect(printed()).toContain('None of the 2 copies here changed in between.\n\nThen\n  npm install')
  })

  it('is 0 when nothing newer is out, and 2 when nobody answers', async () => {
    const same = (() => Promise.resolve(Response.json({ version: '0.14.0' }))) as unknown as typeof fetch
    expect(await main(['outdated', '--cwd', directory], same)).toBe(0)
    expect(printed()).toBe('Up to date: dowel-ui 0.14.0 is the version that is out.\n')
    const silent = (() => Promise.reject(new Error('offline'))) as unknown as typeof fetch
    expect(await main(['outdated', '--cwd', directory], silent)).toBe(2)
    expect(printed()).toContain('Could not ask: registry.npmjs.org did not answer.')
    rmSync(resolve(directory, 'node_modules/dowel-ui'), { recursive: true })
    expect(await main(['outdated', '--cwd', directory], same)).toBe(2)
    expect(printed()).toContain('Not installed: there is no dowel-ui here')
  })

  it('hands every other command on', async () => {
    expect(await main(['help'])).toBe(0)
    expect(printed()).toContain('dowel outdated')
  })

  it('says what it can do without asking the network', async () => {
    const asked = vi.fn()
    expect(await main(['outdated', '--help'], asked)).toBe(0)
    expect(printed()).toMatch(/^dowel - migration tools/)
    expect(asked).not.toHaveBeenCalled()
  })
})

describe('codemod writes only when asked', () => {
  it('leaves the file alone without --write', () => {
    file('src/a.tsx', '<div className="bg-muted" />')
    expect(run(['codemod', '--cwd', directory])).toBe(0)
    expect(printed()).toContain('Nothing was written')
    expect(readFileSync(resolve(directory, 'src/a.tsx'), 'utf8')).toBe('<div className="bg-muted" />')
  })

  it('rewrites with --write, and says so', () => {
    file('src/a.tsx', '<div className="bg-muted" />')
    run(['codemod', '--write', '--cwd', directory])
    expect(printed()).toContain('Rewrote')
    expect(readFileSync(resolve(directory, 'src/a.tsx'), 'utf8')).toBe('<div className="bg-soft" />')
  })

  it('prints the plan, file by file and line by line', () => {
    file('src/a.tsx', '\n<div className="bg-muted text-muted-foreground" />')
    file('src/b.tsx', '<div className="border-input" />')
    run(['codemod', '--cwd', directory])
    const lines = printed().split('\n')
    expect(lines).toContain('  src/a.tsx 2 renamed')
    expect(lines).toContain('       2  bg-muted -> bg-soft')
    expect(lines).toContain('       2  text-muted-foreground -> text-dim')
    expect(lines).toContain('  src/b.tsx 1 renamed')
    expect(printed()).toContain('Would rewrite 3 names in 2 files.')
  })

  it('counts one of each without an s', () => {
    file('src/a.tsx', '<div className="bg-muted" />')
    run(['codemod', '--write', '--cwd', directory])
    expect(printed()).toContain('Rewrote 1 name in 1 file.')
    expect(printed()).not.toContain('Run again with --write')
  })

  it('says what it left alone, and why', () => {
    file('src/a.css', '.x { color: var(--chart-1); }\n.y { color: var(--chart-1); }\n')
    run(['codemod', '--cwd', directory])
    expect(printed()).toContain('Left alone')
    expect(printed()).toContain('--chart-1 (2) - dowel has no chart palette')
  })

  it('accounts for all of it to a machine', () => {
    file('src/a.tsx', '<div className="bg-muted" />')
    file('src/b.css', '.x { color: var(--chart-1); }')
    run(['codemod', '--json', '--cwd', directory])
    expect(JSON.parse(printed())).toMatchObject({
      written: false,
      touched: [{ file: 'src/a.tsx', changes: 1, edits: [{ line: 1, from: 'bg-muted', to: 'bg-soft' }] }],
      skipped: [{ file: 'src/b.css', line: 1, name: '--chart-1' }],
      baseUi: [],
    })
  })
})

describe('what check prints', () => {
  const lineWith = (text: string) => printed().split('\n').find((line) => line.includes(text)) ?? ''

  it('gives each kind of finding its own mark', () => {
    file('src/a.tsx', 'export const a = "bg-muted"')
    file('src/b.tsx', 'export const b = "bg-[#ff0000]"')
    file('src/c.tsx', 'export const c = "bg-accent"')
    run(['check', '--cwd', directory])
    expect(lineWith('bg-muted')).toMatch(/1:\d+ stock {2}`bg-muted`/)
    expect(lineWith('raw colour cannot')).toMatch(/1:\d+ color {2}A raw colour/)
    expect(lineWith('`bg-accent`')).toMatch(/1:\d+ both {3}`bg-accent`/)
  })

  it('adds it all up in one line', () => {
    file('src/a.tsx', 'export const a = "bg-muted text-muted-foreground"')
    file('src/b.tsx', 'export const b = "bg-[#ff0000]"')
    file('src/c.tsx', 'export const c = "bg-accent"')
    run(['check', '--cwd', directory])
    expect(printed()).toContain('4 findings in 3 files - 2 stock names, 1 raw colour, 1 in both vocabularies.')
  })

  it('leaves out of that line what is not there', () => {
    file('src/a.tsx', 'export const a = "bg-muted"')
    run(['check', '--cwd', directory])
    expect(printed()).toContain('1 findings in 1 file - 1 stock name, 0 raw colours.')
  })

  it('says what can be rewritten, and what never is', () => {
    file('src/a.tsx', 'export const a = "bg-muted"')
    file('src/b.tsx', 'export const b = "bg-[#ff0000]"')
    file('src/c.tsx', 'export const c = "bg-accent"')
    run(['check', '--cwd', directory])
    expect(printed()).toContain('1 of them can be rewritten: dowel codemod --write')
    expect(printed()).toContain('Colours are not rewritten')
    expect(printed()).toContain('Names in both vocabularies are never rewritten')
  })

  it('does not offer to rewrite what it cannot', () => {
    file('src/b.tsx', 'export const b = "bg-[#ff0000]"')
    file('src/c.tsx', 'export const c = "bg-accent"')
    run(['check', '--cwd', directory])
    expect(printed()).not.toContain('can be rewritten')
  })

  it('says nothing about colours or both vocabularies when there are none', () => {
    file('src/a.tsx', 'export const a = "bg-muted"')
    run(['check', '--cwd', directory])
    expect(printed()).not.toContain('Colours are not rewritten')
    expect(printed()).not.toContain('never rewritten')
  })

  it('exits the same for a person and a machine', () => {
    file('src/a.tsx', 'export const a = "bg-accent"')
    expect(run(['check', '--cwd', directory])).toBe(0)
    expect(run(['check', '--cwd', directory, '--json'])).toBe(0)
    file('src/b.tsx', 'export const b = "bg-muted"')
    expect(run(['check', '--cwd', directory])).toBe(1)
    expect(run(['check', '--cwd', directory, '--json'])).toBe(1)
  })

  it('counts one use of the accent without an s', () => {
    file('src/styles.css', "@import 'dowel-ui/theme.css';\n")
    file('src/a.tsx', 'export const a = "bg-accent"')
    run(['check', '--cwd', directory])
    expect(printed()).toContain("1 use of `accent` read as dowel's own")
  })

  it('still counts the accent when there is something else to say', () => {
    file('src/styles.css', "@import 'dowel-ui/theme.css';\n")
    file('src/a.tsx', 'export const a = "bg-accent bg-muted"')
    expect(run(['check', '--cwd', directory])).toBe(1)
    expect(printed()).toContain("1 use of `accent` read as dowel's own")
    expect(printed()).toContain('`bg-muted`')
  })
})

describe('json output', () => {
  it('is parseable and carries the findings', () => {
    file('src/a.tsx', '<div className="bg-muted" />')
    run(['check', '--json', '--cwd', directory])
    const parsed = JSON.parse(printed()) as { findings: { kind: string }[] }
    expect(parsed.findings.map((finding) => finding.kind)).toEqual(['stock'])
  })
})

describe('snippets', () => {
  const source = "import { cn } from 'dowel-ui'\nexport const Badge = () => null\n"
  const props = {
    badge: {
      dir: 'ui',
      components: [{ name: 'Badge', props: [{ name: 'variant', type: 'outline | soft', default: "'outline'", variant: true }], inherits: [{ kind: 'react', type: 'HTMLAttributes<HTMLSpanElement>' }] }],
    },
    dialog: { dir: 'ui', components: [{ name: 'Dialog', is: { kind: 'base-ui', part: 'Dialog.Root' } }] },
  }

  function project(): void {
    installPackage([
      { name: 'badge', type: 'registry:ui', description: 'A word beside a thing. In four tones.', files: [{ path: 'ui/badge.tsx', content: source }] },
    ])
    file('node_modules/dowel-ui/dist/props.json', JSON.stringify(props))
    file('src/ui/badge.tsx', source)
  }

  it('says what it would write, and writes nothing without --write', () => {
    project()
    expect(run(['snippets', '--cwd', directory])).toBe(0)
    expect(printed()).toContain('dw-badge')
    expect(existsSync(resolve(directory, '.vscode/dowel.code-snippets'))).toBe(false)
  })

  it('writes snippets for the components the project has, and only those', () => {
    project()
    expect(run(['snippets', '--write', '--cwd', directory])).toBe(0)
    const written = readFileSync(resolve(directory, '.vscode/dowel.code-snippets'), 'utf8')
    // VS Code reads the file as JSON with comments; the comments are the
    // header, and what follows them is plain JSON.
    const snippets = JSON.parse(written.replace(/^\/\/.*$/gm, '')) as Record<string, { body: string[]; description: string }>
    expect(Object.keys(snippets)).toEqual(['Badge'])
    expect(snippets.Badge!.description).toBe('A word beside a thing.')
    expect(snippets.Badge!.body[0]).toBe('<Badge variant="${1|outline,soft|}">')
  })

  it('fails with 2 on a package too old to carry the props', () => {
    installPackage()
    expect(run(['snippets', '--cwd', directory])).toBe(2)
    expect(printed()).toContain('0.41 or later')
  })
})

describe('snippets with nothing, and as data', () => {
  it('says there is nothing to write for when no component is copied', () => {
    installPackage()
    file('node_modules/dowel-ui/dist/props.json', '{}')
    expect(run(['snippets', '--write', '--cwd', directory])).toBe(0)
    expect(printed()).toContain('nothing to write snippets for')
    expect(existsSync(resolve(directory, '.vscode/dowel.code-snippets'))).toBe(false)
  })

  it('prints the snippets and where they would go with --json', () => {
    const source = "import { cn } from 'dowel-ui'\nexport const Badge = () => null\n"
    installPackage([{ name: 'badge', type: 'registry:ui', files: [{ path: 'ui/badge.tsx', content: source }] }])
    file('node_modules/dowel-ui/dist/props.json', JSON.stringify({ badge: { dir: 'ui', components: [{ name: 'Badge', props: [] }] } }))
    file('src/ui/badge.tsx', source)
    expect(run(['snippets', '--json', '--cwd', directory])).toBe(0)
    const parsed = JSON.parse(printed()) as { target: string; snippets: Record<string, { prefix: string }> }
    expect(parsed.target).toBe('.vscode/dowel.code-snippets')
    expect(parsed.snippets.Badge!.prefix).toBe('dw-badge')
  })
})

describe('codemod across what Base UI renamed', () => {
  const old = "import { DrawerPreview } from '@base-ui-components/react/drawer'\n<DrawerPreview.Root />\n"

  it('names the renames and counts them, without writing', () => {
    file('src/drawer.tsx', old)
    expect(run(['codemod', '--cwd', directory])).toBe(0)
    expect(printed()).toContain('src/drawer.tsx')
    expect(printed()).toContain('Base UI @base-ui-components/react -> @base-ui/react, DrawerPreview -> Drawer')
    expect(printed()).toContain('Would rewrite 3 names in 1 file.')
    expect(readFileSync(resolve(directory, 'src/drawer.tsx'), 'utf8')).toBe(old)
  })

  it('writes them with --write', () => {
    file('src/drawer.tsx', old)
    run(['codemod', '--write', '--cwd', directory])
    expect(readFileSync(resolve(directory, 'src/drawer.tsx'), 'utf8')).toBe(
      "import { Drawer } from '@base-ui/react/drawer'\n<Drawer.Root />\n",
    )
  })

  it('carries each edit, by file and line, in --json', () => {
    file('src/drawer.tsx', old)
    run(['codemod', '--json', '--cwd', directory])
    const parsed = JSON.parse(printed()) as { baseUi: { file: string; line: number; from: string }[] }
    expect(parsed.baseUi).toContainEqual({ file: 'src/drawer.tsx', line: 2, from: 'DrawerPreview', to: 'Drawer' })
  })

  it('says a project with nothing to rewrite has nothing from Base UI either', () => {
    file('src/a.tsx', "import { Drawer } from '@base-ui/react/drawer'\n")
    run(['codemod', '--cwd', directory])
    expect(printed()).toContain('nothing Base UI or dowel has renamed')
  })
})

describe('the plan codemod prints', () => {
  it('lists every rename on its line, in the order of the file, before anything is written', () => {
    file('src/a.tsx', "import { Menu } from '@base-ui-components/react/menu'\n\n<div className=\"bg-muted\" />\n")
    run(['codemod', '--cwd', directory])
    const plan = printed()
    const first = plan.indexOf('@base-ui-components/react -> @base-ui/react')
    const second = plan.indexOf('bg-muted -> bg-soft')
    expect(first).toBeGreaterThan(-1)
    expect(second).toBeGreaterThan(first)
    expect(plan).toMatch(/\s1 {2}@base-ui-components\/react -> @base-ui\/react/)
    expect(plan).toMatch(/\s3 {2}bg-muted -> bg-soft/)
  })
})
