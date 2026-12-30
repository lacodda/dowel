// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { expectNoA11yViolations } from '../../tests/a11y'
import { ReleaseNotes, compareVersions, isPrerelease, missedReleases, type Release } from './release-notes'

/** Two lines of releases, as they overlap: day by day, oldest first. */
const RELEASES: Release[] = [
  { version: '1.36.0', released: '2027-01-02' },
  { version: '2.0.0-alpha.1', released: '2027-01-10' },
  { version: '1.37.0', released: '2027-01-14' },
  { version: '2.0.0-alpha.2', released: '2027-01-19' },
  { version: '1.38.0', released: '2027-01-21' },
  { version: '2.0.0-alpha.3', released: '2027-01-26' },
  { version: '1.39.0', released: '2027-02-04' },
  { version: '2.0.0', released: '2027-03-01' },
]

const from = (installed: string, offered: string, releases = RELEASES) =>
  missedReleases(releases, installed, offered).map((release) => release.version)

describe('compareVersions', () => {
  it('orders versions as SemVer does, and not as text', () => {
    const ordered = [
      '1.9.0',
      '1.10.0',
      '1.10.1',
      '2.0.0-1',
      '2.0.0-alpha',
      '2.0.0-alpha.2',
      '2.0.0-alpha.10',
      '2.0.0-alpha.beta',
      '2.0.0-beta.1',
      '2.0.0',
      '2.0.1-alpha.1',
      '2.0.1',
    ]
    expect([...ordered].reverse().sort(compareVersions)).toEqual(ordered)
    for (const version of ordered) expect(compareVersions(version, version)).toBe(0)
  })

  it('takes a `v` and a build for what they are', () => {
    expect(compareVersions('v1.2.0', '1.2.0')).toBe(0)
    expect(compareVersions('1.2.0+windows.5', '1.2.0')).toBe(0)
    expect(compareVersions('2.0.0-alpha.1+7', '2.0.0-alpha.2')).toBeLessThan(0)
  })

  it('does not lose the order over a version that is not one', () => {
    expect([compareVersions('nightly', '1.0.0'), compareVersions('1.0', '1.0.0')]).toEqual([-1, 0])
  })

  it('tells an early build from a release', () => {
    expect(['2.0.0-alpha.1', 'v2.0.0-rc.1', '2.0.0', '2.0.0+build-7'].map(isPrerelease)).toEqual([true, true, false, false])
  })
})

describe('missedReleases', () => {
  it('names every stable release on the way, newest first', () => {
    expect(from('1.36.0', '1.38.0')).toEqual(['1.38.0', '1.37.0'])
  })

  it('leaves the early builds out of the stable channel', () => {
    // Both alphas came out in between and both are greater than 1.36.
    expect(from('1.36.0', '1.39.0')).toEqual(['1.39.0', '1.38.0', '1.37.0'])
  })

  it('names the stable releases that came out between two alphas', () => {
    // 1.38.0 is an older number than what is installed, and is news all the
    // same: the alpha took it in.
    expect(from('2.0.0-alpha.2', '2.0.0-alpha.3')).toEqual(['2.0.0-alpha.3', '1.38.0'])
  })

  it('names the alphas that came out before the stable version somebody leaves', () => {
    // alpha.1 is older than 1.37.0 by the day, and was never in it.
    expect(from('1.37.0', '2.0.0-alpha.2')).toEqual(['2.0.0-alpha.2', '2.0.0-alpha.1'])
  })

  it('goes from an early build to the release it became', () => {
    expect(from('2.0.0-alpha.3', '2.0.0')).toEqual(['2.0.0', '1.39.0'])
  })

  it('stops at what is offered', () => {
    // 1.39.0 came out after alpha.3 and is not in it, though its number is the
    // smaller one; and nothing greater is said to be on the way.
    expect(from('2.0.0-alpha.2', '2.0.0-alpha.3')).not.toContain('1.39.0')
    expect(from('1.36.0', '1.37.0')).toEqual(['1.37.0'])
  })

  it('goes by the number where a day is not known', () => {
    const undated = RELEASES.map(({ version }) => ({ version, released: '' }))
    expect(from('1.36.0', '1.38.0', undated)).toEqual(['1.38.0', '1.37.0'])
    // The installed one is not in the list: it is longer ago than the list goes.
    expect(from('1.30.0', '1.37.0')).toEqual(['1.37.0', '1.36.0'])
  })

  it('has nothing to say to somebody who has the version already', () => {
    expect(from('1.38.0', '1.38.0')).toEqual([])
    expect(from('2.0.0', '2.0.0')).toEqual([])
  })

  it('orders by the day, and by the number within one', () => {
    const sameDay = ['1.0.0', '1.0.2', '1.0.1'].map((version) => ({ version, released: '2027-01-01' }))
    expect(from('0.9.0', '1.0.2', sameDay)).toEqual(['1.0.2', '1.0.1', '1.0.0'])
  })
})

describe('ReleaseNotes', () => {
  const notes = [
    { version: '1.38.0', meta: '21 January', lines: ['Notes in the margin.', 'Syllables in the editor.'] },
    { version: '1.37.0', children: <p>Written as Markdown.</p> },
    { version: '1.36.0', lines: [] },
  ]

  it('gives each release a part of its own, under a heading', async () => {
    await expectNoA11yViolations(<ReleaseNotes releases={notes} />)
    expect(screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent)).toEqual([
      '1.38.021 January',
      '1.37.0',
      '1.36.0',
    ])
    const newest = screen.getByRole('region', { name: '1.38.0' })
    expect(within(newest).getAllByRole('listitem').map((line) => line.textContent)).toEqual(notes[0]!.lines)
    expect(within(screen.getByRole('region', { name: '1.37.0' })).getByText('Written as Markdown.')).toBeDefined()
    // No empty list for a release with nothing to say.
    expect(screen.getAllByRole('list')).toHaveLength(1)
  })

  it('stands where the page puts it', () => {
    render(<ReleaseNotes releases={notes} level={4} className="gap-8" />)
    expect(screen.getAllByRole('heading', { level: 4 })).toHaveLength(3)
    expect(screen.getByRole('region', { name: '1.38.0' }).parentElement!.className).toContain('gap-8')
    expect(screen.getByRole('region', { name: '1.38.0' }).parentElement!.className).not.toContain('gap-3.5')
  })
})
