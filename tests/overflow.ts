/*
 * Overflow, for a test in jsdom.
 *
 * jsdom has no layout: every box measures zero, nothing ever overflows, and a
 * ScrollArea keeps its viewport out of the tab order because there is nothing
 * to scroll to. A test of what happens when content runs past its box gives
 * the boxes sizes instead.
 */

const METRICS = ['clientHeight', 'scrollHeight', 'clientWidth', 'scrollWidth'] as const

/** Every box 100 by 100, with content `height` tall and `width` wide. Base UI
 * measures nothing while the content has no width, so the width is given too.
 * Returns what puts jsdom back. */
export function overflowing({ height = 1000, width = 100 }: { height?: number; width?: number } = {}): () => void {
  const saved = METRICS.map((key) => [key, Object.getOwnPropertyDescriptor(Element.prototype, key)] as const)
  const sizes = { clientHeight: 100, scrollHeight: height, clientWidth: 100, scrollWidth: width }
  for (const key of METRICS) {
    Object.defineProperty(Element.prototype, key, { configurable: true, get: () => sizes[key] })
  }
  return () => {
    for (const [key, descriptor] of saved) {
      if (descriptor) Object.defineProperty(Element.prototype, key, descriptor)
    }
  }
}

/** The box a ScrollArea scrolls: the one whose own bar Base UI hides. */
export function scroller(container: ParentNode): HTMLElement {
  const found = container.querySelector<HTMLElement>('.base-ui-disable-scrollbar')
  if (found === null) throw new Error('no ScrollArea viewport here')
  return found
}
