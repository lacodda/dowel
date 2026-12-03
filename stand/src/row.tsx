import type { ReactNode } from 'react'

/*
 * The stand's own furniture, shared by every section.
 *
 * Its own module so a section can live in a file of its own under
 * `sections/` rather than in the one file every component used to share.
 *
 * The caption is `text-dim`, the ink the `caption` utility uses: the quiet
 * ink promised on every ground. It was `text-faint` until a live axe run
 * measured that at 3.03:1 at `text-2xs`; the contrast gates now hold every
 * pair at every step of the scale.
 */

/** A row of examples with a label above it. */
export function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="mb-4" data-stand-row={label}>
      <div className="mb-2 text-2xs uppercase tracking-caption text-dim">{label}</div>
      {/* `items-end`, not `items-center`.
        *
        * A row mixes controls of different heights - a bare Input beside a
        * Field, which carries a label above and a hint below. Centred, their
        * boxes float at different heights and the row reads as misaligned;
        * aligned to the bottom, the controls themselves line up and the label
        * simply sits above its own. That is what a form does. */}
      <div className="flex flex-wrap items-end gap-2 rounded-lg border border-line bg-raise p-4">
        {children}
      </div>
    </div>
  )
}
