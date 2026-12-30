// @vitest-environment jsdom
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { expectNoA11yViolations } from '../../tests/a11y'
import { ChannelDialog, type ChannelDialogProps } from './channel-dialog'

const question = (props: Partial<ChannelDialogProps> = {}) => (
  <ChannelDialog
    open
    onOpenChange={() => undefined}
    title="Move to alpha?"
    points={[{ icon: <svg data-testid="icon" />, text: 'A copy is made first.' }, { text: 'Something may not work.' }]}
    labels={{ stay: 'Stay on stable', go: 'Move to alpha' }}
    onGo={() => undefined}
    {...props}
  />
)
const answers = () =>
  screen.getAllByRole('button').map((button) => [button.textContent, button.className.includes('bg-accent ')])

describe('ChannelDialog', () => {
  it('lists what to know before the move', async () => {
    await expectNoA11yViolations(
      question({
        copies: { said: 'Kept until you delete it', where: 'backups/before-alpha' },
        footnote: 'Nothing is installed by itself.',
      }),
    )
    const popup = screen.getByRole('dialog', { name: 'Move to alpha?' })
    expect(within(popup).getAllByRole('listitem').map((point) => point.textContent)).toEqual([
      'A copy is made first.',
      'Something may not work.',
    ])
    expect(within(popup).getByText('backups/before-alpha').className).toContain('font-mono')
    expect(within(popup).getByText('Nothing is installed by itself.')).toBeDefined()
  })

  it('opens on the answer that changes nothing, whichever stands out', async () => {
    const { unmount } = render(question())
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Stay on stable' })))
    expect(answers()).toEqual([
      ['Stay on stable', false],
      ['Move to alpha', true],
    ])
    unmount()

    render(question({ recommend: 'stay' }))
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Stay on stable' })))
    expect(answers()).toEqual([
      ['Move to alpha', false],
      ['Stay on stable', true],
    ])
  })

  it('goes only when told to', async () => {
    const [onGo, onOpenChange] = [vi.fn(), vi.fn()]
    render(question({ onGo, onOpenChange }))
    await userEvent.click(screen.getByRole('button', { name: 'Stay on stable' }))
    await userEvent.keyboard('{Escape}')
    expect(onOpenChange.mock.calls.map(([open]) => open)).toEqual([false, false])
    expect(onGo).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Move to alpha' }))
    expect(onGo).toHaveBeenCalledOnce()
  })

  it('stays, and takes no second answer, while the first is being done', async () => {
    const [onGo, onOpenChange] = [vi.fn(), vi.fn()]
    render(question({ onGo, onOpenChange, pending: true }))
    await userEvent.keyboard('{Escape}')
    for (const button of screen.getAllByRole('button')) await userEvent.click(button)
    expect(onOpenChange).not.toHaveBeenCalled()
    expect(onGo).not.toHaveBeenCalled()
  })

  it('draws a way out as a box, and says why one did not work', () => {
    render(
      question({
        description: 'There are two ways.',
        points: [{ title: 'Open the copy', text: 'What is here now is kept beside it.' }, { text: 'A line.' }],
        error: 'The copy could not be read.',
      }),
    )
    expect(screen.getByRole('dialog', { description: 'There are two ways.' })).toBeDefined()
    const [way, line] = screen.getAllByRole('listitem')
    expect(way!.className).toContain('border')
    expect(line!.className).not.toContain('border')
    expect(within(way!).getByText('Open the copy').className).toContain('font-semibold')
    // A plain line is one line, with no empty name above it.
    expect([way!.querySelectorAll('span').length, line!.querySelectorAll('span').length]).toEqual([3, 1])
    expect(screen.getByRole('alert').textContent).toBe('The copy could not be read.')
  })

  it('draws nothing it was not given', () => {
    render(question())
    const popup = screen.getByRole('dialog')
    expect(popup.hasAttribute('aria-describedby')).toBe(false)
    expect(popup.querySelectorAll('p')).toHaveLength(0)
    expect(screen.queryByRole('alert')).toBeNull()
  })
})
