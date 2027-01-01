/*
 * The history of every item in the registry, read from git.
 *
 * A product copies a component and keeps it. Months later it upgrades
 * dowel-ui, `dowel diff` says Button differs from the registry, and the
 * question is the one the CHANGELOG cannot answer quickly: what happened to
 * *Button*, between the version I copied and this one. The CHANGELOG is by
 * release and by kind of change; this is the same history cut the other way,
 * by item - each release that changed the file a product copied, and the
 * commits that changed it.
 *
 * The source is the file, not the commit's scope. A commit scoped
 * `feat(fields)` that touched nine inputs changed nine copies, and every one
 * of them belongs in the history of each; a commit scoped `button` that only
 * touched the docs changed nobody's copy. What a product holds is the file,
 * so the file is what is asked about.
 *
 * Commits after the last tag belong to the version in the manifest once it
 * has been raised past that tag - the moment a release is being prepared -
 * and to nothing before that, so the file does not change with every commit
 * in between.
 *
 * Each change carries `text` as well: the id git gives the file as that
 * change left it. A registry component reaches a product word for word, so
 * the id of a product's copy says when it was taken, and a copy whose id is in
 * the list was never edited - which is what `dowel update` and `dowel diff`
 * ask of it. It is every change and not every release because the site serves
 * the registry as it stands between releases, and a copy taken then is still
 * nobody's edit.
 *
 * The result is committed (`registry/history.json`) and held to
 * git by `tests/history.test.ts`; the package build copies it rather than
 * computing it, because the publishing checkout has no history to read.
 *
 *   node tools/build-history.mjs
 */
import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { basename, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const defaultRoot = resolve(here, '..')

/** How much of a text's id is kept: 48 bits, for a few thousand texts. */
export const TEXT_ID = 12

/** The item a changed path belongs to, or null for a path no item ships. */
export function itemOf(path) {
  const component = path.match(/^registry\/(?:ui|blocks)\/([a-z][a-z0-9-]*)\.tsx$/)
  if (component) return component[1]
  if (path === 'packages/dowel/src/theme.css') return 'theme'
  if (path === 'packages/dowel/src/prose.css') return 'prose'
  if (path === 'registry/files/AGENTS.md') return 'agents'
  return null
}

/** A Conventional Commits header, read: `feat(fields)!: set the size`. */
export function parseSubject(subject) {
  const match = subject.match(/^(\w+)(?:\(([^)]*)\))?(!)?: (.+)$/)
  if (!match) return { type: 'other', scope: null, breaking: false, summary: subject }
  return { type: match[1], scope: match[2] ?? null, breaking: match[3] === '!', summary: match[4] }
}

/** `0.10.0` after `0.9.0`, which a string sort gets wrong. */
function compareVersions(a, b) {
  const pa = a.split('.').map(Number)
  const pb = b.split('.').map(Number)
  for (let i = 0; i < 3; i += 1) if (pa[i] !== pb[i]) return pa[i] - pb[i]
  return 0
}

/** The items the registry serves today: the files it is built from. */
function currentItems(root) {
  const names = new Set(['theme', 'prose', 'agents'])
  for (const dir of ['registry/ui', 'registry/blocks']) {
    for (const file of readdirSync(resolve(root, dir))) {
      if (file.endsWith('.tsx') && !file.endsWith('.test.tsx')) names.add(basename(file, '.tsx'))
    }
  }
  return names
}

/**
 * The history, as `{ [item]: [{ version, changes: [{ type, scope,
 * breaking, summary, date, commit, text }] }] }`, newest first throughout.
 *
 * Throws on a shallow clone rather than answering from the part of history
 * it can see: a history read from one commit says every item was born today.
 *
 * `exact` asks git release by release even on a linear history - the slow
 * road a merge would force, kept honest by a test that both roads agree.
 */
export function buildHistory(root = defaultRoot, { exact = false } = {}) {
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })

  if (git('rev-parse', '--is-shallow-repository').trim() === 'true') {
    throw new Error(
      'build-history: this is a shallow clone, and the history of the registry is the whole history. ' +
        'Check out with `fetch-depth: 0`.',
    )
  }

  const tags = git('tag', '--list', 'v*')
    .split('\n')
    .map((tag) => tag.trim())
    .filter((tag) => /^v\d+\.\d+\.\d+$/.test(tag))
    .map((tag) => tag.slice(1))
    .sort(compareVersions)

  const manifest = JSON.parse(readFileSync(resolve(root, 'packages/dowel/package.json'), 'utf8')).version
  const latest = tags.at(-1)

  // Each version and the range of commits it shipped.
  const ranges = tags.map((version, index) => ({
    version,
    range: index === 0 ? `v${version}` : `v${tags[index - 1]}..v${version}`,
  }))
  if (latest !== undefined && compareVersions(manifest, latest) > 0) {
    ranges.push({ version: manifest, range: `v${latest}..HEAD` })
  }

  const items = currentItems(root)
  const watched = ['registry/ui', 'registry/blocks', 'packages/dowel/src/theme.css', 'packages/dowel/src/prose.css', 'registry/files/AGENTS.md']
  const history = {}

  // Breaking is said in the header (`!`) or in a footer; the footer needs the
  // body, so it is asked of git once for the whole history.
  const breakingByFooter = new Set(
    git('log', '--no-merges', '--format=%H', '--grep=BREAKING CHANGE', 'HEAD').split('\n').filter(Boolean),
  )

  /** The commits of a `git log --raw`, as `{ hash, date, subject, files }`:
   * each file by its path and the id of the text the commit left it with. */
  const commitsOf = (log) =>
    log
      .split('\0')
      .filter((chunk) => chunk.trim() !== '')
      .map((entry) => {
        const [header, ...lines] = entry.split('\n')
        const [hash, date, subject] = header.split('\t')
        const files = lines
          .filter((line) => line.startsWith(':'))
          .map((line) => {
            const [meta, path] = line.split('\t')
            return { path, text: meta.split(' ')[3] }
          })
        return { hash, date, subject, files }
      })

  /*
   * Which version shipped each commit.
   *
   * On a linear history - which this repository keeps, and checks - that is
   * one pass: walking back from HEAD, a commit belongs to the nearest tag at
   * or above it. Asking git range by range gave the same answer in two calls
   * per release, a hundred processes, and on the Windows runner that was six
   * seconds - a gate timing out on its own bookkeeping. With a merge in the
   * history the nearest tag above is no longer the release that shipped a
   * commit, so the exact, slower question is asked instead.
   */
  const released = new Map()
  if (!exact && git('rev-list', '--merges', '--count', 'HEAD').trim() === '0') {
    const tagged = new Set(tags)
    let version = latest !== undefined && compareVersions(manifest, latest) > 0 ? manifest : null
    // Oldest last; `%D` names the tags that point at the commit.
    for (const line of git('log', '--format=%H%x09%D', 'HEAD').split('\n').filter(Boolean)) {
      const [hash, refs = ''] = line.split('\t')
      const tag = refs
        .split(', ')
        .map((ref) => ref.replace(/^tag: v/, ''))
        .find((ref) => tagged.has(ref))
      if (tag !== undefined) version = tag
      if (version !== null) released.set(hash, version)
    }
  } else {
    for (const { version, range } of ranges) {
      for (const hash of git('log', '--format=%H', range).split('\n').filter(Boolean)) released.set(hash, version)
    }
  }

  const log = git(
    'log', '--no-merges', '--format=%x00%H%x09%cs%x09%s', '--raw', '--no-abbrev', '--no-renames', 'HEAD', '--', ...watched,
  )
  for (const { hash, date, subject, files } of commitsOf(log)) {
    const version = released.get(hash)
    // After the last tag, with the manifest not yet raised: no release yet.
    if (version === undefined) continue
    const parsed = parseSubject(subject)
    const change = {
      type: parsed.type,
      scope: parsed.scope,
      breaking: parsed.breaking || breakingByFooter.has(hash),
      summary: parsed.summary,
      date,
      commit: hash.slice(0, 10),
    }
    const touched = new Map()
    for (const { path, text } of files) {
      const name = itemOf(path)
      // A file moved between directories is taken out of one and put into the
      // other: the text is the one it was put in with.
      if (name !== null && items.has(name) && !/^0+$/.test(text)) touched.set(name, text)
    }
    for (const [name, text] of touched) {
      history[name] ??= []
      let release = history[name].find((entry) => entry.version === version)
      if (!release) {
        release = { version, changes: [] }
        history[name].push(release)
      }
      release.changes.push({ ...change, text: text.slice(0, TEXT_ID) })
    }
  }

  // Newest version first, and the items in a stable order, so a diff of the
  // file is a diff of the history rather than of the order it was read in.
  const sorted = {}
  for (const name of Object.keys(history).sort()) {
    sorted[name] = history[name].sort((a, b) => compareVersions(b.version, a.version))
  }
  return sorted
}

export function serialize(history) {
  return `${JSON.stringify(history, null, 2)}\n`
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const history = buildHistory()
  writeFileSync(resolve(defaultRoot, 'registry/history.json'), serialize(history))
  const changes = Object.values(history).reduce(
    (sum, releases) => sum + releases.reduce((count, release) => count + release.changes.length, 0),
    0,
  )
  console.log(`history: ${Object.keys(history).length} items, ${changes} changes`)
}
