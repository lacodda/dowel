// @vitest-environment jsdom
import { useEffect, useState } from 'react'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { expectNoA11yViolations } from '../../tests/a11y'
import { compileClasses } from '../../tests/compile'
import { setKeymap, useCommandList } from './commands'
import { SearchField } from './search-field'

const SEARCH = { id: 'search', label: 'Search everything', keys: 'Mod+K' }

/*
 * SearchField.
 *
 * Three small things that the products kept not doing, so all three are held
 * here: the clear button exists and a keyboard can reach it, the shortcut
 * focuses the field without stealing keystrokes from someone typing
 * elsewhere, and neither of them invents a word.
 */

function Example(props: Partial<Parameters<typeof SearchField>[0]> = {}) {
  const [value, setValue] = useState(props.value ?? '')
  return (
    <SearchField
      aria-label="Search"
      {...props}
      value={value}
      onValueChange={(next) => {
        setValue(next)
        props.onValueChange?.(next)
      }}
    />
  )
}

describe('SearchField', () => {
  it('is a search box, which is what offers previous queries', () => {
    render(<Example />)
    expect(screen.getByRole('searchbox')).toBeDefined()
  })

  it('hands its input to either kind of ref, and lets it go', () => {
    // The input, not the box around it: a product focuses it or measures the
    // caret, and neither can be done to a `<div>`.
    const object: { current: HTMLInputElement | null } = { current: null }
    const called = vi.fn<(element: HTMLInputElement | null) => void>()
    const { unmount } = render(
      <>
        <SearchField aria-label="Object" ref={object} value="" onValueChange={() => {}} />
        <SearchField aria-label="Function" ref={called} value="" onValueChange={() => {}} />
      </>,
    )
    expect(object.current).toBe(screen.getByRole('searchbox', { name: 'Object' }))
    expect(called).toHaveBeenLastCalledWith(screen.getByRole('searchbox', { name: 'Function' }))
    unmount()
    expect(object.current).toBeNull()
    expect(called).toHaveBeenLastCalledWith(null)
  })

  it('draws a magnifier, and a cross on the button that clears', () => {
    const { container } = render(<Example value="plum" clearLabel="Clear" />)
    expect(container.firstElementChild!.firstElementChild!.querySelector('circle')).not.toBeNull()
    expect(screen.getByRole('button', { name: 'Clear' }).querySelector('path')).not.toBeNull()
  })

  it('declares nothing and hints at nothing without a shortcut', () => {
    let listed: readonly unknown[] = []
    function Sheet() {
      const list = useCommandList()
      useEffect(() => {
        listed = list
      })
      return null
    }
    const { container } = render(
      <>
        <Example />
        <Sheet />
      </>,
    )
    expect(listed).toEqual([])
    expect(container.querySelector('[aria-hidden]:not(svg)')).toBeNull()
    expect(screen.getByRole('searchbox').style.getPropertyValue('--hint-width')).toBe('')
  })

  it('reports what is typed', async () => {
    const user = userEvent.setup()
    const seen: string[] = []
    render(<Example onValueChange={(value) => seen.push(value)} />)

    await user.type(screen.getByRole('searchbox'), 'plum')
    expect(seen.at(-1)).toBe('plum')
  })

  it('draws no clear button until there is something to clear', async () => {
    const user = userEvent.setup()
    render(<Example clearLabel="Clear" />)

    expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull()
    await user.type(screen.getByRole('searchbox'), 'p')
    expect(await screen.findByRole('button', { name: 'Clear' })).toBeDefined()
  })

  it('draws no clear button at all without a word for it', async () => {
    // A button announced as nothing is worse than no button: a screen reader
    // reads it out and cannot say what it does. So the label is what turns it
    // on, rather than a separate flag that can disagree with it.
    const user = userEvent.setup()
    render(<Example />)

    await user.type(screen.getByRole('searchbox'), 'plum')
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('clears, and puts the cursor back in the field', async () => {
    // Clearing to then have to click the field again is half a feature.
    const user = userEvent.setup()
    render(<Example clearLabel="Clear" />)

    const field = screen.getByRole('searchbox')
    await user.type(field, 'plum')
    await user.click(screen.getByRole('button', { name: 'Clear' }))

    expect((field as HTMLInputElement).value).toBe('')
    expect(document.activeElement).toBe(field)
  })

  it('lets the keyboard reach the clear button', async () => {
    const user = userEvent.setup()
    render(<Example clearLabel="Clear" />)

    const field = screen.getByRole('searchbox')
    await user.type(field, 'plum')
    await user.tab()
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Clear' }))

    await user.keyboard('{Enter}')
    expect((field as HTMLInputElement).value).toBe('')
  })

  it('focuses on its shortcut, from anywhere', async () => {
    const user = userEvent.setup()
    render(
      <div>
        <button type="button">elsewhere</button>
        <Example shortcut={SEARCH} />
      </div>,
    )

    const field = screen.getByRole('searchbox')
    await user.click(screen.getByRole('button', { name: 'elsewhere' }))
    expect(document.activeElement).not.toBe(field)

    await user.keyboard('{Control>}k{/Control}')
    await waitFor(() => expect(document.activeElement).toBe(field))
  })

  it('selects what is there, so the shortcut replaces rather than appends', async () => {
    const user = userEvent.setup()
    render(<Example shortcut={SEARCH} value="plum" />)

    const field = screen.getByRole('searchbox') as HTMLInputElement
    await user.type(field, 'plum')
    field.blur()

    await user.keyboard('{Control>}k{/Control}')
    await waitFor(() => expect(document.activeElement).toBe(field))
    expect(field.selectionStart, 'the existing query was not selected').toBe(0)
    expect(field.selectionEnd).toBe(field.value.length)
  })

  it('does not steal the shortcut from someone typing elsewhere', async () => {
    // Ctrl+K in another field is that field's business - in a text editor it
    // is "delete to end of line", and a search box grabbing it is a bug the
    // person will never be able to explain.
    const user = userEvent.setup()
    render(
      <div>
        <input aria-label="Somewhere else" />
        <Example shortcut={SEARCH} />
      </div>,
    )

    const other = screen.getByRole('textbox', { name: 'Somewhere else' })
    await user.click(other)
    await user.keyboard('{Control>}k{/Control}')

    expect(document.activeElement).toBe(other)
  })

  it('shows the shortcut until there is something to clear', async () => {
    // The hint and the clear button share the right edge; two things in one
    // place is how a field ends up with a cross drawn over a Ctrl.
    const user = userEvent.setup()
    const { container } = render(<Example clearLabel="Clear" shortcut={SEARCH} />)

    expect(container.querySelector('kbd')).not.toBeNull()
    await user.type(screen.getByRole('searchbox'), 'plum')
    await waitFor(() => expect(container.querySelector('kbd')).toBeNull())
  })

  it('declares its shortcut as a command, so the sheet and the palette list it', () => {
    let listed: string[] = []
    function Sheet() {
      const list = useCommandList()
      useEffect(() => {
        listed = list.map((command) => `${command.label}=${command.keys.join(',')}`)
      })
      return null
    }
    render(
      <>
        <Example shortcut={SEARCH} />
        <Sheet />
      </>,
    )
    expect(listed).toEqual(['Search everything=Mod+K'])
  })

  it('hints the key it answers to now, after a rebinding', () => {
    // The hint used to be the array it was written with, so a person who
    // rebound the key saw the old one in the field forever.
    const { container } = render(<Example shortcut={SEARCH} />)
    act(() => setKeymap({ search: 'Mod+/' }))
    expect([...container.querySelectorAll('kbd')].map((key) => key.textContent)).toEqual(['Ctrl', '/'])
    act(() => setKeymap({}))
  })

  it('makes room for the hint by its measured width, however long the key', async () => {
    // A fixed room fitted `Ctrl K`; a rebound `Ctrl Shift F` ran under the
    // typed text. jsdom lays nothing out, so the width is given.
    const width = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth')!
    Object.defineProperty(HTMLElement.prototype, 'offsetWidth', {
      configurable: true,
      get() {
        return (this as HTMLElement).querySelector('kbd') ? 92 : 0
      },
    })
    try {
      const { container } = render(<Example shortcut={SEARCH} />)
      const input = screen.getByRole('searchbox')
      expect(input.style.getPropertyValue('--hint-width')).toBe('92px')
      expect(input.className).toContain('pr-[calc(var(--hint-width)+var(--spacing)*4)]')
      expect(input.className).not.toContain('pr-14')
      // The box measured is the one holding the keys, and it is not read out.
      expect(container.querySelector('kbd')!.closest('[aria-hidden]')).not.toBeNull()
      // And the class compiles to the sum, spaced so `calc` accepts it.
      const css = await compileClasses(['pr-[calc(var(--hint-width)+var(--spacing)*4)]'])
      expect(css).toMatch(/padding-right: calc\(var\(--hint-width\) \+ var\(--spacing\) \* 4\)/)
    } finally {
      Object.defineProperty(HTMLElement.prototype, 'offsetWidth', width)
    }
  })

  describe('where the hint can change size', () => {
    afterEach(() => {
      vi.unstubAllGlobals()
    })

    it('measures it again when it does, and stops watching when it goes', () => {
      // The font the keys are set in can arrive after the first paint.
      const watched = new Map<Element, () => void>()
      vi.stubGlobal(
        'ResizeObserver',
        class {
          changed: () => void
          constructor(changed: () => void) {
            this.changed = changed
          }
          observe(element: Element) {
            watched.set(element, this.changed)
          }
          disconnect() {
            watched.clear()
          }
        },
      )
      const { container, unmount } = render(<Example shortcut={SEARCH} />)
      const hint = container.querySelector('kbd')!.closest<HTMLElement>('[aria-hidden]')!
      expect([...watched.keys()]).toEqual([hint])

      Object.defineProperty(hint, 'offsetWidth', { value: 77 })
      act(() => watched.get(hint)!())
      expect(screen.getByRole('searchbox').style.getPropertyValue('--hint-width')).toBe('77px')

      unmount()
      expect(watched.size).toBe(0)
    })
  })

  it('keeps no room for a hint it does not show', async () => {
    const user = userEvent.setup()
    render(<Example clearLabel="Clear" shortcut={SEARCH} />)
    await user.type(screen.getByRole('searchbox'), 'plum')
    const input = screen.getByRole('searchbox')
    expect(input.className).toContain('pr-8')
    expect(input.className).not.toContain('--hint-width')
    expect(input.style.getPropertyValue('--hint-width')).toBe('')
  })

  it('carries no colour outside the vocabulary', () => {
    const { container } = render(<Example clearLabel="Clear" shortcut={SEARCH} />)
    const classes = [...container.querySelectorAll('*')]
      .map((node) => node.className)
      .filter((name) => typeof name === 'string')
      .join(' ')
    expect(classes).not.toMatch(/\bdark:/)
    expect(classes).not.toMatch(/#[0-9a-f]{3,8}\b/i)
  })

  it('lets the caller win a conflict', () => {
    const { container } = render(<Example className="w-96" />)
    expect(container.firstElementChild?.className).toContain('w-96')
  })

  it('passes axe, with and without the clear button', async () => {
    const { unmount } = await expectNoA11yViolations(<Example aria-label="Search" />)
    unmount()
    await expectNoA11yViolations(
      <Example aria-label="Search" value="plum" clearLabel="Clear" shortcut={SEARCH} />,
    )
  })
})
