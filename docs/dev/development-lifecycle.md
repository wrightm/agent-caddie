---
title: Development lifecycle
status: living
last-verified: 2026-12-22
owner: wrightm
depends-on-adrs: none
---

# Development lifecycle

How a piece of work goes from an issue to `main`, which documents it needs
on the way, and who approves each step. The mechanics of a pull request
are in [CONTRIBUTING.md](/CONTRIBUTING.md); the steps an agent takes
without being asked are in [AGENTS.md](/AGENTS.md).

## The stages

| # | Stage | Output | Who approves |
|---|---|---|---|
| 1 | Issue | An issue, or a tracking issue with a task list | Maintainer accepts it |
| 2 | Decide | ADRs the work depends on, `accepted` | Maintainer merges the ADR |
| 3 | Specify | A spec in `docs/specs/`, `approved` | Maintainer merges the spec |
| 4 | Contracts first | Interfaces, contract tests, fixtures and eval scenarios, with no implementation | Maintainer merges |
| 5 | Plan | A plan in `docs/plans/`, `approved` | Maintainer merges the plan |
| 6 | Build | Small test-first pull requests | Maintainer merges each |
| 7 | Sync | Living documents updated, in the same pull request as the change | Checked in review |

A stage is skipped when the table in the next section says its document is
not needed. Stage 4 is planned: it applies once the repository holds code.

Approval is always a merge by the maintainer. A document's status changes
in the pull request that the maintainer merges: an agent may open a pull
request that sets a spec to `approved`, and the merge is the approval. An
agent never treats its own document as approved before that merge.

## Which document is needed

| The work | ADR | Spec | Plan |
|---|---|---|---|
| Fixes a typo, a broken link or a stated fact | no | no | no |
| Changes one behaviour inside the existing design, in one pull request | no | no | no |
| Takes more than one pull request, or more than one session | no | no | yes |
| Adds a component, a port, a command or a document kind, or is a work package | no | yes | yes |
| Makes or changes an architecture decision (below) | yes, first | as above | as above |

Work needs an ADR when any of these is true:

- it changes a port, a plugin contract or a persisted format;
- it adds a runtime dependency or a network call;
- it changes what data is read, stored or shared;
- it would be costly to reverse once code depends on it;
- it contradicts an accepted ADR, in which case the new ADR supersedes the
  old one.

When rows conflict, the heavier row wins. An agent that cannot place its
work in the table says so in the issue and asks. It does not pick.

## The three documents

| | ADR | Spec | Plan |
|---|---|---|---|
| Answers | Why this decision, and what was rejected | What the work must do, and why | How it gets built, step by step |
| Lives in | `docs/adr/NNNN-<topic>.md` | `docs/specs/YYYY-MM-DD-<topic>.md` | `docs/plans/YYYY-MM-DD-<topic>.md` |
| Starts from | [adr.md](/docs/templates/adr.md) | [spec.md](/docs/templates/spec.md) | [plan.md](/docs/templates/plan.md) |
| Statuses | proposed, accepted, superseded, withdrawn | draft, approved, implemented, superseded | draft, approved, done, abandoned |
| After approval | Never edited except status and `superseded-by` | Never edited except status | Progress boxes are ticked; steps are not rewritten |

All three are point-in-time records, and each file sits directly in its
folder. A plan's `spec` field names its spec, or `none`. Every ADR, written or still to be
written, has a row in the [index](/docs/adr/README.md). ADR numbers are
never reused: an ADR dropped before acceptance becomes `withdrawn` and
keeps its number and its row. Research that supports an ADR lives in
`docs/adr/research/` and needs no front matter.

## Rules for agents

Each rule exists because of a way an agent differs from a human
contributor.

- **Everything is in the repository.** An agent starts each session with no
  memory, so a decision that exists only in a chat does not exist. Write it
  into the issue, the spec, the plan or an ADR.
- **Do not fill gaps.** If the spec does not say, ask in the issue or the
  pull request. A spec states its non-goals and a checkable "done when" so
  that there is less to guess.
- **Plans are exact.** Each step names the files it touches, the command
  that checks it and the result that means it worked. Progress is ticked in
  the plan file, so that a new session can resume from the file alone.
- **Show evidence.** A pull request description gives each check that was
  run as the command and its output, and says which were not run and why.
  A result that neither passed nor failed is reported as inconclusive,
  never as a pass.
- **Repository paths win.** Where an agent tool or skill has its own
  default location for specs or plans, `docs/specs/` and `docs/plans/` are
  used instead.
- **Keep documents short.** Writing is cheap for an agent; the maintainer's
  reading time is the limit.

## How the process is checked

Each rule that agents are given is paired here with what enforces it: a
check, or the word "judgement" when nothing can. A rule with a check needs
no further evaluation, because the check's own tests show that it fails on
a real violation.

| Rule | Where it is stated | Enforced by |
|---|---|---|
| A pull request names its issue | [Linking work](/CONTRIBUTING.md#linking-work) | `linked issue` check |
| Changes reach `main` through a pull request | [How changes are made](/CONTRIBUTING.md#how-changes-are-made) | The ruleset on `main` |
| Each document kind has its front matter, filename and status | [Documentation conventions](/CONTRIBUTING.md#documentation-conventions) | `front matter` check |
| Links between files resolve | [Checks](/CONTRIBUTING.md#checks) | `links` check |
| Markdown style | [Checks](/CONTRIBUTING.md#checks) | `markdownlint` check |
| Mermaid diagrams render | [Checks](/CONTRIBUTING.md#checks) | `mermaid` check (not required to merge) |
| Script behaviour is tested | [Checks](/CONTRIBUTING.md#checks) | `script tests` check (not required to merge); that a new script has tests is judgement |
| A plan names a spec that exists | [The three documents](#the-three-documents) | `front matter` check |
| Work is on a branch named `<type>/<short-topic>` | [Before starting work](/AGENTS.md#before-starting-work) | judgement |
| The checks are run before pushing | [Opening a pull request](/AGENTS.md#opening-a-pull-request) | judgement; the same checks run on the pull request |
| `Closes` is used only when the pull request finishes the issue | [Opening a pull request](/AGENTS.md#opening-a-pull-request) | judgement |
| A merged deliverable is ticked in its tracking issue | [After a merge](/AGENTS.md#after-a-merge) | judgement |
| Conventional Commits title | [Opening a pull request](/AGENTS.md#opening-a-pull-request) | judgement |
| The issue and the pull request are on the board | [Before starting work](/AGENTS.md#before-starting-work) and [Opening a pull request](/AGENTS.md#opening-a-pull-request) | judgement |
| An agent does not merge | [Opening a pull request](/AGENTS.md#opening-a-pull-request) | judgement |
| Which document the work needs | [Which document is needed](#which-document-is-needed) | judgement |
| The six rules for agents | [Rules for agents](#rules-for-agents) | judgement |

The ruleset on `main` requires four checks before a merge: `markdownlint`,
`links`, `front matter` and `linked issue`. The other two run on every pull
request and do not block it.

When the maintainer corrects an agent in review, the correction is one of
three kinds: the rule existed and was ignored, the rule was missing, or the
rule was wrong. A correction made for the second time is fixed with a
check where one is possible, and with a clearer rule only where it is not.
The aim is that no correction happens twice. The count is read from review
comments; no separate log is kept.
