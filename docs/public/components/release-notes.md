# ReleaseNotes

Source: https://lacodda.github.io/dowel/components/release-notes

FENCE0 

See it live on the stand: https://lacodda.github.io/dowel/stand/#release-notes

From one alpha to another with a stable release in between, and one step of the stable channel.

## Usage

```tsx
const missed = missedReleases(releases, installed, offered)

<ReleaseNotes
  releases={missed.map((release) => ({
    version: release.version,
    meta: day(release.released),
    children: <Markdown body={release.notes} />,
  }))}
/>
```

`lines` instead of `children` for notes kept as short sentences.

## Notes

**An update rarely takes somebody one version forward.** They open the product
after three weeks, and a window with the notes of the newest release alone hides
two others: the first thing they notice after the restart is the one nobody told
them about.

**The list does not scroll by itself.** On a page it is part of the page; in a
dialog the body around it scrolls, as in
[UpdateDialog](/dowel/components/update-dialog/).

## What was missed

`missedReleases(releases, installed, offered)` takes every release the product
knows of — `{ version, released }` and whatever else is in it — and gives back
the ones on the way, newest first.

Two lines are released at once, the stable one and the early builds of the next
major, so neither the number nor the day answers alone:

| From | To | On the way |
| --- | --- | --- |
| `1.36.0` | `1.38.0` | `1.38.0`, `1.37.0` — and none of the alphas that came out meanwhile |
| `2.0.0-alpha.2` | `2.0.0-alpha.3` | `2.0.0-alpha.3`, and `1.38.0`: a smaller number that came out in between |
| `1.37.0` | `2.0.0-alpha.2` | `2.0.0-alpha.2`, and `2.0.0-alpha.1`: older by the day, and never in `1.37.0` |
| `2.0.0-alpha.3` | `2.0.0` | `2.0.0` and the stable releases since — the alphas are in its own notes |

Where a day is missing or cannot be read, the number decides.

`compareVersions(a, b)` is the order SemVer gives — `1.10.0` after `1.9.0`,
`2.0.0-alpha.10` after `2.0.0-alpha.9`, `2.0.0` after every alpha of it — and
`isPrerelease(version)` says whether there is anything after the dash.

## Props

| Prop | Type | Default | |
| --- | --- | --- | --- |
| `releases` (required) | `readonly ReleaseNote[]` |  | Newest first, as `missedReleases` gives them. |
| `level` | `1 \| 2 \| 3 \| 4 \| 5 \| 6` | `3` | Where a version stands in the outline: `3` by default, under the title of the dialog or the section the notes are in. |
| `className` | `string` |  |  |
