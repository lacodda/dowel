import { describe, expect, it } from 'vitest'
import { standingOf, textId, type Release } from './standing.js'

/*
 * Telling a copy nobody touched from one the product changed.
 *
 * Wrong one way, a product's own work is written over; wrong the other, every
 * upgrade goes back to being read by eye.
 */

const change = (text: string, commit = text) => ({
  type: 'feat',
  breaking: false,
  summary: commit,
  commit,
  text: textId(text).slice(0, 12),
})
const releases: Release[] = [
  { version: '1.6.0', changes: [change('four\n'), change('three\n')] },
  { version: '1.4.0', changes: [change('two\n')] },
  { version: '1.0.0', changes: [change('one\n')] },
]

describe('the id of a text', () => {
  it('is the one git gives it', () => {
    // `printf 'one\n' | git hash-object --stdin`
    expect(textId('one\n')).toBe('5626abf0f72e58d7a153368ba57db4c673c0e171')
  })

  it('counts bytes and not letters', () => {
    // `printf 'é\n' | git hash-object --stdin`
    expect(textId('é\n')).toBe('c6003325155f475bd7c87731607525dce73be9cf')
  })

  it('is the same after a checkout on Windows', () => {
    expect(textId('one\r\ntwo\r\n')).toBe(textId('one\ntwo\n'))
  })
})

describe('where a copy stands', () => {
  it('is current when it is the text served now', () => {
    expect(standingOf('four\r\n', 'four\n', releases)).toEqual({ kind: 'current' })
  })

  it('is behind when a release shipped it, and names what it missed', () => {
    const standing = standingOf('two\n', 'four\n', releases)
    expect(standing).toMatchObject({ kind: 'behind', since: '1.4.0' })
    expect(standing.kind === 'behind' && standing.missed.map((release) => release.version)).toEqual(['1.6.0'])
  })

  it('knows a text served between two releases, and what came after it in the same one', () => {
    const standing = standingOf('three\n', 'four\n', releases)
    expect(standing).toMatchObject({ kind: 'behind', since: '1.6.0' })
    expect(standing.kind === 'behind' && standing.missed).toEqual([{ version: '1.6.0', changes: [change('four\n')] }])
  })

  it('is edited when no release had it', () => {
    expect(standingOf('two \n', 'four\n', releases)).toEqual({ kind: 'edited' })
  })

  it('is edited when nothing is known of it', () => {
    expect(standingOf('two\n', 'four\n')).toEqual({ kind: 'edited' })
  })

  it('is edited when the history is from before the texts were told apart', () => {
    const old = [{ version: '1.4.0', changes: [{ type: 'feat', breaking: false, summary: 'two', commit: 'two' }] }]
    expect(standingOf('two\n', 'four\n', old)).toEqual({ kind: 'edited' })
  })
})
