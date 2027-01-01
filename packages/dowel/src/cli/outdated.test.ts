import { describe, expect, it, vi } from 'vitest'
import { NPM_LATEST, SITE_HISTORY, askPublished } from './outdated.js'

/** A network of two addresses. */
function network(version: string, history: unknown = {}): typeof fetch {
  return vi.fn((address: unknown) =>
    Promise.resolve(Response.json(address === NPM_LATEST ? { version } : address === SITE_HISTORY ? history : null)),
  ) as unknown as typeof fetch
}
const release = (version: string) => ({ version, changes: [] })

describe('what has come out', () => {
  it('is every release after the installed one, up to the one npm has', async () => {
    const history = { button: ['1.11.0', '1.10.0', '1.9.0', '1.8.0'].map(release), panel: [release('1.2.0')] }
    const published = await askPublished('1.8.0', network('1.10.0', history))
    // The site goes out a few minutes before the package does.
    expect(published).toEqual({ version: '1.10.0', since: { button: [release('1.10.0'), release('1.9.0')] } })
  })

  it('asks for no history when there is nothing newer', async () => {
    const ask = network('1.10.0')
    expect(await askPublished('1.10.0', ask)).toEqual({ version: '1.10.0', since: {} })
    expect(ask).toHaveBeenCalledTimes(1)
  })

  it('names who did not answer', async () => {
    const silent = (() => Promise.reject(new TypeError('fetch failed'))) as unknown as typeof fetch
    await expect(askPublished('1.0.0', silent)).rejects.toThrow('registry.npmjs.org did not answer')
    const broken = (() => Promise.resolve(new Response('', { status: 503 }))) as unknown as typeof fetch
    await expect(askPublished('1.0.0', broken)).rejects.toThrow('registry.npmjs.org answered 503')
  })
})
