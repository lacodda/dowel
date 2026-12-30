import { useEffect, useState } from 'react'
import { cn } from 'dowel-ui'
import { contrastFloor, measure, paintedColour, promiseName, promisesInForce } from './contrast'

/*
 * The contrast of every pair the theme promises, for the accent, the theme
 * and the contrast mode on screen now.
 *
 * Re-measured whenever the root changes - the accent switch writes
 * `--accent-base` on it, the theme switch a class - so the table follows the
 * header without either telling it. A pass or a miss is said in a word as
 * well as a colour: this is the page that checks legibility, and it would be
 * a poor joke for it to depend on telling green from red.
 */

interface Measured {
  name: string
  ink: string
  ground: string
  over: string | undefined
  behind: string | undefined
  role: string
  needs: number
  ratio: number | null
}

function measureAll(): Measured[] {
  const painted = new Map<string, ReturnType<typeof paintedColour>>()
  const colour = (token: string) => {
    if (!painted.has(token)) painted.set(token, paintedColour(token))
    return painted.get(token)
  }
  return promisesInForce().map((promise) => {
    const tokens = [promise.ink, promise.ground, promise.over].filter((token) => token !== undefined)
    const resolved = tokens.every((token) => colour(token))
    return {
      name: promiseName(promise),
      ink: promise.ink,
      ground: promise.ground,
      over: promise.over,
      behind: promise.behind,
      role: promise.role,
      needs: contrastFloor(promise),
      ratio: resolved ? measure(promise, (token) => colour(token)!) : null,
    }
  })
}

export function ContrastReport() {
  const [rows, setRows] = useState<Measured[]>([])

  useEffect(() => {
    // Measured after paint, and once more on the next frame: a theme switch
    // swaps a class and the new values resolve a frame later.
    let frame = 0
    const update = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => setRows(measureAll()))
    }
    update()
    const observer = new MutationObserver(update)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style', 'data-theme'] })
    // The system's own contrast setting changes the pairs without touching
    // the root.
    const system = window.matchMedia?.('(prefers-contrast: more)')
    system?.addEventListener('change', update)
    return () => {
      observer.disconnect()
      system?.removeEventListener('change', update)
      cancelAnimationFrame(frame)
    }
  }, [])

  const misses = rows.filter((row) => row.ratio !== null && row.ratio < row.needs).length

  return (
    <section aria-labelledby="contrast-heading" className="mt-8">
      <h2 id="contrast-heading" className="mb-1 text-lg font-semibold">
        Contrast, in this accent, theme and contrast mode
      </h2>
      <p className="mb-3 max-w-prose text-sm text-dim">
        Measured from the colours the browser painted, so the shades derived from the accent are
        included, and a translucent ground is laid over the surface under it. {rows.length > 0 && (misses === 0 ? 'Every pair clears its floor.' : `${misses} pair(s) below the floor.`)}
      </p>
      <div className="overflow-x-auto rounded-lg border border-line">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-line bg-raise text-left text-xs text-dim">
              <th className="px-3 py-2 font-medium">Pair</th>
              <th className="px-3 py-2 font-medium">Used for</th>
              <th className="px-3 py-2 text-right font-medium">Ratio</th>
              <th className="px-3 py-2 text-right font-medium">Needs</th>
              <th className="px-3 py-2 font-medium">Result</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const passes = row.ratio !== null && row.ratio >= row.needs
              return (
                <tr key={row.name} className="border-b border-line last:border-b-0">
                  <td className="px-3 py-2">
                    <span className="inline-flex items-center gap-2">
                      <span
                        aria-hidden
                        className="inline-flex size-6 items-center justify-center rounded-sm border border-line text-xs font-semibold"
                        style={{
                          background: [row.ground, row.over]
                            .flatMap((token) => (token ? `linear-gradient(var(--${token}), var(--${token}))` : []))
                            .join(', '),
                          backgroundColor: row.behind,
                          color: `var(--${row.ink})`,
                        }}
                      >
                        Aa
                      </span>
                      <code className="font-mono text-xs">{row.name}</code>
                    </span>
                  </td>
                  <td className="px-3 py-2 text-dim">{row.role}</td>
                  <td className="px-3 py-2 text-right font-mono tabular-nums">
                    {row.ratio === null ? '-' : `${row.ratio.toFixed(2)}:1`}
                  </td>
                  <td className="px-3 py-2 text-right font-mono text-dim tabular-nums">{row.needs}:1</td>
                  <td className={cn('px-3 py-2 font-medium', passes ? 'text-good' : 'text-bad')}>
                    {row.ratio === null ? 'not measured' : passes ? 'passes' : 'below the floor'}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}
