import { useRef, useState } from 'react'
import type { DesktopDropEvent, DesktopDropSource } from '../../../registry/ui/desktop-drop'

/*
 * The stand runs in a browser, where no window takes a drop before the page:
 * `windowDrop` subscribes to nothing here. So the window is played by buttons -
 * a source of the same shape, saying what Tauri would say.
 */

/** A window the buttons speak for. */
export function useStandWindow() {
  const listeners = useRef(new Set<(event: DesktopDropEvent) => void>())
  const [source] = useState<DesktopDropSource>(() => ({
    subscribe(listener) {
      listeners.current.add(listener)
      return () => listeners.current.delete(listener)
    },
  }))
  const say = (event: DesktopDropEvent) => {
    for (const listener of [...listeners.current]) listener(event)
  }
  return { source, say }
}

/** The centre of an element, in the page's pixels - where the window would
 * say the pointer is. */
export function centreOf(element: Element | null | undefined) {
  const box = element?.getBoundingClientRect()
  return box ? { x: box.left + box.width / 2, y: box.top + box.height / 2 } : { x: -1, y: -1 }
}
