import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { relative, resolve, sep } from 'node:path'
import { collectFiles, isDowelsAccent, onTheTheme, scanProject, type Finding } from './scan.js'
import { deprecations } from '../deprecated.js'
import { rewriteRenamed, rewriteSource } from './codemod.js'
import { rewriteBaseUi } from './base-ui.js'
import { diagnose, readCatalogue, type Catalogue, type Diagnosis, type ProjectFacts } from './doctor.js'
import { differs, diffLines, hunks } from './diff.js'
import { snippetsFile, snippetsFor, type PropsCatalogue } from './snippets.js'
import { readHistory, standingOf, type Standing } from './standing.js'
import { askPublished, type Published } from './outdated.js'
import { planUpdate, whatChanged, type Copy } from './update.js'

/*
 * `dowel` - the command a product runs on itself.
 *
 * Six commands, and they divide along one line: `check`, `doctor` and `diff`
 * only read; `update`, `codemod` and `snippets` write, and only when asked
 * twice. That division is the design. A migration tool earns its place by being run early and often on a
 * codebase nobody is ready to change yet, and a tool that might edit is a tool
 * that gets run once, at the end, under supervision.
 *
 * They work offline. The catalogue a consumer needs is the one that came with
 * the package they installed, so nothing asks the network for permission to
 * describe a project. `outdated` is the exception, and is nothing else: it asks
 * what has come out since.
 */

/** ANSI, when the output is a terminal that wants it.
 *
 * `NO_COLOR` is honoured because this prints reports people paste into issues,
 * and escape codes in a paste are noise. The check is done once at import: a
 * report that is coloured at the top and plain at the bottom would mean the
 * stream changed underneath, which it does not. */
const useColor =
  process.stdout.isTTY === true && !process.env.NO_COLOR && process.env.TERM !== 'dumb'

/* The escape is written as an escape sequence rather than typed as the byte
 * itself. A literal ESC in a source file works and is invisible - which is
 * the problem: it survives no encoding conversion and no tool that rewrites
 * the file, and when it is lost the output turns into visible garbage rather
 * than failing. */
const paint = (code: string) => (text: string) => (useColor ? `\u001b[${code}m${text}\u001b[0m` : text)
const bold = paint('1')
const dim = paint('2')
const red = paint('31')
const green = paint('32')
const yellow = paint('33')
const cyan = paint('36')

/** What a command decided. The number is the process exit code, and it is
 * deliberately narrow: 0 for a clean run, 1 for findings, 2 for being asked to
 * do something impossible. A build that treats "found things" the same as
 * "could not run" cannot be trusted either way. */
type Outcome = 0 | 1 | 2

interface Options {
  readonly root: string
  readonly write: boolean
  readonly json: boolean
  readonly positional: readonly string[]
}

function parseOptions(argv: readonly string[]): Options {
  const positional: string[] = []
  let root = process.cwd()
  let write = false
  let json = false

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]!
    if (arg === '--write') {
      write = true
    } else if (arg === '--json') {
      json = true
    } else if (arg === '--cwd') {
      const value = argv[i + 1]
      if (value) {
        root = resolve(value)
        i += 1
      }
    } else if (arg.startsWith('--cwd=')) {
      root = resolve(arg.slice('--cwd='.length))
    } else if (!arg.startsWith('-')) {
      positional.push(arg)
    }
  }

  return { root, write, json, positional }
}

function reportCheck(findings: readonly Finding[], options: Options, accents: number): Outcome {
  const ambiguous = findings.filter((finding) => finding.replacement?.kind === 'ambiguous').length
  const stock = findings.filter((finding) => finding.kind === 'stock').length - ambiguous
  const colors = findings.filter((finding) => finding.kind === 'color').length
  const renamed = findings.filter((finding) => finding.kind === 'renamed').length

  /* What the exit code says, for a person and a machine alike.
   *
   * Ambiguous names alone are not a reason to fail. A project that has fully
   * migrated still reports them - every use of `--accent` is one - and an exit
   * code that treats "correct" as "findings" cannot be put in a build. A renamed
   * name is not one either: it still works, and a minor release that turned a
   * product's build red would be the break the old name exists to prevent. */
  const outcome: Outcome = stock + colors > 0 ? 1 : 0

  if (options.json) {
    process.stdout.write(`${JSON.stringify({ findings, readAsDowels: accents }, null, 2)}\n`)
    return outcome
  }

  /* One line for the `accent` this project means by it, rather than one a use:
   * kilna's report ran to 241 of them, and whatever else it had to say was
   * somewhere among those. */
  const accentNote = () => {
    if (accents === 0) return
    const uses = `${accents} ${accents === 1 ? 'use' : 'uses'} of \`accent\``
    process.stdout.write(`${dim(`${uses} read as dowel's own: this project imports the theme.`)}\n`)
  }

  if (findings.length === 0) {
    process.stdout.write(`${green('Nothing to migrate.')} No stock tokens, no colours written down.\n`)
    accentNote()
    return 0
  }

  /* Grouped by file, because that is the unit a reader fixes in. Within a
   * file the findings are already in line order from the scanner. */
  const byFile = new Map<string, Finding[]>()
  for (const finding of findings) {
    const list = byFile.get(finding.file)
    if (list) list.push(finding)
    else byFile.set(finding.file, [finding])
  }

  for (const [file, list] of byFile) {
    process.stdout.write(`\n${bold(file)}\n`)
    for (const finding of list) {
      /* Four marks. An ambiguous name is not a violation - it is a name this
       * tool cannot judge - and giving it the same mark as a stock token would
       * tell a migrated project it has work to do. A renamed one is not a
       * violation either, only a date. */
      const mark =
        finding.kind === 'color'
          ? yellow('color')
          : finding.kind === 'renamed'
            ? yellow('moved')
            : finding.replacement?.kind === 'ambiguous'
              ? dim('both ')
              : cyan('stock')
      process.stdout.write(`  ${dim(`${finding.line}:${finding.column}`)} ${mark}  ${finding.message}\n`)
    }
  }

  const files = byFile.size

  const parts = [
    `${stock} stock ${stock === 1 ? 'name' : 'names'}`,
    `${colors} raw ${colors === 1 ? 'colour' : 'colours'}`,
  ]
  if (ambiguous > 0) parts.push(`${ambiguous} in both vocabularies`)
  if (renamed > 0) parts.push(`${renamed} renamed`)

  process.stdout.write(
    `\n${bold(String(findings.length))} findings in ${files} file${files === 1 ? '' : 's'}` +
      ` - ${parts.join(', ')}.\n`,
  )

  const rewritable = findings.filter(
    (finding) => finding.kind !== 'color' && finding.replacement?.kind === 'token',
  ).length
  if (rewritable > 0) {
    process.stdout.write(`${dim(`${rewritable} of them can be rewritten: dowel codemod --write`)}\n`)
  }
  if (colors > 0) {
    process.stdout.write(
      `${dim('Colours are not rewritten: which token a colour meant is a decision, not a substitution.')}\n`,
    )
  }
  if (ambiguous > 0) {
    process.stdout.write(
      `${dim('Names in both vocabularies are never rewritten: on a migrated project they are already right.')}\n`,
    )
  }

  accentNote()
  return outcome
}

function commandCheck(options: Options): Outcome {
  if (!existsSync(options.root)) {
    process.stderr.write(`${red('No such directory')}: ${options.root}\n`)
    return 2
  }
  const findings = scanProject(options.root)
  // On the theme, `accent` has only the one meaning: the question the "both"
  // mark asks has been answered by the project's own import.
  if (!onTheTheme(options.root)) return reportCheck(findings, options, 0)
  const kept = findings.filter((finding) => !isDowelsAccent(finding.text))
  return reportCheck(kept, options, findings.length - kept.length)
}

/** One file through the codemod's three tables. */
function rewriteFile(path: string, source: string) {
  const result = rewriteSource(source)
  // Then what Base UI renamed, over the same text: two tables, one pass each,
  // and neither one's names can be the other's.
  const baseUi = rewriteBaseUi(result.source)
  // And what dowel itself renamed. Not in a file that defines the tokens: its
  // old names are the alias keeping every other file working.
  const definesTheme = path.endsWith('.css') && /--accent-base\s*:/.test(source)
  const moved = definesTheme ? { source: baseUi.source, edits: [] } : rewriteRenamed(baseUi.source)
  return { result, baseUi, moved }
}

/** How many names in a file Base UI or dowel has moved. A stock shadcn name is
 * not counted: that is a migration, and no upgrade brought it. */
function renamesIn(path: string): number {
  try {
    const { baseUi, moved } = rewriteFile(path, readFileSync(path, 'utf8'))
    return baseUi.edits.length + moved.edits.length
  } catch {
    return 0
  }
}

function commandCodemod(options: Options): Outcome {
  if (!existsSync(options.root)) {
    process.stderr.write(`${red('No such directory')}: ${options.root}\n`)
    return 2
  }

  const touched: { file: string; changes: number; edits: { line: number; from: string; to: string }[] }[] = []
  const skipped: { file: string; line: number; name: string; note: string }[] = []
  const renamedInBaseUi: { file: string; line: number; from: string; to: string }[] = []
  let total = 0
  const onTheme = onTheTheme(options.root)

  for (const path of collectFiles(options.root)) {
    let source: string
    try {
      source = readFileSync(path, 'utf8')
    } catch {
      continue
    }

    const name = relative(options.root, path).split(sep).join('/')
    const { result, baseUi, moved } = rewriteFile(path, source)
    for (const entry of result.skipped) {
      if (!onTheme || !isDowelsAccent(entry.name)) skipped.push({ file: name, ...entry })
    }
    const changes = result.changes.length + baseUi.edits.length + moved.edits.length
    if (changes === 0) continue

    total += changes
    // Line by line, in the order they stand in the file: the plan a person
    // reads before `--write`, and what the run did after it.
    const edits = [...result.changes, ...baseUi.edits, ...moved.edits].sort((a, b) => a.line - b.line)
    touched.push({ file: name, changes, edits })
    for (const edit of baseUi.edits) renamedInBaseUi.push({ file: name, ...edit })
    if (options.write) writeFileSync(path, moved.source)
  }

  if (options.json) {
    process.stdout.write(
      `${JSON.stringify({ written: options.write, touched, skipped, baseUi: renamedInBaseUi }, null, 2)}\n`,
    )
    return 0
  }

  if (total === 0) {
    process.stdout.write(`${green('Nothing to rewrite.')} No stock token names, nothing Base UI or dowel has renamed.\n`)
  } else {
    for (const entry of touched) {
      process.stdout.write(`  ${bold(entry.file)} ${dim(`${entry.changes} renamed`)}\n`)
      for (const edit of entry.edits) {
        process.stdout.write(`    ${dim(String(edit.line).padStart(4))}  ${edit.from} ${dim('->')} ${edit.to}\n`)
      }
    }
    // Base UI's renames by name: fewer, and each a reason to read the file's
    // behaviour as well as its spelling.
    const renames = [...new Set(renamedInBaseUi.map((edit) => `${edit.from} -> ${edit.to}`))]
    if (renames.length > 0) process.stdout.write(`\n${cyan('Base UI')} ${renames.join(', ')}\n`)
    const verb = options.write ? 'Rewrote' : 'Would rewrite'
    process.stdout.write(
      `\n${verb} ${bold(String(total))} ${total === 1 ? 'name' : 'names'} in ${touched.length} file${
        touched.length === 1 ? '' : 's'
      }.\n`,
    )
    if (!options.write) {
      process.stdout.write(`${dim('Nothing was written. Run again with --write.')}\n`)
    }
  }

  /* The names deliberately left alone. These are why a run can finish and the
   * migration still not be done, so they are printed even on a clean run.
   *
   * The heading does not say why, because there are two different whys - a
   * name dowel has no equivalent for, and a name that exists in both
   * vocabularies and is probably already right. Each entry carries its own
   * reason; a single heading claiming one of them would be wrong half the
   * time, and it was: it told a migrated project that `--accent` had no
   * equivalent. */
  if (skipped.length > 0) {
    const names = [...new Set(skipped.map((entry) => entry.name))].sort()
    process.stdout.write(`\n${yellow('Left alone')} - each with its reason:\n`)
    for (const name of names) {
      const note = skipped.find((entry) => entry.name === name)!.note
      const count = skipped.filter((entry) => entry.name === name).length
      process.stdout.write(`  ${bold(name)} ${dim(`(${count})`)} - ${note}\n`)
    }
  }

  return 0
}

/** Where the registry's own texts say the primitives are. `shadcn add` writes
 * the project's `ui` alias in its place; a copy is compared with it put back. */
const REGISTRY_ALIAS = '@/components/ui'

function uiAlias(root: string): string {
  try {
    const config = JSON.parse(readFileSync(resolve(root, 'components.json'), 'utf8')) as ProjectFacts['componentsConfig']
    return config?.aliases?.ui ?? REGISTRY_ALIAS
  } catch {
    return REGISTRY_ALIAS
  }
}

/** The text the installed registry serves for an item. */
function contentOf(catalogue: Catalogue, name: string): string | undefined {
  const file = catalogue.items.find((item) => item.name === name)?.files?.[0]
  return (file as { content?: string } | undefined)?.content
}

/** What has been copied in from the registry, and what sits among the copies
 * looking like one without being one.
 *
 * A copy is recognised by its file name matching a catalogue item, and then by
 * one of two things. Either it imports the package - the name alone would
 * claim every `button.tsx` ever written - or it sits in a directory that holds
 * a copy which does. The second half is what the first missed: `calendar-math`
 * is pure functions and imports nothing from `dowel-ui`, and neither do ten
 * other helpers the set ships, so a project's copy of one drifted from the
 * registry and `diff` never said so. A helper is copied into the same
 * directory as the component that imports it, which is how it is known.
 *
 * `local` is the other direction: a file named the way the registry names
 * things - lower case, hyphenated - in a directory of copies, with no twin in
 * the catalogue. kilna kept its popup layer that way, as `layer.tsx` beside
 * the copies, and seven of them were patched to import it. Such a file is
 * allowed; not being told it is there is how the copies it patched came to
 * differ from the registry with no one able to say why.
 *
 * A block is claimed more carefully. Its name is a screen's - `login-screen` -
 * and a product writes one of its own by that name, over the same primitives:
 * it is a copy when it imports the package, or is a released text. */
function findCopies(root: string, catalogue: Catalogue): { installed: Copy[]; local: string[] } {
  /* A copy made under a name the registry has since moved is still a copy, of
   * the item it became. */
  const movedTo = new Map(
    deprecations.filter((row) => row.kind === 'item').map((row) => [row.from, row.to]),
  )
  const componentNames = new Set([
    ...catalogue.items.filter((item) => item.type === 'registry:ui').map((item) => item.name),
    ...movedTo.keys(),
  ])
  const blockNames = new Set(catalogue.items.filter((item) => item.type === 'registry:block').map((item) => item.name))
  const history = readHistory(root)
  const alias = uiAlias(root)
  const files = collectFiles(root).filter((path) => path.endsWith('.tsx'))
  const baseOf = (path: string) => path.slice(path.lastIndexOf(sep) + 1).replace(/\.tsx$/, '')
  const dirOf = (path: string) => path.slice(0, path.lastIndexOf(sep))

  const named = files
    .filter((path) => componentNames.has(baseOf(path)))
    .map((path) => ({ path, name: baseOf(path), source: readFileSync(path, 'utf8') }))
  const copyDirs = new Set(named.filter((copy) => copy.source.includes('dowel-ui')).map((copy) => dirOf(copy.path)))

  const pathOf = (path: string) => relative(root, path).split(sep).join('/')
  const installed: Copy[] = named
    .filter((copy) => copy.source.includes('dowel-ui') || copyDirs.has(dirOf(copy.path)))
    .map(({ name, path, source }) => ({ name: movedTo.get(name) ?? name, path: pathOf(path), source }))
  for (const path of files) {
    const name = baseOf(path)
    if (!blockNames.has(name)) continue
    const source = readFileSync(path, 'utf8').replaceAll(`'${alias}/`, `'${REGISTRY_ALIAS}/`)
    const released = () => {
      const text = contentOf(catalogue, name)
      return text !== undefined && standingOf(source, text, history?.[name]).kind !== 'edited'
    }
    if (source.includes('dowel-ui') || released()) installed.push({ name, path: pathOf(path), source })
  }

  const local = files
    .filter((path) => copyDirs.has(dirOf(path)))
    .filter((path) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(baseOf(path)))
    .filter((path) => !componentNames.has(baseOf(path)) && !blockNames.has(baseOf(path)))
    .map(pathOf)
    .sort()

  return { installed, local }
}

/** Gather what `doctor` needs from a project on disk. */
function readProject(root: string): ProjectFacts {
  const readJson = (path: string): Record<string, unknown> | undefined => {
    const full = resolve(root, path)
    if (!existsSync(full)) return undefined
    try {
      return JSON.parse(readFileSync(full, 'utf8')) as Record<string, unknown>
    } catch {
      return undefined
    }
  }

  const manifest = readJson('package.json') as ProjectFacts['manifest']
  const installedManifest = readJson('node_modules/dowel-ui/package.json') as
    | { version?: string }
    | undefined

  const stylesheets = collectFiles(root)
    .filter((path) => path.endsWith('.css'))
    .map((path) => ({
      path: relative(root, path).split(sep).join('/'),
      source: readFileSync(path, 'utf8'),
    }))

  const catalogue = readCatalogue(root)

  const installedComponents = catalogue ? findCopies(root, catalogue).installed : []

  return {
    root,
    manifest,
    installedVersion: installedManifest?.version,
    stylesheets,
    componentsConfig: readJson('components.json') as ProjectFacts['componentsConfig'],
    catalogue,
    installedComponents,
  }
}

function commandDoctor(options: Options): Outcome {
  if (!existsSync(options.root)) {
    process.stderr.write(`${red('No such directory')}: ${options.root}\n`)
    return 2
  }

  const findings: Diagnosis[] = diagnose(readProject(options.root))

  if (options.json) {
    process.stdout.write(`${JSON.stringify({ findings }, null, 2)}\n`)
    return findings.some((finding) => finding.severity === 'problem') ? 1 : 0
  }

  if (findings.length === 0) {
    process.stdout.write(`${green('The installation is coherent.')}\n`)
    return 0
  }

  for (const finding of findings) {
    const mark = finding.severity === 'problem' ? red('problem') : yellow('note   ')
    process.stdout.write(`${mark} ${bold(finding.check)}  ${finding.message}\n`)
    if (finding.fix) process.stdout.write(`        ${dim(finding.fix)}\n`)
  }

  const problems = findings.filter((finding) => finding.severity === 'problem').length
  return problems > 0 ? 1 : 0
}

function commandDiff(options: Options): Outcome {
  const root = options.root
  const catalogue: Catalogue | undefined = readCatalogue(root)
  if (!catalogue) {
    process.stderr.write(
      `${red('No catalogue')}: dowel-ui is not installed here, so there is nothing to compare against.\n`,
    )
    return 2
  }

  const facts = readProject(root)
  const wanted = options.positional[0]
  const targets = wanted
    ? facts.installedComponents.filter((component) => component.name === wanted)
    : facts.installedComponents

  if (wanted && targets.length === 0) {
    process.stderr.write(`${red('Not found')}: no component named ${bold(wanted)} in this project.\n`)
    return 2
  }

  const history = readHistory(root)
  const changed: { name: string; standing?: Standing['kind']; since?: string; hunks: ReturnType<typeof hunks> }[] = []
  for (const component of targets) {
    const upstream = contentOf(catalogue, component.name)
    if (upstream === undefined) continue
    if (!differs(upstream, component.source)) continue
    // A package from before the texts were told apart cannot say which of the
    // two this is, and then nothing here does.
    const standing = history === undefined ? undefined : standingOf(component.source, upstream, history[component.name])
    changed.push({
      name: component.name,
      ...(standing === undefined ? {} : { standing: standing.kind }),
      ...(standing?.kind === 'behind' ? { since: standing.since } : {}),
      hunks: hunks(diffLines(upstream, component.source)),
    })
  }

  // Asked about one component, the answer is about that one; the files
  // around it are a question about the whole directory.
  const local = wanted ? [] : findCopies(root, catalogue).local

  if (options.json) {
    process.stdout.write(`${JSON.stringify({ changed, local }, null, 2)}\n`)
    return 0
  }

  /* Printed whatever the diff says, including when every copy matches: a
   * local file among the copies is exactly what makes "unchanged" true of the
   * copies and misleading about the directory. */
  const reportLocal = () => {
    if (local.length === 0) return
    process.stdout.write(
      `\n${yellow('Not from the registry')} - named like a copy, with no twin in the catalogue:\n`,
    )
    for (const path of local) process.stdout.write(`  ${bold(path)}\n`)
    process.stdout.write(
      `${dim('Yours to keep. A copy that imports one of these differs from the registry because of it.')}\n`,
    )
  }

  /* Nothing to compare is not the same as nothing differing. "0 components
   * match the registry" reads as reassurance about work that never happened -
   * found by running the published command against a project with no
   * components in it. */
  if (targets.length === 0) {
    process.stdout.write(
      `${dim('No dowel components in this project, so there is nothing to compare.')}\n`,
    )
    return 0
  }

  if (changed.length === 0) {
    const scope = wanted ? bold(wanted) : `${targets.length} component${targets.length === 1 ? '' : 's'}`
    process.stdout.write(`${green('Unchanged')}: ${scope} ${targets.length === 1 ? 'matches' : 'match'} the registry.\n`)
    reportLocal()
    return 0
  }

  /* A copy nobody touched has nothing of this project's in it to show: its
   * difference is the registry's own news, and `update` is the answer to it.
   * Asked about by name, it is printed all the same. */
  const behind = changed.filter((component) => component.standing === 'behind')
  const shown = wanted ? changed : changed.filter((component) => component.standing !== 'behind')
  for (const component of shown) {
    const note =
      component.since === undefined
        ? '- registry above, yours below'
        : `- untouched since ${component.since}: registry above, yours below`
    process.stdout.write(`\n${bold(component.name)} ${dim(note)}\n`)
    for (const hunk of component.hunks) {
      process.stdout.write(dim(`  @@ registry ${hunk.fromLine}, yours ${hunk.toLine} @@\n`))
      for (const line of hunk.lines) {
        if (line.kind === 'same') process.stdout.write(dim(`     ${line.text}\n`))
        else if (line.kind === 'removed') process.stdout.write(red(`   - ${line.text}\n`))
        else process.stdout.write(green(`   + ${line.text}\n`))
      }
    }
  }

  if (!wanted && behind.length > 0) {
    process.stdout.write(`\n${cyan('Behind')} - released texts nobody here has changed:\n`)
    for (const { name, since } of behind) process.stdout.write(`  ${bold(name)} ${dim(`untouched since ${since}`)}\n`)
  }

  process.stdout.write(
    `\n${bold(String(changed.length))} of ${targets.length} ${
      targets.length === 1 ? 'component differs' : 'components differ'
    } from the registry.\n`,
  )
  if (shown.some((component) => component.standing !== 'behind')) {
    process.stdout.write(`${dim('That is allowed - a copied component is yours. Nothing here merges anything.')}\n`)
  }
  if (behind.length > 0) {
    process.stdout.write(`${dim(`${behind.length} can be taken again as they are: dowel update`)}\n`)
  }
  reportLocal()
  return 0
}

/** What the project would type to add a package, by the lock file it keeps -
 * its own, or the one of the workspace it stands in. */
function addCommand(root: string): string {
  const locks = [
    ['pnpm-lock.yaml', 'pnpm add'],
    ['yarn.lock', 'yarn add'],
    ['bun.lock', 'bun add'],
    ['bun.lockb', 'bun add'],
    ['package-lock.json', 'npm install'],
  ] as const
  for (let directory = root; ; directory = resolve(directory, '..')) {
    const found = locks.find(([lock]) => existsSync(resolve(directory, lock)))
    if (found) return found[1]
    if (directory === resolve(directory, '..')) return 'npm install'
  }
}

/** Every package the manifest lists, and the version of each that is there. */
function packagesOf(root: string): Map<string, string | undefined> {
  const read = (path: string) => {
    try {
      return JSON.parse(readFileSync(resolve(root, path), 'utf8')) as Record<string, unknown>
    } catch {
      return {}
    }
  }
  const manifest = read('package.json')
  const names = ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies'].flatMap((kind) =>
    Object.keys((manifest[kind] as Record<string, string> | undefined) ?? {}),
  )
  return new Map(names.map((name) => [name, read(`node_modules/${name}/package.json`).version as string | undefined]))
}

const counted = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`

/** Bring the copies nobody changed level with the installed release, and say
 * what comes with them. Prints the whole list; `--write` writes the files. */
function commandUpdate(options: Options): Outcome {
  const root = options.root
  const catalogue = readCatalogue(root)
  if (!catalogue) {
    process.stderr.write(`${red('No catalogue')}: dowel-ui is not installed here, so there is nothing to update to.\n`)
    return 2
  }
  const history = readHistory(root)
  if (!history) {
    process.stderr.write(
      `${red('No history')}: dowel-ui 1.7 or later is not installed here, and which release a copy is from is read from it.\n`,
    )
    return 2
  }

  const copies = findCopies(root, catalogue).installed
  const unknown = options.positional.filter((name) => !copies.some((copy) => copy.name === name))
  if (unknown.length > 0) {
    process.stderr.write(`${red('Not found')}: no component named ${unknown.map(bold).join(', ')} in this project.\n`)
    return 2
  }

  const plan = planUpdate({ catalogue, history, copies, packages: packagesOf(root) }, options.positional)
  // Not in the copies about to be replaced: their new texts have the new names.
  const replaced = new Set(plan.behind.map(({ path }) => resolve(root, path)))
  const renames = collectFiles(root)
    .filter((path) => !replaced.has(path))
    .reduce((count, path) => count + renamesIn(path), 0)
  // What a reader of an upgrade acts on. A refactoring is in `--json`, and in
  // the component's own history.
  const changes = whatChanged(plan.behind).filter(({ type, breaking }) => breaking || ['feat', 'fix', 'perf'].includes(type))

  const version = readProject(root).installedVersion

  const placed = plan.added.filter((item) => item.path !== undefined)
  if (options.write) {
    const alias = uiAlias(root)
    const put = (path: string, text: string) => {
      const full = resolve(root, path)
      const own = text.replaceAll(`'${REGISTRY_ALIAS}/`, `'${alias}/`)
      // The endings of the file it replaces: a checkout on Windows has its own.
      const crlf = existsSync(full) && readFileSync(full, 'utf8').includes('\r\n')
      writeFileSync(full, crlf ? own.replace(/\n/g, '\r\n') : own)
    }
    for (const { path, text } of plan.behind) put(path, text)
    for (const { path, text } of placed) put(path!, text)
  }

  if (options.json) {
    const report = {
      version,
      written: options.write,
      current: plan.current,
      behind: plan.behind,
      edited: plan.edited,
      added: plan.added,
      packages: plan.packages,
      renames,
      changes: whatChanged(plan.behind),
    }
    // Without the texts: whole files are what `--write` is for.
    const plain = (key: string, value: unknown) => (key === 'text' ? undefined : value)
    process.stdout.write(`${JSON.stringify(report, plain, 2)}\n`)
    return 0
  }

  const looked = plan.current.length + plan.behind.length + plan.edited.length
  if (looked === 0) {
    process.stdout.write(`${dim('No dowel components in this project, so there is nothing to update.')}\n`)
    return 0
  }

  const say = (line = '') => process.stdout.write(`${line}\n`)
  const width = Math.max(0, ...[...plan.behind, ...plan.edited, ...plan.added].map(({ name }) => name.length))
  const named = (name: string) => `  ${bold(name)}${' '.repeat(width - name.length)}`
  const few = (names: readonly string[], most = 4) =>
    names.length <= most ? names.join(', ') : `${names.slice(0, most - 1).join(', ')} and ${names.length - most + 1} more`

  say(
    `${counted(looked, 'copy', 'copies')} against dowel-ui ${version ?? ''}: ` +
      `${plan.current.length} current, ${plan.behind.length} behind, ${plan.edited.length} edited here.`,
  )

  if (plan.behind.length > 0) {
    say(`\n${cyan(options.write ? 'Replaced' : 'Replace')} ${dim('- nobody here has changed these')}`)
    for (const { name, since } of plan.behind) say(`${named(name)}  ${dim(`as of ${since}`)}`)
  }
  if (plan.added.length > 0) {
    say(`\n${cyan(options.write ? 'Added' : 'Add')} ${dim('- what the new texts import')}`)
    for (const { name, path, neededBy } of plan.added) {
      const where = path ?? 'no directory of copies to put it in: shadcn add it'
      say(`${named(name)}  ${dim(`for ${few(neededBy)}: ${where}`)}`)
    }
  }
  if (plan.edited.length > 0) {
    say(`\n${yellow('Left alone')} ${dim('- yours, with changes of your own: dowel diff <name>')}`)
    for (const { name, added, removed } of plan.edited) say(`${named(name)}  ${green(`+${added}`)} ${red(`-${removed}`)}`)
  }
  if (changes.length > 0) {
    say(`\n${cyan('What changed')}`)
    for (const { version, type, breaking, summary, names } of changes) {
      say(`  ${dim(version)}  ${type}${breaking ? red('!') : ''}: ${summary} ${dim(`(${few(names)})`)}`)
    }
  }

  const left = [
    ...(plan.packages.length > 0 ? [`${addCommand(root)} ${plan.packages.join(' ')}`] : []),
    ...(renames > 0 ? [`npx dowel codemod --write   ${dim(counted(renames, 'name that has moved', 'names that have moved'))}`] : []),
  ]
  if (left.length > 0) {
    say(`\n${cyan('Then')}`)
    for (const line of left) say(`  ${line}`)
  }

  const files = plan.behind.length + placed.length
  say()
  if (files === 0) say(green(plan.edited.length > 0 ? 'Nothing to take again.' : 'Every copy is current.'))
  else if (options.write) say(`${green('Wrote')} ${counted(files, 'file')}. The type checker and the linter say what your own code makes of them.`)
  else say(dim('Nothing was written. Run again with --write.'))
  return 0
}

/** Whether a newer release is out, and which of this project's copies it
 * changed. The only command that asks the network. Exits with 1 when there is
 * something to take, as `npm outdated` does. */
async function commandOutdated(options: Options, ask?: typeof fetch): Promise<Outcome> {
  const catalogue = readCatalogue(options.root)
  const installed = readProject(options.root).installedVersion
  if (!catalogue || installed === undefined) {
    process.stderr.write(`${red('Not installed')}: there is no dowel-ui here to compare with what is published.\n`)
    return 2
  }

  let published: Published
  try {
    published = await askPublished(installed, ask)
  } catch (error) {
    process.stderr.write(`${red('Could not ask')}: ${error instanceof Error ? error.message : String(error)}.\n`)
    return 2
  }

  const copies = [...new Set(findCopies(options.root, catalogue).installed.map((copy) => copy.name))].sort()
  const changed = copies.flatMap((name) => {
    const missed = published.since[name]
    return missed === undefined ? [] : [{ name, missed }]
  })
  const newer = Object.keys(published.since).length > 0 || published.version !== installed
  if (options.json) {
    process.stdout.write(`${JSON.stringify({ installed, published: published.version, changed }, null, 2)}\n`)
    return newer ? 1 : 0
  }

  if (!newer) {
    process.stdout.write(`${green('Up to date')}: dowel-ui ${installed} is the version that is out.\n`)
    return 0
  }
  process.stdout.write(`dowel-ui ${bold(published.version)} is out, and ${installed} is installed here.\n`)
  if (changed.length === 0) {
    process.stdout.write(`${dim(`None of the ${counted(copies.length, 'copy', 'copies')} here changed in between.`)}\n`)
  } else {
    process.stdout.write(`\n${cyan('Changed since')} - ${changed.length} of the ${counted(copies.length, 'copy', 'copies')} here:\n`)
    for (const { name, missed } of changed) {
      process.stdout.write(`  ${bold(name)} ${dim(missed.map((release) => release.version).reverse().join(', '))}\n`)
    }
  }
  process.stdout.write(`\n${cyan('Then')}\n  ${addCommand(options.root)} dowel-ui@latest\n  npx dowel update\n`)
  return 1
}

/** VS Code snippets for the components this project has copied, read from
 * the props the installed package recorded - so what a snippet asks for is
 * what that version of the component requires. Prints what it would write;
 * `--write` writes it. */
function commandSnippets(options: Options): Outcome {
  const root = options.root
  const propsPath = resolve(root, 'node_modules/dowel-ui/dist/props.json')
  if (!existsSync(propsPath)) {
    process.stderr.write(
      `${red('No props')}: dowel-ui 0.41 or later is not installed here, and the snippets are read from it.\n`,
    )
    return 2
  }
  const catalogue = JSON.parse(readFileSync(propsPath, 'utf8')) as PropsCatalogue
  const facts = readProject(root)
  const items = facts.installedComponents.map((component) => component.name)
  if (items.length === 0) {
    process.stdout.write(`${dim('No dowel components in this project, so there is nothing to write snippets for.')}\n`)
    return 0
  }

  // There is a catalogue: the components above were found by it.
  const described = new Map(facts.catalogue!.items.map(({ name, description }) => [name, description]))
  const snippets = snippetsFor(catalogue, items, described)
  const target = '.vscode/dowel.code-snippets'
  if (options.json) {
    process.stdout.write(`${JSON.stringify({ target, snippets }, null, 2)}\n`)
    return 0
  }

  const names = Object.values(snippets).map((snippet) => snippet.prefix)
  const count = `${names.length} snippet${names.length === 1 ? '' : 's'} for ${items.length} component${items.length === 1 ? '' : 's'}`
  if (!options.write) {
    process.stdout.write(`${bold(target)} would hold ${count}:\n  ${names.join('  ')}\n`)
    process.stdout.write(`${dim('Run again with --write to write it.')}\n`)
    return 0
  }
  mkdirSync(resolve(root, '.vscode'), { recursive: true })
  writeFileSync(resolve(root, target), snippetsFile(snippets, facts.installedVersion))
  process.stdout.write(`${green('Wrote')} ${bold(target)}: ${count}. Type ${bold('dw-')} in a .tsx file.\n`)
  return 0
}

const USAGE = `dowel - migration tools for the lacodda design system

  dowel check               What in this project is not on the dowel vocabulary
  dowel codemod [--write]   Rewrite stock shadcn token names, and what Base UI or dowel renamed
  dowel doctor              Whether this project's dowel installation is coherent
  dowel diff [component]    How a copied component differs from the registry's
  dowel update [component]  Bring the copies nobody changed level with this release
  dowel outdated            Whether a newer release is out, and which copies it changed
  dowel snippets [--write]  Editor snippets for the components this project has

Options
  --cwd <dir>   Look at this directory instead of the current one
  --json        Machine-readable output
  --write       update, codemod and snippets: actually write the files

Everything reads the catalogue inside the installed package; only outdated asks
the network. https://lacodda.github.io/dowel/guides/migration/
`

/** `--help` asks for the usage wherever it stands, and is an answer rather than
 * a mistake. */
const asksHelp = (argv: readonly string[]) => argv.includes('--help') || argv.includes('-h')

/** Any command, the one that asks the network included. What the executable
 * runs; `run` is every command that answers from the installed package. */
export async function main(argv: readonly string[], ask?: typeof fetch): Promise<Outcome> {
  const command = argv.find((arg) => !arg.startsWith('-'))
  if (command !== 'outdated' || asksHelp(argv)) return run(argv)
  return commandOutdated(parseOptions(argv.filter((arg) => arg !== command)), ask)
}

export function run(argv: readonly string[]): Outcome {
  const command = asksHelp(argv) ? 'help' : argv.find((arg) => !arg.startsWith('-'))
  const options = parseOptions(argv.filter((arg) => arg !== command))

  switch (command) {
    case 'check':
      return commandCheck(options)
    case 'codemod':
      return commandCodemod(options)
    case 'doctor':
      return commandDoctor(options)
    case 'diff':
      return commandDiff(options)
    case 'update':
      return commandUpdate(options)
    case 'snippets':
      return commandSnippets(options)
    case 'help':
    case undefined:
      process.stdout.write(USAGE)
      return command === undefined ? 2 : 0
    default:
      process.stderr.write(`${red('Unknown command')}: ${command}\n\n${USAGE}`)
      return 2
  }
}
