import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

/*
 * Where a copy stands: current, behind, or edited.
 *
 * A component reaches a product word for word, so a copy that differs from the
 * installed registry is one of two quite different things. Either nobody has
 * touched it and the registry moved on, and the only thing to do is take it
 * again; or the product changed it, and it is theirs to merge. Telling them
 * apart by eye means reading every difference, which is what every upgrade
 * before 1.7 came down to - on the line's twelve products, four hundred copies,
 * and not one of them had been edited.
 *
 * The history in the package carries the id of every text the registry has
 * ever served. A copy whose id is in the list is that text and nobody's edit.
 */

/** One release that changed an item, as `dist/history.json` tells it. */
export interface Release {
  readonly version: string
  /** Newest first, as the releases are. */
  readonly changes: readonly {
    readonly type: string
    readonly breaking: boolean
    readonly summary: string
    readonly commit: string
    /** The first digits of the id git gives the text this change left. Absent
     * before 1.7. */
    readonly text?: string
  }[]
}

/** Every item's releases, newest first. */
export type ReleaseHistory = Readonly<Record<string, readonly Release[]>>

export type Standing =
  | { readonly kind: 'current' }
  /** Word for word a text of `since`; `missed` is what has changed it after
   * that, newest first - the rest of that same release too, for a copy taken
   * while it was being made. */
  | { readonly kind: 'behind'; readonly since: string; readonly missed: readonly Release[] }
  | { readonly kind: 'edited' }

const lf = (text: string) => text.replace(/\r\n/g, '\n')

/** The id git gives a text: what the history is written in, and what a
 * checkout on Windows, with its own line endings, still answers the same to. */
export function textId(source: string): string {
  const bytes = Buffer.from(lf(source), 'utf8')
  return createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex')
}

/** How a copy stands against the registry's text and the item's releases. */
export function standingOf(source: string, upstream: string, releases: readonly Release[] = []): Standing {
  if (lf(source) === lf(upstream)) return { kind: 'current' }
  const id = textId(source)
  for (const [at, release] of releases.entries()) {
    const change = release.changes.findIndex(({ text }) => text !== undefined && id.startsWith(text))
    if (change === -1) continue
    const rest = change === 0 ? [] : [{ ...release, changes: release.changes.slice(0, change) }]
    return { kind: 'behind', since: release.version, missed: [...releases.slice(0, at), ...rest] }
  }
  return { kind: 'edited' }
}

/** The history out of the installed package, or undefined when there is none
 * or it is from before the texts were told apart. */
export function readHistory(root: string): ReleaseHistory | undefined {
  const path = resolve(root, 'node_modules/dowel-ui/dist/history.json')
  if (!existsSync(path)) return undefined
  try {
    const history = JSON.parse(readFileSync(path, 'utf8')) as ReleaseHistory
    const known = Object.values(history).some((releases) => releases.some(({ changes }) => changes.some(({ text }) => text)))
    return known ? history : undefined
  } catch {
    return undefined
  }
}
