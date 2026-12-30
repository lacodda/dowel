// @vitest-environment jsdom
import { useRef } from 'react'
import { act, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useDesktopDrop, type DesktopDropEvent, type DesktopDropOptions } from './desktop-drop'

/*
 * What a part of the screen hears of the window's drag. jsdom lays nothing
 * out, so the box of the target and the element drawn at a point are the two
 * things a test supplies; the window is a source the test speaks through.
 */

function source() {
  const listeners = new Set<(event: DesktopDropEvent) => void>()
  return {
    listeners,
    subscribe: vi.fn((listener: (event: DesktopDropEvent) => void) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    }),
    say(...events: DesktopDropEvent[]) {
      act(() => {
        for (const event of events) for (const listener of [...listeners]) listener(event)
      })
    },
  }
}

type CardProps = Partial<Omit<DesktopDropOptions, 'target'>> & { anywhere?: boolean; gone?: boolean }

/** A card at 100,100 - 300,200, saying whether it is lit. */
function Card({ anywhere = false, gone = false, source, onDrop = () => {}, ...options }: CardProps) {
  const card = useRef<HTMLDivElement>(null)
  const over = useDesktopDrop({ source, target: anywhere ? 'window' : card, onDrop, ...options })
  return (
    <>
      <output>{over ? 'lit' : 'dark'}</output>
      {!gone && (
        <div
          ref={(node) => {
            card.current = node
            if (node) node.getBoundingClientRect = () => ({ left: 100, top: 100, right: 300, bottom: 200 }) as DOMRect
          }}
        >
          <span>inside</span>
        </div>
      )}
    </>
  )
}
const lit = () => screen.getByRole('status').textContent === 'lit'
const on = { x: 150, y: 150 }
const off = { x: 50, y: 50 }

/** Says what is drawn at every point, as a browser with a layout would. */
function draw(element: Element | null) {
  Object.defineProperty(document, 'elementFromPoint', { configurable: true, value: () => element })
}
afterEach(() => {
  Reflect.deleteProperty(document, 'elementFromPoint')
})

describe('useDesktopDrop', () => {
  it('hands over what was let go on the target, and where', () => {
    const window = source()
    const onDrop = vi.fn()
    render(<Card source={window} onDrop={onDrop} />)
    window.say({ type: 'drop', ...off, paths: ['/elsewhere.png'] })
    window.say({ type: 'drop', ...on, paths: ['/a.png', '/b.png'] })
    expect(onDrop).toHaveBeenCalledExactlyOnceWith(['/a.png', '/b.png'], on)
  })

  it('takes nothing from a drag that carried no files', () => {
    // A line of text dragged in from another program.
    const window = source()
    const onDrop = vi.fn()
    render(<Card source={window} onDrop={onDrop} />)
    window.say({ type: 'drop', ...on, paths: [] })
    expect(onDrop).not.toHaveBeenCalled()
  })

  it('is lit while the drag is over it, and only then', () => {
    const window = source()
    render(<Card source={window} />)
    for (const [event, expected] of [
      [{ type: 'enter', ...on }, true],
      [{ type: 'over', ...off }, false],
      [{ type: 'over', ...on }, true],
      [{ type: 'leave' }, false],
      [{ type: 'over', ...on }, true],
      [{ type: 'drop', ...on, paths: ['/a.png'] }, false],
    ] as [DesktopDropEvent, boolean][]) {
      window.say(event)
      expect(lit(), JSON.stringify(event)).toBe(expected)
    }
  })

  it('leaves alone what is drawn over the target', () => {
    // An open dialog stands where the card's box is; a row scrolled out of its
    // pane has a box under whatever is drawn there.
    const window = source()
    const onDrop = vi.fn()
    render(
      <>
        <Card source={window} onDrop={onDrop} />
        <p>a dialog</p>
      </>,
    )
    draw(screen.getByText('a dialog'))
    window.say({ type: 'over', ...on })
    expect(lit()).toBe(false)
    window.say({ type: 'drop', ...on, paths: ['/a.png'] })
    expect(onDrop).not.toHaveBeenCalled()

    // What is drawn there and is its own is it.
    draw(screen.getByText('inside'))
    window.say({ type: 'over', ...on })
    expect(lit()).toBe(true)
    window.say({ type: 'drop', ...on, paths: ['/a.png'] })
    expect(onDrop).toHaveBeenCalledOnce()
  })

  it('goes by the box where nothing is drawn at the point', () => {
    const window = source()
    render(<Card source={window} />)
    draw(null)
    window.say({ type: 'over', ...on })
    expect(lit()).toBe(true)
    window.say({ type: 'over', ...off })
    expect(lit()).toBe(false)
  })

  it('takes a drop anywhere in the window when the window is the target', () => {
    const window = source()
    const onDrop = vi.fn()
    render(<Card anywhere source={window} onDrop={onDrop} />)
    window.say({ type: 'over', ...off })
    expect(lit()).toBe(true)
    window.say({ type: 'drop', ...off, paths: ['/a.png'] })
    expect(onDrop).toHaveBeenCalledExactlyOnceWith(['/a.png'], off)
  })

  it('takes nothing for a target that is not on the screen', () => {
    const window = source()
    const onDrop = vi.fn()
    render(<Card gone source={window} onDrop={onDrop} />)
    window.say({ type: 'over', ...on }, { type: 'drop', ...on, paths: ['/a.png'] })
    expect(lit()).toBe(false)
    expect(onDrop).not.toHaveBeenCalled()
  })

  it('says where the files are held, and once that they are not', () => {
    // All in one breath, before a render: a drag is faster than the screen.
    const window = source()
    const onHover = vi.fn()
    render(<Card source={window} onHover={onHover} />)
    const next = { x: 160, y: 170 }
    window.say(
      { type: 'over', ...off },
      { type: 'over', ...on },
      { type: 'over', ...next },
      { type: 'over', ...off },
      { type: 'leave' },
      { type: 'over', ...on },
      { type: 'drop', ...on, paths: ['/a.png'] },
    )
    expect(onHover.mock.calls.map(([point]) => point as unknown)).toEqual([on, next, null, on, null])
  })

  it('goes dark, and says so, when it is switched off in the middle of a drag', () => {
    const window = source()
    const onHover = vi.fn()
    const { rerender } = render(<Card source={window} onHover={onHover} />)
    window.say({ type: 'over', ...on })
    rerender(<Card source={window} onHover={onHover} disabled />)
    expect(lit()).toBe(false)
    expect(onHover).toHaveBeenLastCalledWith(null)
    expect(window.listeners.size).toBe(0)
    rerender(<Card source={undefined} />)
    expect(window.subscribe).toHaveBeenCalledOnce()
  })

  it('subscribes once, whatever is written inline, and answers with the latest', () => {
    const window = source()
    const [first, second] = [vi.fn(), vi.fn()]
    const { rerender, unmount } = render(<Card source={window} onDrop={(paths) => first(paths)} />)
    rerender(<Card source={window} onDrop={(paths) => second(paths)} />)
    window.say({ type: 'drop', ...on, paths: ['/a.png'] })
    expect(window.subscribe).toHaveBeenCalledOnce()
    expect(first).not.toHaveBeenCalled()
    expect(second).toHaveBeenCalledWith(['/a.png'])
    unmount()
    expect(window.listeners.size).toBe(0)
  })
})
