// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { expectNoA11yViolations } from '../../tests/a11y'
import { FileDrop, type DesktopDropEvent, type FileDropProps } from './file-drop'

/** A file of a given type and size, without putting one on disk. */
function file(name: string, type: string, size = 10) {
  return new File(['x'.repeat(size)], name, { type })
}

/** What a drop event carries. jsdom builds no `DataTransfer`, so the shape the
 * component reads is supplied directly. */
function dropWith(files: File[]) {
  return { dataTransfer: { files, items: [], types: ['Files'] } }
}

describe('FileDrop', () => {
  it('hands over what was dropped', () => {
    const onFiles = vi.fn()
    render(<FileDrop onFiles={onFiles} aria-label="Attachments">Drop here</FileDrop>)

    const zone = screen.getByText('Drop here').parentElement!
    fireEvent.drop(zone, dropWith([file('report.pdf', 'application/pdf')]))

    expect(onFiles).toHaveBeenCalledTimes(1)
    expect(onFiles.mock.calls[0]![0]!.map((f: File) => f.name)).toEqual(['report.pdf'])
  })

  it('hands over what was chosen through the picker', async () => {
    const user = userEvent.setup()
    const onFiles = vi.fn()
    render(<FileDrop onFiles={onFiles} aria-label="Attachments">Drop here</FileDrop>)

    await user.upload(screen.getByLabelText('Attachments'), file('note.txt', 'text/plain'))

    expect(onFiles).toHaveBeenCalled()
  })

  it('refuses a type that was not asked for, and says why', () => {
    const onFiles = vi.fn()
    const onReject = vi.fn()
    render(
      <FileDrop onFiles={onFiles} onReject={onReject} accept="image/*" aria-label="Images">
        Drop here
      </FileDrop>,
    )

    const zone = screen.getByText('Drop here').parentElement!
    fireEvent.drop(zone, dropWith([file('report.pdf', 'application/pdf')]))

    expect(onFiles).not.toHaveBeenCalled()
    // Silently swallowing it would look like a broken page.
    expect(onReject).toHaveBeenCalledWith([expect.objectContaining({ reason: 'type' })])
  })

  it('matches an accept list by extension as well as by type', () => {
    const onFiles = vi.fn()
    render(
      <FileDrop onFiles={onFiles} accept=".pdf" aria-label="Documents">
        Drop here
      </FileDrop>,
    )

    const zone = screen.getByText('Drop here').parentElement!
    // A type the browser did not recognise, which is common enough that an
    // extension is the only thing left to match on.
    fireEvent.drop(zone, dropWith([file('report.pdf', '')]))

    expect(onFiles).toHaveBeenCalled()
  })

  it('reads each entry of accept the way the browser does, by a name or by a type', () => {
    // The picker is filtered by the browser; a drop is filtered here, and the
    // two have to agree about what the list means.
    const taken = (accept: string, dropped: File) => {
      const onFiles = vi.fn()
      const { container, unmount } = render(
        <FileDrop onFiles={onFiles} accept={accept} aria-label="Attachments">
          Drop here
        </FileDrop>,
      )
      fireEvent.drop(container.firstElementChild!, dropWith([dropped]))
      unmount()
      return onFiles.mock.calls.length === 1
    }
    const png = file('scan.png', 'image/png')

    expect(taken('image/*', png)).toBe(true)
    expect(taken('image/*', file('clip.mp4', 'video/mp4'))).toBe(false)
    expect(taken('image/png', png)).toBe(true)
    expect(taken('image/png', file('scan.jpg', 'image/jpeg'))).toBe(false)
    expect(taken('.png', png)).toBe(true)
    // By the end of the name, not by its type: a page saved under the wrong
    // extension is still not a picture.
    expect(taken('.png', file('scan.png.html', 'image/png'))).toBe(false)
    // Written by hand: spaces, capitals, a comma too many.
    expect(taken(' .PDF , IMAGE/PNG,', png)).toBe(true)
    expect(taken(' .PDF , IMAGE/PNG,', file('Report.pdf', ''))).toBe(true)
    // The comma too many lets nothing in: a file the system has no type for
    // carries the empty one.
    expect(taken('.pdf,', file('LICENSE', ''))).toBe(false)
  })

  it('takes a file of exactly the limit, and says nothing of a refusal there was not', () => {
    const onFiles = vi.fn()
    const onReject = vi.fn()
    const { container, rerender } = render(
      <FileDrop onFiles={onFiles} onReject={onReject} maxSize={5} aria-label="Attachments">
        Drop here
      </FileDrop>,
    )
    fireEvent.drop(container.firstElementChild!, dropWith([file('five.txt', 'text/plain', 5)]))
    expect(onFiles).toHaveBeenCalledTimes(1)
    expect(onReject).not.toHaveBeenCalled()

    // And a refusal nobody asked to hear about is not an error.
    rerender(
      <FileDrop onFiles={onFiles} maxSize={5} aria-label="Attachments">
        Drop here
      </FileDrop>,
    )
    fireEvent.drop(container.firstElementChild!, dropWith([file('six.txt', 'text/plain', 6)]))
    expect(onFiles).toHaveBeenCalledTimes(1)
  })

  it('goes dark once it has taken a drop', () => {
    const { container } = render(
      <FileDrop onFiles={vi.fn()} aria-label="Attachments">
        Drop here
      </FileDrop>,
    )
    const zone = container.firstElementChild!
    fireEvent.dragEnter(zone)
    expect(zone.className).toContain('bg-accent-soft')
    // A drop is not followed by a leave.
    fireEvent.drop(zone, dropWith([file('a.txt', 'text/plain')]))
    expect(zone.className).not.toContain('bg-accent-soft')
  })

  it('looks as closed as it is while disabled', () => {
    const drawn = (disabled: boolean) => {
      const { container, unmount } = render(
        <FileDrop onFiles={vi.fn()} disabled={disabled} aria-label="Attachments">
          Drop here
        </FileDrop>,
      )
      const zone = container.firstElementChild!.className.split(/\s+/)
      const label = screen.getByText('Drop here').className.split(/\s+/)
      unmount()
      return { zone, label }
    }
    expect(drawn(true).zone).toEqual(expect.arrayContaining(['pointer-events-none', 'opacity-50']))
    expect(drawn(true).label).not.toContain('cursor-pointer')
    expect(drawn(false).zone).not.toContain('opacity-50')
    expect(drawn(false).label).toContain('cursor-pointer')
  })

  it('refuses a file past the size limit', () => {
    const onFiles = vi.fn()
    const onReject = vi.fn()
    render(
      <FileDrop onFiles={onFiles} onReject={onReject} maxSize={5} aria-label="Attachments">
        Drop here
      </FileDrop>,
    )

    const zone = screen.getByText('Drop here').parentElement!
    fireEvent.drop(zone, dropWith([file('big.bin', 'application/octet-stream', 50)]))

    expect(onFiles).not.toHaveBeenCalled()
    expect(onReject).toHaveBeenCalledWith([expect.objectContaining({ reason: 'size' })])
  })

  it('takes as many as it may and refuses the rest', () => {
    const onFiles = vi.fn()
    const onReject = vi.fn()
    render(
      <FileDrop onFiles={onFiles} onReject={onReject} maxFiles={1} aria-label="Attachments">
        Drop here
      </FileDrop>,
    )

    const zone = screen.getByText('Drop here').parentElement!
    fireEvent.drop(zone, dropWith([file('a.txt', 'text/plain'), file('b.txt', 'text/plain')]))

    expect(onFiles.mock.calls[0]![0]).toHaveLength(1)
    expect(onReject).toHaveBeenCalledWith([expect.objectContaining({ reason: 'count' })])
  })

  it('stays lit while the pointer crosses its own children', () => {
    const { container } = render(
      <FileDrop onFiles={vi.fn()} aria-label="Attachments">
        <span>Drop here</span>
      </FileDrop>,
    )
    const zone = container.firstElementChild!
    const label = screen.getByText('Drop here')

    fireEvent.dragEnter(zone)
    fireEvent.dragEnter(label)
    // `dragleave` fires when the pointer crosses onto a child; a zone that
    // toggled on it would flicker as the pointer moved over its own text.
    fireEvent.dragLeave(zone)

    expect(zone.className).toContain('border-accent')
  })

  it('goes dark once the pointer has really left', () => {
    const { container } = render(
      <FileDrop onFiles={vi.fn()} aria-label="Attachments">
        <span>Drop here</span>
      </FileDrop>,
    )
    const zone = container.firstElementChild!

    fireEvent.dragEnter(zone)
    fireEvent.dragLeave(zone)

    expect(zone.className).not.toContain('border-accent')
  })

  it('prevents the browser from opening the file instead', () => {
    const { container } = render(
      <FileDrop onFiles={vi.fn()} aria-label="Attachments">
        Drop here
      </FileDrop>,
    )
    const zone = container.firstElementChild!

    // Without this the page is replaced by the dropped PDF, and the form the
    // reader was filling in is gone.
    expect(fireEvent.dragEnter(zone)).toBe(false)
    expect(fireEvent.dragOver(zone)).toBe(false)
    expect(fireEvent.drop(zone, dropWith([]))).toBe(false)
  })

  it('takes nothing while disabled', () => {
    const onFiles = vi.fn()
    const { container } = render(
      <FileDrop onFiles={onFiles} disabled aria-label="Attachments">
        Drop here
      </FileDrop>,
    )

    fireEvent.drop(container.firstElementChild!, dropWith([file('a.txt', 'text/plain')]))

    expect(onFiles).not.toHaveBeenCalled()
  })

  it('keeps a real file input, reachable by keyboard', () => {
    render(<FileDrop onFiles={vi.fn()} aria-label="Attachments">Drop here</FileDrop>)
    const input = screen.getByLabelText('Attachments')

    expect(input).toHaveProperty('type', 'file')
    // `sr-only`, not `hidden`: hidden that way it would be unfocusable and the
    // label would stop reaching it.
    expect(input.className).toContain('sr-only')
    input.focus()
    expect(document.activeElement).toBe(input)
  })

  it('is called by its name and then by the words on it', () => {
    const control = (props: Partial<FileDropProps>) => {
      const { container, unmount } = render(
        <FileDrop onFiles={vi.fn()} {...props}>
          Drop here
        </FileDrop>,
      )
      const input = container.querySelector('input')!
      // A file input has no role to be asked for by name, so the name is put
      // together here: what it points at, itself included.
      const said = (input.getAttribute('aria-labelledby')?.split(' ') ?? [input.labels![0]!.id]).map((id) =>
        id === input.id ? input.getAttribute('aria-label') : document.getElementById(id)!.textContent,
      )
      unmount()
      return said.join(' ')
    }
    expect(control({})).toBe('Drop here')
    expect(control({ 'aria-label': 'Attachments' })).toBe('Attachments Drop here')
    expect(control({ 'aria-label': 'Attachments', id: 'files' })).toBe('Attachments Drop here')
  })

  it('has no accessibility violations', async () => {
    const { unmount } = await expectNoA11yViolations(
      <FileDrop onFiles={vi.fn()} aria-label="Attachments">
        Drop here
      </FileDrop>,
    )
    unmount()
  })
})

/*
 * The desktop path: a window that takes the drop before the page (Tauri with
 * `dragDropEnabled`). No DOM event reaches the zone; a source tells every zone
 * about every drag, by position, and each keeps what lands on its own box.
 */
describe('FileDrop, on the desktop', () => {
  /** A source a test can speak through, counting who listens. */
  function source() {
    const listeners = new Set<(event: DesktopDropEvent) => void>()
    return {
      listeners,
      subscribe: vi.fn((listener: (event: DesktopDropEvent) => void) => {
        listeners.add(listener)
        return () => listeners.delete(listener)
      }),
      say(event: DesktopDropEvent) {
        act(() => {
          for (const listener of [...listeners]) listener(event)
        })
      },
    }
  }

  /** Puts the zone's box at 100,100 - 300,200 in the page's pixels. jsdom lays
   * nothing out, so the box is the one thing the test has to supply. */
  function place(zone: Element, box = { left: 100, top: 100, right: 300, bottom: 200 }) {
    zone.getBoundingClientRect = () =>
      ({ ...box, x: box.left, y: box.top, width: box.right - box.left, height: box.bottom - box.top }) as DOMRect
  }

  function Zone(props: Partial<FileDropProps> & { desktop: FileDropProps['desktop'] }) {
    return (
      <FileDrop onFiles={vi.fn()} aria-label="Attachments" {...props}>
        Drop here
      </FileDrop>
    )
  }

  it('hands over the paths dropped on its box', () => {
    const window = source()
    const onPaths = vi.fn()
    const onReject = vi.fn()
    const { container } = render(<Zone desktop={{ source: window, onPaths, onReject }} />)
    place(container.firstElementChild!)

    window.say({ type: 'drop', x: 150, y: 150, paths: ['/a/cover.png'] })
    expect(onPaths).toHaveBeenCalledWith(['/a/cover.png'])
    // Nothing was refused, so there is nothing to say.
    expect(onReject).not.toHaveBeenCalled()
  })

  it('refuses quietly when the product asked to hear nothing about it', () => {
    const window = source()
    const onPaths = vi.fn()
    const { container } = render(<Zone accept=".png" desktop={{ source: window, onPaths }} />)
    place(container.firstElementChild!)

    expect(() => window.say({ type: 'drop', x: 150, y: 150, paths: ['/a.txt'] })).not.toThrow()
    expect(onPaths).not.toHaveBeenCalled()
  })

  it('goes dark when the window stops being heard', () => {
    // A zone lit by a drag that then loses its source - the screen switched
    // it off mid-drag - would stay lit for good: no leave will ever reach it.
    const window = source()
    const { container, rerender } = render(<Zone desktop={{ source: window, onPaths: vi.fn() }} />)
    const zone = container.firstElementChild!
    place(zone)
    window.say({ type: 'over', x: 150, y: 150 })
    expect(zone.className).toContain('border-accent')

    rerender(<Zone desktop={undefined} />)
    expect(zone.className).not.toContain('border-accent')
    expect(window.listeners.size).toBe(0)
  })

  it('keeps out of a drop that landed elsewhere, so two zones never both take it', () => {
    const window = source()
    const left = vi.fn()
    const right = vi.fn()
    const { container } = render(
      <>
        <Zone desktop={{ source: window, onPaths: left }} />
        <Zone desktop={{ source: window, onPaths: right }} />
      </>,
    )
    const [first, second] = [...container.children]
    place(first!, { left: 0, top: 0, right: 100, bottom: 100 })
    place(second!, { left: 101, top: 0, right: 200, bottom: 100 })

    window.say({ type: 'drop', x: 150, y: 50, paths: ['/a/cover.png'] })
    expect(left).not.toHaveBeenCalled()
    expect(right).toHaveBeenCalledTimes(1)
  })

  it('counts its edges as its own', () => {
    // The position is a point; a drop on the border line is on the zone.
    const window = source()
    const onPaths = vi.fn()
    const { container } = render(<Zone desktop={{ source: window, onPaths }} />)
    place(container.firstElementChild!)

    for (const [x, y] of [[100, 100], [300, 200], [100, 200], [300, 100]] as const) {
      window.say({ type: 'drop', x, y, paths: ['/a.png'] })
    }
    expect(onPaths).toHaveBeenCalledTimes(4)
    for (const [x, y] of [[99, 150], [301, 150], [150, 99], [150, 201]] as const) {
      window.say({ type: 'drop', x, y, paths: ['/a.png'] })
    }
    expect(onPaths, 'took a drop outside its box').toHaveBeenCalledTimes(4)
  })

  it('lights while the drag is over its box, and only then', () => {
    const window = source()
    const { container } = render(<Zone desktop={{ source: window, onPaths: vi.fn() }} />)
    const zone = container.firstElementChild!
    place(zone)

    window.say({ type: 'enter', x: 150, y: 150 })
    expect(zone.className).toContain('border-accent')
    window.say({ type: 'over', x: 50, y: 50 })
    expect(zone.className, 'still lit after the drag moved off').not.toContain('border-accent')
    window.say({ type: 'over', x: 200, y: 120 })
    expect(zone.className).toContain('border-accent')
    window.say({ type: 'leave' })
    expect(zone.className, 'still lit after the drag left the window').not.toContain('border-accent')
  })

  it('goes dark when the drop lands', () => {
    const window = source()
    const { container } = render(<Zone desktop={{ source: window, onPaths: vi.fn() }} />)
    const zone = container.firstElementChild!
    place(zone)

    window.say({ type: 'over', x: 150, y: 150 })
    window.say({ type: 'drop', x: 150, y: 150, paths: ['/a.png'] })
    expect(zone.className).not.toContain('border-accent')
  })

  it('matches a path by the extensions in accept, and refuses the rest with the reason', () => {
    const window = source()
    const onPaths = vi.fn()
    const onReject = vi.fn()
    const { container } = render(
      <Zone accept="image/*, .PNG,.webp" desktop={{ source: window, onPaths, onReject }} />,
    )
    place(container.firstElementChild!)

    window.say({ type: 'drop', x: 150, y: 150, paths: ['/a/one.png', '/a/two.WEBP', '/a/notes.txt'] })
    expect(onPaths).toHaveBeenCalledWith(['/a/one.png', '/a/two.WEBP'])
    expect(onReject).toHaveBeenCalledWith([{ path: '/a/notes.txt', reason: 'type' }])
  })

  it('takes no path for a type with no extension beside it', () => {
    // A path has no type: let through unchecked, `image/*` would take a
    // text file; refused, the product hears why and can list extensions.
    const window = source()
    const onPaths = vi.fn()
    const onReject = vi.fn()
    const { container } = render(<Zone accept="image/*" desktop={{ source: window, onPaths, onReject }} />)
    place(container.firstElementChild!)

    window.say({ type: 'drop', x: 150, y: 150, paths: ['/a/one.png'] })
    expect(onPaths).not.toHaveBeenCalled()
    expect(onReject).toHaveBeenCalledWith([{ path: '/a/one.png', reason: 'type' }])
  })

  it('takes every path when nothing is filtered', () => {
    const window = source()
    const onPaths = vi.fn()
    const { container } = render(<Zone desktop={{ source: window, onPaths }} />)
    place(container.firstElementChild!)

    window.say({ type: 'drop', x: 150, y: 150, paths: ['/a/one', '/a/two.bin'] })
    expect(onPaths).toHaveBeenCalledWith(['/a/one', '/a/two.bin'])
  })

  it('takes as many paths as it may and refuses the rest', () => {
    const window = source()
    const onPaths = vi.fn()
    const onReject = vi.fn()
    const { container } = render(<Zone maxFiles={1} desktop={{ source: window, onPaths, onReject }} />)
    place(container.firstElementChild!)

    window.say({ type: 'drop', x: 150, y: 150, paths: ['/a.png', '/b.png'] })
    expect(onPaths).toHaveBeenCalledWith(['/a.png'])
    expect(onReject).toHaveBeenCalledWith([{ path: '/b.png', reason: 'count' }])
  })

  it('takes nothing and lights nothing while disabled', () => {
    const window = source()
    const onPaths = vi.fn()
    const { container } = render(<Zone disabled desktop={{ source: window, onPaths }} />)
    const zone = container.firstElementChild!
    place(zone)

    window.say({ type: 'over', x: 150, y: 150 })
    expect(zone.className).not.toContain('border-accent')
    window.say({ type: 'drop', x: 150, y: 150, paths: ['/a.png'] })
    expect(onPaths).not.toHaveBeenCalled()
  })

  it('subscribes once, whatever the product writes inline, and stops on unmount', () => {
    // `desktop` is an object literal at most call sites, new on every render;
    // subscribing again each time would drop the events that land between.
    const window = source()
    const { rerender, unmount } = render(<Zone desktop={{ source: window, onPaths: vi.fn() }} />)
    rerender(<Zone desktop={{ source: window, onPaths: vi.fn() }} />)
    rerender(<Zone desktop={{ source: window, onPaths: vi.fn() }} />)
    expect(window.subscribe).toHaveBeenCalledTimes(1)
    unmount()
    expect(window.listeners.size).toBe(0)
  })

  it('hands a drop to the handler of the latest render', () => {
    const window = source()
    const first = vi.fn()
    const latest = vi.fn()
    const { container, rerender } = render(<Zone desktop={{ source: window, onPaths: first }} />)
    rerender(<Zone desktop={{ source: window, onPaths: latest }} />)
    place(container.firstElementChild!)

    window.say({ type: 'drop', x: 150, y: 150, paths: ['/a.png'] })
    expect(first).not.toHaveBeenCalled()
    expect(latest).toHaveBeenCalledWith(['/a.png'])
  })

  describe('with a picker of its own', () => {
    const zone = (pick: () => Promise<string | string[] | null>, props: Partial<FileDropProps> = {}, desktop = {}) => (
      <Zone {...props} desktop={{ source: source(), pick, onPaths: vi.fn(), ...desktop }} />
    )

    it('is a button that opens it, with no file input to pick files without paths', async () => {
      const pick = vi.fn().mockResolvedValue(['/a/one.png', '/a/notes.txt'])
      const [onPaths, onReject] = [vi.fn(), vi.fn()]
      const { container } = await expectNoA11yViolations(zone(pick, { accept: '.png' }, { onPaths, onReject }))
      expect(container.querySelector('input')).toBeNull()

      await userEvent.tab()
      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Attachments Drop here' }))
      await userEvent.keyboard('{Enter}')
      // The filters are the zone's, whichever way the paths came.
      expect(onPaths).toHaveBeenCalledExactlyOnceWith(['/a/one.png'])
      expect(onReject).toHaveBeenCalledExactlyOnceWith([{ path: '/a/notes.txt', reason: 'type' }])
    })

    it('takes the one path a dialog for one answers with, and nothing for a dialog shut', async () => {
      const pick = vi.fn().mockResolvedValueOnce('/a/one.png').mockResolvedValueOnce(null)
      const [onPaths, onReject] = [vi.fn(), vi.fn()]
      render(zone(pick, {}, { onPaths, onReject }))
      await userEvent.click(screen.getByText('Drop here'))
      await userEvent.click(screen.getByText('Drop here'))
      expect(pick).toHaveBeenCalledTimes(2)
      expect(onPaths.mock.calls).toEqual([[['/a/one.png']]])
      expect(onReject).not.toHaveBeenCalled()
    })

    it('opens one dialog at a time', async () => {
      let answer: (picked: null) => void = () => {}
      const pick = vi.fn(() => new Promise<null>((resolve) => (answer = resolve)))
      render(zone(pick))
      await userEvent.dblClick(screen.getByRole('button'))
      expect(pick).toHaveBeenCalledOnce()
      await act(async () => answer(null))
      await userEvent.click(screen.getByRole('button'))
      expect(pick).toHaveBeenCalledTimes(2)
    })

    it('opens nothing while disabled', async () => {
      const pick = vi.fn().mockResolvedValue(null)
      render(zone(pick, { disabled: true }))
      expect((screen.getByRole('button') as HTMLButtonElement).disabled).toBe(true)
    })

    it('is called by the words on it as well as by its name', () => {
      // A voice says what it sees.
      const { rerender } = render(zone(vi.fn(), { 'aria-label': undefined }))
      expect(screen.getByRole('button', { name: 'Drop here' })).toBeDefined()
      expect(screen.getByRole('button').getAttribute('aria-labelledby')).toBeNull()
      rerender(
        <>
          <h2 id="cover-heading">Cover</h2>
          {zone(vi.fn(), { 'aria-label': undefined, 'aria-labelledby': 'cover-heading' })}
        </>,
      )
      expect(screen.getByRole('button', { name: 'Cover Drop here' })).toBeDefined()
    })

    it('keeps its id, for a label that points at it', () => {
      render(zone(vi.fn(), { id: 'cover' }))
      expect(screen.getByRole('button').id).toBe('cover')
    })
  })

  it('leaves the browser path as it was', () => {
    const window = source()
    const onFiles = vi.fn()
    render(<Zone onFiles={onFiles} desktop={{ source: window, onPaths: vi.fn() }} />)
    fireEvent.drop(screen.getByText('Drop here').parentElement!, dropWith([file('a.txt', 'text/plain')]))
    expect(onFiles).toHaveBeenCalledTimes(1)
  })
})
