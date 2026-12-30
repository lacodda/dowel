# desktop-drop

Source: https://lacodda.github.io/dowel/components/desktop-drop

FENCE0 

See it live on the stand: https://lacodda.github.io/dowel/stand/#desktop-drop

A list that takes a file for the row it is let go on - the buttons play the window.

## Usage

[FileDrop](/dowel/components/file-drop/) draws a zone. Most of what takes files
in a desktop product is not one: it already has a job, and a file let go on it
is one more thing it can do. This is the answer with nothing drawn - whether a
drag is over the part now, and the paths when they are let go on it.

```tsx
import { useDesktopDrop } from '@/components/ui/desktop-drop'
import { windowDrop } from '@/components/ui/window-drop'

function Cover({ onPaths }: { onPaths: (paths: string[]) => void }) {
  const card = useRef<HTMLDivElement>(null)
  const over = useDesktopDrop({ source: windowDrop, target: card, onDrop: onPaths })
  return (
    <div ref={card} className={cn('rounded-lg border border-line', over && 'border-accent bg-accent-soft forced-edge')}>
      …
    </div>
  )
}
```

`target: 'window'` takes a drop anywhere, for a page that is one thing - a note
being written, a folder of files. `onHover` says where the files are held as
they move, for a target of many parts: light the row a drop would land on, and
read the same point in `onDrop`.

## Notes

**What is drawn at the point has the last word.** A card under an open dialog
has a box where the dialog stands, and so has a row scrolled out of its pane. A
drop on the dialog is not a drop on the card. With `target: 'window'` there is
nothing to compare with, so a page that opens dialogs over itself says
`disabled` while one is open.

**It filters nothing.** What a card takes is the product's question, and so is
what it says about the rest. FileDrop, which has an `accept`, is built on this
and does both.

**It imports no Tauri.** The window comes in as `source`, so a test plays it
with ten lines, and a product with more to say about a drag wraps the source. A
window whose own files can be dragged out of it does not want them back:

```ts
const fromOutside: DesktopDropSource = {
  subscribe: (listener) => windowDrop.subscribe((event) => listener(draggingOut() ? { type: 'leave' } : event)),
}
```

Keep a wrapper like that outside the component: a new `source` is a new
subscription.

**The keyboard needs another way in.** Nobody drops a file without a pointer, so
whatever takes one also has a button that picks one.

## Exports

| Export | Type | |
| --- | --- | --- |
| `useDesktopDrop` | `(options) => boolean` | Whether a drag from the desktop is over the target |
| `DesktopDropOptions` | `{ source, target, onDrop, onHover?, disabled? }` | |
| `DesktopDropSource` | `{ subscribe(listener) }` | Where the window's drops come from |
| `DesktopDropEvent` | `enter`, `over`, `drop` or `leave` | What a window says, in the page's pixels |
| `DropPoint` | `{ x, y }` | A point in the page's pixels |
