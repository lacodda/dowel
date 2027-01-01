import type { Catalogue } from './doctor.js'
import { diffLines } from './diff.js'
import { compareVersions } from './outdated.js'
import { standingOf, type Release, type ReleaseHistory } from './standing.js'

/*
 * What bringing a project's copies level would take.
 *
 * An upgrade of the package leaves the copies where they were, and bringing
 * them along was the same afternoon every time: compare each with the
 * registry, decide which differences are the product's, run `shadcn add
 * --overwrite` for the rest, find out from the type checker which sibling or
 * package the new text asks for, and add that too. All of it can be known
 * before anything is written, so it is one list, and writing is a second
 * step.
 *
 * An edited copy is never written over and never merged. It is named with the
 * size of its edit, and `dowel diff <name>` shows the rest.
 */

/** A copy found in the project. */
export interface Copy {
  readonly name: string
  /** Relative to the project's root, with forward slashes. */
  readonly path: string
  readonly source: string
}

export interface UpdatePlan {
  readonly current: readonly string[]
  /** Untouched copies of an older release, and the text to put in their place. */
  readonly behind: readonly {
    readonly name: string
    readonly path: string
    readonly since: string
    readonly missed: readonly Release[]
    readonly text: string
  }[]
  readonly edited: readonly { readonly name: string; readonly path: string; readonly added: number; readonly removed: number }[]
  /** Items the new texts import that the project does not have. `path` is
   * absent when there is no directory of copies to put it in. */
  readonly added: readonly {
    readonly name: string
    readonly path?: string
    readonly neededBy: readonly string[]
    readonly text: string
  }[]
  /** npm packages the new texts import that the project does not have, or has
   * in an older version than the texts were written against. */
  readonly packages: readonly string[]
}

type Item = Catalogue['items'][number] & {
  readonly registryDependencies?: readonly string[]
  readonly files?: readonly { readonly path: string; readonly content?: string }[]
}

/** `https://…/r/layer.json` and `@dowel/layer` are both `layer`. */
const itemName = (dependency: string) => dependency.slice(dependency.lastIndexOf('/') + 1).replace(/\.json$/, '')

/** `@base-ui/react@^1.2.0` without its range. */
export const packageName = (dependency: string) => dependency.replace(/(?<=.)@[^@/]*$/, '')

/** Whether an installed version is what a caret range asks for. A range of any
 * other shape, and a version that cannot be read, are taken for enough: this
 * asks to install something only when it knows it is missing. */
export function enough(version: string | undefined, range: string): boolean {
  const wanted = /^\^(\d+\.\d+\.\d+)/.exec(range)?.[1]
  const have = /^\d+\.\d+\.\d+/.exec(version ?? '')?.[0]
  return wanted === undefined || have === undefined || compareVersions(have, wanted) >= 0
}

/** The directory most of these are in. */
function home(copies: readonly Copy[]): string | undefined {
  const counts = new Map<string, number>()
  for (const { path } of copies) {
    const directory = path.slice(0, path.lastIndexOf('/') + 1)
    counts.set(directory, (counts.get(directory) ?? 0) + 1)
  }
  return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0]
}

/** The plan for a whole project, or for the copies named in `only` and what
 * they stand on: a Dialog taken from a new release imports what the Layer of
 * that release exports. */
export function planUpdate(facts: {
  readonly catalogue: Catalogue
  readonly history: ReleaseHistory
  readonly copies: readonly Copy[]
  /** Every package the project's manifest lists, of any kind, and the version
   * of it that is installed, if it is. */
  readonly packages: ReadonlyMap<string, string | undefined>
}, only: readonly string[] = []): UpdatePlan {
  const items = new Map(facts.catalogue.items.map((item) => [item.name, item as Item]))
  const textOf = (name: string) => items.get(name)?.files?.[0]?.content

  const chosen = new Set(only)
  for (const name of chosen) {
    for (const dependency of items.get(name)?.registryDependencies ?? []) chosen.add(itemName(dependency))
  }

  const current: string[] = []
  const behind: UpdatePlan['behind'][number][] = []
  const edited: UpdatePlan['edited'][number][] = []

  for (const { name, path, source } of facts.copies) {
    if (chosen.size > 0 && !chosen.has(name)) continue
    const text = textOf(name)
    if (text === undefined) continue
    const standing = standingOf(source, text, facts.history[name])
    if (standing.kind === 'current') {
      current.push(name)
    } else if (standing.kind === 'behind') {
      behind.push({ name, path, since: standing.since, missed: standing.missed, text })
    } else {
      const marked = diffLines(text, source)
      edited.push({
        name,
        path,
        added: marked.filter((line) => line.kind === 'added').length,
        removed: marked.filter((line) => line.kind === 'removed').length,
      })
    }
  }

  /* What the new texts import, and what that imports in turn. An edited copy
   * is not asked: what it imports is the product's own business. */
  const have = new Set(facts.copies.map((copy) => copy.name))
  const needed = new Map<string, Set<string>>()
  const queue = behind.map(({ name }) => name)
  for (let name = queue.shift(); name !== undefined; name = queue.shift()) {
    for (const dependency of items.get(name)?.registryDependencies ?? []) {
      const wanted = itemName(dependency)
      if (have.has(wanted) || textOf(wanted) === undefined) continue
      if (!needed.has(wanted)) {
        needed.set(wanted, new Set())
        queue.push(wanted)
      }
      needed.get(wanted)!.add(name)
    }
  }

  const blocks = new Set(facts.catalogue.items.filter((item) => item.type === 'registry:block').map((item) => item.name))
  const directory = {
    ui: home(facts.copies.filter((copy) => !blocks.has(copy.name))),
    block: home(facts.copies.filter((copy) => blocks.has(copy.name))),
  }
  const added = [...needed]
    .map(([name, by]) => {
      const into = blocks.has(name) ? directory.block : directory.ui
      return {
        name,
        ...(into === undefined ? {} : { path: `${into}${name}.tsx` }),
        neededBy: [...by].sort(),
        text: textOf(name)!,
      }
    })
    .sort((a, b) => a.name.localeCompare(b.name))

  const packages = new Set<string>()
  for (const { name } of [...behind, ...added]) {
    for (const dependency of items.get(name)?.dependencies ?? []) {
      const wanted = packageName(dependency)
      // The package itself is where this list came from.
      if (wanted === 'dowel-ui') continue
      const range = dependency.slice(wanted.length + 1)
      if (!facts.packages.has(wanted) || !enough(facts.packages.get(wanted), range)) packages.add(dependency)
    }
  }

  const byName = (a: { readonly name: string }, b: { readonly name: string }) => a.name.localeCompare(b.name)
  return {
    current: current.sort(),
    behind: behind.sort(byName),
    edited: edited.sort(byName),
    added,
    packages: [...packages].sort(),
  }
}

/** What the releases these copies missed did, told once each: a change to the
 * theme of the set touches twenty files and is one thing to read. */
export function whatChanged(
  behind: readonly { readonly name: string; readonly missed: readonly Release[] }[],
): { version: string; type: string; breaking: boolean; summary: string; names: string[] }[] {
  const byCommit = new Map<string, { version: string; type: string; breaking: boolean; summary: string; names: string[] }>()
  for (const { name, missed } of behind) {
    for (const { version, changes } of missed) {
      for (const { commit, type, breaking, summary } of changes) {
        const told = byCommit.get(commit)
        if (told) told.names.push(name)
        else byCommit.set(commit, { version, type, breaking, summary, names: [name] })
      }
    }
  }
  return [...byCommit.values()].sort(
    (a, b) => compareVersions(a.version, b.version) || Number(b.breaking) - Number(a.breaking),
  )
}
