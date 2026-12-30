// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { expectNoA11yViolations } from '../../tests/a11y'
import { UpdateChannel } from './update-channel'

const labels = {
  heading: 'Update channel',
  stable: { title: 'Stable', hint: 'Finished versions only.' },
  alpha: { title: 'Alpha', hint: 'The next major while it is built.' },
}
const chosen = () => screen.getAllByRole('radio').map((radio) => radio.getAttribute('aria-checked'))

describe('UpdateChannel', () => {
  it('shows both channels, and which one is in force', async () => {
    const { rerender } = await expectNoA11yViolations(
      <UpdateChannel value="stable" onValueChange={() => undefined} labels={labels}>
        Nothing is installed by itself.
      </UpdateChannel>,
    )
    expect(screen.getByRole('heading', { level: 2, name: 'Update channel' })).toBeDefined()
    expect(screen.getByRole('radiogroup', { name: 'Update channel' })).toBeDefined()
    expect(screen.getByRole('radio', { name: 'Stable', description: 'Finished versions only.' })).toBeDefined()
    expect(screen.getByRole('radio', { name: 'Alpha', description: 'The next major while it is built.' })).toBeDefined()
    expect(screen.getByText('Nothing is installed by itself.')).toBeDefined()
    expect(chosen()).toEqual(['true', 'false'])

    rerender(<UpdateChannel value="alpha" onValueChange={() => undefined} labels={labels} level={3} />)
    expect(chosen()).toEqual(['false', 'true'])
    expect(screen.getByRole('heading', { level: 3 })).toBeDefined()
    // And no empty line where there was one.
    expect(screen.getByRole('heading').parentElement!.querySelector('p')).toBeNull()
  })

  it('hands the choice to the product and moves nothing by itself', async () => {
    const onValueChange = vi.fn()
    render(<UpdateChannel value="stable" onValueChange={onValueChange} labels={labels} />)
    await userEvent.click(screen.getByText('The next major while it is built.'))
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith('alpha')
    expect(chosen()).toEqual(['true', 'false'])
    // The one in force is not a choice.
    await userEvent.click(screen.getByText('Stable'))
    expect(onValueChange).toHaveBeenCalledOnce()
  })

  it('takes no press while the answer is being written down', async () => {
    const onValueChange = vi.fn()
    render(<UpdateChannel value="stable" onValueChange={onValueChange} labels={labels} disabled />)
    await userEvent.click(screen.getByText('Alpha'))
    expect(onValueChange).not.toHaveBeenCalled()
  })
})
