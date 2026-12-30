import { useState } from 'react'
import { Row } from '../row'
import { Calendar } from '../../../registry/ui/calendar'

/** What stands on a few days of a made-up September. */
const HELD: Record<string, { title: string; tone: string }[]> = {
  '2026-09-03': [{ title: 'A walk by the river', tone: 'var(--series-4)' }],
  '2026-09-10': [{ title: 'Bread without a scale', tone: 'var(--series-2)' }],
  '2026-09-14': [
    { title: 'Letters from the north', tone: 'var(--series-3)' },
    { title: 'Reading list, autumn', tone: 'var(--series-5)' },
  ],
  // The accent under the accent's own frame: the chosen day is still told.
  '2026-09-17': [{ title: 'Spring sale', tone: 'var(--accent)' }],
  '2026-09-24': [
    { title: 'Three knots worth knowing', tone: 'var(--series-6)' },
    { title: 'A shelf in an hour', tone: 'var(--series-7)' },
  ],
}

/** How many posts a few of its months hold. */
const MONTHS: Record<string, number> = { '2026-08-01': 9, '2026-09-01': 7, '2026-10-01': 4, '2027-01-01': 1 }

export function CalendarSection() {
  const [day, setDay] = useState('2026-09-14')
  const [slot, setSlot] = useState('2026-09-17')

  return (
    <>
      <Row label="a month - arrows move a cursor, Enter chooses">
        <Calendar
          value={day}
          onValueChange={setDay}
          locale="en-GB"
          aria-label="A day"
          previousMonthLabel="Previous month"
          nextMonthLabel="Next month"
        />
      </Row>

      <Row label="bounded - the days outside cannot be chosen">
        <Calendar
          value="2026-09-14"
          min="2026-09-08"
          max="2026-09-20"
          locale="en-GB"
          aria-label="A bounded day"
          previousMonthLabel="Previous month"
          nextMonthLabel="Next month"
        />
      </Row>

      <Row label="what the days hold - a ground, a name, and a foot about the one pointed at">
        <Calendar
          value={slot}
          onValueChange={setSlot}
          locale="en-GB"
          aria-label="A day to publish on"
          previousMonthLabel="Previous month"
          nextMonthLabel="Next month"
          renderDay={(date) =>
            HELD[date] && (
              <span className="flex size-full">
                {HELD[date].map(({ title, tone }) => (
                  <span key={title} className="flex-1" style={{ background: tone }} />
                ))}
              </span>
            )
          }
          dayName={(date) => HELD[date]?.map(({ title }) => title).join(', ')}
          renderFoot={(date) => (
            <div className="h-10">
              {HELD[date]?.map(({ title }) => (
                <p key={title} className="truncate text-text">
                  {title}
                </p>
              )) ?? 'Nothing on this day'}
            </div>
          )}
          renderMonth={(month) => MONTHS[month]}
          monthName={(month) => (MONTHS[month] ? `${MONTHS[month]} posts` : undefined)}
        />
      </Row>

      <Row label="a range, shaded between its ends">
        <Calendar
          value="2026-09-08"
          rangeEnd="2026-09-19"
          locale="en-GB"
          aria-label="A range"
          previousMonthLabel="Previous month"
          nextMonthLabel="Next month"
        />
      </Row>
    </>
  )
}
