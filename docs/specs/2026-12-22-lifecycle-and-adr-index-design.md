---
title: Development lifecycle, templates and decision record index
status: approved
date: 2026-12-22
authors: [wrightm]
supersedes: none
superseded-by: none
living-docs: [docs/dev/development-lifecycle.md, docs/adr/README.md, docs/README.md]
---

# Development lifecycle, templates and decision record index

> Point-in-time design record. Once approved it is not edited except for its
> status line; the living documents it links to carry the current truth.
> Status lifecycle: draft → approved → implemented → superseded.

This spec covers two Foundations issues: #5 (development lifecycle,
templates and roadmap) and #6 (decision record index).

## 1. Problem

The project is built mostly by coding agents and reviewed by one maintainer.
The way work is meant to flow is already implied in three places: the
"Sequence" list in every work-package issue (#10 to #19),
`CONTRIBUTING.md`, and the one ADR written so far (0018). It is written
down in none of them as a whole. An agent starting a session has to infer:

- whether its work needs a spec, a plan, an ADR or none of them;
- what each of those documents contains and where it lives;
- which steps need the maintainer's approval;
- which ADRs exist, which are still to be written, and which work package
  is waiting on each.

An agent that has to infer fills the gap with a plausible guess. The
maintainer then finds the wrong guess in review, which is the most expensive
place to find it.

## 2. Goals

1. One page states the workflow, so that a contributor or agent can answer
   "which document do I need?" from a table and not from judgement.
2. Templates exist for a spec, a plan and an ADR, so that a new document
   starts in the right shape.
3. Every ADR the design depends on (0001 to 0036) is listed once, with its
   intent, status and the work package that needs it.
4. The checks enforce the new document kinds, so that the maintainer does
   not review front matter or index status by eye.
5. Each fact keeps one home. `CONTRIBUTING.md` and `AGENTS.md` link to the
   lifecycle page and do not repeat it.

## 3. Non-goals

- Writing any ADR in full. Issue #6 says full ADRs are written per work
  package. ADR-0001 (record architecture decisions) and ADR-0022
  (documentation lifecycle) are written straight after this work and before
  WP1 starts (section 10). The lifecycle page describes the workflow as it
  is practised now; those two ADRs confirm or change it.
- Editing the design spec of 2026-11-11. It is a point-in-time record. Its
  decision table still says ADR-0018 is proposed; the index is the current
  truth.
- Issue forms and the pull request template (issue #8), `GOVERNANCE.md` and
  repository layout (issue #7), and the `docs/dev/` practice guides
  (issue #9).
- Adding ADR numbers beyond 0036 (0031 to 0036 are added by section 10).
- Adopting or requiring an agent plugin or skill set. The process is
  written in this repository and works for any agent. Ideas taken from
  such tools are rewritten here (section 10).
- Evaluating instruction text by replaying past tasks (issue #28).

## 4. Anti-goals

The work has failed, even if every deliverable exists, when:

- the lifecycle page is long enough that an agent's standing context cannot
  afford it, or the maintainer stops reading it. Target: under 200 lines.
- the process demands a spec or a plan for small changes. A typo fix must
  still need only an issue and a pull request.
- a rule appears in two files and can drift.
- the index reads as a schedule or a commitment. It lists intent, not dates.

## 5. Constraints

- Every existing check keeps passing: markdownlint, lychee (offline),
  front matter, Mermaid, script tests.
- Scripts under `scripts/` have zero dependencies and a `<name>.test.mjs`
  beside them. A change in behaviour comes with a test that fails without
  it.
- The set of required check names on pull requests does not change. New
  checks run as extra steps inside the existing `front matter` job.
- Links to a file in another folder start at the repository root.
- Living documents carry `status: living`, `last-verified`, `owner` and
  `depends-on-adrs`. `README.md` files are maps and are exempt from front
  matter.
- Pull requests are small and one topic each, and the maintainer merges.

## 6. Design

### 6.1 The workflow

The stages come from the "Sequence" list that every work-package issue
already carries. The lifecycle page states them once:

| # | Stage | Output | Who approves |
|---|---|---|---|
| 1 | Issue | An issue, or a tracking issue with a task list | Maintainer accepts it |
| 2 | Decide | ADRs the work depends on, `accepted` | Maintainer merges the ADR |
| 3 | Specify | A spec in `docs/specs/`, `approved` | Maintainer merges the spec |
| 4 | Contracts first | Interfaces, contract tests, fixtures and eval scenarios, with no implementation | Maintainer merges |
| 5 | Plan | A plan in `docs/plans/`, `approved` | Maintainer merges the plan |
| 6 | Build | Small test-first pull requests | Maintainer merges each |
| 7 | Sync | Living documents updated, in the same pull request as the change | Checked in review |

A stage is skipped when the lookup table in 6.2 says its document is not
needed. Stage 4 applies once the repository holds code; until then it is
described as planned.

Approval is always a merge by the maintainer. A document's status changes
in the pull request that the maintainer merges: an agent may open a pull
request that sets a spec to `approved`, and the merge is the approval. An
agent never treats its own document as approved before that merge.

### 6.2 Which document is needed

The lifecycle page carries this as its lookup table. The thresholds are a
proposal by the author of this spec and are the part most worth the
maintainer's review.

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

When rows conflict, the heavier row wins. When an agent cannot place its
work in the table, it says so in the issue and asks; it does not pick.

### 6.3 The three documents

| | ADR | Spec | Plan |
|---|---|---|---|
| Answers | Why this decision, and what was rejected | What the work must do, and why | How it gets built, step by step |
| Lives in | `docs/adr/NNNN-<topic>.md` | `docs/specs/YYYY-MM-DD-<topic>.md` | `docs/plans/YYYY-MM-DD-<topic>.md` |
| Statuses | proposed, accepted, superseded, withdrawn | draft, approved, implemented, superseded (unchanged) | draft, approved, done, abandoned |
| After approval | Never edited except status and `superseded-by` | Never edited except status | Progress boxes are ticked; steps are not rewritten |
| Kind | Point-in-time record | Point-in-time record | Point-in-time record |

ADR numbers are never reused. An ADR that is dropped before acceptance
becomes `withdrawn` and keeps its number and its row in the index.

Supporting research for an ADR lives in `docs/adr/research/` and stays
exempt from front matter, as it is today.

### 6.4 What agents are told

The lifecycle page has a short section for agents. Each rule exists because
of a way agents differ from a human contributor:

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
- **Repository paths win.** Where an agent tool or skill has its own default
  location for specs or plans, this repository's `docs/specs/` and
  `docs/plans/` are used instead.
- **Keep documents short.** Writing is cheap for an agent; the maintainer's
  reading time is the limit.

`AGENTS.md` gains one step under "Before starting work" that links to the
lookup table. It does not copy the table.

### 6.5 Templates

`docs/templates/` holds three files: `spec.md`, `plan.md` and `adr.md`.

- `adr.md` follows the shape of ADR-0018, which is MADR-based: Context,
  Decision, Alternatives considered, Consequences, To verify or set before
  or during implementation (optional), References.
- `spec.md` follows the section order of the design spec of 2026-11-11,
  reduced to what a work-package spec needs: Problem, Goals, Non-goals,
  Design, Interfaces and data, Quality (how it is tested and evaluated),
  Done when, Open questions.
- `plan.md` has: Goal, links to the issue and the spec, Pull requests (in
  landing order, each with what it depends on and the files it may touch),
  Steps grouped by pull request (each with files, check command and
  expected result, and a tick box), Verification (the evidence to paste
  into the pull request), Notes for a resuming session. Its opening comment
  repeats the skip rule from 6.2: work that fits one pull request needs no
  plan.

Each template carries the front matter of its kind with placeholder values,
and a one-line comment under each heading saying what belongs there. The
templates must pass markdownlint and the link check as they stand, so they
contain no placeholder links.

### 6.6 Front-matter check

`scripts/check-front-matter.mjs` gains three kinds, chosen by folder:

| Kind | Folder | Required fields | Extra rules |
|---|---|---|---|
| adr | `docs/adr/` (not `research/`, not `README.md`) | title, status, date, deciders, supersedes, superseded-by | Filename is `NNNN-<topic>.md`. Title starts with `ADR-NNNN:` and the number matches the filename. Status is one of the four in 6.3. `date` is an ISO date. |
| plan | `docs/plans/` | title, status, date, authors, issue, spec | Filename is `YYYY-MM-DD-<topic>.md` and starts with `date`. Status is one of the four in 6.3. `spec` is a path or `none`. |
| template | `docs/templates/` | The required fields of the kind named by the filename (`spec.md`, `plan.md`, `adr.md`) | Fields must be present; their values are placeholders and are not validated. Any other filename is an error. |

ADR-0018 already satisfies the adr kind and must pass unchanged. The
script's header comment, which says `docs/adr/` is skipped until the
template lands, is updated. Each new rule has tests, including one failing
case per rule.

### 6.7 The index (issue #6)

`docs/adr/README.md` is the index. It is a README, so it has no front
matter. It opens with three or four sentences: what an ADR is, that ADRs
are written just before the work that needs them, the four statuses, and a
link to the template and the lifecycle page. Then one table:

| Column | Content |
|---|---|
| ADR | The number, linked to the file once the file exists |
| Decision | The title, as given in the work-package issues |
| Intent | One line, taken from the "Leaning" column of the design spec's section 5.1 where it has one |
| Status | `proposed` for all except 0018, which is `accepted` |
| Needed by | The work package that decides it, then any that confirm it |

The rows, with titles and work packages taken from issues #10 to #19:

| ADR | Decision | Needed by |
|---|---|---|
| 0001 | Record architecture decisions | WP1 |
| 0002 | Hook-driven plugin and transcript reader as the data source | WP3 |
| 0003 | Local-only by default | WP2 |
| 0004 | Kernel/plugin split with five plugin kinds | WP2 |
| 0005 | TypeScript on Node 18+, committed single-file bundle, zero runtime dependencies | WP1 |
| 0006 | Cost as an estimate from cache fields with request dedup | WP3, confirmed in WP4 |
| 0007 | Quiet-by-default nudging | WP7 |
| 0008 | Rule layering: pack, overrides, custom | WP5 |
| 0009 | Rule impact tracking | WP5 |
| 0010 | Privacy: prompt text redacted by default | WP2 |
| 0011 | Local journal and shareable bundles | WP2, confirmed in WP9 |
| 0012 | Risk gate: never recommend cheaper on high-risk work | WP5 |
| 0013 | Knowledge pack as versioned data separate from code | WP4 |
| 0014 | Findings JSON as the agent-consumable contract | WP6 |
| 0015 | Commit and versioning policy | WP1 |
| 0016 | pnpm workspace monorepo with a single published package | WP1 |
| 0017 | Harness-agnostic kernel and adapter boundary | WP2 |
| 0018 | LLM coaching: off by default, provider-pluggable, budget-capped | WP9 (accepted) |
| 0019 | Hexagonal ports and adapters; canonical harness lifecycle | WP2, confirmed in WP3 |
| 0020 | Knowledge-pack layering and CLI pack management | WP4 |
| 0021 | Scenario-based evaluation harness | WP8 |
| 0022 | Documentation lifecycle | WP1 |
| 0023 | Release channels | WP1 |
| 0024 | Eval tooling | WP8 |
| 0025 | Capability-gated features and observed/derived events | WP3 |
| 0026 | Architecture enforcement | WP10 |
| 0027 | Lint and format tooling | WP1 |
| 0028 | Release tooling | WP1 |
| 0029 | User-authored rules | WP5 |
| 0030 | Journal retention and bundle windows | WP2 |

"Needed by" links to the tracking issue. The intent column for ADRs with no
"Leaning" in the design spec (0001, 0015, 0016, 0022, 0023, 0026, 0027,
0028) is written from the issue title and the architecture documents, and
says no more than they do.

The line for `docs/adr/README.md` is removed from `.lycheeignore`.

### 6.8 Index check

The index and each ADR file both carry a status, and two copies drift. A
new script, `scripts/check-adr-index.mjs`, with tests beside it, fails
when:

- an ADR file exists in `docs/adr/` and the index has no row for its
  number;
- a row's status differs from the status in that ADR's front matter;
- a row has no file and its status is not `proposed` or `withdrawn`;
- a number appears in two rows.

It runs as a second step in the `front matter` job of
`.github/workflows/docs.yml`, and is added to the list of local checks in
`CONTRIBUTING.md`.

### 6.9 Other documents

- `docs/dev/development-lifecycle.md` is a living document (`owner:
  wrightm`, `depends-on-adrs: none`). It holds 6.1 to 6.4 and 6.10.
- `docs/README.md` is a map: one line per folder under `docs/` saying what
  lives there and whether it is living or point-in-time, with a link to the
  lifecycle page and the index. It lists folders that exist, and names
  planned ones as planned without linking to them.
- `CONTRIBUTING.md` gains three short sections, each a few lines and a
  link: "How work flows" (the stages), "Which document is needed" (points
  to the lookup table), "Working with agents" (points to `AGENTS.md` and
  section 6.4's page). The sentence saying the ADR process is being set up
  is replaced by a link to the index. The existing "Documentation
  conventions" section gains plans and ADRs as point-in-time records.
- `ROADMAP.md`, `CLAUDE.md` and `AGENTS.md` already exist. Their
  deliverables in issue #5 are met; `ROADMAP.md`'s "Where to find what"
  table already points to `docs/adr/`.

### 6.10 How the process is checked

The lifecycle page ends with a short section on how the rules themselves
are kept honest. It has two parts.

**A rule table.** One table pairs each rule that agents are given, in
`AGENTS.md` and on the lifecycle page, with what enforces it: the name of a
check, or the word "judgement" when nothing can. The table names each rule
in a few words and links to its home; it does not restate it. A rule with a
check needs no further evaluation, because the check's own tests show that
it fails on a real violation.

**Corrections.** When the maintainer corrects an agent in review, the
correction is one of three kinds: the rule existed and was ignored, the
rule was missing, or the rule was wrong. A correction made for the second
time is fixed with a check where one is possible, and with a clearer rule
only where it is not. The aim is that no correction happens twice. The
count is read from review comments; no separate log is kept.

A third measure, replaying past tasks with and without a piece of
instruction text, is not part of this work. Issue #28 tracks it.

## 7. Delivery

Two pull requests, because `CONTRIBUTING.md` asks for one topic each:

1. **Lifecycle, templates and checks** (`Closes #5`), from the branch
   `docs/lifecycle-and-adr-index`: this spec, the plan, the lifecycle page,
   the templates, `docs/README.md`, the front-matter kinds and their tests,
   and the `CONTRIBUTING.md` and `AGENTS.md` changes.
2. **Decision record index** (`Closes #6`), from a second branch cut after
   the first merges: `docs/adr/README.md`, the index check and its tests,
   the workflow step, and the `.lycheeignore` line.

The plan for this work is the first document written to `docs/plans/`, from
the new template.

## 8. Done when

- Both pull requests are merged and all checks pass on `main`.
- `node scripts/check-front-matter.mjs` validates ADR-0018, the plan and
  the three templates, and its tests cover each new rule.
- `node scripts/check-adr-index.mjs` passes, and fails in its tests for
  each case in 6.8.
- No link to `docs/adr/README.md` is ignored by the link check.
- Issues #5 and #6 are closed with every deliverable ticked.

## 9. Left to the builder

- The wording of the lifecycle page, the map and the templates, within the
  limits above.
- The exact intent line for each index row.
- How the index check parses the table, provided it has no dependencies.
- Whether the second pull request is stacked on the first or waits for it.

Calls made by the author of this spec after a builder's read-through:

- ADR-0018's `title` is quoted in its front matter. The title rule in 6.6
  ignores surrounding quotes, so that 0018 passes unchanged.
- The first pull request sets this spec and its plan to `approved`; the
  second sets them to `implemented` and `done`.
- The plan's `issue` field must be present and is not validated further, so
  a plan can name two issues.
- Links to `docs/adr/README.md` added by the first pull request rely on the
  existing `.lycheeignore` line until the second removes it.
- The sentence in `docs/architecture/overview.md` saying the index is still
  to land is updated in the second pull request.

## 10. Questions answered by the maintainer

All three were answered on 2026-12-22.

1. **Six decisions with no ADR each get one.** The architecture documents
   state six decisions that cite no ADR and had no number in 0001 to 0030.
   The index lists them as 0031 to 0036, `proposed`. The work package for
   each is the spec author's placement:

   | ADR | Decision | Needed by |
   |---|---|---|
   | 0031 | How the session score is computed and what it is for | WP6 |
   | 0032 | Local store layout and schema versioning of persisted files | WP2 |
   | 0033 | Test strategy: contract tests per port, fixtures, privacy tests | Foundations (#4) |
   | 0034 | Hooks fail open and stay within a latency budget | WP7 |
   | 0035 | Configuration sources, precedence and validation | WP2 |
   | 0036 | Dynamic loading of third-party plugins | Not needed in M1 |

   The second pull request also adds each to the "Decisions needed first"
   list of its tracking issue, so that the issue and the index agree.

2. **ADR-0001 and ADR-0022 are written before WP1.** They follow this work
   as their own pull requests, one ADR each, written from the new template
   and filed as `Part of #10`. They are not part of the two pull requests
   in section 7, so that each decision is reviewed by itself. If either
   ADR changes the workflow, the lifecycle page changes in that ADR's pull
   request.

3. **Three ideas are taken from a comparison of two agent skill sets, and
   neither set is required.** The maintainer asked for a comparison of
   superpowers and pstack. The workflow in 6.1 stays as it is. Three ideas
   are rewritten into this design: the rule table and the handling of
   corrections (6.10), the evidence wording (6.4), and the pull request
   list in the plan template (6.5). The code principles in pstack are left
   for the principles document (issue #7) and ADR-0033.
