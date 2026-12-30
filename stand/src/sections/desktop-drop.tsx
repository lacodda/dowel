import { useRef, useState } from 'react'
import { cn } from 'dowel-ui'
import { Row } from '../row'
import { Button } from '../../../registry/ui/button'
import { useDesktopDrop, type DropPoint } from '../../../registry/ui/desktop-drop'
import { centreOf, useStandWindow } from './stand-window'

const TRACKS = ['Harbour lights', 'Salt on the glass', 'Before the ferry']

/** A list that already has a job, and takes a file for one of its rows. */
export function DesktopDropSection() {
  const window = useStandWindow()
  const list = useRef<HTMLUListElement>(null)
  const [aimed, setAimed] = useState<number>()
  const [heard, setHeard] = useState('Nothing yet.')

  const rowAt = ({ y }: DropPoint) => {
    const at = [...(list.current?.children ?? [])].findIndex((row) => y <= row.getBoundingClientRect().bottom)
    return at === -1 ? undefined : at
  }
  const over = useDesktopDrop({
    source: window.source,
    target: list,
    onHover: (point) => setAimed(point ? rowAt(point) : undefined),
    onDrop: (paths, point) => setHeard(`${TRACKS[rowAt(point) ?? 0]} took ${paths.join(', ')}`),
  })
  const row = (at: number) => centreOf(list.current?.children[at])

  return (
    <Row label="a list that takes a file for the row it is let go on (the buttons play the window)">
      <div className="flex w-full flex-col gap-3">
        <ul
          ref={list}
          className={cn('m-0 list-none divide-y divide-line rounded-lg border border-line p-0', over && 'border-accent')}
        >
          {TRACKS.map((track, at) => (
            <li key={track} className={cn('px-3 py-2 text-base', aimed === at && 'bg-accent-soft forced-edge')}>
              {track}
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={() => window.say({ type: 'over', ...row(1) })}>
            Hold a file over the second
          </Button>
          <Button size="sm" onClick={() => window.say({ type: 'drop', ...row(1), paths: ['/takes/salt-3.wav'] })}>
            Let it go there
          </Button>
          <Button size="sm" onClick={() => window.say({ type: 'leave' })}>
            Leave the window
          </Button>
        </div>
        <p role="status" className="m-0 font-mono text-xs text-dim">
          {heard}
        </p>
      </div>
    </Row>
  )
}
