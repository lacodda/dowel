import { useState } from 'react'
import { Row } from '../row'
import { CalendarPopover } from '../../../registry/ui/calendar-popover'
import { addDays, weekday, type IsoDate } from '../../../registry/ui/calendar-math'

/** A picker of a week, which the set does not ship: the shell around a rule
 * of the product's own - any day chosen stands for the Monday of its week. */
function WeekPicker({ label }: { label: string }) {
  const [open, setOpen] = useState(false)
  const [monday, setMonday] = useState<IsoDate | undefined>('2026-09-14')
  const shown =
    monday === undefined
      ? undefined
      : `Week of ${new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long' }).format(new Date(`${monday}T12:00`))}`

  return (
    <CalendarPopover
      open={open}
      onOpenChange={setOpen}
      shown={shown}
      placeholder="Pick a week"
      aria-label={label}
      calendar={{
        value: monday,
        locale: 'en-GB',
        previousMonthLabel: 'Previous month',
        nextMonthLabel: 'Next month',
        onValueChange: (day) => {
          setMonday(addDays(day, 1 - weekday(day)))
          setOpen(false)
        },
      }}
      clear={
        monday === undefined
          ? undefined
          : {
              label: 'Clear',
              onClear: () => {
                setMonday(undefined)
                setOpen(false)
              },
            }
      }
    />
  )
}

export function CalendarPopoverSection() {
  const [open, setOpen] = useState(false)

  return (
    <>
      <Row label="a picker of a week, built on the shell - any day stands for its Monday">
        <div className="w-56">
          <WeekPicker label="Sprint" />
        </div>
      </Row>

      <Row label="empty, and disabled">
        <div className="w-56">
          <CalendarPopover
            open={open}
            onOpenChange={setOpen}
            shown={undefined}
            placeholder="Pick a date"
            aria-label="Due"
            calendar={{ locale: 'en-GB', previousMonthLabel: 'Previous month', nextMonthLabel: 'Next month' }}
          />
        </div>
        <div className="w-56">
          <CalendarPopover
            open={false}
            onOpenChange={() => undefined}
            shown="14 September 2026"
            placeholder="Pick a date"
            aria-label="Locked"
            disabled
            calendar={{ locale: 'en-GB', previousMonthLabel: 'Previous month', nextMonthLabel: 'Next month' }}
          />
        </div>
      </Row>
    </>
  )
}
