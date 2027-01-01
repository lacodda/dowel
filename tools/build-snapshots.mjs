/*
 * Every released minor of the registry, frozen: `/r/v1.6/button.json`.
 *
 * A registry is not a package: nothing in a consumer's lockfile records which
 * version of a component was copied in, so "install what I installed" has no
 * answer unless a version of the registry stays put. `/r/` is always the newest
 * build; `/r/v<major>.<minor>/` is the registry as the first release of that
 * minor carried it. Inside it the cross-references point into the same snapshot,
 * so a set installed from one is the set that shipped, down to the sibling a
 * component pulls in.
 *
 * The tag is what never changes, so the tag is what it is read from, when the
 * site is built. The snapshots used to be written by every build and committed,
 * and three releases found a way to put into one what the release did not hold;
 * by v1.6 they were three files of the repository out of four.
 *
 *   node tools/build-snapshots.mjs docs/dist/r
 */
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const defaultRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const REGISTRY = 'docs/public/r'

/** The first release of each minor, oldest first: `[['v1.6', 'v1.6.0'], ...]`.
 * The first and not the newest: a path that never changes cannot follow a
 * patch. */
export function firstReleases(tags) {
  const first = new Map()
  for (const tag of tags) {
    const [, major, minor, patch] = /^v(\d+)\.(\d+)\.(\d+)$/.exec(tag)?.map(Number) ?? []
    if (patch === undefined) continue
    const name = `v${major}.${minor}`
    if (patch < (first.get(name)?.patch ?? Infinity)) first.set(name, { tag, major, minor, patch })
  }
  return [...first].sort(([, a], [, b]) => a.major - b.major || a.minor - b.minor).map(([name, { tag }]) => [name, tag])
}

/** One item or the catalogue, its references moved into the snapshot. */
export function pinned(text, snapshot) {
  const inside = (url) => url.replace(/\/r\/(?=[^/]+\.json$)/, `/r/${snapshot}/`)
  const pin = (item) =>
    item.registryDependencies ? { ...item, registryDependencies: item.registryDependencies.map(inside) } : item
  const document = pin(JSON.parse(text))
  return `${JSON.stringify(document.items ? { ...document, items: document.items.map(pin) } : document, null, 2)}\n`
}

/** What `git cat-file --batch` answered: each object under a header that says
 * its size, or a line saying there is none. */
function* objects(answer) {
  for (let at = 0; at < answer.length; ) {
    const end = answer.indexOf('\n', at)
    const header = answer.toString('utf8', at, end)
    const size = Number(/ blob (\d+)$/.exec(header)?.[1])
    if (Number.isNaN(size) && !header.endsWith(' missing')) throw new Error(`build-snapshots: ${header}`)
    yield Number.isNaN(size) ? undefined : answer.toString('utf8', end + 1, end + 1 + size)
    at = Number.isNaN(size) ? end + 1 : end + 1 + size + 1
  }
}

/** The snapshots as `[path, text]`, one minor after another. */
export function* snapshots(root = defaultRoot) {
  const git = (args, input) => execFileSync('git', args, { cwd: root, input, maxBuffer: 1024 * 1024 * 1024 })
  // Every file of every release through two processes: one for each took
  // minutes.
  const read = (wanted) => [...objects(git(['cat-file', '--batch'], wanted.map(({ tag, name }) => `${tag}:${REGISTRY}/${name}.json\n`).join('')))]

  const releases = firstReleases(git(['tag', '--list', 'v*']).toString().split('\n'))
  if (releases.length === 0) throw new Error('build-snapshots: no release tags here. Check out with `fetch-depth: 0`.')

  const catalogues = read(releases.map(([, tag]) => ({ tag, name: 'registry' })))
  const wanted = releases.flatMap(([snapshot, tag], index) =>
    // The early minors had no registry to freeze.
    catalogues[index] === undefined
      ? []
      : ['registry', ...JSON.parse(catalogues[index]).items.map((item) => item.name)].map((name) => ({ snapshot, tag, name })),
  )
  const texts = read(wanted)
  for (const [index, { snapshot, tag, name }] of wanted.entries()) {
    if (texts[index] === undefined) throw new Error(`build-snapshots: ${tag} lists \`${name}\` and does not hold it`)
    yield [`${snapshot}/${name}.json`, pinned(texts[index], snapshot)]
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const out = process.argv[2]
  if (!out) {
    console.error('usage: node tools/build-snapshots.mjs docs/dist/r')
    process.exit(2)
  }
  const minors = new Set()
  let files = 0
  for (const [path, text] of snapshots()) {
    const target = resolve(out, path)
    mkdirSync(dirname(target), { recursive: true })
    writeFileSync(target, text)
    minors.add(dirname(path))
    files += 1
  }
  console.log(`snapshots: ${files} files of ${minors.size} minors, ${[...minors][0]} to ${[...minors].at(-1)}`)
}
