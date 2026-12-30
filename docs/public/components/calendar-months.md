# CalendarMonths

Source: https://lacodda.github.io/dowel/components/calendar-months

FENCE0 

See it live on the stand: https://lacodda.github.io/dowel/stand/#calendar-months

A month of any year, with and without what each holds, bounded, and in a popup of its own.

## Notes

**You have it already where there is a [Calendar](/dowel/components/calendar/).**
Its title opens this in place of the days, in every picker of the set, with
nothing for a product to do. Take it by itself where the month is the answer: a
period to plan, the month of a report, a jump in a long feed.

```tsx
<Popover open={open} onOpenChange={setOpen}>
  <PopoverTrigger render={<Button variant="ghost">{shown}</Button>} />
  <PopoverPopup arrow={false} className="w-auto p-3" initialFocus={false} aria-label={t('report-month')}>
    <CalendarMonths
      autoFocus
      value={month}             // '2026-09-01', or any day of it
      onValueChange={(chosen) => {
        setMonth(chosen)        // always the first of the month
        setOpen(false)
      }}
    />
  </PopoverPopup>
</Popover>
```

**The value is a date**, as everywhere in the set: the first day of the month.
There is no second notation to convert between, and the sums of
[calendar-math](/dowel/components/calendar-math/) take it as it is.

**It asks for no words.** The months are named by `Intl` in the reader's
language, and so are the two fields. The button that turns the row of years is
named by the years it turns to - "2019 – 2023" - which is more than "earlier"
would say.

**What a month holds is yours to show.** `renderMonth` draws a line under the
name - a count, a dot - and `monthName` says it to whoever cannot see it:
"February, 14 entries, 2026", in the order it is seen, so begin with the count
where the line shows one. The line is kept where it is empty, so the names of a year stand at one height.

```tsx
<CalendarMonths
  value={month}
  onValueChange={setMonth}
  renderMonth={(month) => counts[month]}
  monthName={(month) => (counts[month] ? t('entries', { count: counts[month] }) : undefined)}
/>
```

**Arrows move, Enter chooses**, as in the grid of days. Three months stand in a
row, so a row is a quarter, and the arrows walk on into the next year.

| Key | |
| --- | --- |
| `←` `→` | a month |
| `↑` `↓` | a quarter |
| `PageUp` `PageDown` | a year |
| `Home` `End` | January, December |
| `Enter` `Space` | choose the month under the cursor |

**Bounds are days.** `min` and `max` are the ones the calendar takes, and a
month with a single day inside them can be chosen.

## Props

### `CalendarTurn`

The button that turns a calendar, by whatever it turns: the Calendar's months, the years here. Its name is the caller's, since a chevron says only which way.

| Prop | Type | Default | |
| --- | --- | --- | --- |
| `to` (required) | `back \| on` |  | Which way it turns, and so which way its chevron points. |

And every prop of `ButtonHTMLAttributes<HTMLButtonElement>`, passed on.

### `CalendarMonths`

| Prop | Type | Default | |
| --- | --- | --- | --- |
| `renderMonth` | `(month: string) => ReactNode` |  | Drawn under the month's name: how many entries it holds, a dot. For the eye - say the same in `monthName`. Told the first day of the month. |
| `monthName` | `(month: string) => string \| undefined` |  | Said after the month in its accessible name: "12 releases". |
| `value` | `string` |  | The chosen month: any day of it, or `undefined` for none. |
| `onValueChange` | `(month: string) => void` |  | Told the first day of the month the reader chose, by a press or by Enter. The arrows only move the cursor. |
| `min` | `string` |  | The earliest day there is, inclusive. A month with no day inside the bounds cannot be chosen. |
| `max` | `string` |  | The latest day there is, inclusive. See `min`. |
| `locale` | `string` |  | Writes the names. The application's language by default - see `useLocale`. |
| `autoFocus` | `boolean` | `false` | Put the focus on the month under the cursor when it mounts - for one that opens in a popup or in place of something. |
| `className` | `string` |  |  |
