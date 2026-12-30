# UpdateChannel

Source: https://lacodda.github.io/dowel/components/update-channel

FENCE0 

See it live on the stand: https://lacodda.github.io/dowel/stand/#update-channel

On the stable channel, on the alpha, and while the answer is being written down.

## Usage

```tsx
<UpdateChannel
  value={channel}
  onValueChange={follow}
  labels={{
    heading: 'Update channel',
    stable: { title: 'Stable', hint: 'Finished versions only: fixes and small news.' },
    alpha: { title: 'Alpha', hint: 'The next major while it is being built. Rough at times.' },
  }}
>
  An update is put in only when you press the button.
</UpdateChannel>
```

## Notes

**Cards rather than a switch.** "Alpha: on" says nothing of what comes of it, and
what comes of it — rawness, and data an older version cannot read — is the whole
of the choice. The cards are [RadioGroup's](/dowel/components/radio-group/#cards).

**The product holds the answer.** A press on the other card calls `onValueChange`
and moves nothing by itself, so there is time to ask — with
[ChannelDialog](/dowel/components/channel-dialog/) — and the card drawn as
chosen is the one that is true while the question stands. A product whose alphas
leave the data alone can write the answer down without asking.

## Props

| Prop | Type | Default | |
| --- | --- | --- | --- |
| `value` (required) | `stable \| alpha` |  | The channel in force. |
| `onValueChange` (required) | `(channel: Channel) => void` |  | The other card was pressed. Nothing moves until `value` does. |
| `disabled` | `boolean` |  | While the answer is being written down. |
| `labels` (required) | `{ heading: string; stable: { title: ReactNode; hint: ReactNode; }; alpha: { title: ReactNode; hint: ReactNode; }; }` |  | The words: the choice's name, and a title and a line for each card. |
| `children` | `ReactNode` |  | Under the cards: how an update is put in, and where it is turned off. |
| `level` | `1 \| 2 \| 3 \| 4 \| 5 \| 6` | `2` | Where the heading stands in the page's outline: `2` by default. |
| `className` | `string` |  |  |
