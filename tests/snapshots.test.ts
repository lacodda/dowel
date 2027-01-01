import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { firstReleases, pinned, snapshots } from '../tools/build-snapshots.mjs'

/*
 * The registry, frozen at each minor.
 *
 * A registry is not a package: nothing in a consumer's lockfile records which
 * version of a component was copied in, so "install what I installed" has no
 * answer unless a version of the registry stays put. `/r/` is always the newest
 * thing built; `/r/v1.6/` is what v1.6.0 shipped, for as long as its tag is.
 */

const root = resolve(import.meta.dirname, '..')
const SITE = 'https://lacodda.github.io/dowel/r'

interface Item {
  name: string
  registryDependencies?: string[]
  files?: { path: string; content: string }[]
}

/** Every file, by its path: `v1.6/button.json`. */
const files = new Map<string, string>()
const read = (path: string) => JSON.parse(files.get(path)!) as Item

beforeAll(() => {
  for (const [path, text] of snapshots(root)) files.set(path, text)
}, 120_000)

const released = (tag: string, name: string) =>
  JSON.parse(execFileSync('git', ['show', `${tag}:docs/public/r/${name}.json`], { cwd: root, encoding: 'utf8' })) as Item

describe('the release a snapshot is taken from', () => {
  it('is the first of its minor, whatever patches followed', () => {
    expect(firstReleases(['v1.10.0', 'v0.2.1', 'v1.9.0', 'v0.2.0', 'v1.9.1', 'next', 'v2.0.0-alpha.1', ''])).toEqual([
      ['v0.2', 'v0.2.0'],
      ['v1.9', 'v1.9.0'],
      ['v1.10', 'v1.10.0'],
    ])
  })
})

describe('a snapshot', () => {
  it('is what the release shipped, not what came after it', () => {
    // v1.6.1 changed ScrollArea's mask.
    const shipped = released('v1.6.0', 'scroll-area').files![0]!.content
    expect(read('v1.6/scroll-area.json').files![0]!.content).toBe(shipped)
    expect(released('v1.6.1', 'scroll-area').files![0]!.content).not.toBe(shipped)
  })

  it('carries every item with the text of every file it writes', () => {
    expect(new Set([...files.keys()].map((path) => path.split('/')[0])).size).toBeGreaterThan(40)
    const empty = [...files.keys()].filter((path) => read(path).files?.some(({ content }) => !content))
    expect(empty).toEqual([])
  })

  it('points inside itself, never back at the moving registry', () => {
    // A pinned Textarea whose sibling is not pinned installs today's Input
    // beside a year-old Textarea - the one arrangement this is here to rule
    // out. The catalogue says the same of each item, so it is held too.
    const strays: string[] = []
    for (const [path, text] of files) {
      const snapshot = path.split('/')[0]!
      for (const [, address] of text.matchAll(new RegExp(`"(${SITE}/[^"]+\\.json)"`, 'g'))) {
        if (!files.has(address!.slice(SITE.length + 1)) || !address!.startsWith(`${SITE}/${snapshot}/`)) strays.push(`${path}: ${address}`)
      }
    }
    expect(strays).toEqual([])
  })

  it('serves what the guide tells a reader to type', () => {
    const guide = readFileSync(resolve(root, 'docs/src/content/docs/guides/registry.mdx'), 'utf8')
    const typed = [...guide.matchAll(new RegExp(`${SITE}/(v[^ \\s]+\\.json)`, 'g'))].map(([, path]) => path!)
    expect(typed.length).toBeGreaterThan(0)
    for (const path of typed) expect(files.has(path), `the guide installs \`${path}\`, which nothing serves`).toBe(true)
  })
})

describe('moving a file into a snapshot', () => {
  it('moves the addresses of other items and nothing else', () => {
    const item = {
      name: 'textarea',
      registryDependencies: [`${SITE}/input.json`],
      files: [{ path: 'ui/textarea.tsx', content: `// see ${SITE}/input.json\n` }],
    }
    expect(JSON.parse(pinned(JSON.stringify(item), 'v1.6'))).toEqual({ ...item, registryDependencies: [`${SITE}/v1.6/input.json`] })
  })
})

describe('the site', () => {
  it('builds the snapshots from the tags, and the repository keeps none', () => {
    const workflow = readFileSync(resolve(root, '.github/workflows/docs.yml'), 'utf8')
    expect(workflow).toContain('node tools/build-snapshots.mjs docs/dist/r')
    // Without the whole history there are no tags to read.
    expect(workflow).toContain('fetch-depth: 0')
    const kept = execFileSync('git', ['ls-files', 'docs/public/r/*/*'], { cwd: root, encoding: 'utf8' })
    expect(kept, 'a snapshot is committed; the tag holds it').toBe('')
  })
})
