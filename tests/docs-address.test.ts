import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

/*
 * Where the documentation lives, said the same way by everyone who says it.
 *
 * GitHub Pages has two arrangements. With a domain of its own (`CNAME`) the
 * site is at the domain's root and has no base; without one it is under the
 * repository's name and the base is not optional. lyrn published a mixture of
 * the two for a month - every stylesheet a 404, the pages bare - and nothing
 * there failed. The address is also in the npm page, in the registry's items
 * and in what the command line prints, so a move that misses one of those
 * sends people to a page that is gone.
 */

const root = resolve(import.meta.dirname, '..')
const read = (path: string) => readFileSync(resolve(root, path), 'utf8')

const config = read('docs/astro.config.mjs')
const setting = (name: string) => config.match(new RegExp(String.raw`^\s*${name}: '([^']*)'`, 'm'))?.[1]
const address = `${setting('site')}${setting('base') ?? ''}`

describe('the address of the documentation', () => {
  it('is one of the two arrangements GitHub Pages has', () => {
    const cname = 'docs/public/CNAME'
    if (existsSync(resolve(root, cname))) {
      expect(setting('site')).toBe(`https://${read(cname).trim()}`)
      expect(setting('base'), 'a site with a domain of its own has no base').toBeUndefined()
    } else {
      expect(setting('site')).toBe('https://lacodda.github.io')
      expect(setting('base'), 'a site under github.io is under the repository').toBe('/dowel')
    }
  })

  it('is the one the npm page names', () => {
    expect(JSON.parse(read('packages/dowel/package.json')).homepage).toBe(address)
  })

  it('is the one the registry, the tools and the readme name', () => {
    const files = execFileSync(
      'git',
      ['ls-files', 'README.md', 'packages/dowel/src', 'registry', 'tools', 'docs/public/r/registry.json', 'docs/public/robots.txt'],
      { cwd: root, encoding: 'utf8' },
    )
      .split('\n')
      .filter((file) => file !== '' && !file.endsWith('history.json') && !/\.test\.tsx?$/.test(file))
    const said = files.flatMap((file) =>
      [...read(file).matchAll(/https:\/\/(?:lacodda\.github\.io\/[\w-]+|dowel\.[\w.-]+)/g)].map(([found]) => ({ file, found })),
    )
    expect(said.length).toBeGreaterThan(50)
    expect(said.filter(({ found }) => found !== address && found.includes('dowel'))).toEqual([])
  })
})
