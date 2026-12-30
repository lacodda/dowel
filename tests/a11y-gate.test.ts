// @vitest-environment jsdom
import { createElement } from 'react'
import { createPortal } from 'react-dom'
import { describe, expect, it } from 'vitest'
import { expectNoA11yViolations } from './a11y'

/* The gate itself: a gate that finds nothing looks the same as a gate that
 * looks at nothing. */

const nameless = createElement('button', { type: 'button' }, createElement('svg'))

describe('the accessibility gate', () => {
  it('sees what is on the page', async () => {
    await expect(expectNoA11yViolations(nameless)).rejects.toThrow(/button-name/)
  })

  it('sees what is portalled past the container', async () => {
    const Portalled = () => createPortal(nameless, document.body)
    await expect(expectNoA11yViolations(createElement(Portalled))).rejects.toThrow(/button-name/)
  })
})
