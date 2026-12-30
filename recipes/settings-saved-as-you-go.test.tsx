// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { you } from '../fixtures/world'
import { expectNoA11yViolations } from '../tests/a11y'
import { SettingsSavedAsYouGo, type Settings, type SettingKey, type SettingValue } from './settings-saved-as-you-go'

/*
 * The recipe is code a product copies by reading it, so it is held to what it
 * claims: nothing is sent mid-sentence, the outcome is announced, a failure
 * keeps what was typed and offers another try, and a switch does not wait.
 */

const initial: Settings = { name: you.name, email: you.email, digest: false, density: 'comfortable' }

type Save = (key: SettingKey, value: SettingValue) => Promise<void>

function setup(save: Save) {
  const user = userEvent.setup()
  render(<SettingsSavedAsYouGo initial={initial} save={save} />)
  return user
}

describe('settings that save as you go', () => {
  it('saves nothing while typing, and one thing when the field is left', async () => {
    const save = vi.fn<Save>().mockResolvedValue(undefined)
    const user = setup(save)
    const name = screen.getByRole('textbox', { name: 'Display name' })
    await user.clear(name)
    await user.type(name, 'Ines D.')
    expect(save).not.toHaveBeenCalled()
    await user.tab()
    expect(save).toHaveBeenCalledTimes(1)
    expect(save).toHaveBeenCalledWith('name', 'Ines D.')
  })

  it('saves on Enter too, and not at all when nothing changed', async () => {
    const save = vi.fn<Save>().mockResolvedValue(undefined)
    const user = setup(save)
    await user.click(screen.getByRole('textbox', { name: 'Email' }))
    await user.tab()
    expect(save).not.toHaveBeenCalled()
    await user.type(screen.getByRole('textbox', { name: 'Email' }), 'x{Enter}')
    expect(save).toHaveBeenCalledWith('email', `${you.email}x`)
  })

  it('announces saving, then saved, in a live region', async () => {
    let finish: () => void = () => {}
    const save = vi.fn<Save>(() => new Promise<void>((resolve) => (finish = resolve)))
    const user = setup(save)
    await user.type(screen.getByRole('textbox', { name: 'Display name' }), '!')
    await user.tab()
    const live = screen.getByText('Saving').closest('[aria-live]')
    expect(live?.getAttribute('aria-live')).toBe('polite')
    finish()
    await waitFor(() => expect(screen.getByText('Saved')).toBeDefined())
    expect(screen.getByText('Saved').closest('[aria-live]')).toBe(live)
  })

  it('says a save failed, keeps what was typed, and tries again on request', async () => {
    const save = vi.fn<Save>().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(undefined)
    const user = setup(save)
    const name = screen.getByRole('textbox', { name: 'Display name' })
    await user.clear(name)
    await user.type(name, 'Ines D.')
    await user.tab()
    // In the live region that was there all along, or a reader hears nothing.
    expect((await screen.findByText('Not saved')).closest('[aria-live]')).not.toBeNull()
    expect((name as HTMLInputElement).value).toBe('Ines D.')
    // The network is wrong, not what was entered.
    expect(name.getAttribute('aria-invalid')).toBeNull()
    expect(screen.queryByText('Saved')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Try again: Display name' }))
    expect(save).toHaveBeenCalledTimes(2)
    expect(save).toHaveBeenLastCalledWith('name', 'Ines D.')
    await waitFor(() => expect(screen.getByText('Saved')).toBeDefined())
    expect(screen.queryByText('Not saved')).toBeNull()
  })

  it('drops the failure when the words are taken back', async () => {
    const save = vi.fn<Save>().mockRejectedValue(new Error('offline'))
    const user = setup(save)
    const name = screen.getByRole('textbox', { name: 'Display name' })
    await user.type(name, '!{Enter}')
    await screen.findByText('Not saved')
    await user.type(name, '{Escape}')
    expect((name as HTMLInputElement).value).toBe(you.name)
    expect(screen.queryByText('Not saved')).toBeNull()
  })

  it('saves a switch at once, and a choice too', async () => {
    const save = vi.fn<Save>().mockResolvedValue(undefined)
    const user = setup(save)
    await user.click(screen.getByRole('switch', { name: 'Email me a weekly digest' }))
    expect(save).toHaveBeenCalledWith('digest', true)
    await user.click(screen.getByRole('radio', { name: 'Compact' }))
    expect(save).toHaveBeenCalledWith('density', 'compact')
  })

  it('keeps a failed switch where it was put, with its own way out', async () => {
    const save = vi.fn<Save>().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(undefined)
    const user = setup(save)
    await user.click(screen.getByRole('switch', { name: 'Email me a weekly digest' }))
    await screen.findByText('Not saved')
    expect(screen.getByRole('switch', { name: 'Email me a weekly digest' }).getAttribute('aria-checked')).toBe('true')
    await user.click(screen.getByRole('button', { name: 'Try again: Email me a weekly digest' }))
    await waitFor(() => expect(screen.queryByText('Not saved')).toBeNull())
    expect(save.mock.calls).toEqual([
      ['digest', true],
      ['digest', true],
    ])
  })

  it('has nothing left to save when a failed switch is put back by hand', async () => {
    const save = vi.fn<Save>().mockRejectedValue(new Error('offline'))
    const user = setup(save)
    const digest = screen.getByRole('switch', { name: 'Email me a weekly digest' })
    await user.click(digest)
    await screen.findByText('Not saved')
    await user.click(digest)
    expect(screen.queryByText('Not saved')).toBeNull()
    expect(save).toHaveBeenCalledTimes(1)
  })

  it('sends what was put back before the first answer came, and in that order', async () => {
    // The server is about to hold the first choice, so putting the old one
    // back is a change - and it waits, since two writes can land either way.
    let first: () => void = () => {}
    const save = vi
      .fn<Save>()
      .mockResolvedValue(undefined)
      .mockImplementationOnce(() => new Promise<void>((resolve) => (first = resolve)))
    const user = setup(save)
    const digest = screen.getByRole('switch', { name: 'Email me a weekly digest' })
    await user.click(digest)
    await user.click(digest)
    expect(save.mock.calls).toEqual([['digest', true]])
    first()
    await waitFor(() => expect(screen.getByText('Saved')).toBeDefined())
    expect(save.mock.calls).toEqual([
      ['digest', true],
      ['digest', false],
    ])
    expect(digest.getAttribute('aria-checked')).toBe('false')
  })

  it('does the same for a field left twice', async () => {
    let first: () => void = () => {}
    const save = vi
      .fn<Save>()
      .mockResolvedValue(undefined)
      .mockImplementationOnce(() => new Promise<void>((resolve) => (first = resolve)))
    const user = setup(save)
    const name = screen.getByRole('textbox', { name: 'Display name' })
    await user.type(name, '!{Enter}')
    await user.type(name, '{Backspace}{Enter}')
    expect(save).toHaveBeenCalledTimes(1)
    first()
    await waitFor(() => expect(screen.getByText('Saved')).toBeDefined())
    expect(save).toHaveBeenLastCalledWith('name', you.name)
    expect((name as HTMLInputElement).value).toBe(you.name)
  })

  it('lets a late answer to an old attempt land nowhere', async () => {
    let failFirst: (reason: Error) => void = () => {}
    const save = vi
      .fn<Save>()
      .mockResolvedValue(undefined)
      .mockImplementationOnce(() => new Promise<void>((_, reject) => (failFirst = reject)))
    const user = setup(save)
    const digest = screen.getByRole('switch', { name: 'Email me a weekly digest' })
    await user.click(digest)
    // Put back before the first answer arrives; the first one then fails.
    await user.click(digest)
    failFirst(new Error('offline'))
    await waitFor(() => expect(screen.getByText('Saved')).toBeDefined())
    expect(screen.queryByText('Not saved')).toBeNull()
    expect(digest.getAttribute('aria-checked')).toBe('false')
  })

  it('passes axe, including with a failure showing', async () => {
    const save = vi.fn<Save>().mockRejectedValue(new Error('offline'))
    await expectNoA11yViolations(<SettingsSavedAsYouGo initial={initial} save={save} />, undefined, async () => {
      await userEvent.click(screen.getByRole('switch', { name: 'Email me a weekly digest' }))
      await screen.findByText('Not saved')
    })
  })
})
