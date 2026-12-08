/*
 * What jsdom leaves out, for every test file.
 *
 * jsdom implements no Web Animations, so `element.getAnimations` is missing.
 * Base UI's ScrollArea asks the viewport for its animations once a scroll has
 * settled, from a timer, and in jsdom that throws outside any test - an
 * unhandled error that fails the run however green the tests in it were. Every
 * box of the set that scrolls is a ScrollArea, so the gap is filled here once:
 * no animations, which is what jsdom would answer if it answered.
 *
 * Only where it is missing, and only in a document: a test in node has no
 * `Element`, and a browser has the real thing.
 */
if (typeof Element !== 'undefined' && typeof Element.prototype.getAnimations !== 'function') {
  Object.defineProperty(Element.prototype, 'getAnimations', {
    configurable: true,
    writable: true,
    value: () => [],
  })
}
