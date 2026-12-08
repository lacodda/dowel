// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { expectNoA11yViolations } from '../../tests/a11y'
import { TreeView } from './tree-view'
import type { TreeNode } from './tree-rows'

/*
 * TreeView.
 *
 * The tests are mostly about the keyboard, because that is the half a
 * hand-rolled tree leaves out - and it leaves it out invisibly: the tree looks
 * finished, and only someone without a mouse finds out that Left does nothing
 * and that there are four hundred tab stops before the editor.
 */

const nodes: TreeNode[] = [
  {
    id: 'src',
    label: 'src',
    children: [
      { id: 'app', label: 'App.tsx' },
      {
        id: 'ui',
        label: 'ui',
        children: [
          { id: 'button', label: 'Button.tsx' },
          { id: 'input', label: 'Input.tsx' },
        ],
      },
    ],
  },
  { id: 'readme', label: 'README.md' },
  { id: 'empty', label: 'empty', empty: true },
]

const row = (name: string) => screen.getByRole('treeitem', { name })
/** The node the cursor is on, as `tree-<node id>` - and only if the row it
 * names is in the document, which is the whole point of the attribute. */
const cursor = () => {
  const id = screen.getByRole('tree').getAttribute('aria-activedescendant')
  if (id === null) return null
  expect(document.getElementById(id), 'the cursor names a row that is not drawn').not.toBeNull()
  return `tree-${decodeURIComponent(id.slice(id.lastIndexOf('-') + 1))}`
}

describe('the keyboard, which is the half that gets left out', () => {
  it('is one tab stop, not one per node', async () => {
    // A `tabIndex` per row is how a sidebar of four hundred files becomes four
    // hundred stops between it and the editor.
    render(<TreeView nodes={nodes} label="Files" />)
    const stops = screen
      .getAllByRole('treeitem')
      .filter((node) => node.hasAttribute('tabindex'))
    expect(stops).toHaveLength(0)
    expect(screen.getByRole('tree').getAttribute('tabindex')).toBe('0')
  })

  it('moves the cursor down and up', async () => {
    render(<TreeView nodes={nodes} label="Files" />)
    await userEvent.tab()
    await userEvent.keyboard('{ArrowDown}')
    expect(cursor()).toBe('tree-readme')
    await userEvent.keyboard('{ArrowUp}')
    expect(cursor()).toBe('tree-src')
  })

  it('opens a closed folder with Right, then steps into it', async () => {
    // Two presses rather than one that does both: opening a folder and moving
    // into it are different intents, and a reader who only wanted to look
    // inside would have lost the row they were on.
    render(<TreeView nodes={nodes} label="Files" />)
    await userEvent.tab()

    await userEvent.keyboard('{ArrowRight}')
    expect(row('src').getAttribute('aria-expanded')).toBe('true')
    expect(cursor()).toBe('tree-src')

    await userEvent.keyboard('{ArrowRight}')
    expect(cursor()).toBe('tree-app')
  })

  it('does nothing on Right at a leaf', async () => {
    render(<TreeView nodes={nodes} open={new Set(['src'])} label="Files" />)
    await userEvent.tab()
    await userEvent.keyboard('{ArrowDown}{ArrowRight}')
    expect(cursor()).toBe('tree-app')
  })

  it('closes an open folder with Left', async () => {
    const onOpenChange = vi.fn()
    render(<TreeView nodes={nodes} label="Files" onOpenChange={onOpenChange} />)
    await userEvent.tab()
    await userEvent.keyboard('{ArrowRight}{ArrowLeft}')
    expect(row('src').getAttribute('aria-expanded')).toBe('false')
  })

  it('jumps out to the parent with Left, rather than up one row', async () => {
    /* The escape from a deep folder, and the part hand-rolled trees leave out:
     * without it the only way back to the parent is through every sibling.
     *
     * The cursor starts on the *second* child on purpose. From the first,
     * "up one row" and "out to the parent" land on the same node, and the test
     * passes either way - which is what it did until a mutation showed it. */
    render(<TreeView nodes={nodes} open={new Set(['src', 'ui'])} label="Files" />)
    await userEvent.tab()
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}')
    expect(cursor()).toBe('tree-input')

    await userEvent.keyboard('{ArrowLeft}')
    // Up one row would be `button`.
    expect(cursor()).toBe('tree-ui')
  })

  it('goes to the first and last visible row', async () => {
    render(<TreeView nodes={nodes} open={new Set(['src'])} label="Files" />)
    await userEvent.tab()
    await userEvent.keyboard('{End}')
    expect(cursor()).toBe('tree-empty')
    await userEvent.keyboard('{Home}')
    expect(cursor()).toBe('tree-src')
  })

  it('chooses a leaf with Enter, and opens a folder with it', async () => {
    // Uncontrolled, so the tree owns the open set: passing `open` makes it a
    // controlled component that deliberately does not change itself, which is
    // what "can be driven from outside" asserts below.
    const onSelect = vi.fn()
    render(<TreeView nodes={nodes} label="Files" onSelect={onSelect} />)
    await userEvent.tab()

    // Enter on a folder opens it.
    await userEvent.keyboard('{Enter}')
    expect(row('src').getAttribute('aria-expanded')).toBe('true')

    // Enter on a leaf chooses it.
    await userEvent.keyboard('{ArrowDown}{Enter}')
    expect(onSelect).toHaveBeenCalledWith('app')

    // And again on the folder closes it.
    await userEvent.keyboard('{Home}{Enter}')
    expect(row('src').getAttribute('aria-expanded')).toBe('false')
  })

  it('does not walk off either end', async () => {
    render(<TreeView nodes={nodes} label="Files" />)
    await userEvent.tab()
    await userEvent.keyboard('{ArrowUp}{ArrowUp}')
    expect(cursor()).toBe('tree-src')
    await userEvent.keyboard('{End}{ArrowDown}{ArrowDown}')
    expect(cursor()).toBe('tree-empty')
  })
})

describe('what it announces', () => {
  it('says which folders open and which do not', () => {
    render(<TreeView nodes={nodes} open={new Set(['src'])} label="Files" />)
    expect(row('src').getAttribute('aria-expanded')).toBe('true')
    // A leaf must not claim to be collapsed - it never opens.
    expect(row('App.tsx').hasAttribute('aria-expanded')).toBe(false)
    // An empty folder does open, and says so.
    expect(row('empty').getAttribute('aria-expanded')).toBe('false')
  })

  it('says how deep a row is', () => {
    render(<TreeView nodes={nodes} open={new Set(['src', 'ui'])} label="Files" />)
    expect(row('src').getAttribute('aria-level')).toBe('1')
    expect(row('ui').getAttribute('aria-level')).toBe('2')
    expect(row('Button.tsx').getAttribute('aria-level')).toBe('3')
  })

  it('publishes the cursor rather than only drawing it', () => {
    // What makes the tree one control instead of a collection of rows: this is
    // the attribute a screen reader follows.
    render(<TreeView nodes={nodes} label="Files" />)
    expect(cursor()).toBe('tree-src')
  })

  it('starts the cursor on what is selected, not at the top', async () => {
    // Arrowing into a tree continues from the file being edited rather than
    // from the first row, which is halfway up a long sidebar.
    render(<TreeView nodes={nodes} open={new Set(['src'])} selected="app" label="Files" />)
    expect(cursor()).toBe('tree-app')
  })

  it('says which row is chosen rather than only colouring it', () => {
    render(<TreeView nodes={nodes} open={new Set(['src'])} selected="app" label="Files" />)
    expect(row('App.tsx').getAttribute('aria-selected')).toBe('true')
    expect(row('README.md').hasAttribute('aria-selected')).toBe(false)
  })

  it('keeps the twisty out of the reader’s way', () => {
    // The arrow is the sighted half of `aria-expanded`; announcing both reads
    // the state out twice.
    render(<TreeView nodes={nodes} label="Files" />)
    expect(row('src').textContent).toContain('▸')
    expect(screen.getByRole('treeitem', { name: 'src' })).toBeDefined()
  })
})

describe('the rest', () => {
  it('can be driven from outside', async () => {
    const onOpenChange = vi.fn()
    render(<TreeView nodes={nodes} open={new Set()} onOpenChange={onOpenChange} label="Files" />)
    await userEvent.click(row('src'))
    expect(onOpenChange).toHaveBeenCalled()
    // Controlled: the tree does not open itself behind the caller's back.
    expect(row('src').getAttribute('aria-expanded')).toBe('false')
  })

  it('carries no colour outside the vocabulary', () => {
    const { container } = render(<TreeView nodes={nodes} open={new Set(['src'])} label="Files" />)
    const html = container.innerHTML
    expect(html).not.toMatch(/\bdark:/)
    expect(html).not.toMatch(/#[0-9a-f]{3,8}\b/i)
  })

  it('passes axe, open and closed', async () => {
    const closed = await expectNoA11yViolations(<TreeView nodes={nodes} label="Files" />)
    closed.unmount()
    await expectNoA11yViolations(
      <TreeView nodes={nodes} open={new Set(['src', 'ui'])} selected="button" label="Files" />,
    )
  })
})

describe('ids, the meta slot and where a row stands', () => {
  it('names rows whose ids hold spaces, and two trees never share an id', async () => {
    // furca: a file path as a node id put a space in `aria-activedescendant`,
    // which reads as two ids, neither of them the row.
    const spaced: TreeNode[] = [
      { id: 'docs/read me.md', label: 'read me.md' },
      { id: 'docs/a b.md', label: 'a b.md' },
    ]
    render(
      <>
        <TreeView nodes={spaced} label="Left" />
        <TreeView nodes={spaced} label="Right" />
      </>,
    )
    const [left, right] = screen.getAllByRole('tree')
    const named = left!.getAttribute('aria-activedescendant')!
    expect(named).not.toMatch(/\s/)
    expect(document.getElementById(named)?.textContent).toContain('read me.md')
    expect(right!.getAttribute('aria-activedescendant')).not.toBe(named)
    const ids = screen.getAllByRole('treeitem').map((item) => item.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('stands the meta at the end of the row, at its own width, while the label truncates', () => {
    render(<TreeView nodes={[{ id: 'a', label: 'App.tsx', meta: '+12 −3' }, { id: 'b', label: 'logo.png' }]} label="Changes" />)
    const meta = screen.getByText('+12 −3')
    expect(meta.className.split(/\s+/)).toEqual(expect.arrayContaining(['ml-auto', 'shrink-0']))
    const label = screen.getByText('App.tsx')
    expect(label.className.split(/\s+/)).toEqual(expect.arrayContaining(['min-w-0', 'flex-1', 'truncate']))
    // A row without one draws nothing there.
    expect(row('logo.png').children).toHaveLength(2)
  })

  it('says where each row stands among its folder, which a windowed tree cannot leave to counting', () => {
    render(<TreeView nodes={nodes} open={new Set(['src', 'ui'])} label="Files" />)
    expect(row('ui').getAttribute('aria-posinset')).toBe('2')
    expect(row('ui').getAttribute('aria-setsize')).toBe('2')
    expect(row('README.md').getAttribute('aria-posinset')).toBe('2')
    expect(row('README.md').getAttribute('aria-setsize')).toBe('3')
  })
})

describe('a tree of tens of thousands', () => {
  const many: TreeNode[] = [
    {
      id: 'big',
      label: 'big',
      children: Array.from({ length: 20_000 }, (_, index) => ({ id: `big/f${index}`, label: `f${index}.ts` })),
    },
  ]

  it('draws a window of rows, not all of them, each held to its height', () => {
    render(<TreeView nodes={many} open={new Set(['big'])} label="Changes" rowHeight={24} className="h-96" />)
    const drawn = screen.getAllByRole('treeitem')
    expect(drawn.length).toBeGreaterThan(1)
    expect(drawn.length).toBeLessThan(50)
    expect(drawn[0]!.style.height).toBe('24px')
    // The spacer the scrollbar measures is every row tall.
    const spacer = screen.getByRole('tree').firstElementChild!.firstElementChild as HTMLElement
    expect(spacer.style.height).toBe(`${20_001 * 24}px`)
    // The tree is the box that scrolls, under the overlay bar, and the height
    // it is given is the area's.
    expect(screen.getByRole('tree').className).toMatch(/base-ui-disable-scrollbar/)
    expect(screen.getByRole('tree').parentElement!.className).toContain('h-96')
  })

  it('scrolls the cursor into view, so the row a reader is told about exists', async () => {
    const user = userEvent.setup()
    render(<TreeView nodes={many} open={new Set(['big'])} label="Changes" rowHeight={24} className="h-96" />)
    const tree = screen.getByRole('tree')
    await user.tab()
    await user.keyboard('{End}')
    expect(cursor()).toBe('tree-big/f19999')
    expect(tree.scrollTop).toBeGreaterThan(19_000 * 24)
    await user.keyboard('{ArrowUp}{ArrowUp}')
    expect(cursor()).toBe('tree-big/f19997')
    // Left from a deep row leaves for the parent, a whole tree away.
    await user.keyboard('{ArrowLeft}')
    expect(cursor()).toBe('tree-big')
    expect(tree.scrollTop).toBe(0)
  })

  it('passes axe, windowed', async () => {
    await expectNoA11yViolations(<TreeView nodes={many} open={new Set(['big'])} label="Changes" rowHeight={24} className="h-96" />)
  })
})

describe('how a row is drawn', () => {
  it('tints the chosen row, and marks the cursor apart from it', async () => {
    const user = userEvent.setup()
    render(<TreeView nodes={nodes} open={new Set(['src'])} selected="app" label="Files" />)
    const classes = (name: string) => row(name).className.split(/\s+/)
    expect(classes('App.tsx')).toContain('bg-accent-soft')
    expect(classes('App.tsx')).not.toContain('bg-softer')
    expect(classes('ui')).toContain('hover:bg-soft')
    expect(classes('ui')).not.toContain('bg-accent-soft')
    await user.tab()
    await user.keyboard('{ArrowDown}')
    // The cursor on another row is marked, quieter than the choice.
    expect(classes('ui')).toContain('bg-softer')
    expect(classes('App.tsx')).not.toContain('bg-softer')
    expect(classes('README.md')).not.toContain('bg-softer')
  })

  it('indents by depth, and turns the caret of an open folder', () => {
    render(<TreeView nodes={nodes} open={new Set(['src', 'ui'])} label="Files" />)
    expect(row('src').style.paddingLeft).toBe('8px')
    expect(row('Button.tsx').style.paddingLeft).toBe(`${2 * 16 + 8}px`)
    const caret = (name: string) => row(name).firstElementChild!
    expect(caret('src').textContent).toBe('▾')
    expect(caret('src').className).not.toContain('opacity-0')
    // A leaf keeps the caret's room, drawn as nothing.
    expect(caret('App.tsx').className).toContain('opacity-0')
    expect(caret('README.md').className).toContain('opacity-0')
  })

  it('shows a closed folder with its caret pointing on', () => {
    render(<TreeView nodes={nodes} label="Files" />)
    expect(row('src').firstElementChild!.textContent).toBe('▸')
  })

  it('pads a drawn-in-full row, and holds a windowed one to its height instead', () => {
    const { unmount } = render(<TreeView nodes={nodes} label="Files" />)
    expect(row('src').className.split(/\s+/)).toContain('py-1')
    expect(row('src').style.height).toBe('')
    expect(screen.getByRole('tree').className).not.toContain('overflow-y-auto')
    unmount()
    render(<TreeView nodes={nodes} label="Files" rowHeight={28} />)
    expect(row('src').className.split(/\s+/)).not.toContain('py-1')
    expect(row('src').style.height).toBe('28px')
  })
})

describe('the window, measured', () => {
  const height = Object.getOwnPropertyDescriptor(Element.prototype, 'clientHeight')!
  afterEach(() => {
    Object.defineProperty(Element.prototype, 'clientHeight', height)
    vi.unstubAllGlobals()
  })

  const many: TreeNode[] = Array.from({ length: 5000 }, (_, index) => ({ id: `f${index}`, label: `f${index}` }))

  it('draws as many rows as its box holds, and more when the box grows', () => {
    let observed: (() => void) | undefined
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          observed = callback
        }
        observe() {}
        disconnect() {}
      },
    )
    let box = 240
    Object.defineProperty(Element.prototype, 'clientHeight', { configurable: true, get: () => box })
    render(<TreeView nodes={many} label="Files" rowHeight={24} overscan={0} />)
    // Ten rows of room, and the one the bottom edge cuts.
    expect(screen.getAllByRole('treeitem')).toHaveLength(11)
    box = 480
    act(() => observed!())
    expect(screen.getAllByRole('treeitem')).toHaveLength(21)
  })

  it('follows a scroll the reader makes', () => {
    Object.defineProperty(Element.prototype, 'clientHeight', { configurable: true, get: () => 240 })
    render(<TreeView nodes={many} label="Files" rowHeight={24} overscan={0} />)
    const tree = screen.getByRole('tree')
    tree.scrollTop = 24 * 100
    fireEvent.scroll(tree)
    expect(screen.getAllByRole('treeitem')[0]!.textContent).toContain('f100')
  })

  it('moves the least distance to show the next row, and none for a row in view', async () => {
    Object.defineProperty(Element.prototype, 'clientHeight', { configurable: true, get: () => 240 })
    const user = userEvent.setup()
    render(<TreeView nodes={many} label="Files" rowHeight={24} />)
    const tree = screen.getByRole('tree')
    await user.tab()
    await user.keyboard('{ArrowDown}{ArrowDown}')
    expect(tree.scrollTop).toBe(0)
    for (let step = 0; step < 9; step += 1) await user.keyboard('{ArrowDown}')
    // Row 11 is just below a box of ten rows: one row's scroll.
    expect(cursor()).toBe('tree-f11')
    expect(tree.scrollTop).toBe(24 * 12 - 240)
  })
})

describe('the keys and the clicks it owns', () => {
  it('keeps every key it acts on from the page', () => {
    // An arrow the tree moved on that also scrolled the page moved two things
    // at once; Space would have paged the screen.
    render(<TreeView nodes={nodes} open={new Set(['src'])} label="Files" />)
    const tree = screen.getByRole('tree')
    for (const key of ['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft', 'Home', 'End', 'Enter', ' ']) {
      expect(fireEvent.keyDown(tree, { key }), `${key} reached the page`).toBe(false)
    }
    // And a key it has nothing to do with goes on its way.
    expect(fireEvent.keyDown(tree, { key: 'a' })).toBe(true)
  })

  it('chooses a leaf with Space as it does with Enter', async () => {
    const onSelect = vi.fn()
    render(<TreeView nodes={nodes} label="Files" onSelect={onSelect} />)
    await userEvent.tab()
    await userEvent.keyboard('{End}{ArrowUp}')
    expect(cursor()).toBe('tree-readme')
    await userEvent.keyboard(' ')
    expect(onSelect).toHaveBeenCalledWith('readme')
  })

  it('jumps from a closed folder to its parent with Left, rather than closing it again', async () => {
    render(<TreeView nodes={nodes} open={new Set(['src'])} label="Files" />)
    await userEvent.tab()
    await userEvent.keyboard('{ArrowDown}{ArrowDown}')
    expect(cursor()).toBe('tree-ui')
    await userEvent.keyboard('{ArrowLeft}')
    expect(cursor()).toBe('tree-src')
  })

  it('stays put on Left at a row with no parent', async () => {
    render(<TreeView nodes={nodes} label="Files" />)
    await userEvent.tab()
    await userEvent.keyboard('{ArrowDown}')
    expect(cursor()).toBe('tree-readme')
    await userEvent.keyboard('{ArrowLeft}')
    expect(cursor()).toBe('tree-readme')
  })

  it('chooses a leaf with nobody listening, by key and by click', async () => {
    render(<TreeView nodes={nodes} label="Files" />)
    await userEvent.tab()
    await userEvent.keyboard('{ArrowDown}{Enter}')
    await userEvent.click(row('README.md'))
    expect(cursor()).toBe('tree-readme')
  })

  it('opens and shuts a folder by click, and leaves the open set alone for a leaf', async () => {
    const onOpenChange = vi.fn()
    render(<TreeView nodes={nodes} label="Files" onOpenChange={onOpenChange} />)
    await userEvent.click(row('README.md'))
    expect(onOpenChange).not.toHaveBeenCalled()
    await userEvent.click(row('src'))
    expect(row('src').getAttribute('aria-expanded')).toBe('true')
    await userEvent.click(row('src'))
    expect(row('src').getAttribute('aria-expanded')).toBe('false')
  })

  it('moves the cursor to the row clicked, so the arrows go on from there', async () => {
    render(<TreeView nodes={nodes} label="Files" />)
    await userEvent.click(row('README.md'))
    expect(cursor()).toBe('tree-readme')
    await userEvent.keyboard('{ArrowDown}')
    expect(cursor()).toBe('tree-empty')
  })

  it('draws an empty tree without a cursor', () => {
    render(<TreeView nodes={[]} label="Files" />)
    expect(screen.getByRole('tree').hasAttribute('aria-activedescendant')).toBe(false)
  })
})

describe('the box it is drawn in', () => {
  it('is the tree itself when every row is drawn, with nothing scrolling round it', () => {
    const { container } = render(<TreeView nodes={nodes} label="Files" className="mt-2" />)
    const tree = screen.getByRole('tree')
    expect(container.firstElementChild).toBe(tree)
    expect(tree.className).toContain('focus-visible:outline-accent')
    expect(tree.className).toContain('mt-2')
  })

  it('is the scroller when windowed, its rows riding down the spacer as it scrolls', () => {
    const height = Object.getOwnPropertyDescriptor(Element.prototype, 'clientHeight')!
    Object.defineProperty(Element.prototype, 'clientHeight', { configurable: true, get: () => 240 })
    try {
      const many: TreeNode[] = Array.from({ length: 500 }, (_, index) => ({ id: `f${index}`, label: `f${index}` }))
      render(<TreeView nodes={many} label="Files" rowHeight={24} overscan={0} />)
      const tree = screen.getByRole('tree')
      expect(tree.classList.contains('base-ui-disable-scrollbar')).toBe(true)
      tree.scrollTop = 24 * 100
      fireEvent.scroll(tree)
      const riding = screen.getAllByRole('treeitem')[0]!.parentElement as HTMLElement
      expect(riding.style.transform).toBe('translateY(2400px)')
    } finally {
      Object.defineProperty(Element.prototype, 'clientHeight', height)
    }
  })
})
