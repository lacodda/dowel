// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { Avatar, AvatarGroup, initialsOf } from './avatar'
import { expectNoA11yViolations } from '../../tests/a11y'

describe('initialsOf', () => {
  it('takes the first and the last word, not the first of every word', () => {
    // A middle name has no business on a tile eight pixels wide.
    expect(initialsOf('Ada Byron Lovelace')).toBe('AL')
  })

  it('treats a hyphenated name as one word', () => {
    // Splitting on punctuation is the version everyone writes, and it turns
    // one surname into two letters that are not the person's.
    expect(initialsOf('Anne-Marie Dubois')).toBe('AD')
  })

  it('gives a single word two letters', () => {
    // One letter is a smaller difference between two people than the tile is
    // wide.
    expect(initialsOf('Prince')).toBe('PR')
  })

  it('does not cut a character in half', () => {
    // `charAt` on a name outside the basic plane returns half a surrogate
    // pair, and the tile shows a replacement glyph.
    expect(initialsOf('𝒜da Lovelace')).toBe('𝒜L')
    expect(initialsOf('😀 Smith')).toBe('😀S')
  })

  it('raises case once, at the end', () => {
    expect(initialsOf('ada lovelace')).toBe('AL')
  })

  it('has nothing to say about an empty name', () => {
    expect(initialsOf('   ')).toBe('')
  })
})

describe('Avatar', () => {
  it('announces the person once', () => {
    // The picture carries `alt=""` so the name comes from the tile and not
    // from both.
    const { container } = render(<Avatar name="Ada Lovelace" src="https://example.test/a.png" />)
    expect(screen.getByRole('img', { name: 'Ada Lovelace' })).toBeDefined()
    expect(container.querySelector('img')?.getAttribute('alt')).toBe('')
  })

  it('falls back to initials when there is no picture', () => {
    render(<Avatar name="Ada Lovelace" />)
    expect(screen.getByText('AL')).toBeDefined()
  })

  it('falls back to initials when the picture fails to load', () => {
    // The common case, not the odd one: profile links expire, and without
    // this the tile shows a broken-image glyph over the letters it replaced.
    const { container } = render(<Avatar name="Ada Lovelace" src="https://example.test/gone.png" />)
    const img = container.querySelector('img')
    expect(img).not.toBeNull()

    fireEvent.error(img!)

    expect(container.querySelector('img')).toBeNull()
    expect(screen.getByText('AL')).toBeDefined()
  })

  it('takes a fallback of its own for a thing that is not a person', () => {
    render(<Avatar name="dowel" fallback={<svg data-testid="mark" />} />)
    expect(screen.getByTestId('mark')).toBeDefined()
    expect(screen.queryByText('DO')).toBeNull()
  })

  it('carries no colour outside the vocabulary', () => {
    // In particular no hue derived from the name: a face is not `--bad`, and a
    // hash into a palette collides with the status vocabulary.
    const { container } = render(<Avatar name="Ada Lovelace" />)
    const className = container.firstElementChild?.className ?? ''
    expect(className).toContain('bg-soft')
    expect(className).not.toMatch(/\bdark:/)
    expect(className).not.toMatch(/#[0-9a-f]{3,8}\b/i)
  })

  it('takes a tone of the palette when the caller names one, and only then', () => {
    // A mark in the hue its profile named: chosen, never computed from the name.
    const toned = render(<Avatar name="Needs a look" tone="warn" />)
    const className = toned.container.firstElementChild?.className ?? ''
    expect(className).toContain('bg-warn-soft')
    expect(className).toContain('text-warn')
    expect(className).not.toContain('bg-soft')
    toned.unmount()
    for (const [tone, ground] of [
      ['accent', 'bg-accent-soft'],
      ['good', 'bg-good-soft'],
      ['bad', 'bg-bad-soft'],
      ['info', 'bg-info-soft'],
    ] as const) {
      const { container, unmount } = render(<Avatar name="Mark" tone={tone} />)
      expect(container.firstElementChild?.className, tone).toContain(ground)
      unmount()
    }
  })

  it('sizes an icon it is given by the size of the tile, unless the icon says its own', () => {
    for (const [size, step] of [
      ['xs', 'size-3'],
      ['sm', 'size-3.5'],
      ['md', 'size-4'],
      ['lg', 'size-5'],
      ['xl', 'size-7'],
    ] as const) {
      const { container, unmount } = render(<Avatar name="Mark" size={size} fallback={<svg />} />)
      expect(container.firstElementChild?.className, size).toContain(`[&_svg:not([class*=size-])]:${step}`)
      unmount()
    }
  })

  it('lets the caller win a conflict', () => {
    const { container } = render(<Avatar name="Ada Lovelace" className="rounded-none" />)
    const className = container.firstElementChild?.className ?? ''
    expect(className).toContain('rounded-none')
    expect(className).not.toContain('rounded-full')
  })

  it('passes the accessibility gate', async () => {
    await expectNoA11yViolations(<Avatar name="Ada Lovelace" />)
  })
})

describe('AvatarGroup', () => {
  const people = [
    { name: 'Ada Lovelace' },
    { name: 'Alan Turing' },
    { name: 'Grace Hopper' },
    { name: 'Edsger Dijkstra' },
    { name: 'Barbara Liskov' },
  ]

  it('shows the count of the ones it did not draw', () => {
    render(<AvatarGroup people={people} max={3} />)
    expect(screen.getByText('+2')).toBeDefined()
    expect(screen.getAllByRole('img')).toHaveLength(3)
  })

  it('says nothing about a remainder there is none of', () => {
    render(<AvatarGroup people={people.slice(0, 2)} max={3} />)
    expect(screen.queryByText(/^\+/)).toBeNull()
  })

  it('paints the first face on top of the second', () => {
    // Later siblings paint over earlier ones by default, which would put the
    // last face over the first. The eye reads left to right and expects the
    // leftmost tile whole.
    const { container } = render(<AvatarGroup people={people} max={3} />)
    const tiles = [...container.querySelectorAll('[role="img"]')] as HTMLElement[]
    const depth = tiles.map((tile) => Number(tile.style.zIndex))
    // Strictly falling: the leftmost tile is painted over every one after it.
    expect(depth).toEqual([...depth].sort((left, right) => right - left))
    expect(new Set(depth).size).toBe(depth.length)
  })

  it('puts the count behind every face', () => {
    const { container } = render(<AvatarGroup people={people} max={2} />)
    const count = screen.getByText('+3') as HTMLElement
    const first = container.querySelector('[role="img"]') as HTMLElement
    expect(Number(count.style.zIndex)).toBeLessThan(Number(first.style.zIndex))
  })

  it('does not name the count as a person', () => {
    // There is nobody behind `+3`, so it is text rather than a labelled image.
    render(<AvatarGroup people={people} max={2} />)
    expect(screen.getAllByRole('img')).toHaveLength(2)
  })

  it('names the row when the product gives it a name', () => {
    render(<AvatarGroup people={people} max={2} label="Assignees" />)
    expect(screen.getByRole('group', { name: 'Assignees' })).toBeDefined()
  })

  it('draws a thing with its icon and its tone', () => {
    render(
      <AvatarGroup
        people={[
          { name: 'The good one', fallback: <svg data-testid="star" />, tone: 'good' },
          { name: 'Working on it', fallback: <svg data-testid="clock" />, tone: 'warn' },
        ]}
      />,
    )
    const [good, working] = screen.getAllByRole('img')
    expect(good!.getAttribute('aria-label')).toBe('The good one')
    expect(good!.className).toContain('bg-good-soft')
    expect(working!.className).toContain('bg-warn-soft')
    expect(screen.getByTestId('star')).toBeDefined()
    expect(screen.getByTestId('clock')).toBeDefined()
  })

  it('says each tile’s name in a tooltip, on hover', async () => {
    // Initials are not a name and an icon is not a word.
    const user = userEvent.setup()
    render(<AvatarGroup people={[{ name: 'Working on it', fallback: <svg /> }, { name: 'Alan Turing' }]} />)
    await user.hover(screen.getByRole('img', { name: 'Working on it' }))
    expect(await screen.findByText('Working on it', { selector: ':not([role="img"])' })).toBeDefined()
  })

  it('cuts a notch out of every tile the one before it overlaps, and none out of the first', () => {
    // A ring in the page's colour cut a clean edge only on the page's ground:
    // in a raised table row or a hovered one it was a band of the wrong
    // colour. A notch is transparent, so any ground shows through it.
    const { container } = render(<AvatarGroup people={people} max={3} size="md" />)
    const tiles = [...container.querySelectorAll('[role="img"]')] as HTMLElement[]
    const count = screen.getByText('+2') as HTMLElement
    expect(tiles[0]!.style.maskImage).toBe('')
    for (const tile of [tiles[1]!, tiles[2]!, count]) {
      expect(tile.style.maskImage).toContain('radial-gradient')
      // A md tile is 8 steps: the one in front is centred 2 - 4 = -2 steps
      // from this tile's left edge, and cut at its radius of 4 steps plus 2px.
      expect(tile.style.maskImage).toContain('calc(var(--spacing) * -2) 50%')
      expect(tile.style.maskImage).toContain('transparent calc(var(--spacing) * 4 + 2px)')
    }
    for (const tile of [...tiles, count]) expect(tile.className).not.toMatch(/\bring-/)
  })

  it('measures the notch by the size of the tiles', () => {
    // The overlap is about a quarter of the tile, and the notch is centred on
    // the tile in front: overlap - tile / 2 from this tile's left edge.
    for (const [size, tuck, centre, radius] of [
      ['xs', '-ml-1.5', -1, 2.5],
      ['sm', '-ml-1.5', -1.5, 3],
      ['lg', '-ml-2.5', -2.5, 5],
      ['xl', '-ml-3.5', -3.5, 7],
    ] as const) {
      const { container, unmount } = render(<AvatarGroup people={people} max={2} size={size} />)
      const second = container.querySelectorAll('[role="img"]')[1] as HTMLElement
      expect(second.className, size).toContain(tuck)
      expect(second.style.maskImage, size).toContain(`calc(var(--spacing) * ${centre}) 50%`)
      expect(second.style.maskImage, size).toContain(`transparent calc(var(--spacing) * ${radius} + 2px)`)
      unmount()
    }
  })

  it('draws a count alone with nothing to tuck under', () => {
    render(<AvatarGroup people={people} max={0} />)
    const count = screen.getByText('+5') as HTMLElement
    expect(count.className).not.toMatch(/-ml-/)
    expect(count.style.maskImage).toBe('')
  })

  it('passes the accessibility gate, for people and for things', async () => {
    const faces = await expectNoA11yViolations(<AvatarGroup people={people} max={3} label="Assignees" />)
    faces.unmount()
    await expectNoA11yViolations(
      <AvatarGroup label="Marks" people={[{ name: 'The good one', fallback: <svg aria-hidden />, tone: 'good' }]} />,
    )
  })
})
