import type { Release, ReleaseHistory } from './standing.js'

/*
 * What has come out since the version installed here.
 *
 * The one command that asks the network, and it is its own command for that
 * reason: everything else reads the installed package, so a check in a build
 * answers the same whether the site is up or not, and whatever was published
 * this morning. This one is for the moment somebody wonders whether there is
 * anything to take.
 *
 * npm says which version is out. The site's history says what each release
 * changed, and is cut at that version: it is published a few minutes ahead of
 * the package.
 */

export const NPM_LATEST = 'https://registry.npmjs.org/dowel-ui/latest'
export const SITE_HISTORY = 'https://lacodda.github.io/dowel/r/history.json'

/** How long a silent address is waited for. */
const PATIENCE = 10_000

/** `0.10.0` after `0.9.0`, which a string sort gets wrong. */
export function compareVersions(a: string, b: string): number {
  const [left, right] = [a.split('.').map(Number), b.split('.').map(Number)]
  for (let at = 0; at < 3; at += 1) if (left[at] !== right[at]) return left[at]! - right[at]!
  return 0
}

async function read(ask: typeof fetch, address: string): Promise<unknown> {
  const host = new URL(address).host
  const answer = await ask(address, { signal: AbortSignal.timeout(PATIENCE) }).catch((cause: unknown) => {
    throw new Error(`${host} did not answer`, { cause })
  })
  if (!answer.ok) throw new Error(`${host} answered ${answer.status}`)
  return answer.json()
}

export interface Published {
  readonly version: string
  /** The releases after the installed one, for each item that has any. */
  readonly since: ReleaseHistory
}

/** The version that is out, and what came between it and `installed`. */
export async function askPublished(installed: string, ask: typeof fetch = fetch): Promise<Published> {
  const { version } = (await read(ask, NPM_LATEST)) as { version: string }
  if (compareVersions(version, installed) <= 0) return { version, since: {} }

  const history = (await read(ask, SITE_HISTORY)) as ReleaseHistory
  const between = (release: Release) =>
    compareVersions(release.version, installed) > 0 && compareVersions(release.version, version) <= 0
  const since = Object.entries(history)
    .map(([name, releases]) => [name, releases.filter(between)] as const)
    .filter(([, releases]) => releases.length > 0)
  return { version, since: Object.fromEntries(since) }
}
