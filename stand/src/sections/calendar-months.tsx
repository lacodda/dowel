import { useState } from 'react'
import { Row } from '../row'
import { Button } from '../../../registry/ui/button'
import { CalendarMonths } from '../../../registry/ui/calendar-months'
import { Popover, PopoverPopup, PopoverTrigger } from '../../../registry/ui/popover'

/** How many entries a few months of a made-up year hold. */
const ENTRIES: Record<string, number> = { '2026-02-01': 14, '2026-03-01': 31, '2026-06-01': 8, '2026-09-01': 22 }

export function CalendarMonthsSection() {
  const [month, setMonth] = useState('2026-09-01')
  const [open, setOpen] = useState(false)

  return (
    <>
      <Row label="a month of any year, and what each holds">
        <CalendarMonths value={month} onValueChange={setMonth} locale="en-GB" />
        <CalendarMonths
          value={month}
          onValueChange={setMonth}
          locale="en-GB"
          renderMonth={(of) => ENTRIES[of]}
          monthName={(of) => (ENTRIES[of] ? `${ENTRIES[of]} entries` : undefined)}
        />
      </Row>

      <Row label="bounded, and in a popup of its own - the arrows go on into the next year">
        <CalendarMonths value="2026-09-01" min="2026-04-15" max="2026-10-31" locale="en-GB" />
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger render={<Button variant="ghost">The month of the report</Button>} />
          <PopoverPopup arrow={false} className="w-auto p-3" initialFocus={false} aria-label="The month of the report">
            <CalendarMonths
              autoFocus
              value={month}
              locale="en-GB"
              onValueChange={(chosen) => {
                setMonth(chosen)
                setOpen(false)
              }}
            />
          </PopoverPopup>
        </Popover>
      </Row>
    </>
  )
}
