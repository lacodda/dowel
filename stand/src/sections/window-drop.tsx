import { useRef, useState } from 'react'
import { Row } from '../row'
import { Button } from '../../../registry/ui/button'
import { FileDrop, type DesktopDropEvent, type DesktopDropSource } from '../../../registry/ui/file-drop'

/*
 * The stand runs in a browser, where no window takes a drop before the page:
 * `windowDrop` subscribes to nothing here. So the window is played by the
 * buttons below - a source of the same shape, saying what Tauri would say -
 * and the two zones show the part that matters: each keeps the drop that
 * lands on its own box, and the other stays out of it.
 */

/** A window the buttons speak for. */
function useStandWindow() {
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
function centreOf(element: HTMLElement | null) {
  const box = element?.getBoundingClientRect()
  return box ? { x: box.left + box.width / 2, y: box.top + box.height / 2 } : { x: -1, y: -1 }
}

export function WindowDropSection() {
  const window = useStandWindow()
  const cover = useRef<HTMLDivElement>(null)
  const references = useRef<HTMLDivElement>(null)
  const [heard, setHeard] = useState<string[]>([])

  const note = (line: string) => setHeard((lines) => [...lines.slice(-2), line])

  return (
    <Row label="two zones in one window - each keeps the drop that lands on its own box (the buttons play the window)">
      <div className="flex w-full flex-col gap-3">
        <div className="grid grid-cols-2 gap-3">
          <div ref={cover}>
            <FileDrop
              aria-label="Cover"
              accept="image/*,.png,.jpg,.webp"
              onFiles={() => undefined}
              desktop={{
                source: window.source,
                onPaths: (paths) => note(`Cover took ${paths.join(', ')}`),
                onReject: (refused) => note(`Cover refused ${refused.map((one) => one.path).join(', ')}`),
              }}
            >
              <span className="text-sm text-dim">A picture for the cover</span>
            </FileDrop>
          </div>
          <div ref={references}>
            <FileDrop
              aria-label="References"
              multiple
              onFiles={() => undefined}
              desktop={{ source: window.source, onPaths: (paths) => note(`References took ${paths.join(', ')}`) }}
            >
              <span className="text-sm text-dim">Anything, as references</span>
            </FileDrop>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={() => window.say({ type: 'over', ...centreOf(cover.current) })}>
            Drag over the cover
          </Button>
          <Button
            size="sm"
            onClick={() => window.say({ type: 'drop', ...centreOf(cover.current), paths: ['/sketches/dawn.png', '/notes.txt'] })}
          >
            Drop a picture and a note on the cover
          </Button>
          <Button
            size="sm"
            onClick={() => window.say({ type: 'drop', ...centreOf(references.current), paths: ['/notes.txt'] })}
          >
            Drop a note on the references
          </Button>
          <Button size="sm" onClick={() => window.say({ type: 'leave' })}>
            Leave the window
          </Button>
        </div>
        <ul aria-live="polite" className="m-0 min-h-5 list-none p-0 font-mono text-xs text-dim">
          {heard.map((line, index) => (
            <li key={`${index}-${line}`}>{line}</li>
          ))}
        </ul>
      </div>
    </Row>
  )
}
