import { useEffect, useEffectEvent, useRef, useState, type RefObject } from 'react'

/*
 * Files let go on one part of the screen, for a part that is not a FileDrop.
 *
 * A Tauri window takes a drop from the desktop before the page does and says
 * it once, for the whole window: the paths, and where the pointer was. Which
 * part of the screen it was meant for is the page's question, and FileDrop
 * answers it for a zone. Most of what takes files in a desktop product is not
 * a zone, though - it is a card that already has a job, the rows of a table, a
 * note being written - and kilna has twelve of those. This is the answer on
 * its own, with nothing drawn: whether a drag is over the target now, and the
 * paths when they are let go on it. FileDrop is built on it.
 *
 * **What is drawn at the point has the last word, not only whose box it is.**
 * A card under an open dialog has a box where the dialog stands, and so has a
 * row scrolled out of its pane; a drop on the dialog is not a drop on the
 * card.
 *
 * **It imports no Tauri.** The window's drops come in as a `source` -
 * `windowDrop` from the `window-drop` item - so a test plays the window, and a
 * product that has more to say about a drag wraps the source rather than
 * asking for an option here.
 */

/** What a window says about files dragged over it from the desktop, with the
 * position already in the page's own pixels. */
export type DesktopDropEvent =
  | { type: 'enter' | 'over'; x: number; y: number }
  | { type: 'drop'; x: number; y: number; paths: string[] }
  | { type: 'leave' }

/** Where a window's drops come from: anything a target can subscribe to and
 * stop hearing. `windowDrop` is Tauri's; a test hands in its own. */
export interface DesktopDropSource {
  subscribe(listener: (event: DesktopDropEvent) => void): () => void
}

/** A point in the page's pixels. */
export interface DropPoint {
  x: number
  y: number
}

export interface DesktopDropOptions {
  /** The window's drops - `windowDrop`. Without a source nothing is heard. */
  source: DesktopDropSource | undefined
  /** Where a drop is taken: on one element, or anywhere in the window. */
  target: RefObject<Element | null> | 'window'
  /** The paths let go on the target, and the point they landed on. */
  onDrop: (paths: string[], point: DropPoint) => void
  /** Where files are held over the target as they move, and `null` once they
   * leave it or land - for a target of many parts, such as the rows of a
   * table, to light the one a drop would land on. */
  onHover?: (point: DropPoint | null) => void
  /** Hears nothing for now. */
  disabled?: boolean
}

/** Whether a point is on the element: in its box, edges included, and with
 * nothing else drawn over it there. */
function landsOn(element: Element | null, { x, y }: DropPoint): boolean {
  if (element === null) return false
  const box = element.getBoundingClientRect()
  if (x < box.left || x > box.right || y < box.top || y > box.bottom) return false
  // Asked only where there is a layout to answer: a test's DOM has none, and
  // supplies the box alone.
  const top = 'elementFromPoint' in document ? document.elementFromPoint(x, y) : null
  return top === null || element.contains(top)
}

/** Whether a drag from the desktop is over the target now. */
export function useDesktopDrop({ source, target, onDrop, onHover, disabled = false }: DesktopDropOptions): boolean {
  const [over, setOver] = useState(false)
  // Beside the state, because a drag is a stream: two events can arrive
  // before a render, and the second has to know what the first one said.
  const held = useRef(false)

  const hover = (point: DropPoint | null) => {
    if (point === null && !held.current) return
    held.current = point !== null
    setOver(point !== null)
    onHover?.(point)
  }

  /* Read when an event arrives rather than subscribed to: the handlers a
   * product writes inline change on every render, and subscribing again each
   * time would lose the events that land while one listener is taken down and
   * the next put up. */
  const hear = useEffectEvent((event: DesktopDropEvent) => {
    if (event.type === 'leave') {
      hover(null)
      return
    }
    const point = { x: event.x, y: event.y }
    const here = target === 'window' || landsOn(target.current, point)
    if (event.type !== 'drop') {
      hover(here ? point : null)
      return
    }
    hover(null)
    if (here && event.paths.length > 0) onDrop(event.paths, point)
  })
  const forget = useEffectEvent(() => hover(null))

  useEffect(() => {
    if (source === undefined || disabled) return
    const stop = source.subscribe((event) => hear(event))
    return () => {
      stop()
      // A target switched off in the middle of a drag will hear no leave.
      forget()
    }
  }, [source, disabled])

  return over
}
