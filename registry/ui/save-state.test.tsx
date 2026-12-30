// @vitest-environment jsdom
import { act, render, renderHook, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { expectNoA11yViolations } from '../../tests/a11y'
import { SaveState, useSaveStatus } from './save-state'

describe('useSaveStatus', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('says nothing about a save that happened before it was mounted', () => {
    // Mounting beside a mutation that is already idle must not flash a tick
    // for a save the reader was not there for.
    const { result } = renderHook(() => useSaveStatus(false))
    expect(result.current).toBe('idle')
  })

  it('reports a save while it is in flight', () => {
    const { result } = renderHook(() => useSaveStatus(true))
    expect(result.current).toBe('saving')
  })

  it('shows the tick on the falling edge of a real save', () => {
    const { result, rerender } = renderHook(({ pending }) => useSaveStatus(pending), {
      initialProps: { pending: true },
    })
    rerender({ pending: false })
    expect(result.current).toBe('saved')
  })

  it('lets the tick decay, so it keeps meaning "just now"', () => {
    const { result, rerender } = renderHook(({ pending }) => useSaveStatus(pending), {
      initialProps: { pending: true },
    })
    rerender({ pending: false })
    expect(result.current).toBe('saved')

    act(() => void vi.advanceTimersByTime(2000))
    // A tick that never leaves stops being news and becomes furniture.
    expect(result.current).toBe('idle')
  })

  it('does not call a failure a save, and says it failed', () => {
    const { result, rerender } = renderHook(
      ({ pending, error }) => useSaveStatus(pending, error),
      { initialProps: { pending: true, error: false } },
    )
    rerender({ pending: false, error: true })
    // Saying "saved" underneath a failure is worse than saying nothing.
    expect(result.current).toBe('failed')
  })

  it('keeps a failure until the next save starts, rather than letting it fade', () => {
    const { result, rerender } = renderHook(
      ({ pending, error }) => useSaveStatus(pending, error),
      { initialProps: { pending: true, error: false } },
    )
    rerender({ pending: false, error: true })
    act(() => void vi.advanceTimersByTime(10_000))
    expect(result.current).toBe('failed')
    rerender({ pending: true, error: true })
    expect(result.current).toBe('saving')
    rerender({ pending: false, error: false })
    expect(result.current).toBe('saved')
  })
})

describe('SaveState', () => {
  it('shows the words it was given, and no words of its own', () => {
    render(<SaveState status="saving" savingLabel="Saving…" savedLabel="Saved" />)
    expect(screen.getByText('Saving…')).toBeDefined()
    expect(screen.queryByText('Saved')).toBeNull()
  })

  it('announces politely rather than interrupting', () => {
    const { container } = render(<SaveState status="saved" savedLabel="Saved" />)
    expect(container.querySelector('[aria-live="polite"]')).not.toBeNull()
  })

  it('holds one live region, not two', () => {
    // The ring is drawn from `Spinner`'s variants rather than by using
    // `Spinner`, which carries its own `role="status"` and `aria-live`: nested
    // live regions give a screen reader two announcements for one event.
    const { container } = render(<SaveState status="saving" savingLabel="Saving…" />)
    expect(container.querySelectorAll('[aria-live]')).toHaveLength(1)
    expect(container.querySelectorAll('[role="status"]')).toHaveLength(0)
  })

  it('keeps its width when idle, so the row does not twitch', () => {
    const { container } = render(<SaveState status="idle" />)
    const line = container.firstElementChild
    // Invisible, but still occupying its place.
    expect(line?.className).toContain('opacity-0')
    expect(line?.className).toContain('min-w-16')
  })

  it('says a failure in the words it was given, in the colour of a failure', () => {
    const { container } = render(<SaveState status="failed" failedLabel="Not saved" savedLabel="Saved" />)
    expect(screen.getByText('Not saved')).toBeDefined()
    expect(screen.queryByText('Saved')).toBeNull()
    const line = container.querySelector('[aria-live]')!
    expect(line.className).toContain('text-bad')
    expect(line.className).not.toContain('opacity-0')
  })

  it('draws nothing for a failure it was given no words for', () => {
    // A product that says its failures in a toast keeps one announcement.
    const { container } = render(<SaveState status="failed" savedLabel="Saved" />)
    const line = container.querySelector('[aria-live]')!
    expect(line.className).toContain('opacity-0')
    expect(line.className).not.toContain('text-bad')
    expect(line.querySelector('svg')).toBeNull()
  })

  it('offers to try again, outside the live region', async () => {
    const onRetry = vi.fn()
    const { container } = render(
      <SaveState status="failed" failedLabel="Not saved" onRetry={onRetry} retryLabel="Try again" />,
    )
    const button = screen.getByRole('button', { name: 'Try again' })
    // Inside the region, the button's words would be read out with every
    // announcement the line makes.
    expect(container.querySelector('[aria-live]')!.contains(button)).toBe(false)
    await userEvent.click(button)
    expect(onRetry).toHaveBeenCalledOnce()
  })

  it('says the failure in the region that was there before it', () => {
    // The retry used to bring a wrapper of its own, so React built a new
    // region with the words already in it - and that is not announced.
    const retry = { onRetry: () => {}, retryLabel: 'Try again' }
    const { container, rerender } = render(<SaveState status="saving" savingLabel="Saving" failedLabel="Not saved" {...retry} />)
    const region = container.querySelector('[aria-live]')
    rerender(<SaveState status="failed" savingLabel="Saving" failedLabel="Not saved" {...retry} />)
    expect(container.querySelector('[aria-live]')).toBe(region)
    expect(region!.textContent).toBe('Not saved')
  })

  it('can name what is tried again, for a screen with several', () => {
    render(<SaveState status="failed" failedLabel="Not saved" onRetry={() => {}} retryLabel="Try again" retryName="Try again: Email" />)
    expect(screen.getByRole('button', { name: 'Try again: Email' }).textContent).toBe('Try again')
  })

  it('offers no retry while nothing has failed', () => {
    render(<SaveState status="saved" savedLabel="Saved" onRetry={() => {}} retryLabel="Try again" />)
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('puts the caller’s classes on the outside, with or without a retry', () => {
    const { container, rerender } = render(<SaveState status="saved" className="ml-auto" />)
    expect((container.firstElementChild as HTMLElement).className).toContain('ml-auto')
    rerender(<SaveState status="failed" failedLabel="Not saved" onRetry={() => {}} retryLabel="Try again" className="ml-auto" />)
    const outer = container.firstElementChild as HTMLElement
    expect(outer.className).toContain('ml-auto')
    expect(outer.querySelector('[aria-live]')!.className).not.toContain('ml-auto')
  })

  it('does not take a retry without its word', () => {
    // @ts-expect-error - onRetry needs retryLabel
    const line = <SaveState status="failed" failedLabel="Not saved" onRetry={() => {}} />
    expect(line).toBeDefined()
  })

  it('has no accessibility violations', async () => {
    const saved = await expectNoA11yViolations(<SaveState status="saved" savedLabel="Saved" />)
    saved.unmount()
    const failed = await expectNoA11yViolations(
      <SaveState status="failed" failedLabel="Not saved" onRetry={() => {}} retryLabel="Try again" />,
    )
    failed.unmount()
  })
})
