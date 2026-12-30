import { Row } from '../row'
import { Button } from '../../../registry/ui/button'
import { Panel, SectionLabel } from '../../../registry/ui/panel'
import { MaximizeIcon, MinusIcon, PlusIcon } from './icons'

export function PanelSection() {
  return (
    <>
      <Row label="surfaces">
        <Panel className="w-48 p-3">
          <SectionLabel className="mb-2">Raised</SectionLabel>
          <p className="text-xs text-dim">Sits on the page.</p>
        </Panel>

        <Panel variant="floating" className="w-48 p-3">
          <SectionLabel className="mb-2">Floating</SectionLabel>
          <p className="text-xs text-dim">Has left it.</p>
        </Panel>

        <Panel className="w-48 p-3">
          <SectionLabel className="mb-2">With an inset</SectionLabel>
          <Panel variant="inset" className="p-2">
            <p className="text-xs text-dim">Inside another.</p>
          </Panel>
        </Panel>
      </Row>

      <Row label="glass, over content that is not the theme's">
        <div className="relative h-56 w-full overflow-hidden rounded-md border border-line">
          <Sheet />
          <Panel variant="glass" className="absolute top-3 left-3 w-52 p-3">
            <SectionLabel className="mb-2">Legend</SectionLabel>
            <ul className="space-y-1 text-xs text-text">
              <li>River</li>
              <li>
                Ferry <span className="text-dim">from April</span>
              </li>
              <li className="text-warn">Road closed</li>
            </ul>
          </Panel>
          <Panel variant="glass" className="absolute right-3 bottom-3 flex gap-1 p-1">
            <Button variant="icon" size="icon-sm" aria-label="Closer">
              <PlusIcon />
            </Button>
            <Button variant="icon" size="icon-sm" aria-label="Farther">
              <MinusIcon />
            </Button>
            <Button variant="icon" size="icon-sm" aria-label="Whole sheet">
              <MaximizeIcon />
            </Button>
          </Panel>
        </div>
      </Row>
    </>
  )
}

/** A sheet of a map with the two worst grounds there are under it: black and
 * white, side by side. Not the theme's colours on purpose - a picture has its
 * own, and the glass is held legible over any of them. */
function Sheet() {
  return (
    <svg viewBox="0 0 800 240" preserveAspectRatio="none" aria-hidden className="absolute inset-0 size-full">
      <rect width="800" height="240" fill="white" />
      <path d="M0 0H150V240H0ZM640 0H730V240H640Z" fill="black" />
      <path d="M90 240C170 150 260 190 340 90S520 30 560 0" fill="none" className="stroke-series-1" strokeWidth="26" />
      <path d="M0 70H800M250 0V240M470 0V240" fill="none" className="stroke-series-4" strokeWidth="5" />
    </svg>
  )
}
