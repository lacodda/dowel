// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { DesktopDropEvent } from './file-drop'
import { windowDrop } from './window-drop'

/*
 * What has to be true of the window's drops.
 *
 * The webview is a spy that hands back the handler it was given, so a test can
 * speak as the window: the defects this guards are the listener's - started
 * twice, never stopped, a stale one still delivering a drop beside the new
 * one, and a position compared in the wrong pixels.
 */

type Handler = (event: { payload: unknown }) => void

const tauri = vi.hoisted(() => ({
  handlers: [] as Handler[],
  unlisten: vi.fn(),
  /** Each call resolves when the test lets it, so a slow `unlisten` can be had. */
  pending: [] as Array<() => void>,
  hold: false,
  refuse: false,
}))

vi.mock('@tauri-apps/api/webview', () => ({
  getCurrentWebview: () => ({
    onDragDropEvent: (handler: Handler) => {
      tauri.handlers.push(handler)
      if (tauri.refuse) return Promise.reject(new Error('not allowed'))
      const unlisten = () => tauri.unlisten(handler)
      if (!tauri.hold) return Promise.resolve(unlisten)
      return new Promise<() => void>((resolve) => tauri.pending.push(() => resolve(unlisten)))
    },
  }),
}))

/** What the module checks for before touching the webview. */
const bridge = window as unknown as { __TAURI_INTERNALS__?: object }

/** Speaks as the window, through the newest listener it was given. */
const say = (payload: unknown) => tauri.handlers.at(-1)!({ payload })

const flush = () => new Promise((resolve) => setTimeout(resolve, 0))

beforeEach(() => {
  bridge.__TAURI_INTERNALS__ = {}
  tauri.handlers = []
  tauri.pending = []
  tauri.hold = false
  tauri.refuse = false
  Object.defineProperty(window, 'devicePixelRatio', { value: 1, configurable: true })
})

afterEach(() => {
  delete bridge.__TAURI_INTERNALS__
  vi.clearAllMocks()
})

describe('windowDrop', () => {
  it('puts the position in the page’s pixels', async () => {
    // The webview reports physical pixels. At 150% they are half as many
    // again as the ones getBoundingClientRect answers in.
    Object.defineProperty(window, 'devicePixelRatio', { value: 1.5, configurable: true })
    const heard: DesktopDropEvent[] = []
    const stop = windowDrop.subscribe((event) => heard.push(event))

    say({ type: 'enter', paths: ['/a.png'], position: { x: 300, y: 150 } })
    say({ type: 'over', position: { x: 30, y: 15 } })
    say({ type: 'drop', paths: ['/a.png'], position: { x: 600, y: 450 } })
    say({ type: 'leave' })
    expect(heard).toEqual([
      { type: 'enter', x: 200, y: 100 },
      { type: 'over', x: 20, y: 10 },
      { type: 'drop', x: 400, y: 300, paths: ['/a.png'] },
      { type: 'leave' },
    ])
    stop()
    await flush()
  })

  it('tells every zone, through one listener', async () => {
    const first = vi.fn()
    const second = vi.fn()
    const stopFirst = windowDrop.subscribe(first)
    const stopSecond = windowDrop.subscribe(second)
    expect(tauri.handlers).toHaveLength(1)

    say({ type: 'leave' })
    expect(first).toHaveBeenCalledWith({ type: 'leave' })
    expect(second).toHaveBeenCalledWith({ type: 'leave' })
    stopFirst()
    stopSecond()
    await flush()
  })

  it('stops the listener when the last zone leaves, and not before', async () => {
    const stopFirst = windowDrop.subscribe(vi.fn())
    const stopSecond = windowDrop.subscribe(vi.fn())
    stopFirst()
    await flush()
    expect(tauri.unlisten).not.toHaveBeenCalled()
    stopSecond()
    await flush()
    expect(tauri.unlisten).toHaveBeenCalledTimes(1)
  })

  it('stops telling a zone that left', async () => {
    const gone = vi.fn()
    const staying = vi.fn()
    const stopGone = windowDrop.subscribe(gone)
    const stopStaying = windowDrop.subscribe(staying)
    stopGone()
    say({ type: 'leave' })
    expect(gone).not.toHaveBeenCalled()
    expect(staying).toHaveBeenCalledTimes(1)
    stopStaying()
    await flush()
  })

  it('never delivers a drop twice while an old listener is still being taken down', async () => {
    // A screen that swaps its zones: the last one leaves, the next arrives
    // before Tauri has answered the first `unlisten`. Both listeners are live
    // for that moment, and the old one must keep quiet.
    tauri.hold = true
    const first = windowDrop.subscribe(vi.fn())
    first()
    const heard = vi.fn()
    const second = windowDrop.subscribe(heard)
    expect(tauri.handlers).toHaveLength(2)

    for (const handler of tauri.handlers) {
      handler({ payload: { type: 'drop', paths: ['/a.png'], position: { x: 1, y: 1 } } })
    }
    expect(heard).toHaveBeenCalledTimes(1)

    for (const resolve of tauri.pending) resolve()
    second()
    await flush()
    expect(tauri.unlisten).toHaveBeenCalledTimes(2)
  })

  it('starts again after a window refused the listener', async () => {
    // Refused once - no permission yet, a window still starting - is not
    // refused for the life of the page: the next zone to arrive asks again.
    tauri.refuse = true
    const stopFirst = windowDrop.subscribe(vi.fn())
    await flush()
    tauri.refuse = false
    const heard = vi.fn()
    const stop = windowDrop.subscribe(heard)
    expect(tauri.handlers, 'never asked the window again').toHaveLength(2)
    say({ type: 'leave' })
    expect(heard).toHaveBeenCalledTimes(1)
    stopFirst()
    stop()
    await flush()
  })

  it('lets the last zone leave after the window refused, without throwing', async () => {
    tauri.refuse = true
    const stop = windowDrop.subscribe(vi.fn())
    await flush()
    expect(() => stop()).not.toThrow()
    await flush()
  })

  it('does nothing outside Tauri, rather than throwing', () => {
    // A browser preview, the stand, a product's storybook.
    delete bridge.__TAURI_INTERNALS__
    const stop = windowDrop.subscribe(vi.fn())
    expect(tauri.handlers).toHaveLength(0)
    expect(() => stop()).not.toThrow()
  })
})
