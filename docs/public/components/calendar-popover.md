# CalendarPopover

Source: https://lacodda.github.io/dowel/components/calendar-popover

FENCE0 

See it live on the stand: https://lacodda.github.io/dowel/stand/#calendar-popover

A picker of a week built on the shell, an empty field, and a disabled one.

## Notes

The trigger dressed as a field — the calendar mark and the chosen value written
out — and a popup holding a [Calendar](/dowel/components/calendar/) and, for a
value that can be taken back, a button under the month.
[DatePicker](/dowel/components/date-picker/) and
[DateRangePicker](/dowel/components/date-range-picker/) are this shell around
their own arithmetic: one day, or a day and then another. A picker the set does
not ship — a week, a date and a time — is the same shell around its own. For a
month there is [CalendarMonths](/dowel/components/calendar-months/).

```tsx
<CalendarPopover
  open={open}
  onOpenChange={setOpen}
  shown={monday && t('weekOf', { date: monday })}
  placeholder={t('pickWeek')}
  aria-label={t('sprint')}
  calendar={{
    value: monday,
    previousMonthLabel: t('previousMonth'),
    nextMonthLabel: t('nextMonth'),
    onValueChange: (day) => {
      setMonday(addDays(day, 1 - weekday(day)))
      setOpen(false)
    },
  }}
  clear={monday && { label: t('clear'), onClear: () => setMonday(undefined) }}
/>
```

**Why it is one part.** The two pickers carried the same trigger, the same popup
and the same button under the month, and a fix to that shape had to land twice:
in v0.40 the popup took the focus to its first button before the calendar could
put it on the day, and it was found and fixed in one picker and then found again
in the other. What lives here is what a copy gets wrong.

**The trigger is named by its label and then by what it shows.** A label alone
would be announced without the value on the button, and a name that does not
hold the words on the button fails WCAG 2.5.3: someone saying what they see to
voice control says words the name does not have. With an `aria-label` the
trigger names itself; inside a [Field](/dowel/components/field/) the label is
first.

**The popup moves the focus nowhere.** The calendar takes it to the chosen day,
or today, itself. A popup that focused its first control put it on the month's
paging button, two Tabs from the days a reader came to choose from.

**The month's name and focus are the shell's.** `calendar` takes every
[Calendar](/dowel/components/calendar/) prop except `aria-label` and
`autoFocus`, so two pickers cannot name their month differently or open it
without the focus.

**The picker holds `open`.** Choosing closes the popup, and only the picker
knows when a choice is complete: one click for a day, two for a range.

**Taking the value back is under the month**, in the product's word, and only
while `clear` is given — leave it out for a required field, or while there is
nothing to take back.

## Props

| Prop | Type | Default | |
| --- | --- | --- | --- |
| `open` (required) | `boolean` |  | Whether the month is showing. The picker holds it, because choosing a value closes it and only the picker knows when a choice is complete. |
| `onOpenChange` (required) | `(open: boolean) => void` |  | Told when the trigger, Escape or a press outside opens or closes it. |
| `shown` (required) | `string` |  | The chosen value as the trigger writes it - "14 September 2026", "14 Sept – 2 Oct" - or `undefined` for the placeholder. |
| `placeholder` (required) | `string` |  | What the trigger says when nothing is chosen. The product's word. |
| `calendar` (required) | `Omit<CalendarProps, 'autoFocus' \| 'aria-label'>` |  | The month inside, without its name and its focus: those are the shell's, so they cannot differ between two pickers. |
| `clear` | `{ label: string; onClear: () => void; }` |  | The words of the button under the month that takes the value back, and what it does. Leave it out while there is nothing to take back. |
| `disabled` | `boolean` | `false` | Stops the trigger opening the month. |
| `id` | `string` |  | Put on the trigger, so a `Field` label can point at it. |
| `aria-label` | `string` |  | Names the trigger when there is no visible label. The trigger's name is this and then the value it shows. |
| `aria-labelledby` | `string` |  | Points the trigger at its visible label. The value it shows is added to the name. |
| `aria-describedby` | `string` |  | Points the trigger at a hint or an error message. |
| `aria-invalid` | `true \| false \| boolean` |  | Marks the trigger as holding a value that is not accepted. |
| `className` | `string` |  | On the trigger. |
