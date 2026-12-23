# Documentation map

What lives where under `docs/`. Two kinds of document are kept apart: a
point-in-time record is history and is not rewritten, and a living document
is the current truth and changes with the thing it describes. How work
moves through them is in the
[development lifecycle](/docs/dev/development-lifecycle.md).

| Folder | Kind | What it holds |
|---|---|---|
| `adr/` | Point-in-time | Architecture decision records, one decision each. The [index](/docs/adr/README.md) lists every one with its status. |
| `adr/research/` | Point-in-time | Research that supports an ADR |
| `architecture/` | Living | How the system is built: start at the [overview](/docs/architecture/overview.md) |
| `dev/` | Living | How the project is worked on: the [development lifecycle](/docs/dev/development-lifecycle.md) |
| `plans/` | Point-in-time | Step-by-step plans for work that takes more than one pull request or session |
| `specs/` | Point-in-time | Design specs: what a piece of work must do, and why |
| `templates/` | Templates | Starting points for an [ADR](/docs/templates/adr.md), a [spec](/docs/templates/spec.md) and a [plan](/docs/templates/plan.md) |

Planned and not yet written: `testing/` for the test strategy and the
evaluation design, and practice guides in `dev/`.
