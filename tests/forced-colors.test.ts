import { describe, expect, it } from 'vitest'
import { classLists, registrySources, utilityOf } from './classes'

/*
 * A contrast theme keeps every state the set draws.
 *
 * Under forced colours (a Windows contrast theme) the system paints every
 * background Canvas: a checked switch, a chosen tab, the highlighted row of a
 * menu - a state told by its fill alone - looks exactly like its neighbour.
 * The theme's `forced-selected`, `forced-edge`, `forced-fill` and
 * `forced-datum` give such a state a system colour of its own. The browser
 * walk (tests/visual/forced-colors.spec.ts) proves it on the stand; this reads
 * the source, so a primitive that forgets is caught before anything is drawn:
 * wherever a file fills a state through a variant - `data-[checked]:bg-raise`,
 * `aria-selected:bg-accent-soft` - the same file has to say what that state
 * is under forced colours, through the same variant.
 *
 * A state set by a condition (`current && 'bg-accent-soft'`) is read too, where
 * the fill is the accent - which is what the line fills a chosen, current or
 * dropped-on thing with. A neutral fill under a condition is as often a
 * striped row, and those are the walk's.
 */

/** The states a fill can be the only sign of. */
const STATE =
  /^(data-\[(checked|selected|highlighted|pressed|active|in-range)\]|data-(checked|selected|highlighted|pressed|active)|aria-(selected|checked|pressed)|aria-\[(current|selected|checked|pressed)[^\]]*\]):$/

/** `md:data-[checked]:bg-raise` -> `data-[checked]:`: the state a class is
 * drawn in, the last variant before its utility. */
function stateOf(name: string): string | undefined {
  const variants = name.slice(0, name.length - utilityOf(name).length)
  const last = /([^:]+:)$/.exec(variants)?.[1]
  return last !== undefined && STATE.test(last) ? last : undefined
}

interface Use {
  state: string
  at: string
}

function uses(test: (utility: string) => boolean): Map<string, Use[]> {
  const byFile = new Map<string, Use[]>()
  for (const source of registrySources()) {
    const found: Use[] = []
    for (const list of classLists(source)) {
      for (const name of list.classes) {
        const state = stateOf(name)
        if (state !== undefined && test(utilityOf(name))) found.push({ state, at: `${source.file}:${list.line} ${name}` })
      }
    }
    byFile.set(source.file, found)
  }
  return byFile
}

describe('states under forced colours', () => {
  const fills = uses((utility) => /^bg-(?!transparent$|none$)/.test(utility))
  const forced = uses((utility) => /^forced-(selected|edge|fill|datum)$/.test(utility))

  it('finds the states the set fills', () => {
    // Guards the rest: a scanner that found nothing would pass by silence.
    const all = [...fills.values()].flat()
    expect(all.length).toBeGreaterThan(10)
    expect(all.some((use) => use.at.startsWith('ui/switch.tsx') && use.state === 'data-[checked]:')).toBe(true)
  })

  it('gives every filled state a system colour of its own', () => {
    const bare = [...fills].flatMap(([file, found]) => {
      const kept = new Set(forced.get(file)!.map((use) => use.state))
      return found.filter((use) => !kept.has(use.state)).map((use) => use.at)
    })
    expect(bare, 'add the matching `forced-*` utility under the same variant').toEqual([])
  })
})

describe('a thing filled with the accent on a condition', () => {
  const filled = registrySources().flatMap((source) =>
    classLists(source)
      .filter((list) => list.beside !== undefined && list.classes.some((name) => /^bg-accent(-soft)?$/.test(name)))
      .map((list) => ({ at: `${source.file}:${list.line}`, own: list.classes, beside: list.beside! })),
  )

  it('is found where the set has one', () => {
    expect(filled.some(({ at }) => at.startsWith('ui/big-calendar.tsx'))).toBe(true)
    expect(filled.length).toBeGreaterThan(5)
  })

  it('says what it is under forced colours, in the same words or beside them', () => {
    // BigCalendar's today and the tree's selected row were both filled this
    // way and both vanished in a contrast theme: the gate above reads
    // variants, and the walk compared them with a neighbour that differed
    // for another reason. A line the same condition draws - a marked line's
    // rule - is kept by the system in its own ink, and says it too.
    const forced = /^forced-(selected|edge|fill|datum)$/
    const line = /^border(-[trblxyse])?(-\d+)?$/
    const bare = filled.filter(
      ({ own, beside }) => ![...own, ...beside].some((name) => forced.test(name)) && !own.some((name) => line.test(name)),
    )
    expect(bare.map(({ at }) => at)).toEqual([])
  })
})

describe('focus rings', () => {
  it('never lets outline-none hide the ring it sits beside', () => {
    // Tailwind 4 writes `outline-none` (and `outline-hidden`) as an outline
    // style of none, and a `focus-visible:outline-2` only sets a width over
    // that style: the ring is never drawn, in any theme. Leave the style
    // alone - a ring replaces the browser's own outline anyway - or name it
    // in the same state: `focus-visible:outline-solid`.
    const ring = /^focus(-visible|-within)?:/
    const hidden = registrySources().flatMap((source) =>
      classLists(source)
        .filter(
          (list) =>
            list.classes.some((name) => name === 'outline-none' || name === 'outline-hidden') &&
            list.classes.some((name) => ring.test(name) && /^outline(-\d+)?$/.test(utilityOf(name))) &&
            !list.classes.some((name) => ring.test(name) && utilityOf(name) === 'outline-solid'),
        )
        .map((list) => `${source.file}:${list.line}`),
    )
    expect(hidden).toEqual([])
  })
})
