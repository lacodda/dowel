import { useCallback, useId, useRef, useState, type DragEvent, type ReactNode } from 'react'
import { cn } from 'dowel-ui'
import { useDesktopDrop, type DesktopDropSource } from './desktop-drop'

export type { DesktopDropEvent, DesktopDropSource } from './desktop-drop'

/*
 * FileDrop.
 *
 * A place to put files: drag them onto it, or press it and pick them. It takes
 * files and hands them over - it does not upload them. Where they go, with
 * which credentials, retried how - that is the product's transport, and a
 * primitive that owned it would be wrong for every product whose upload does
 * not look like the one it guessed.
 *
 * The boundary is the same one `Field` draws around validation: the component
 * knows the shape of the interaction, the product knows what the interaction
 * means.
 *
 * The parts that are easy to get wrong, and are therefore here:
 *
 * - **A real `<input type="file">` underneath.** Not a div with a click
 *   handler. The native input is what makes the keyboard work, what the
 *   operating system's file picker attaches to, and what a screen reader
 *   announces as a file field. It is visually hidden, not `display: none` -
 *   hidden that way it is unfocusable, and the label stops reaching it.
 * - **The drag counter.** `dragleave` fires when the pointer crosses onto a
 *   *child* of the drop zone, so a zone that toggles on leave flickers as the
 *   pointer moves over its own text. Counting enters and leaves is the fix,
 *   and it is the single commonest defect in hand-written drop zones.
 * - **`dragover` must be prevented.** Without it the browser navigates to the
 *   file instead of dropping it - the drop appears to do nothing, and the page
 *   is replaced by a PDF.
 * - **Rejected files are reported, not swallowed.** A file dropped and
 *   silently ignored looks like a broken page. What is wrong with it is the
 *   product's word, so `onReject` hands back the file and the reason.
 *
 * **On the desktop the drop is the window's.** A Tauri window with
 * `dragDropEnabled` takes a drop from a folder before the page sees it: no
 * `drop` event reaches the zone, only the webview's own event, with paths
 * rather than files and a position in physical pixels. `desktop` is that
 * path. Its `source` says where the window's drops come from - `windowDrop`
 * from the `window-drop` item, which is the one file here that imports
 * Tauri, so a product in a browser installs none of it - and every zone on
 * the screen hears every drop and keeps the one that lands on it
 * (`desktop-drop`, which is there for what takes files and is not a zone).
 * kilna's styles screen has two zones side by side; one picture must not
 * become a copy in both.
 *
 * **And the picker is the product's.** What an `<input type="file">` hands
 * over in a Tauri window is a file without its path, so a product that keeps
 * paths would get them by a drop and not by a press. `desktop.pick` opens the
 * system's own dialog instead: the zone is then a button, and what was picked
 * goes through the same filters to the same `onPaths`.
 *
 * A path has no type and no size until something reads the disk, so on that
 * path `accept` is matched by its extensions alone and `maxSize` is not
 * checked: a zone that takes desktop drops lists the extensions it wants
 * (`image/*,.png,.jpg,.webp`), and the product checks a size when it opens
 * the file. A type with no extension beside it takes no path - refused, and
 * said so, rather than let through unchecked.
 */

/** Why a file was not accepted. The product turns this into a sentence. */
export type FileRejection = {
  file: File
  reason: 'type' | 'size' | 'count'
}

/** Why a path dropped from the desktop was not accepted. No `size`: a path
 * has none until the product opens it. */
export type PathRejection = {
  path: string
  reason: 'type' | 'count'
}

/** The desktop path of a zone: where the drops come from and what to do with
 * the paths. One prop, so a zone cannot listen without saying what it takes. */
export interface DesktopDrop {
  source: DesktopDropSource
  /** Opens the system's own dialog and answers with what was chosen, or `null`
   * - the shape Tauri's `open()` answers in. Given one, the zone is a button
   * and there is no file input under it. */
  pick?(): Promise<string | string[] | null>
  /** Called with the paths that landed on this zone, or were picked, and
   * passed the filters. */
  onPaths: (paths: string[]) => void
  /** Called with the ones that did not, so the product can say why. */
  onReject?: (rejections: PathRejection[]) => void
}

export interface FileDropProps {
  /** Called with the files that passed the filters. */
  onFiles: (files: File[]) => void
  /** Called with the ones that did not, so the product can say why. */
  onReject?: (rejections: FileRejection[]) => void
  /** What to take, in the form `<input accept>` uses: `image/*`, `.pdf,.docx`. */
  accept?: string
  /** Largest file, in bytes. */
  maxSize?: number
  /** How many at once. Without it, any number. */
  maxFiles?: number
  /** Whether several may be chosen in the picker. */
  multiple?: boolean
  /** Dims the zone, ignores drops and disables the input underneath. */
  disabled?: boolean
  /** What the zone says. The product's words, in the product's language. */
  children?: ReactNode
  className?: string
  /** The `id` of the hidden file input, which the zone's label points at. A
   * generated one if omitted. */
  id?: string
  /** What the files are for, said to a screen reader before the zone's own
   * words: "Attachments", then "Drop files here, or choose them". */
  'aria-label'?: string
  /** The `id` of the element that says it on screen, instead. */
  'aria-labelledby'?: string
  /** The `id` of the element that describes the field - the accepted types, the
   * size limit. */
  'aria-describedby'?: string
  /** Drops from the desktop into a window that takes them before the page -
   * Tauri's, with `dragDropEnabled`. `{ source: windowDrop, onPaths }`. */
  desktop?: DesktopDrop
}

/** What an `accept` list names, one by one, as a browser reads it. */
const entriesOf = (accept: string) =>
  accept
    .split(',')
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean)

/** Whether a path matches an `accept` list. Only its extensions can be: a
 * path carries no type. */
function pathMatchesAccept(path: string, accept: string | undefined): boolean {
  if (!accept) return true
  const name = path.toLowerCase()
  return entriesOf(accept).some((entry) => entry.startsWith('.') && name.endsWith(entry))
}

/** Whether a file matches an `accept` list. Handles the three forms the
 * attribute takes: an extension, a full type, and a wildcard type. */
function matchesAccept(file: File, accept: string | undefined): boolean {
  if (!accept) return true
  const [name, type] = [file.name.toLowerCase(), file.type.toLowerCase()]
  return entriesOf(accept).some((entry) => {
    if (entry.startsWith('.')) return name.endsWith(entry)
    if (entry.endsWith('/*')) return type.startsWith(entry.slice(0, -1))
    return type === entry
  })
}

export function FileDrop({
  onFiles,
  onReject,
  accept,
  maxSize,
  maxFiles,
  multiple,
  disabled,
  children,
  className,
  id,
  desktop,
  ...aria
}: FileDropProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const zoneRef = useRef<HTMLDivElement>(null)
  const generatedId = useId()
  const inputId = id ?? generatedId
  const wordsId = `${generatedId}-words`

  /* The name is what the product calls the field and then the words on the
   * zone. A name in place of the words is one nobody can see: whoever steers
   * by voice says "choose them", and nothing on the page is called that
   * (WCAG 2.5.3). The control points at itself for its own `aria-label`. */
  const lead = aria['aria-labelledby'] ?? (aria['aria-label'] && inputId)
  const named = { ...aria, 'aria-labelledby': lead && `${lead} ${wordsId}` }

  /* Nested elements each fire their own enter and leave as the pointer crosses
   * them, so a boolean would flicker while the pointer moves across the zone's
   * own label. The depth counter is what makes "still inside" answerable. */
  const [depth, setDepth] = useState(0)
  const takePaths = (paths: string[]) => {
    if (!desktop) return
    const accepted: string[] = []
    const rejected: PathRejection[] = []
    for (const path of paths) {
      if (!pathMatchesAccept(path, accept)) rejected.push({ path, reason: 'type' })
      else if (maxFiles !== undefined && accepted.length >= maxFiles) rejected.push({ path, reason: 'count' })
      else accepted.push(path)
    }
    if (accepted.length) desktop.onPaths(accepted)
    if (rejected.length) desktop.onReject?.(rejected)
  }

  /* The window's drag is a position rather than an enter and a leave on this
   * element, so it is heard apart from them. */
  const desktopOver = useDesktopDrop({ source: desktop?.source, target: zoneRef, onDrop: takePaths, disabled })
  const over = depth > 0 || desktopOver

  const picking = useRef(false)
  const openPicker = async () => {
    // One dialog at a time: a second press while it is open would open
    // another behind it.
    if (!desktop?.pick || picking.current) return
    picking.current = true
    try {
      const picked = await desktop.pick()
      if (picked !== null) takePaths([picked].flat())
    } finally {
      picking.current = false
    }
  }

  const take = useCallback(
    (list: FileList | null) => {
      if (!list) return
      const incoming = Array.from(list)
      const accepted: File[] = []
      const rejected: FileRejection[] = []

      for (const file of incoming) {
        if (!matchesAccept(file, accept)) rejected.push({ file, reason: 'type' })
        else if (maxSize !== undefined && file.size > maxSize) rejected.push({ file, reason: 'size' })
        else if (maxFiles !== undefined && accepted.length >= maxFiles)
          rejected.push({ file, reason: 'count' })
        else accepted.push(file)
      }

      if (accepted.length) onFiles(accepted)
      if (rejected.length) onReject?.(rejected)
    },
    [accept, maxFiles, maxSize, onFiles, onReject],
  )

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setDepth(0)
    if (disabled) return
    take(event.dataTransfer.files)
  }

  return (
    <div
      ref={zoneRef}
      onDragEnter={(event) => {
        event.preventDefault()
        setDepth((d) => d + 1)
      }}
      onDragLeave={() => setDepth((d) => Math.max(0, d - 1))}
      // Without preventing this, the browser opens the dropped file instead,
      // and the page the reader was filling in is simply gone.
      onDragOver={(event) => event.preventDefault()}
      onDrop={onDrop}
      // Presentational: the input inside is the control, and wrapping it in a
      // second interactive element would give a screen reader two.
      className={cn(
        'rounded-lg border border-dashed border-line bg-raise p-6 text-center transition-colors',
        // The control is the hidden input; its focus is drawn on the zone, or
        // it is drawn nowhere.
        'has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent',
        over && !disabled && 'border-accent bg-accent-soft forced-edge',
        disabled && 'pointer-events-none opacity-50',
        className,
      )}
    >
      {desktop?.pick ? (
        <button
          type="button"
          id={inputId}
          disabled={disabled}
          {...named}
          onClick={() => void openPicker()}
          // Its focus is drawn on the zone, as the input's is.
          className="block w-full outline-none not-disabled:cursor-pointer"
        >
          <span id={wordsId} className="contents">
            {children}
          </span>
        </button>
      ) : (
        <>
          <label id={wordsId} htmlFor={inputId} className={cn('block', !disabled && 'cursor-pointer')}>
            {children}
          </label>
          <input
            ref={inputRef}
            id={inputId}
            type="file"
            accept={accept}
            multiple={multiple}
            disabled={disabled}
            {...named}
            onChange={(event) => {
              take(event.target.files)
              // Cleared so that choosing the same file twice in a row still fires
              // a change - otherwise the second attempt silently does nothing.
              event.target.value = ''
            }}
            /* Visually hidden, not `hidden`: it stays focusable, keeps its place
             * in the tab order, and the label above still points at a real
             * control. `display: none` would take all three away. */
            className="sr-only"
          />
        </>
      )}
    </div>
  )
}
