# Splash

Source: https://lacodda.github.io/dowel/components/splash

FENCE0 

See it live on the stand: https://lacodda.github.io/dowel/stand/#splash

The full picture inside a box, sweeping and still, with and without the two lines only the application can say.

## Notes

A desktop product has a second or two between the window appearing and the
first screen being ready — a workspace to open, a database to migrate, a
plugin to start — and a blank window for that long reads as a crash. So the
window shows the product instead.

```tsx
<Splash
  mark={<Mark />}
  name="kilna"
  tagline={t('app.tagline')}
  version={`v${__APP_VERSION__}`}
  status={t('splash.opening')}
  tip={t('splash.tip')}
/>
```

**It is a status region.** `role="status"` with a polite live region, so the
`status` line is announced when it changes and nothing about the panel asks
for an answer. It is not a dialog: the reader cannot act on it.

**The sweep stops honestly under reduced motion.** The theme halts every
animation for `prefers-reduced-motion`, which on its own would leave the sweep
parked off the end of its track — an empty bar. The bar is drawn full and
still instead, and the same when `busy` is `false`: waiting on a person has
no progress to show.

**The keyframes are the theme's.** A `<style>` the component rendered would be
refused under a desktop window's Content-Security-Policy, and the bar would sit
off the end of its track, so the sweep arrives with the bundle.

**Only the lines you give are drawn, and an empty one is held.** Leave `status`
out and there is no line for it. Give it an empty string and the line keeps its
place, so that words arriving a moment later — in the person's language, or
from a process still starting — move nothing on the screen.

**It takes the page's half away.** On its first render `Splash` removes the
element with the id `splash`, which is what the page drew before React.

## The other half: before the bundle

This component cannot be the first thing the window shows, because React is
what is still loading. So the page paints the same picture in inline CSS, and
`splashPage()` writes it there when the product is built:

```ts title="vite.config.ts"
import { splashPage } from 'dowel-ui/vite'
import pkg from './package.json' with { type: 'json' }
import words from './src/splash.json' with { type: 'json' }

export default defineConfig({
  plugins: [react(), tailwindcss(), splashPage({ product: 'kilna', words, version: `v${pkg.version}` })],
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
})
```

```json title="src/splash.json"
{
  "tagline": "From raw idea to shipped work.",
  "status": "Opening the workspace…",
  "tip": "Ctrl+K finds anything."
}
```

```tsx title="src/Opening.tsx"
import words from './splash.json'

export const Opening = () => (
  <Splash mark={<ProductMark product="kilna" size={56} />} name="kilna" version={`v${__APP_VERSION__}`} {...words} />
)
```

`index.html` needs nothing for it but its root element. The colours come from
the product's resolved palette, the sizes and faces from the tokens, the mark
from the line's masters and the words from the object both halves are given —
so there is no second copy of any of them to fall behind. dowel's own tests lay
the two halves out in a browser, in both themes, under more contrast and under
forced colours, and compare them pixel by pixel.

| Option | What it is |
| --- | --- |
| `product` | A product of the line: whose palette, and whose mark. |
| `words` | `name`, `tagline`, `status` and `tip`, as `Splash` takes them. `name` is the product's when left out. |
| `version` | Drawn as given: the `v` is yours to add. |
| `page` | Which page of the build, `/index.html` when left out. The page of a second window has nothing to take the splash over, and is left alone. |

**Words in the person's language.** The page is built once, for everyone. Hold
the lines that will be translated with an empty string in both halves, and give
`Splash` the words when it knows them; or fill `#splash .status` and
`#splash .tip` from the shell before the window is shown.

**The theme somebody pinned.** Before the bundle the page follows the system.
From the moment the stylesheet and the `light` or `dark` class are there it
follows those, as the rest of the page does.

**Names in the page.** A `{{name}}` anywhere in the page is filled as well, with
what was given — `{{name}}`, `{{tagline}}`, `{{version}}` — or a colour of either
theme:

```html title="index.html"
<title>{{name}}</title>
<meta name="theme-color" content="{{dark.bg}}" media="(prefers-color-scheme: dark)" />
<meta name="theme-color" content="{{light.bg}}" media="(prefers-color-scheme: light)" />
```

A name nobody knows fails the build, as does a brace that is not a name: left
alone it would be drawn in the window. In a page of its own that uses double
braces for something else, this plugin has no place.

**From a page drawn by hand.** Remove `<div id="splash">` and its styles from
`index.html`: with both, the build stops and says so. The effect that removed it
in the product can go too.

## Props

| Prop | Type | Default | |
| --- | --- | --- | --- |
| `mark` | `ReactNode` |  | The product's mark, drawn at 56px. |
| `name` (required) | `string` |  | The product's name. |
| `tagline` | `string` |  | The line under the name. |
| `version` | `string` |  | The version, drawn in the mono face; the `v` is the product's to add. |
| `status` | `string` |  | What the application is doing right now. An empty string holds the line's place for words that come later. |
| `tip` | `string` |  | One thing worth knowing while it does it. An empty string holds its place. |
| `busy` | `boolean` | `true` | Whether the bar is sweeping. Still and full when the application is waiting on something that has no progress, such as a person. |

And every prop of `HTMLAttributes<HTMLDivElement>` except `children`, passed on.
