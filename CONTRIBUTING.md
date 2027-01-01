# Contributing to dowel

What it takes to work on the set itself: the tools, the gate, and what a
component is made of. Using dowel in a product is the
[documentation](https://lacodda.github.io/dowel/)'s subject, not this file's.

## Setting up

- **Node 22**, at least 22.23.4 - the documentation site's Astro asks for it, and raises the floor by patch releases.
- **pnpm 10**, through corepack: `corepack enable`. The version is pinned in
  `package.json`; pnpm 11 does not install on Windows.

```console
$ pnpm install
$ pnpm --dir docs install    # the site is outside the workspace
```

## The gate

```console
$ pnpm lint && pnpm typecheck && pnpm test && pnpm build
$ pnpm --dir docs build
```

Red stops a commit. Two more checks need a browser and run in CI on every push:

```console
$ pnpm stand:build
$ pnpm visual                                         # pictures, measures, the keyboard
$ pnpm exec playwright test tests/visual/a11y.spec.ts # the accessibility report
```

And one runs weekly, because it is long: mutation testing, which changes the
code one small way at a time and checks that some test notices. Each file has
a floor under its score in `tests/mutation-floor.json`.

```console
$ pnpm mutate --mutate registry/ui/<name>.tsx   # one file, a few minutes
$ node tools/mutation-floor.mjs                 # every file at its floor?
```

The floors are the weekly run's measure, not a laptop's: under a dozen
runners a keyboard test can fail by load, and every mutant it covers then
counts as caught. Read and raise them from the CI run that holds them:

```console
$ gh run download <run> -D reports/ci
$ node tools/mutation-floor.mjs --from reports/ci --raise
```

The pictures are compared on Linux only - the theme uses the system's own
typeface, so a picture from Windows never equals one from Linux. New or changed
baselines, and the accessibility report of a new item, are recorded in CI: run
the `ci` workflow with `update_snapshots` and commit what it hands back.

What every gate is there to catch is on
[What a component has to pass](https://lacodda.github.io/dowel/guides/gates/).

## Adding a component

A primitive is four things, in one commit: the component, written on the
tokens; a test; a page in the documentation; and a section on the stand. The
registry entry is the fifth, and nobody writes it - it is generated from the
source.

1. **`pnpm new-component <name>`** writes `registry/ui/<name>.tsx`, its test and
   its page, already passing the gates.
2. **Say what it is for** in the block comment at the top. The registry reads
   that paragraph as the component's description.
3. **Hold the rules the gates hold.** Every colour through a token, and no
   `dark:`. No words of its own: anything a reader sees or hears arrives
   through a prop, and a prop that names something for a screen reader has no
   default. Sizes from the scale, durations from the three motion steps, a
   pointer target of at least 24px, a heading at the `level` the page gives
   it. Every class has to compile to something.
4. **Make the test say what would be wrong** if the component broke - then cut
   the line it is about and watch it go red. A green test that stays green
   with the code removed is not a test. `pnpm mutate --mutate
   registry/ui/<name>.tsx` does the cutting for every line; read what
   survived, kill it with a test or say in the code why it may live, and
   write the component's floor with `node tools/mutation-floor.mjs --raise`.
   If it opens over the page, give it a block in
   `tests/visual/keyboard.spec.ts`.
5. **Give it a section on the stand** - a file in `stand/src/sections/`, its id
   in `stand/src/section-ids.ts`, the list the stand, the pictures and the
   accessibility report all walk, and an entry in `stand/src/catalogue.tsx`.
   The type checker says when one of the two is missing.
6. **Mind the budget.** A component has a size ceiling and a declared list of
   what it imports (its entry in `tests/budgets.ts`). A new dependency is a cost every
   product pays; raise either one with a reason, or split the component.
7. **`pnpm build`** regenerates the registry, the history and the
   machine-readable docs. Commit them with the component.
8. **`node tools/vocabulary.mjs --write`** records the new name. A name a product
   can write down is a promise, and the gate asks for it to be made on purpose.

A component is not done when the gate is green. It is done when a product of
the line has installed it from the published registry and put it on a screen.

## Changing one

A change that breaks a product is a `!` commit with a `BREAKING CHANGE:`
paragraph that says the way through - the old call and the new one. That
paragraph is what the [upgrading guide](https://lacodda.github.io/dowel/guides/upgrading/)
shows, so write it for the person upgrading.

## Renaming a name

A token, a utility of the theme or an item is renamed through one table, and the
gate fails any other way of doing it:

1. **Make the new name real.** Rename the token in `theme.css`, or the item's file.
2. **Add a row** to `packages/dowel/src/deprecated.ts`: what it was, what it is,
   the release making the change, and the next major.
3. **`pnpm build`** writes the alias into the theme and the old address into the
   registry. `node tools/vocabulary.mjs --write` records the new name, and the old
   one stays on the record.
4. **At the next major**, take the row away and the old name off
   `tests/vocabulary.json`. The gate fails that release until you do.

What a product sees is on
[What stays put](https://lacodda.github.io/dowel/concepts/stability/). A step of a
scale or a fixed colour cannot be renamed this way: `tokens.json` and the Rust
modules name those in their own shape, so the generator refuses the row, and that
rename waits for a major.

Nothing private goes in: the stand, the demo, fixtures and examples are drawn
from the invented world in `fixtures/world.ts`, and `tests/redakt.test.ts`
reads every tracked file for addresses, home paths and machine names.

## Commits

[Conventional Commits](https://www.conventionalcommits.org/), in English. The
changelog is written from them by git-cliff, and each component's page lists
the commits that touched its file - so the subject line is read by people
choosing whether to upgrade.

## Releasing

[furca](https://github.com/lacodda/furca)'s release engine runs a release from
[`release.toml`](release.toml): `furca release plan` says what the next one is
and what stands in its way, and `furca release run` makes the release commit
and pushes it. `ci.yml` checks that commit, tags it when everything is green and
puts the release out; `publish.yml` then takes the package to npm, and the
documentation follows it. The notes end with a
[checklist](.github/release-notes.md), ticked on the release page once the
package has been installed the way a consumer does it.

## Decisions and dependencies

A decision that shaped the code has a record in
[`docs/adr/`](docs/adr/README.md). Dependencies are updated by hand, at most
once a week, in a commit of their own: Dependabot is off on purpose
([ADR 0014](docs/adr/0014-dependabot-is-off.md)), and the audit workflows fail
on a published advisory or a license outside the accepted list.
