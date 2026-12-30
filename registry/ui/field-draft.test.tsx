// @vitest-environment jsdom
import { useState } from 'react'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { startDraft, stepDraft, useFieldDraft, type DraftEvent, type DraftState } from './field-draft'

/*
 * FieldDraft.
 *
 * Each rule in the file's comment was broken somewhere before it was written
 * down, so each has a test that names the break it prevents. The pure step
 * carries the rules; the hook tests check that the wiring does not lose them.
 */

function run(stored: string, events: DraftEvent[]): { state: DraftState; commits: string[] } {
  let state = startDraft(stored)
  const commits: string[] = []
  for (const event of events) {
    const next = stepDraft(state, event)
    state = next.state
    if (next.commit !== null) commits.push(next.commit)
  }
  return { state, commits }
}

describe('stepDraft', () => {
  it('writes nothing when a field is left unchanged', () => {
    // Tabbing through twelve fields was twelve operations and twelve toasts.
    expect(run('120', [{ type: 'focus' }, { type: 'leave' }]).commits).toEqual([])
  })

  it('writes what was typed when it is left', () => {
    expect(run('120', [{ type: 'focus' }, { type: 'type', text: '128' }, { type: 'leave' }]).commits).toEqual(['128'])
  })

  it('writes nothing when typing ends where it started', () => {
    const events: DraftEvent[] = [
      { type: 'focus' },
      { type: 'type', text: '12' },
      { type: 'type', text: '120' },
      { type: 'leave' },
    ]
    expect(run('120', events).commits).toEqual([])
  })

  it('follows the stored value while nobody is typing', () => {
    // A value a plugin wrote kept showing the old one, and the next blur
    // wrote the old one back.
    expect(run('120', [{ type: 'stored', value: '96' }]).state.draft).toBe('96')
  })

  it('keeps the words of someone typing when the stored value moves', () => {
    const { state, commits } = run('120', [
      { type: 'focus' },
      { type: 'type', text: '128' },
      { type: 'stored', value: '96' },
      { type: 'leave' },
    ])
    expect(commits).toEqual(['128'])
    expect(state.stored).toBe('96')
  })

  it('puts back what is stored on Escape and writes nothing', () => {
    const { state, commits } = run('120', [{ type: 'focus' }, { type: 'type', text: '999' }, { type: 'escape' }])
    expect(state.draft).toBe('120')
    expect(commits).toEqual([])
  })

  it('marks a refusal and clears it at the next keystroke', () => {
    const refused = run('1:00', [{ type: 'focus' }, { type: 'type', text: '1:75' }, { type: 'refuse' }])
    expect(refused.state.invalid).toBe(true)
    expect(refused.state.draft).toBe('1:75')
    const typed = stepDraft(refused.state, { type: 'type', text: '1:15' })
    expect(typed.state.invalid).toBe(false)
  })
})

describe('stepDraft, while a save is out', () => {
  /** Typed, left, and sent: the state a promise is waiting in. */
  const sent = (events: DraftEvent[] = []) =>
    run('120', [{ type: 'focus' }, { type: 'type', text: '128' }, { type: 'leave' }, { type: 'pending' }, ...events])

  it('keeps the words while a refetch of the old value arrives', () => {
    // The save is on its way and the list refetched before it landed: the
    // old 120 must not flash back under the reader's 128.
    const { state } = sent([{ type: 'stored', value: '120' }])
    expect(state.saving).toBe(true)
    expect(state.draft).toBe('128')
  })

  it('takes a value written underneath once the save has settled', () => {
    const { state } = sent([{ type: 'saved' }, { type: 'stored', value: '96' }])
    expect(state.saving).toBe(false)
    expect(state.draft).toBe('96')
  })

  it('keeps the words after a failure, and marks them', () => {
    const { state } = sent([{ type: 'failed', text: '128' }])
    expect(state).toMatchObject({ draft: '128', stored: '120', saving: false, failed: true })
  })

  it('keeps failed words through a refetch, and offers them again on leaving', () => {
    const { state, commits } = sent([
      { type: 'failed', text: '128' },
      { type: 'stored', value: '120' },
      { type: 'focus' },
      { type: 'leave' },
    ])
    expect(state.draft).toBe('128')
    // The first leave sent 128 and the second tries it again.
    expect(commits).toEqual(['128', '128'])
  })

  it('lets a failure go once the store holds the words', () => {
    // A retry from the save line beside it landed: nothing is unsaved now,
    // and the box goes back to following the store.
    const landed = sent([{ type: 'failed', text: '128' }, { type: 'stored', value: '128' }])
    expect(landed.state.failed).toBe(false)
    expect(stepDraft(landed.state, { type: 'stored', value: '96' }).state.draft).toBe('96')
  })

  it('keeps marking failed words that the store does not hold yet', () => {
    const { state } = sent([{ type: 'failed', text: '128' }, { type: 'stored', value: '100' }])
    expect(state).toMatchObject({ draft: '128', stored: '100', failed: true })
  })

  it('drops the mark when the reader types, or takes the words back', () => {
    const failed = sent([{ type: 'failed', text: '128' }])
    expect(stepDraft(failed.state, { type: 'type', text: '129' }).state.failed).toBe(false)
    const escaped = stepDraft(failed.state, { type: 'escape' }).state
    expect(escaped).toMatchObject({ draft: '120', failed: false })
  })

  it('does not send the same words twice while they are on their way', () => {
    // Tabbed back into the field and out of it before the answer came.
    expect(sent([{ type: 'focus' }, { type: 'leave' }]).commits).toEqual(['128'])
  })

  it('sends the old value when it is typed back before the save lands', () => {
    // The store is about to hold 128. Compared with the 120 it holds now,
    // putting 120 back looked like no change, and the box went to 128.
    const { state, commits } = sent([{ type: 'focus' }, { type: 'type', text: '120' }, { type: 'leave' }])
    expect(commits).toEqual(['128', '120'])
    // And once the answer is in, a change is again what differs from the store.
    for (const settled of [{ type: 'saved' }, { type: 'refused', text: '128' }, { type: 'failed', text: '128' }] as const) {
      const after = stepDraft(state, settled).state
      expect(stepDraft(after, { type: 'leave' }).commit, settled.type).toBeNull()
    }
  })

  it('goes back to what is stored when the promise refuses', () => {
    const { state } = sent([{ type: 'refused', text: '128' }])
    expect(state).toMatchObject({ draft: '120', saving: false, failed: false })
  })

  it('leaves new words alone when the promise refuses old ones', () => {
    // Typed again while the first save was out: the server turned down 128,
    // not the 130 that is in the box now.
    const { state } = sent([{ type: 'focus' }, { type: 'type', text: '130' }, { type: 'refused', text: '128' }])
    expect(state).toMatchObject({ draft: '130', saving: false })
    const after = sent([{ type: 'type', text: '130' }, { type: 'leave' }, { type: 'refused', text: '128' }])
    expect(after.state.draft).toBe('130')
  })

  it('marks no failure on words that are no longer in the box', () => {
    const { state } = sent([{ type: 'escape' }, { type: 'failed', text: '128' }])
    expect(state).toMatchObject({ draft: '120', failed: false, saving: false })
  })
})

function Probe({
  initial = '120',
  onCommit,
  readable,
}: {
  initial?: string
  onCommit: (text: string) => boolean | void
  readable?: (text: string) => boolean
}) {
  const [stored, setStored] = useState(initial)
  const draft = useFieldDraft(
    stored,
    (text) => {
      const answer = onCommit(text)
      if (answer !== false) setStored(text)
      return answer
    },
    { readable },
  )
  return (
    <>
      <input aria-label="BPM" {...draft} />
      <button type="button" onClick={() => setStored('96')}>
        plugin
      </button>
    </>
  )
}

const box = () => screen.getByRole('textbox', { name: 'BPM' }) as HTMLInputElement

describe('useFieldDraft', () => {
  it('commits on Enter, once', async () => {
    const onCommit = vi.fn()
    render(<Probe onCommit={onCommit} />)
    await userEvent.clear(box())
    await userEvent.type(box(), '128{Enter}')
    expect(onCommit).toHaveBeenCalledTimes(1)
    expect(onCommit).toHaveBeenCalledWith('128')
    expect(document.activeElement).not.toBe(box())
  })

  it('commits on leaving', async () => {
    const onCommit = vi.fn()
    render(<Probe onCommit={onCommit} />)
    await userEvent.clear(box())
    await userEvent.type(box(), '128')
    await userEvent.tab()
    expect(onCommit).toHaveBeenCalledWith('128')
  })

  it('puts the stored text back on Escape', async () => {
    const onCommit = vi.fn()
    render(<Probe onCommit={onCommit} />)
    await userEvent.type(box(), '9{Escape}')
    expect(box().value).toBe('120')
    await userEvent.tab()
    expect(onCommit).not.toHaveBeenCalled()
  })

  it('does not let Escape reach the screen behind it', async () => {
    const onScreenEscape = vi.fn()
    render(
      <div onKeyDown={(event) => event.key === 'Escape' && onScreenEscape()}>
        <Probe onCommit={() => {}} />
      </div>,
    )
    await userEvent.type(box(), '9{Escape}')
    expect(onScreenEscape).not.toHaveBeenCalled()
  })

  it('goes back to the stored text when the commit is refused', async () => {
    render(<Probe onCommit={() => false} />)
    await userEvent.type(box(), '9{Enter}')
    expect(box().value).toBe('120')
  })

  it('shows a value written underneath it', async () => {
    render(<Probe onCommit={() => {}} />)
    await userEvent.click(screen.getByRole('button', { name: 'plugin' }))
    expect(box().value).toBe('96')
  })

  it('keeps unreadable text on Enter, marked invalid, and never commits it', async () => {
    const onCommit = vi.fn()
    render(<Probe onCommit={onCommit} readable={(text) => /^\d+$/.test(text)} />)
    await userEvent.type(box(), 'x{Enter}')
    expect(box().value).toBe('120x')
    expect(box().getAttribute('aria-invalid')).toBe('true')
    expect(document.activeElement).toBe(box())
    expect(onCommit).not.toHaveBeenCalled()
  })

  it('goes back to the stored text when unreadable text is left behind', async () => {
    const onCommit = vi.fn()
    render(<Probe onCommit={onCommit} readable={(text) => /^\d+$/.test(text)} />)
    await userEvent.type(box(), 'x')
    await userEvent.tab()
    expect(box().value).toBe('120')
    expect(box().hasAttribute('aria-invalid')).toBe(false)
    expect(onCommit).not.toHaveBeenCalled()
  })
})

/** A promise the test settles by hand. */
function deferred() {
  let resolve!: (kept: boolean | void) => void
  let reject!: (cause: unknown) => void
  const promise = new Promise<boolean | void>((ok, no) => {
    resolve = ok
    reject = no
  })
  return { promise, resolve, reject }
}

describe('useFieldDraft, waiting for a save', () => {
  /** A box whose store moves only when the test says the save landed. */
  function Waiting({ onCommit }: { onCommit: (text: string) => Promise<boolean | void> }) {
    const draft = useFieldDraft('120', onCommit)
    return <input aria-label="BPM" {...draft} />
  }

  it('is busy while the save is out, and not after', async () => {
    const save = deferred()
    render(<Waiting onCommit={() => save.promise} />)
    await userEvent.clear(box())
    await userEvent.type(box(), '128{Enter}')
    expect(box().getAttribute('aria-busy')).toBe('true')
    await act(async () => save.resolve())
    expect(box().hasAttribute('aria-busy')).toBe(false)
    expect(box().hasAttribute('data-failed')).toBe(false)
  })

  it('keeps what was typed when the save fails, and marks it', async () => {
    const save = deferred()
    render(<Waiting onCommit={() => save.promise} />)
    await userEvent.clear(box())
    await userEvent.type(box(), '128{Enter}')
    await act(async () => save.reject(new Error('offline')))
    expect(box().value).toBe('128')
    expect(box().hasAttribute('data-failed')).toBe(true)
    expect(box().hasAttribute('aria-busy')).toBe(false)
  })

  it('tries the same words again on the next Enter', async () => {
    const first = deferred()
    const second = deferred()
    const onCommit = vi.fn().mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise)
    render(<Waiting onCommit={onCommit} />)
    await userEvent.clear(box())
    await userEvent.type(box(), '128{Enter}')
    await act(async () => first.reject(new Error('offline')))

    await userEvent.click(box())
    await userEvent.keyboard('{Enter}')
    expect(onCommit).toHaveBeenCalledTimes(2)
    expect(onCommit).toHaveBeenLastCalledWith('128')
    expect(box().hasAttribute('data-failed')).toBe(false)
  })

  it('goes back to the stored text on a promise of false', async () => {
    const save = deferred()
    render(<Waiting onCommit={() => save.promise} />)
    await userEvent.clear(box())
    await userEvent.type(box(), '128{Enter}')
    await act(async () => save.resolve(false))
    expect(box().value).toBe('120')
    expect(box().hasAttribute('data-failed')).toBe(false)
  })

  it('lets only the latest attempt settle the box', async () => {
    // A slow answer to the first save must not mark the second one failed.
    const first = deferred()
    const second = deferred()
    const onCommit = vi.fn().mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise)
    render(<Waiting onCommit={onCommit} />)
    await userEvent.clear(box())
    await userEvent.type(box(), '128{Enter}')
    await userEvent.clear(box())
    await userEvent.type(box(), '130{Enter}')
    await act(async () => first.reject(new Error('late')))
    expect(box().hasAttribute('data-failed')).toBe(false)
    expect(box().getAttribute('aria-busy')).toBe('true')
    await act(async () => second.resolve())
    expect(box().hasAttribute('aria-busy')).toBe(false)
    expect(box().value).toBe('130')
  })
})