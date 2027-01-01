// @vitest-environment node
import { expect, it } from 'vitest'
import { resolveColor } from './resolve-color'

it('is nothing where there is no page to ask', () => {
  expect(resolveColor('accent')).toBe('')
})
