# window-drop

Source: https://lacodda.github.io/dowel/components/window-drop

FENCE0 

See it live on the stand: https://lacodda.github.io/dowel/stand/#window-drop

Two zones in one window, each keeping the drop that lands on its own box - the buttons play the window.

## Notes

**On the desktop the drop is the window's.** A Tauri window with
`dragDropEnabled` — the default on Windows — takes a drop from a folder before
the page does. No `drop` event reaches an element: the webview reports it once,
for the whole window, with the paths and a position in physical pixels. A
[FileDrop](/dowel/components/file-drop/) on that window never lights and never
takes anything, unless it hears the window.

```tsx
import { FileDrop } from '@/components/ui/file-drop'
import { windowDrop } from '@/components/ui/window-drop'

<FileDrop
  accept="image/*,.png,.jpg,.webp"
  onFiles={attach}
  desktop={{ source: windowDrop, onPaths: attachPaths, onReject: (refused) => say(refused) }}
  aria-label={t('cover')}
>
  {t('drop-or-choose')}
</FileDrop>
```

A part of the screen that is not a zone - a card, a table, a page being
written - hears the same source through
[`useDesktopDrop`](/dowel/components/desktop-drop/).

**One listener, shared.** The first zone that subscribes starts it, the last
one to leave stops it, and every zone on the screen hears every event and keeps
the drop that lands on its own box — two zones side by side never both take one
picture. A listener still being taken down when the next one starts is kept
quiet, so a screen that swaps its zones never hands a drop over twice.

**The position arrives in the page's pixels.** The window's physical pixels
divided by `devicePixelRatio`, which counts the page's zoom as well as the
screen's scale, so a zone compares it with `getBoundingClientRect()` and
nothing else.

**It is the only file of the three that imports Tauri.** A product in a browser
installs FileDrop and not this, and pays for no `@tauri-apps/api`. Outside
Tauri — a browser preview, a test, the stand — subscribing does nothing rather
than throwing on the first render.

**The window has to be allowed to say it.** The listener needs the core event
permission your capabilities already grant by default (`core:default`). A
window that refuses it leaves the zones with their picker, and the next zone to
arrive asks again.

## Exports

| Export | Type | |
| --- | --- | --- |
| `windowDrop` | `DesktopDropSource` | The window's drops — the `source` of `useDesktopDrop`, and of a FileDrop's `desktop` prop |
