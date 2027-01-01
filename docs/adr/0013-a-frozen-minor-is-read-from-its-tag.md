# ADR 0013: A frozen minor is read from its tag

- Status: accepted
- Date: 2027-01-01
- Replaces, in [ADR 0006](0006-sets-and-a-pinned-registry.md), how a snapshot is made and kept. What a snapshot promises stands.

## Context

`/r/v<major>.<minor>/` serves the registry as a minor shipped it. ADR 0006 had the registry build write that directory and the repository keep it, so the docs workflow could publish `docs/public` as it stood.

**It did not hold what it promised.** The directory is named for the version in the manifest, and work goes on between the bump and the tag, and after it. v0.16 wrote four unreleased components into v0.15; v1.6 nearly shipped a component as it stood that morning. Each time the build got another rule about when it may write. Compared with their tags on the day of this record, the snapshots of v0.14, v0.18, v0.19, v0.25, v0.26, v0.27 and v0.32 differ from what was released.

**It was most of the repository.** 4378 of 6032 tracked files, a hundred and sixty more with every minor, in every clone, every search and every release's diff.

**It was not all there.** The guide told readers to install from `/r/v0.12/`, and the address answered 404: the promise began with v0.13.

## Decision

The snapshots are built with the site, from the release tags: `tools/build-snapshots.mjs` reads the registry out of the first tag of every minor, points its references into the snapshot, and writes the result under `docs/dist/r`. The repository keeps none.

The tag is the one thing about a release that never changes, so nothing has to guard the copy. The first tag of a minor and not the newest: a path that is promised not to move cannot follow a patch.

## Consequences

Every minor since v0.3 is served, v0.12 included, and each is what its release held. An address from one of the seven above answers with that release's text now, which for a few items is not what it answered before.

The docs workflow checks out the whole history. Without tags the builder fails, and the site is not deployed with its frozen minors missing.

A minor is served once it is tagged, and not from the day the manifest named it: the release's publish job deploys the docs after the tag.

A preview of the site on a maintainer's machine has no `/r/v1.6/` until the builder is run by hand. Nothing on the site links there.

Moving or deleting a release tag would now change what is served. Neither has happened, and the release standard of the line forbids both.
