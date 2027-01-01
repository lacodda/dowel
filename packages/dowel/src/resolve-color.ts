/*
 * A token as a colour, for what cannot read one from the stylesheet.
 *
 * A canvas takes a colour and not a `var()`, and reading the property is not
 * the way around it: half the tokens are worked out from another - `--on-accent`
 * is `contrast-color(...)`, `--accent-soft` a mix - and a custom property hands
 * back that text unworked. A canvas refuses it without a word and goes on with
 * the colour it had, so the labels of midda's map were drawn in the colour of
 * their own tiles. An element given the token as its `color` has it worked
 * out, and that is what is read here.
 */

/** The colour a token has in `host`, as a canvas takes it; empty when the
 * theme has no such token. `host` is where the colour is wanted - the theme
 * and the accent can be set on any element - and the page itself when left out.
 *
 * It lays the page out to answer, so it is asked once for a drawing and not
 * once for a shape, and again when the theme changes. */
export function resolveColor(token: string, host?: Element): string {
  if (typeof document === 'undefined') return ''
  const from = host ?? document.documentElement
  const name = token.startsWith('--') ? token : `--${token}`
  // A token nobody declared would leave the probe the colour it inherits: a
  // colour, and the wrong one.
  if (getComputedStyle(from).getPropertyValue(name).trim() === '') return ''

  const probe = document.createElement('i')
  probe.hidden = true
  // A contrast theme takes the colour of text over; what is asked for is the
  // token, which the theme has already turned to the system's own colours.
  probe.style.setProperty('forced-color-adjust', 'none')
  probe.style.setProperty('color', `var(${name})`)
  from.append(probe)
  const color = getComputedStyle(probe).color
  probe.remove()
  return color
}
