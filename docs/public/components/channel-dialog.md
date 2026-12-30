# ChannelDialog

Source: https://lacodda.github.io/dowel/components/channel-dialog

FENCE0 

See it live on the stand: https://lacodda.github.io/dowel/stand/#channel-dialog

Press the other card for the question each of them asks.

## Usage

```tsx
const [asked, setAsked] = useState<Channel>()

<UpdateChannel value={channel} onValueChange={setAsked} labels={…} />

<ChannelDialog
  open={asked === 'alpha'}
  onOpenChange={() => setAsked(undefined)}
  title="Move to the alpha channel?"
  points={[
    { icon: <Copy />, text: 'Before the first alpha the data is copied.' },
    { icon: <Undo2 />, text: 'There is no going back to stable with the same data until 2.0.0 is out.' },
    { icon: <TriangleAlert />, text: 'An alpha comes out early: something in it may not work.' },
  ]}
  copies={{ said: 'The copy is kept until you delete it', where: 'backups/before-alpha-20270114' }}
  labels={{ stay: 'Stay on stable', go: 'Move to alpha' }}
  pending={follow.isPending}
  onGo={() => follow.mutate('alpha')}
/>
```

## Notes

**Going there and coming back are not the same question.** On the way to the
early builds the choice is what somebody has just asked for, and the points are
what they should know. On the way back the older version cannot open what the
newer one has written:

```tsx
<ChannelDialog
  title="Go back to stable?"
  description="The stable version cannot read data the alpha has opened. There are two ways."
  recommend="stay"
  points={[
    { icon: <Copy />, title: 'Open the copy of 14 January', text: 'What the alpha has now is kept beside it.' },
    { icon: <Clock />, title: 'Stay on the alpha until 2.0.0', text: 'Nothing is lost.' },
  ]}
  labels={{ stay: 'Stay on the alpha', go: 'Open the copy and go back' }}
  …
/>
```

`recommend="stay"` makes staying the button that stands out and moves it to the
end of the row, where the eye leaves the text. A point with a `title` is one of
the ways out, and stands in a box of its own.

**Either way it opens on the answer that changes nothing**, so an Enter already
on its way does no harm.

**`pending` holds the window** until the answer is written down: neither button
takes a press and Escape does not close it. `error` says why it was not.

**It is a dialog and not a [ConfirmDialog](/dowel/components/confirm-dialog/).**
A press outside leaves everything as it was, which is one of its two answers.

## Props

| Prop | Type | Default | |
| --- | --- | --- | --- |
| `open` (required) | `boolean` |  | Whether it is being asked. |
| `onOpenChange` (required) | `(open: boolean) => void` |  | Called with `false` by the answer that stays, by Escape and by a press outside. |
| `title` (required) | `ReactNode` |  | "Move to the alpha channel?" |
| `description` | `ReactNode` |  | Why it is asked at all, when the title does not say. |
| `points` (required) | `readonly ChannelPoint[]` |  | What to know before going, or the ways out: an icon and a line each. |
| `copies` | `{ said: ReactNode; where: ReactNode; }` |  | What is kept, and the path it is kept at. |
| `footnote` | `ReactNode` |  | The last line, in small: what does not change. |
| `labels` (required) | `{ stay: string; go: string; }` |  | The two answers. |
| `onGo` (required) | `() => void` |  | The other answer was given. |
| `recommend` | `go \| stay` | `'go'` | Which answer stands out. `stay` where going costs what is on the screen. |
| `pending` | `boolean` | `false` | It is being done: neither answer is taken, and the window stays. |
| `error` | `ReactNode` |  | Why it was not done. |
| `container` | `HTMLElement \| ShadowRoot \| RefObject<HTMLElement \| ShadowRoot \| null> \| null` |  | Where to portal to, as `DialogPopup` takes it. |
