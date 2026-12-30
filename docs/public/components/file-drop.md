# FileDrop

Source: https://lacodda.github.io/dowel/components/file-drop

FENCE0 

See it live on the stand: https://lacodda.github.io/dowel/stand/#file-drop

Taking files, filtering them, and closed.

## Notes

**It takes files. It does not upload them.** Where they go, with which
credentials, retried how, resumed or not — that is your transport, and a
primitive that owned it would be wrong for every product whose upload does not
look like the one it guessed. This is the same boundary
[Field](/dowel/components/field/) draws around validation: the component knows
the shape of the interaction, you know what the interaction means.

```tsx
<FileDrop
  accept="image/*"
  maxSize={5 * 1024 * 1024}
  multiple
  onFiles={(files) => upload(files)}
  onReject={(rejections) => toast(explain(rejections))}
  aria-label={t('attachments')}
>
  {t('drop-or-choose')}
</FileDrop>
```

**There is a real `<input type="file">` underneath**, hidden with `sr-only`
rather than `display: none`. That is not fussiness: hidden the other way it is
unfocusable, the label stops reaching it, and the field becomes mouse-only. The
native input is also what the operating system's picker attaches to and what a
screen reader announces as a file field.

**Its name is your label and then the words on it**: "Attachments, drop files
here, or choose them". The label alone would hide the words a sighted reader
goes by, and whoever steers by voice says those: "click choose them".

**Rejected files are reported, not swallowed.** A file dropped and silently
ignored looks like a broken page. `onReject` hands back each file with a
reason — `type`, `size` or `count` — and you turn that into a sentence, in your
own language.

**Two browser defaults are handled**, and both are invisible until they are
not. `dragover` is prevented, without which the browser navigates to the
dropped file and the form the reader was filling in is simply gone. And the
input's value is cleared after each change, without which choosing the same
file twice in a row fires nothing the second time.

**On the desktop, `desktop` is the way in.** A Tauri window with
`dragDropEnabled` takes a drop from a folder before the page sees it, so no
`drop` event reaches the zone. Give it the window's drops —
`desktop={{ source: windowDrop, onPaths }}`, with `windowDrop` from
[window-drop](/dowel/components/window-drop/) — and the zone lights while the
drag is over its own box and hands over the paths that land on it. One prop
rather than two, so a zone cannot listen without saying what it takes; and the
only file that imports Tauri is window-drop, so a product in a browser pays for
none of it.

A path has no type and no size until something reads the disk. On that path
`accept` is matched by its **extensions** alone and `maxSize` is not checked:
list the extensions you want beside any type (`image/*,.png,.jpg,.webp`) and
check a size when you open the file. A type with no extension beside it takes no
path — each one comes back to `desktop.onReject` with the reason `type`, rather
than being let through unchecked. `maxFiles` holds on both paths.

**`desktop.pick` makes the press answer in paths too.** What a file input hands
over in a Tauri window is a file without its path, so a product that keeps
paths would get them by a drop and not by a press. Give it the system's own
dialog and the zone is a button that opens it:

```tsx
import { open } from '@tauri-apps/plugin-dialog'

<FileDrop
  accept=".png,.jpg,.webp"
  onFiles={() => {}}
  desktop={{ source: windowDrop, pick: () => open({ multiple: true, filters }), onPaths: attach }}
>
```

What was picked goes through the same filters to the same `onPaths`, a dialog
shut without a choice does nothing, and a second press while one is open opens
no other. There is no file input under the zone then, so `onFiles` hears only
the drops a browser would hand over.

**What takes files is not always a zone.** A card that already has a job, the
rows of a table, a note being written:
[desktop-drop](/dowel/components/desktop-drop/) is the hook underneath, with
nothing drawn.

**The lit state counts enters and leaves rather than toggling.** `dragleave`
fires when the pointer crosses onto a *child* of the zone, so a zone that
toggled on it flickers as the pointer moves over its own text — the commonest
defect in hand-written drop zones.

## Props

| Prop | Type | Default | |
| --- | --- | --- | --- |
| `onFiles` (required) | `(files: File[]) => void` |  | Called with the files that passed the filters. |
| `onReject` | `(rejections: FileRejection[]) => void` |  | Called with the ones that did not, so the product can say why. |
| `accept` | `string` |  | What to take, in the form `<input accept>` uses: `image/*`, `.pdf,.docx`. |
| `maxSize` | `number` |  | Largest file, in bytes. |
| `maxFiles` | `number` |  | How many at once. Without it, any number. |
| `multiple` | `boolean` |  | Whether several may be chosen in the picker. |
| `disabled` | `boolean` |  | Dims the zone, ignores drops and disables the input underneath. |
| `children` | `ReactNode` |  | What the zone says. The product's words, in the product's language. |
| `className` | `string` |  |  |
| `id` | `string` |  | The `id` of the hidden file input, which the zone's label points at. A generated one if omitted. |
| `aria-label` | `string` |  | What the files are for, said to a screen reader before the zone's own words: "Attachments", then "Drop files here, or choose them". |
| `aria-labelledby` | `string` |  | The `id` of the element that says it on screen, instead. |
| `aria-describedby` | `string` |  | The `id` of the element that describes the field - the accepted types, the size limit. |
| `desktop` | `DesktopDrop` |  | Drops from the desktop into a window that takes them before the page - Tauri's, with `dragDropEnabled`. `{ source: windowDrop, onPaths }`. |
