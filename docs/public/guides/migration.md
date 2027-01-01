# Moving from stock shadcn

Source: https://lacodda.github.io/dowel/guides/migration

A product arriving at dowel almost never arrives from nothing. It arrives from
stock shadcn/ui — whose theme names colours by their role in a page
(`--background`, `--muted-foreground`, `--card`) and whose components are
written against those names. dowel names them by what they are on a screen: a
ground, a raised surface, dimmed ink.

The two vocabularies overlap almost entirely in meaning and not at all in
spelling. That is what these tools are for.

```console
$ npx dowel check
```

The commands divide along one line: `check`, `doctor` and `diff` only read;
`codemod` writes, and only when asked twice. Everything reads the
catalogue inside the package you installed, so none of it needs the network.

## The order to run them in

1. **`dowel check`** — what in this project is not on the dowel vocabulary.
2. **`dowel codemod`** — rewrite the names that can be rewritten. Prints a plan;
   add `--write` when you have read it.
3. **`dowel check`** again — what the codemod deliberately left behind.
4. **`dowel doctor`** — whether the installation itself is wired correctly.

`dowel diff` is not part of the migration; it answers a question that comes up
months later, and it is described [at the end](#what-you-changed-since). Nor are
`dowel outdated` and `dowel update`, which take a project from one release of
dowel to the next: they are in [Upgrading dowel](/dowel/guides/upgrading/).

## `check`

```console
$ npx dowel check

src/components/card.tsx
  12:18 stock  `bg-muted` is the stock shadcn vocabulary; dowel calls this `bg-soft`.
  14:22 color  A raw colour cannot follow the product accent or the theme.
  19:31 both   `--accent` exists in both vocabularies: stock `--accent` is a hover
               fill; dowel's `--accent` is the product's own hue.

30 findings in 2 files - 18 stock names, 6 raw colours, 6 in both vocabularies.
```

Four marks, and they are four different situations:

| | What it means | Rewritten? |
| --- | --- | --- |
| **`stock`** | A name that exists only in shadcn's vocabulary. | Yes, by `codemod`. |
| **`color`** | A colour written down instead of named. | No — see below. |
| **`both`** | A name both vocabularies use, meaning different things. | No — see below. |
| **`moved`** | A name of dowel's own that has been [renamed](#what-dowel-renamed), and still works. | Yes, by `codemod`. |

`check` exits non-zero when there are `stock` or `color` findings, and **zero
when the only findings are `both` or `moved`**. Neither is wrong: a name in both
vocabularies may be exactly what you meant, and a renamed one still works, so
failing on them would turn a build red over something that is fine.

Once a project imports the theme, `accent` can only mean dowel's, so `check` stops
asking and folds every use into one line:

```console
163 uses of `accent` read as dowel's own: this project imports the theme.
```

The same rules the linter enforces are the rules this applies, because it calls
the same code. Test files are exempt from the colour check exactly as they are
in [the lint config](/dowel/guides/linting/): a test about the accent has to
write a hex down to have something to assert.

## `codemod`

```console
$ npx dowel codemod              # prints what it would do
$ npx dowel codemod --write      # does it
```

It makes exactly the substitutions the table describes and nothing else — no
reformatting, no reordering, no touching a line it has no replacement for. The
diff you review should contain nothing but renames, and before you write it
the plan lists every one, file by file, on the line it will be made.

It also rewrites Tailwind's own weights and shadows, which the theme clears from
1.0: a bold or a black weight becomes `font-semibold`, a light one `font-normal`,
and a stock shadow `shadow-lift`, `shadow-raise` or `shadow-float` by its size -
including in an `@apply`, where it compiles to nothing just the same.

Two kinds of name are deliberately left alone, and it says which:

```console
Left alone - each with its reason:
  --accent (22) - stock `--accent` is a hover fill; dowel's `--accent` is the
                  product's own hue. If this project has not migrated yet, it
                  means `--soft`; if it has, it is already right.
  --chart-1 (5) - dowel has no chart palette yet; leave it until the charts version.
```

### Why `--accent` is never rewritten

It is the one name that means opposite things in the two vocabularies. Stock
`--accent` is the quiet fill a row takes on hover; dowel's `--accent` is the
product's own colour — the loudest thing on the screen. A tool reading names
cannot tell which one it is looking at.

This is not a hypothetical caution. The first run of `check` against dowel's own
stand reported twenty-four violations, every one of them a *correct* use of
`--accent`, and a codemod that trusted the name would have rewritten all of them
to a grey. So it reports and leaves them.

Read them yourself. If the project has not migrated, they mean `--soft`; if it
has, they are already right.

### Why colours are never rewritten

Which token a colour was reaching for is a decision, not a substitution.
`#3f3f46` might be `--raise`, `--soft` or `--line` depending on what it was
drawing, and only the person who wrote it knows. The
[anti-patterns page](/dowel/concepts/anti-patterns/) covers the judgement;
`check` just finds them.

### What Base UI renamed

dowel's components stand on Base UI, and so does any code of yours that
reaches for a Base UI part directly. When Base UI renames something, dowel's
registry moves with it - your own code, and any copy you changed, does not.
The same run rewrites those renames too:

```console
$ npx dowel codemod
  src/ui/otp.tsx 3 renamed
       1  @base-ui-components/react -> @base-ui/react
       1  OTPFieldPreview -> OTPField
       4  sanitizeValue -> normalizeValue

Base UI @base-ui-components/react -> @base-ui/react, sanitizeValue -> normalizeValue, OTPFieldPreview -> OTPField

Would rewrite 3 names in 1 file.
Nothing was written. Run again with --write.
```

| Base UI | What changed | Rewritten |
| --- | --- | --- |
| 1.0 | the package: `@base-ui-components/react` -> `@base-ui/react` | every import of it, and of its subpaths |
| 1.3 | `DrawerPreview` -> `Drawer` | the import, and its uses when it was imported by that name |
| 1.5 | OTP Field's `sanitizeValue` -> `normalizeValue` | on the parts of that namespace, whatever it is imported as |
| 1.6 | `OTPFieldPreview` -> `OTPField` | the import, and its uses when it was imported by that name |

A rename is applied only where an import says the name is Base UI's: a
`DrawerPreview` of your own, from your own file, is left alone. The table is
checked against the changelog of the Base UI dowel is built on - every
breaking change since 1.0 has an entry, a rule when a machine can make the
change and a note when a person has to read it - so the release that brings a
new Base UI brings its renames here.

### What dowel renamed

The same run moves a name dowel itself has renamed. The old one keeps working until
the next major, so there is no hurry, and `check` says when it goes:

```console
$ npx dowel check
src/card.tsx
  12:18 moved  `--old-ink` was renamed `--dim` in 1.3.0; the old name goes in 2.0.0.

$ npx dowel codemod --write
  src/card.tsx 1 renamed
      12  text-old-ink -> text-dim
```

A renamed component is the one thing it leaves to you. The file you copied has not
gone anywhere, so `check` names the import, `diff` compares the copy with what it
became, and its old address installs the new item when you add it again. Nothing is
renamed yet: [what stays put](/dowel/concepts/stability/#how-a-name-leaves) is how
a name will leave.

## `doctor`

Where `check` reads a project's code, `doctor` reads its *setup* — the class of
problem that still compiles:

```console
$ npx dowel doctor

problem theme    No stylesheet imports the dowel theme, so every token is undefined.
                 Add `@import 'dowel-ui/theme.css';` after `@import 'tailwindcss';`.
note    accent   No accent is set, so the theme uses its own.
```

`problem` is wrong now; `note` may be deliberate, and only problems affect the
exit code. It checks that the package is installed, that the theme is imported
exactly once, that one accent is set rather than none or two, that
`components.json` has the `ui` alias every component targets, and that nothing
copied in expects a newer package than the one installed.

The missing theme is worth singling out: every token resolves to nothing, CSS
drops those properties rather than erroring, and the screen renders in browser
defaults with the layout intact. It looks like the components are broken.

## What you changed since

```console
$ npx dowel diff            # every copied component
$ npx dowel diff dialog     # one of them
```

The registry's promise is that a copied component becomes your file. The cost is
that nothing records what you then changed — a year later, a component differs
from the one that shipped and there is no way to tell your deliberate edit from
a fix you never received.

`diff` compares what is in your project against the copy in the catalogue that
came with your installed package. It does not merge and will not offer to: the
file is yours, and a tool that reconciled it would be taking back what the
registry gave.

A copy that differs because the registry moved on, and not because anyone here
touched it, is listed under *Behind* with the release it is from, and its
difference is not printed: there is nothing of yours in it.
[`dowel update`](/dowel/guides/upgrading/#the-components-you-copied) takes those
again. What is printed in full is what you changed.

**What counts as a copy.** A file named like a catalogue item that imports
`dowel-ui` - or that sits in the same directory as one that does. The second
half is for the helpers: `calendar-math`, `table-sort`, `diff-lines` and the
rest are plain functions and import nothing from the package, so a copy of one
could drift without `diff` ever looking at it.

**What sits among the copies without being one.** A file named the way the
registry names things - lower case, hyphenated - in a directory of copies, with
no twin in the catalogue, is listed under *Not from the registry*. It is
allowed; it is also the usual reason a copy differs. kilna kept its popup layer
that way before the registry had one, and patched seven copies to import it:
seven differences, and this is the line that says why.

```console
$ npx dowel diff --json | jq '.local'
[
  "src/components/ui/use-hotkeys.tsx"
]
```

## Machine-readable output

Every command takes `--json`, and `--cwd <dir>` to look somewhere other than
here. `NO_COLOR` is honoured.

 FENCE10
