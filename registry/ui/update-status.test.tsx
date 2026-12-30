// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { expectNoA11yViolations } from '../../tests/a11y'
import { UpdateStatus, type UpdateState } from './update-status'

const props = { heading: 'Installed', name: 'kilna', version: '1.37.0' }

describe('UpdateStatus', () => {
  it('says which version this is, and where it stands', async () => {
    await expectNoA11yViolations(
      <UpdateStatus {...props} released="9 January" state="newer" said="Version 1.38.0 is out." checked="Checked today.">
        <button type="button">Check for updates</button>
      </UpdateStatus>,
    )
    expect(screen.getByRole('region', { name: 'Installed' })).toBeDefined()
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Installed')
    expect(screen.getByText('kilna 1.37.0').className).toContain('font-mono')
    expect(screen.getByText('9 January')).toBeDefined()
    expect(screen.getByRole('status').textContent).toBe('Version 1.38.0 is out.')
    expect(screen.getByText('Checked today.')).toBeDefined()
    expect(screen.getByRole('button', { name: 'Check for updates' })).toBeDefined()
  })

  it('has a sign of its own for each state, and never one for two', () => {
    // An answer that did not come is the one products draw as "the latest".
    const signs = (['checking', 'latest', 'newer', 'unknown'] as UpdateState[]).map((state) => {
      const { container, unmount } = render(<UpdateStatus {...props} state={state} said="-" />)
      const sign = container.querySelector('[role="status"] [aria-hidden]')!.outerHTML
      unmount()
      return sign
    })
    expect(new Set(signs).size).toBe(4)
    expect(signs[0]).toContain('animate-spin')
    expect(signs[1]).toContain('text-good')
    expect(signs[2]).toContain('text-info')
    expect(signs[3]).toContain('text-warn')
  })

  it('reads the answer out where it was asked for', () => {
    // The same element before and after: a live region that arrives with its
    // words is not read.
    const { rerender } = render(<UpdateStatus {...props} state="checking" said="Asking…" />)
    const line = screen.getByRole('status')
    rerender(<UpdateStatus {...props} state="latest" said="This is the latest version." />)
    expect(screen.getByRole('status')).toBe(line)
    expect(line.textContent).toBe('This is the latest version.')
    expect(screen.getAllByRole('status')).toHaveLength(1)
  })

  it('draws nothing it was not given', () => {
    const { container } = render(<UpdateStatus {...props} state="latest" said="-" level={3} className="gap-4" />)
    expect(container.querySelectorAll('p')).toHaveLength(2)
    expect(container.querySelectorAll('section > div')).toHaveLength(0)
    expect(screen.getByText('kilna 1.37.0').parentElement!.children).toHaveLength(1)
    expect(screen.getByRole('heading', { level: 3 })).toBeDefined()
    expect(container.firstElementChild!.className).toContain('gap-4')
    expect(container.firstElementChild!.className).not.toContain('gap-1.5')
  })
})
