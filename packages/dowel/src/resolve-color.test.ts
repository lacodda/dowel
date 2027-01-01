// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { resolveColor } from './resolve-color'

/*
 * That every token comes out as a colour a canvas takes is measured in a
 * browser, for every token of three products (`tests/palettes.test.ts`): jsdom
 * works out no mix and no contrast. What is held here is the rest.
 */

afterEach(() => {
  vi.restoreAllMocks()
  document.documentElement.removeAttribute('style')
  document.body.innerHTML = ''
})

describe('resolving a token', () => {
  it('is nothing for a token the theme does not have', () => {
    document.documentElement.style.color = 'rgb(1, 2, 3)'
    expect(resolveColor('no-such')).toBe('')
  })

  it('takes the name as the theme lists it, or as a stylesheet writes it', () => {
    document.documentElement.style.setProperty('--ink', 'rgb(10, 20, 30)')
    expect(resolveColor('ink')).toBe('rgb(10, 20, 30)')
    expect(resolveColor('--ink')).toBe('rgb(10, 20, 30)')
  })

  it('answers for the element it is asked about', () => {
    document.documentElement.style.setProperty('--ink', 'rgb(10, 20, 30)')
    const host = document.body.appendChild(document.createElement('div'))
    host.style.setProperty('--ink', 'rgb(40, 50, 60)')
    expect(resolveColor('ink', host)).toBe('rgb(40, 50, 60)')
  })

  it('is nothing for a token left empty', () => {
    document.documentElement.style.setProperty('--ink', ' ')
    expect(resolveColor('ink')).toBe('')
  })

  it('asks with an element nobody sees, whose colour a contrast theme leaves alone', () => {
    document.documentElement.style.setProperty('--ink', 'rgb(10, 20, 30)')
    const probes: HTMLElement[] = []
    const append = document.documentElement.append.bind(document.documentElement)
    vi.spyOn(document.documentElement, 'append').mockImplementation((...nodes) => {
      probes.push(nodes[0] as HTMLElement)
      append(...nodes)
    })
    resolveColor('ink')
    expect(probes).toHaveLength(1)
    expect(probes[0]!.hidden).toBe(true)
    expect(probes[0]!.style.getPropertyValue('forced-color-adjust')).toBe('none')
  })

  it('leaves nothing behind in the page', () => {
    document.documentElement.style.setProperty('--ink', 'rgb(10, 20, 30)')
    const host = document.body.appendChild(document.createElement('div'))
    resolveColor('ink', host)
    expect(host.childNodes).toHaveLength(0)
  })
})
