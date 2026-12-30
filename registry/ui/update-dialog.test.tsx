// @vitest-environment jsdom
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { expectNoA11yViolations } from '../../tests/a11y'
import { UpdateDialog, type UpdateDialogProps } from './update-dialog'

const labels = { notes: 'What is new', cancel: 'Cancel', update: 'Update and restart', updating: 'Updating…' }
const releases = [
  { version: '1.38.0', lines: ['Notes in the margin.'] },
  { version: '1.37.0', lines: ['The week on one page.'] },
]

const dialog = (props: Partial<UpdateDialogProps> = {}) => (
  <UpdateDialog
    open
    onOpenChange={() => undefined}
    title="kilna 1.38.0"
    description="A copy is made first."
    releases={releases}
    onUpdate={() => undefined}
    labels={labels}
    {...props}
  />
)

describe('UpdateDialog', () => {
  it('offers everything that was missed, and says what a press does', async () => {
    await expectNoA11yViolations(dialog({ warning: '2 things will be stopped.' }))
    const popup = screen.getByRole('dialog', { name: 'kilna 1.38.0', description: 'A copy is made first.' })
    const notes = within(popup).getByRole('group', { name: 'What is new' })
    expect(within(notes).getAllByRole('region').map((release) => release.getAttribute('aria-label'))).toEqual(['1.38.0', '1.37.0'])
    expect(within(popup).getByText('2 things will be stopped.')).toBeDefined()
    expect(within(popup).queryByRole('progressbar')).toBeNull()
  })

  it('does not open on the button that restarts the product', async () => {
    const onUpdate = vi.fn()
    render(dialog({ onUpdate }))
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('dialog')))
    await userEvent.keyboard('{Enter}')
    expect(onUpdate).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Update and restart' }))
    expect(onUpdate).toHaveBeenCalledOnce()
  })

  it('is shut by its button and by Escape while it is an offer', async () => {
    const onOpenChange = vi.fn()
    render(dialog({ onOpenChange }))
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onOpenChange).toHaveBeenLastCalledWith(false)
    await userEvent.keyboard('{Escape}')
    expect(onOpenChange).toHaveBeenCalledTimes(2)
  })

  it('cannot be shut once it has begun, and keeps the focus where it was', async () => {
    const [onOpenChange, onUpdate] = [vi.fn(), vi.fn()]
    const { rerender } = render(dialog({ onOpenChange, onUpdate, warning: '2 things will be stopped.' }))
    const button = screen.getByRole('button', { name: 'Update and restart' })
    await userEvent.click(button)

    rerender(
      dialog({
        onOpenChange,
        onUpdate,
        warning: '2 things will be stopped.',
        progress: { said: 'Copying the data', amount: '1 GB of 2 GB', value: 50, detail: 'To backups.' },
      }),
    )
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('50')
    expect(screen.getByText('To backups.')).toBeDefined()
    expect(screen.queryByRole('button', { name: 'Cancel' })).toBeNull()
    expect(screen.queryByText('2 things will be stopped.')).toBeNull()
    // The very button that was pressed: a disabled one would drop the focus to
    // the top of the page.
    expect(screen.getByRole('button', { name: 'Updating…' })).toBe(button)
    expect(document.activeElement).toBe(button)

    await userEvent.keyboard('{Escape}')
    await userEvent.click(button)
    expect(onOpenChange).not.toHaveBeenCalled()
    expect(onUpdate).toHaveBeenCalledOnce()
  })

  it('reads the step out and not every megabyte of it', () => {
    const { rerender } = render(dialog())
    // There before there is anything to read.
    const line = screen.getByRole('status')
    expect(line.textContent).toBe('')
    rerender(dialog({ progress: { said: 'Copying the data', amount: '1 GB of 2 GB' } }))
    expect(screen.getByRole('status')).toBe(line)
    expect(within(line).getByText('Copying the data').closest('[aria-hidden]')).toBeNull()
    expect(within(line).getByText('1 GB of 2 GB').getAttribute('aria-hidden')).toBe('true')
    // Nobody knows how much is left, and the bar does not make a number up.
    expect(screen.getByRole('progressbar').hasAttribute('aria-valuenow')).toBe(false)
  })

  it('shows a finished step as finished', async () => {
    await expectNoA11yViolations(dialog({ progress: { said: 'Restarting', done: true } }))
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('100')
    expect(screen.getByRole('status').querySelector('svg')!.getAttribute('class')).toContain('text-good')
  })

  it('takes the icon of the step from the product until it is done', () => {
    const icon = <svg data-testid="copying" />
    const { rerender } = render(dialog({ progress: { said: 'Copying the data', icon } }))
    expect(screen.getByRole('status').contains(screen.getByTestId('copying'))).toBe(true)
    rerender(dialog({ progress: { said: 'Restarting', icon, done: true } }))
    expect(screen.queryByTestId('copying')).toBeNull()
  })

  it('says why it did not work, with the button there again', async () => {
    const onUpdate = vi.fn()
    const { rerender } = render(dialog({ onUpdate, error: 'The disk is full.' }))
    expect(screen.getByRole('alert').textContent).toBe('The disk is full.')
    await userEvent.click(screen.getByRole('button', { name: 'Update and restart' }))
    expect(onUpdate).toHaveBeenCalledOnce()
    // Not beside a second attempt: that one has not failed.
    rerender(dialog({ error: 'The disk is full.', progress: { said: 'Copying the data' } }))
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('gives a copy that does not replace itself a way of its own', () => {
    render(dialog({ onUpdate: undefined, action: <a href="https://example.com/">Download 1.38.0</a> }))
    expect(screen.getByRole('link', { name: 'Download 1.38.0' })).toBeDefined()
    expect(screen.queryByRole('button', { name: 'Update and restart' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDefined()
  })

  it('leaves no empty list when there are no notes', () => {
    render(dialog({ releases: [], description: undefined }))
    expect(screen.queryByRole('group', { name: 'What is new' })).toBeNull()
    expect(screen.getByRole('dialog').hasAttribute('aria-describedby')).toBe(false)
  })

  it('leaves no empty line for what it was not told, before the press or after', () => {
    const { rerender } = render(dialog({ description: undefined }))
    const popup = screen.getByRole('dialog')
    // The region waits in the page, and takes no room while it does.
    expect(screen.getByRole('status').className).toBe('')
    expect(popup.querySelectorAll('p')).toHaveLength(0)
    expect(screen.queryByRole('alert')).toBeNull()
    rerender(dialog({ description: undefined, progress: { said: 'Restarting' } }))
    expect(screen.getByRole('status').className).toBe('pt-4')
    expect(screen.getByRole('status').querySelectorAll('span > span')).toHaveLength(1)
    expect(popup.querySelectorAll('p')).toHaveLength(0)
  })
})
