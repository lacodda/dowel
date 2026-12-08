/*
 * What jsdom leaves out, for every test file.
 *
 * jsdom implements no Web Animations, so `element.getAnimations` is missing.
 * Base UI's ScrollArea asks the viewport for its animations once it has been
 * measured, from a timer and without checking the method is there, and in
 * jsdom that throws outside any test - an unhandled error that fails the run
 * however green the tests in it were. Every box of the set that scrolls is a
 * ScrollArea, so the gap is filled here once: no animations, which is what
 * jsdom would answer if it answered.
 *
 * With the method there, Base UI's other use of it would change: a popup that
 * closes waits a frame for its animations to finish rather than unmounting at
 * once, which is what it did while the method was missing and what every test
 * of a popup was written against. Base UI's own switch keeps that.
 *
 * Only in a document: a test in node has no `Element`, and a browser has the
 * real thing.
 */
if (typeof Element !== 'undefined' && typeof Element.prototype.getAnimations !== 'function') {
  Object.defineProperty(Element.prototype, 'getAnimations', {
    configurable: true,
    writable: true,
    value: () => [],
  })
  ;(globalThis as { BASE_UI_ANIMATIONS_DISABLED?: boolean }).BASE_UI_ANIMATIONS_DISABLED = true
}
