# Architecture Decision Records

Technical decisions that shape dowel, in the order they were made. Format: Context / Decision / Consequences. A superseded ADR is never deleted - its status changes and it points to the successor.

| # | Title | Status |
| --- | --- | --- |
| [0001](0001-react-first-line-design-system.md) | A React-first design system for the line, not a cross-framework core | accepted |
| [0002](0002-registry-distribution.md) | Primitives ship through a shadcn-compatible registry; the theme through npm | accepted |
| [0003](0003-derived-accent-and-contrast.md) | The accent family is derived from one hue, and contrast is a test | accepted |
| [0004](0004-theme-ships-as-a-file.md) | The theme ships through the registry as a file, not as `cssVars` | accepted |
| [0005](0005-the-lint-rule-ships-with-the-package.md) | The lint rule ships with the package, not through the registry | accepted |
| [0006](0006-sets-and-a-pinned-registry.md) | Sets install in one command, and each minor is served frozen | accepted |
| [0007](0007-machine-readable-docs.md) | The documentation is generated for machines from the same source as for people | accepted |
| [0008](0008-one-list-of-commands.md) | Keys are written once, in one notation, into one list per window | accepted |
| [0009](0009-a-command-can-come-before-the-editor.md) | A command can take its key before the editor, and be offered though its key is local | accepted |
| [0010](0010-contrast-is-a-promise-per-pair.md) | Contrast is a promise per pair, in two modes, and paper is the light theme | accepted |
| [0011](0011-forced-colours-and-the-edge.md) | A boundary token for what identifies, and four utilities for forced colours | accepted |
| [0012](0012-one-surface-for-what-floats-over-content.md) | One surface for what floats over content, held over black and over white | accepted |
| [0013](0013-a-frozen-minor-is-read-from-its-tag.md) | A frozen minor is read from its tag | accepted |
| [0014](0014-dependabot-is-off.md) | Dependabot is off on purpose | accepted |
