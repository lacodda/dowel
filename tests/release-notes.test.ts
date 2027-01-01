import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { History } from '../tools/build-history.mjs'
import { copiesSection, LIMIT, readInputs, screensSection } from '../tools/release-notes.mjs'

/*
 * The pictures a release note carries: what the release added or changed the
 * look of, drawn by the stand, linked at the tag.
 */

const root = resolve(import.meta.dirname, '..')

const change = (type: string) => ({
  type,
  scope: null,
  breaking: false,
  summary: 'x',
  date: '2026-10-11',
  commit: 'abc',
  text: '5626abf0f72e',
})

const HISTORY: History = {
  button: [
    { version: '0.36.0', changes: [change('fix')] },
    { version: '0.4.0', changes: [change('feat')] },
  ],
  frame: [{ version: '0.36.0', changes: [change('feat')] }],
  table: [
    { version: '0.36.0', changes: [change('refactor')] },
    { version: '0.9.0', changes: [change('feat')] },
  ],
  theme: [{ version: '0.36.0', changes: [change('feat')] }],
  input: [{ version: '0.35.0', changes: [change('fix')] }],
}

const TITLES = new Map([
  ['button', 'Button'],
  ['frame', 'Frame'],
  ['table', 'Table'],
])

const pictures = (...names: string[]) => new Set(names.map((name) => `${name}-dark-chromium-linux.png`))

const notes = (history = HISTORY, baselines = pictures('button', 'frame', 'table', 'input')) =>
  screensSection({ tag: 'v0.36.0', history, titles: TITLES, baselines })

describe('what a release note tells a project to do', () => {
  const copied = new Set(['button', 'frame', 'table', 'input'])
  const told = (history = HISTORY) => copiesSection({ tag: 'v0.36.0', history, copied })

  it('names the copies that changed and the command that brings them over', () => {
    const text = told()
    expect(text).toContain('$ npm install dowel-ui@0.36.0\n$ npx dowel update --write\n')
    // A refactor changes the text a project holds, whatever it does to the look.
    expect(text).toContain('Changed: `button`, `table`.')
    expect(text).toContain('New: `frame`.')
  })

  it('leaves out the theme, which comes with the package, and other releases', () => {
    expect(told()).not.toMatch(/theme|input/)
  })

  it('asks for no update when no copy changed', () => {
    const text = told({ theme: HISTORY.theme!, frame: HISTORY.frame! })
    expect(text).toContain('No copied component changed.')
    expect(text).not.toContain('dowel update')
    expect(text).toContain('New: `frame`.')
  })
})

describe('the pictures in a release note', () => {
  it('draws what the release added, first, and what it changed', () => {
    const text = notes()
    expect(text.indexOf('**Frame** - new')).toBeGreaterThan(-1)
    expect(text.indexOf('**Button** - changed')).toBeGreaterThan(text.indexOf('**Frame** - new'))
  })

  it('links each picture at the tag, so the note keeps showing that release', () => {
    expect(notes()).toContain(
      '![Frame](https://raw.githubusercontent.com/lacodda/dowel/v0.36.0/tests/visual/stand.spec.ts-snapshots/frame-dark-chromium-linux.png)',
    )
  })

  it('leaves out a change that cannot have changed the look', () => {
    // A refactor of Table changed nobody's picture.
    expect(notes()).not.toContain('Table')
  })

  it('leaves out what the stand does not draw', () => {
    // The theme has no picture of its own.
    expect(notes()).not.toContain('**theme**')
  })

  it('leaves out what another release changed', () => {
    expect(notes()).not.toContain('Input')
  })

  it('says nothing when nothing looks different', () => {
    expect(notes({ table: HISTORY.table! })).toBe('')
  })

  it('stops at a dozen and names the rest', () => {
    const many: History = {}
    const names = Array.from({ length: LIMIT + 3 }, (_, index) => `item-${String(index).padStart(2, '0')}`)
    for (const name of names) many[name] = [{ version: '0.36.0', changes: [change('feat')] }]
    const text = notes(many, pictures(...names))
    expect(text.match(/!\[/g)).toHaveLength(LIMIT)
    expect(text).toContain('And 3 more:')
  })

  it('reads the real repository for the copies', () => {
    // v1.6.1 changed one component; v1.6.0 the theme and the agents' briefing too.
    const inputs = readInputs(root)
    expect(copiesSection({ tag: 'v1.6.1', ...inputs })).toContain('Changed: `scroll-area`.')
    expect(copiesSection({ tag: 'v1.6.0', ...inputs })).not.toMatch(/`theme`|`agents`/)
  })

  it('reads the real repository', () => {
    // v0.35.0 added ShortcutsDialog and changed Kbd: both have pictures.
    const text = screensSection({ tag: 'v0.35.0', ...readInputs(root) })
    expect(text).toContain('**ShortcutsDialog** - new')
    expect(text).toContain('**Kbd** - changed')
    const workflow = readFileSync(resolve(root, '.github/workflows/release.yml'), 'utf8')
    expect(workflow, 'the release workflow does not append the pictures').toContain('node tools/release-notes.mjs')
  })
})
