---
title: Development lifecycle, templates and decision record index
status: approved
date: 2026-12-22
authors: [wrightm]
issue: "#5, #6"
spec: docs/specs/2026-12-22-lifecycle-and-adr-index-design.md
---

# Development lifecycle, templates and decision record index: plan

> Point-in-time record. After approval, progress boxes are ticked and steps
> are not rewritten. Status lifecycle: draft → approved → done, or abandoned.
>
> For agents: run one task at a time, in order. Read the
> [spec](/docs/specs/2026-12-22-lifecycle-and-adr-index-design.md) first;
> this plan refers to its sections as "spec 6.x" and does not repeat them.
> With the superpowers plugin, use `subagent-driven-development` or
> `executing-plans`.

## Goal

Write down the workflow, add templates for the three document kinds, list
every ADR in one index, and make the checks enforce all of it.

Issues: #5 (pull request 1) and #6 (pull request 2).

## Constraints

These apply to every task.

- Scripts under `scripts/` use Node built-ins only, and each has a
  `<name>.test.mjs` beside it. Write the failing test before the code.
- The required check names do not change. New checks are extra steps in the
  `front matter` job of `.github/workflows/docs.yml`.
- A link to a file in another folder starts at the repository root
  (`/docs/adr/README.md`). A link in the same folder uses the bare name.
- `docs/dev/development-lifecycle.md` stays under 200 lines.
- No rule is stated in two files. `CONTRIBUTING.md` and `AGENTS.md` link to
  the lifecycle page.
- Prose is wrapped by hand at about 80 columns. No em dashes.
- `docs/adr/0018-llm-coaching.md` and
  `docs/specs/2026-11-11-agent-caddie-design.md` are not edited.
- Commit messages end with
  `Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>`.
- Do not merge. The maintainer merges each pull request.

## Pull requests

| # | Title | Branch | Depends on | Files it may touch |
|---|---|---|---|---|
| 1 | `docs(dev): add the development lifecycle, templates and front-matter kinds` (`Closes #5`) | `docs/lifecycle-and-adr-index` | nothing | `scripts/check-front-matter.*`, `docs/templates/`, `docs/dev/`, `docs/README.md`, `docs/specs/2026-12-22-*`, `docs/plans/2026-12-22-*`, `CONTRIBUTING.md`, `AGENTS.md` |
| 2 | `docs(adr): add the decision record index and its check` (`Closes #6`) | `docs/adr-index`, cut from `main` after 1 merges | 1 merged | `scripts/check-adr-index.*`, `docs/adr/README.md`, `.github/workflows/docs.yml`, `.lycheeignore`, `CONTRIBUTING.md`, `docs/architecture/overview.md`, `docs/dev/development-lifecycle.md`, the spec and plan status lines |

Until task 1 is done, `node scripts/check-front-matter.mjs` fails on this
file, because `docs/plans/` is not yet a known kind. That is expected.

## Review focus

Inputs the spec implies and that are easy to miss. Each has a test in the
task named.

1. An ADR title wrapped in quotes, as ADR-0018 has, passes (task 1).
2. Files under `docs/adr/research/` and any `README.md` stay exempt
   (task 1).
3. An index row whose number is a link and whose status is in backticks is
   read correctly (task 6).
4. Two ADR files that share a number are reported, not only two rows
   (task 6).
5. An ADR file with no `status` produces a clear message from the index
   check, not a crash (task 6).

## Steps: pull request 1

### Task 1: Front-matter kinds for ADRs, plans and templates

Files: modify `scripts/check-front-matter.mjs` and
`scripts/check-front-matter.test.mjs`.

Decisions:

- `checkDocument(path, text)` keeps its signature. It picks the kind from
  the path, in this order: a file named `README.md` is exempt; anything
  under `adr/research/` is exempt; `adr/` is `adr`; `specs/` is `spec`;
  `plans/` is `plan`; `templates/` is `template`; everything else is
  `living`.
- New schemas:

  | Kind | Required | Statuses | Dates |
  |---|---|---|---|
  | adr | title, status, date, deciders, supersedes, superseded-by | proposed, accepted, superseded, withdrawn | date |
  | plan | title, status, date, authors, issue, spec | draft, approved, done, abandoned | date |

- Error messages, exactly:
  - `ADR filename must be NNNN-<topic>.md`
  - `title must start with "ADR-0018:" to match the filename` (with the
    file's own number). Strip one pair of surrounding double quotes from
    the title before comparing.
  - `plan filename must be YYYY-MM-DD-<topic>.md`
  - `"date" (2026-12-22) must match the date in the filename` (the existing
    spec message, reused for plans)
  - `"spec" must be "none" or a path under docs/specs/`
  - `template must be named spec.md, plan.md or adr.md`
  - `template is missing field "status"` (one per absent key)
- The title rule runs only when the ADR has a title and a valid filename,
  so that one mistake gives one message.
- A template is checked only for the presence of each required key of the
  kind its filename names. A key with an empty value counts as present.
  Statuses, dates and filename rules are not applied.
- Update the header comment: remove the sentence that says `docs/adr/` is
  skipped, and list the five kinds.

- [x] **Step 1: Write the failing tests.** Add `ADR` and `PLAN` fixtures
  beside `LIVING` and `SPEC`:

  ```js
  const ADR = {
    title: '"ADR-0018: LLM coaching"',
    status: "accepted",
    date: "2026-11-21",
    deciders: "maintainers",
    supersedes: "none",
    "superseded-by": "none",
  };
  const PLAN = {
    title: "Lifecycle",
    status: "draft",
    date: "2026-12-22",
    authors: "[someone]",
    issue: '"#5, #6"',
    spec: "docs/specs/2026-12-22-x-design.md",
  };
  ```

  Replace the test `exempts README files and skips docs/adr/` with
  `exempts README files and ADR research`, which asserts `[]` for
  `README.md`, `specs/README.md`, `adr/README.md`, `templates/README.md`
  and `adr/research/0018-notes.md` (no front matter in any).

  Add these tests to `describe("checkDocument")`. Each asserts with
  `assert.deepEqual` against the exact messages above.

  | Test name | Input | Expected |
  |---|---|---|
  | accepts a valid ADR, in every allowed status | `adr/0018-llm-coaching.md`, `doc(ADR, { status })` for the four statuses | `[]` |
  | accepts an ADR title with or without quotes | title `ADR-0018: LLM coaching` unquoted | `[]` |
  | reports an ADR whose filename has no number | `adr/llm-coaching.md` | filename message |
  | reports an ADR whose title number differs from its filename | `adr/0019-x.md` with the 0018 title | title message naming `ADR-0019:` |
  | reports an ADR with a spec status | status `approved` | status message listing the four ADR statuses |
  | reports an ADR with a bad date or a missing field | date `2026-13-01`; `deciders: null` | date message; `missing or empty field "deciders"` |
  | accepts a valid plan, in every allowed status | `plans/2026-12-22-x.md`, four statuses | `[]` |
  | accepts a plan whose spec is none | `spec: "none"` | `[]` |
  | reports a plan whose spec is not under docs/specs/ | `spec: "notes.md"` | spec message |
  | reports a plan whose filename is not dated, or whose date differs | `plans/x.md`; date `2026-12-23` | filename message; date message |
  | reports a plan with a missing field | `issue: null` | `missing or empty field "issue"` |
  | accepts a template with placeholder values | `templates/adr.md` with every ADR key present, `status: <status>`, `date: YYYY-MM-DD`, `supersedes:` empty | `[]` |
  | reports a template with a missing field | `templates/plan.md` without `issue` | `template is missing field "issue"` |
  | reports a template with an unknown name | `templates/notes.md` | name message |

  In `describe("the script")`, change the valid fixture's `adr/0001-x.md`
  to a valid ADR (`doc(ADR, { title: "ADR-0001: X" })`), and add
  `adr/research/0001-notes.md` with no front matter. The count stays at
  `5 file(s)` plus one for the research file: expect `6 file(s)`.

- [x] **Step 2: Run the tests and see them fail.**
  Run: `node --test scripts/check-front-matter.test.mjs`
  Expected: the new tests fail; for example the plan tests fail with
  `missing or empty field "last-verified"`, which shows plans are still
  treated as living documents.

- [x] **Step 3: Implement the kinds in `checkDocument`.**

- [x] **Step 4: Run the tests and the check.**
  Run: `node --test scripts/check-front-matter.test.mjs`
  Expected: every test passes, 0 failures.
  Run: `node scripts/check-front-matter.mjs`
  Expected: `front matter: 9 file(s) checked, all valid`. The count is
  every Markdown file under `docs/`, exempt ones included, so it equals
  `find docs -name "*.md" | wc -l`.

- [x] **Step 5: Commit.**
  `feat(scripts): check the front matter of ADRs, plans and templates`

### Task 2: Templates

Files: create `docs/templates/spec.md`, `docs/templates/plan.md`,
`docs/templates/adr.md`.

Decisions:

- Each file starts with the front matter of its kind. Placeholder values
  are written in angle brackets or as the pattern (`YYYY-MM-DD`,
  `NNNN`); `supersedes` and `superseded-by` are `none`.
- Section headings, in order (spec 6.5):
  - `adr.md`: Context, Decision, Alternatives considered, Consequences, To
    verify or set before or during implementation, References. The H1 is
    `# ADR-NNNN: Decision in a few words`.
  - `spec.md`: Problem, Goals, Non-goals, Design, Interfaces and data,
    Quality, Done when, Open questions.
  - `plan.md`: Goal (ending with the links to the issue and the spec),
    Constraints, Pull requests, Steps, Verification, Notes for a resuming
    session. Constraints is an addition to spec 6.5: rules that apply to
    every step are stated once there.
- No angle brackets outside the front matter and code spans, because
  markdownlint reads `<topic>` in prose as inline HTML. Front-matter
  values that hold a colon or start with `#` are quoted, for example
  `title: "ADR-NNNN: <decision>"` and `issue: "#N"`, so that GitHub can
  show the front matter.
- Under each heading, one line in an HTML comment says what belongs there.
  `plan.md`'s first comment says that work that fits one pull request
  needs no plan. Its Steps section shows one example step with the three
  parts: files, the command that checks it, and the expected result.
- No links, so that the link check passes on the templates as they stand.
- Copy the status blockquote from an existing spec into `spec.md`, and the
  matching line for plans and ADRs, with the statuses from spec 6.3.

- [x] **Step 1: Write the three files.**
- [x] **Step 2: Check them.**
  Run: `node scripts/check-front-matter.mjs`
  Expected: `all valid`, with three more files than task 1.
  Run: `npx markdownlint-cli2 "docs/templates/*.md"`
  Expected: `Summary: 0 issues`.
- [x] **Step 3: Commit.** `docs(templates): add spec, plan and ADR templates`

### Task 3: The lifecycle page and the docs map

Files: create `docs/dev/development-lifecycle.md` and `docs/README.md`.

Decisions for the lifecycle page:

- Front matter: `title: Development lifecycle`, `status: living`,
  `last-verified: 2026-12-22` (or the day it is written), `owner: wrightm`,
  `depends-on-adrs: none`.
- Sections, in order, with content taken from the spec section named. The
  three tables are copied as they are; the prose around them is shortened.
  1. `## The stages` (spec 6.1), including the two paragraphs on skipping
     and on approval being a merge.
  2. `## Which document is needed` (spec 6.2), including the ADR triggers
     and the two tie-break sentences.
  3. `## The three documents` (spec 6.3), with links to the three
     templates and to `/docs/adr/README.md`.
  4. `## Rules for agents` (spec 6.4), the six rules.
  5. `## How the process is checked` (spec 6.10).
- The rule table in section 5 has the columns Rule, Where it is stated,
  Enforced by. Rows:

  | Rule | Enforced by |
  |---|---|
  | A pull request names its issue | `linked issue` check |
  | Changes reach `main` through a pull request | The ruleset on `main` |
  | Each document kind has its front matter, filename and status | `front matter` check |
  | Links between files resolve | `links` check |
  | Markdown style | `markdownlint` check |
  | Mermaid diagrams render | `mermaid` check, which runs and is not required to merge |
  | Script behaviour is tested | `script tests` check, which runs and is not required to merge; that a new script has tests is judgement |
  | Conventional Commits title | judgement |
  | The issue and the pull request are on the board | judgement |
  | An agent does not merge | judgement |
  | Which document the work needs | judgement |
  | The six rules for agents | judgement |

  "Where it is stated" links to the heading in `AGENTS.md`,
  `CONTRIBUTING.md` or this page. The table names each rule and does not
  restate it. The ruleset on `main` requires four checks: `markdownlint`,
  `links`, `front matter` and `linked issue`. The table says so in one
  sentence, so that "runs" and "required" are not confused.
- The page does not mention milestones or work-package numbers, because it
  is a living document.

Decisions for `docs/README.md`: no front matter. One table with a row per
folder: `adr/` (point-in-time; index planned, linked as
`/docs/adr/README.md`), `adr/research/`, `architecture/` (living), `dev/`
(living), `plans/`, `specs/`, `templates/`. Planned folders that do not
exist are named in a sentence below the table, without links. It links to
the lifecycle page.

- [x] **Step 1: Write both files.**
- [x] **Step 2: Check them.**
  Run: `wc -l docs/dev/development-lifecycle.md`
  Expected: fewer than 200.
  Run: `node scripts/check-front-matter.mjs && npx markdownlint-cli2 "docs/**/*.md"`
  Expected: `all valid` and `Summary: 0 issues`.
  Run: `lychee --offline --include-fragments --root-dir "$PWD" "docs/**/*.md"`
  Expected: `0 Errors`. The link to `/docs/adr/README.md` is ignored by
  `.lycheeignore` until pull request 2.
- [x] **Step 3: Commit.**
  `docs(dev): add the development lifecycle page and the docs map`

### Task 4: CONTRIBUTING.md and AGENTS.md

Files: modify `CONTRIBUTING.md` and `AGENTS.md`.

Decisions:

- `CONTRIBUTING.md` gains three sections after "How changes are made",
  each at most five lines and ending in a link to the matching heading of
  `/docs/dev/development-lifecycle.md`: `## How work flows`,
  `## Which document is needed`, `## Working with agents`. The third also
  links to `AGENTS.md`. Move the paragraph that begins "Coding agents do
  all of this themselves" from "Linking work" into "Working with agents".
- In "Documentation conventions", the point-in-time bullet names plans
  (`docs/plans/`) and ADRs (`docs/adr/`) beside specs. The last paragraph's
  sentence "the ADR process is being set up and will be documented here"
  becomes a link to `/docs/adr/README.md` and to the lifecycle page's ADR
  triggers.
- `AGENTS.md`, "Before starting work": insert a new step 3, and renumber
  the rest: "Find out which documents the work needs from the table in
  Which document is needed. If the work fits no row, say so in the issue
  and ask." The words "Which document is needed" link to
  `/docs/dev/development-lifecycle.md#which-document-is-needed`. The link
  starts at the repository root because the file is in another folder.

- [x] **Step 1: Make the edits.**
- [x] **Step 2: Check them.**
  Run: `npx markdownlint-cli2 "**/*.md"`
  Expected: `Summary: 0 issues`.
  Run: `lychee --offline --include-fragments --root-dir "$PWD" "**/*.md"`
  Expected: `0 Errors`. This proves the heading anchors exist.
  Run: `grep -c "being set up" CONTRIBUTING.md`
  Expected: `0`.
- [x] **Step 3: Commit.**
  `docs: link CONTRIBUTING and AGENTS to the development lifecycle`

### Task 5: Open pull request 1

- [ ] **Step 1: Set the status of the spec and of this plan to
  `approved`**, and tick the boxes of tasks 1 to 4. The merge is the
  approval (spec 6.1).
- [ ] **Step 2: Run every check** listed under Verification and keep the
  output.
- [ ] **Step 3: Commit** (`docs: mark the lifecycle spec and plan
  approved`), push the branch, and open the pull request with the title
  from the table above. The description says what changed and why, has
  `Closes #5` on a line of its own, and gives each check as the command
  and its output.
- [ ] **Step 4: Put it on the board.**
  Run: `scripts/board.sh <pr-number> "In Progress"`
  Expected: `board: #<pr-number> is In Progress`.
- [ ] **Step 5: Stop.** Pull request 2 starts after the maintainer merges.
  After the merge, tick the deliverables in issue #5. GitHub closes the
  issue and does not tick them.

## Steps: pull request 2

Start from an up-to-date `main`: `git switch main && git pull && git switch
-c docs/adr-index`.

### Task 6: The index check

Files: create `scripts/check-adr-index.mjs` and
`scripts/check-adr-index.test.mjs`.

Interfaces:

- `parseIndex(text)` returns `[{ number: "0018", status: "accepted" }]`,
  one entry per table row, or `null` when the text has no table whose
  header has both an `ADR` and a `Status` column. It finds the two columns
  by header name. The number is the first run of four digits in the ADR
  cell, so `[0018](0018-llm-coaching.md)` and `0018` both give `"0018"`.
  The status has backticks and spaces removed. The delimiter row and rows
  whose ADR cell has no four-digit number are skipped.
- `checkIndex(rows, files)` returns a list of messages. `files` is
  `[{ number: "0018", name: "0018-llm-coaching.md", status: "accepted" }]`,
  where `status` is `""` when the file has none.
- The script reads `[adr-dir]/README.md` and every `NNNN-*.md` directly in
  `adr-dir` (default `docs/adr`; subfolders are not read). It imports
  `parseFrontMatter` from `./check-front-matter.mjs`.
- Messages, exactly:
  - `ADR-0018 has a file (0018-llm-coaching.md) and no row in the index`
  - `ADR-0018: the index says "proposed", the file says "accepted"`
  - `ADR-0018: the file 0018-llm-coaching.md has no status`
  - `ADR-0007: status "accepted" needs a file; a row without one must be proposed or withdrawn`
  - `ADR-0007 appears in 2 rows`
  - `ADR-0018 has 2 files: 0018-a.md, 0018-b.md`
  - `docs/adr/README.md has no table with ADR and Status columns`
  - `docs/adr/README.md not found`

  The last two name the directory the script was given, not always
  `docs/adr`. A file with no status gives only the third message, not the
  second as well.
- Output and exit codes follow `check-front-matter.mjs`: on success
  `adr index: 36 row(s), 1 file(s), consistent` and exit 0; on failure one
  line per message on stderr, then `adr index: N problem(s)` and exit 1.
  When `adr-dir` does not exist: `adr index: no docs/adr/ directory,
  nothing to check` and exit 0.

- [ ] **Step 1: Write the failing tests.** Follow the layout of
  `check-front-matter.test.mjs` (`describe` per function, then
  `describe("the script")` with a temporary directory and `spawnSync`).

  | Group | Test name | Expected |
  |---|---|---|
  | parseIndex | reads plain and linked numbers, and statuses with backticks | rows as described |
  | parseIndex | finds the columns by header, in any position | same rows when Status is the second column |
  | parseIndex | skips the delimiter row and rows with no number | they are absent |
  | parseIndex | returns null when no table has both columns | `null` |
  | checkIndex | accepts rows that match their files, and proposed or withdrawn rows with no file | `[]` |
  | checkIndex | reports a file with no row | first message |
  | checkIndex | reports a status that differs | second message |
  | checkIndex | reports a file with no status | third message |
  | checkIndex | reports an accepted or superseded row with no file | fourth message, once per status |
  | checkIndex | reports a number in two rows | fifth message |
  | checkIndex | reports two files with one number | sixth message |
  | the script | exits 0 on a consistent directory, ignoring research/ | stdout matches `/adr index: 2 row\(s\), 1 file\(s\), consistent/` |
  | the script | exits 1 and prints each problem | status 1; stderr has the message and `1 problem(s)` |
  | the script | exits 1 when README.md is missing or has no table | the last two messages |
  | the script | exits 0 when the directory does not exist | status 0 |

- [ ] **Step 2: Run them and see them fail.**
  Run: `node --test scripts/check-adr-index.test.mjs`
  Expected: failure with `Cannot find module` for `check-adr-index.mjs`.
- [ ] **Step 3: Write `scripts/check-adr-index.mjs`**, with a header
  comment in the style of `check-front-matter.mjs` (what it checks, why two
  copies of a status need a check, usage, tests).
- [ ] **Step 4: Run the tests.**
  Run: `node --test scripts/*.test.mjs`
  Expected: every test passes, 0 failures.
- [ ] **Step 5: Commit.**
  `feat(scripts): check the ADR index against the ADR files`

### Task 7: The index

Files: create `docs/adr/README.md`; modify `.lycheeignore` and
`docs/architecture/overview.md`.

Decisions:

- No front matter. H1 `# Decision records`. Opening paragraph of three or
  four sentences (spec 6.7): what an ADR is; ADRs are written just before
  the work that needs them, so most rows have no file yet; the four
  statuses; links to `/docs/templates/adr.md` and the lifecycle page. One
  sentence says the list gives intent and order, not dates.
- One table with the columns `ADR`, `Decision`, `Intent`, `Status`,
  `Needed by`, and 36 rows.
  - Rows 0001 to 0030: number, decision and work package from the table in
    spec 6.7. Rows 0031 to 0036: from the table in spec 10.
  - Only 0018 is linked (`[0018](0018-llm-coaching.md)`) and `accepted`.
    Every other status is `proposed`.
  - `Intent` is one line. For an ADR with a "Leaning" in section 5.1 of
    `docs/specs/2026-11-11-agent-caddie-design.md`, take it from there. For
    0001, 0015, 0016, 0022, 0023, 0026, 0027, 0028 and 0031 to 0036, write
    it from the issue title and the architecture documents and say no more
    than they do. For 0018, take it from the ADR's Decision section.
  - `Needed by` links to the tracking issue: WP1 to WP10 are issues #10 to
    #19 in order. 0033 links to #4. 0036 reads "Not needed for the first
    version" with no link. "Confirmed in" is written as in spec 6.7.
- Remove the line `docs/adr/README\.md$` from `.lycheeignore`.
- In `docs/architecture/overview.md`, the sentence "Decisions and their
  alternatives will be in [docs/adr/](/docs/adr/README.md) (the index lands
  in Phase 3)." becomes "Decisions and their alternatives are in
  [docs/adr/](/docs/adr/README.md)." Set that file's `last-verified` to
  the day of the edit.

- [ ] **Step 1: Write the index and make the two edits.**
- [ ] **Step 2: Check them.**
  Run: `node scripts/check-adr-index.mjs`
  Expected: `adr index: 36 row(s), 1 file(s), consistent`.
  Run: `lychee --offline --include-fragments --root-dir "$PWD" "**/*.md"`
  Expected: `0 Errors`, now with no ignore line for the index.
  Run: `npx markdownlint-cli2 "**/*.md" && node scripts/check-front-matter.mjs`
  Expected: `Summary: 0 issues` and `all valid`.
- [ ] **Step 3: Show the check can fail.** Change 0018's status in the
  index to `proposed`, run `node scripts/check-adr-index.mjs`, and expect
  exit 1 with `ADR-0018: the index says "proposed", the file says
  "accepted"`. Restore the row and rerun to see exit 0.
- [ ] **Step 4: Commit.** `docs(adr): add the decision record index`

### Task 8: Wire the check in

Files: modify `.github/workflows/docs.yml`, `CONTRIBUTING.md`,
`docs/dev/development-lifecycle.md`.

- [ ] **Step 1: Add the step.** In the `front-matter` job, after
  `- run: node scripts/check-front-matter.mjs`, add
  `- run: node scripts/check-adr-index.mjs`. Add the index to the comment
  at the top of the workflow. The job name stays `front matter`.
- [ ] **Step 2: List it in `CONTRIBUTING.md`.** In the "Checks" code
  block, change the comment above the front-matter command to
  `# Front matter of documents under docs/, and the ADR index` and put the
  new command on the line after it. The two commands are one check, so the
  sentence "Four checks run on every pull request" stays true.
- [ ] **Step 3: Add a row to the rule table** on the lifecycle page: "The
  index lists every ADR with its status", enforced by the `front matter`
  check. Set `last-verified` to the day of the edit.
- [ ] **Step 4: Check.**
  Run: `npx markdownlint-cli2 "**/*.md" && node scripts/check-front-matter.mjs && node scripts/check-adr-index.mjs`
  Expected: all three succeed.
- [ ] **Step 5: Commit.** `ci(docs): run the ADR index check`

### Task 9: Open pull request 2

- [ ] **Step 1: Set the spec's status to `implemented` and this plan's to
  `done`**, and tick every box above.
- [ ] **Step 2: Run every check** under Verification and keep the output.
- [ ] **Step 3: Commit, push and open the pull request** with the title
  from the table. The description has `Closes #6` on a line of its own and
  the check output.
- [ ] **Step 4: Put it on the board.**
  `scripts/board.sh <pr-number> "In Progress"`
- [ ] **Step 5: Add the six new ADRs to their tracking issues.** For each
  row of the table in spec 10, add a line for the ADR to the "Decisions
  needed first" list of its issue (0031 to #15, 0032 and 0035 to #11, 0034
  to #16), with `gh issue edit <n> --body-file`. Issue #4 has no such
  list: add ADR-0033 there as a new line at the end of "Deliverables", in
  the same tick-box form. Read each body first and change nothing else in
  it. 0036 has no issue yet; say so in the pull request description.
- [ ] **Step 6: Stop.** After the merge, tick the deliverables in issue
  #6.

## Verification

Run from the repository root before opening each pull request. Paste each
command and its output into the description. If a check cannot be run, say
which and why.

| Command | Passes when |
|---|---|
| `npx markdownlint-cli2 "**/*.md"` | `Summary: 0 issues` |
| `lychee --offline --include-fragments --root-dir "$PWD" "**/*.md"` | `0 Errors` |
| `node scripts/check-front-matter.mjs` | `all valid` |
| `node scripts/check-adr-index.mjs` (pull request 2) | `consistent` |
| `node scripts/check-mermaid.mjs` | exit 0 |
| `node --test scripts/*.test.mjs` | `fail 0` |

## Notes for a resuming session

- The ticked boxes above are the record of progress. Start at the first
  unticked step, after checking `git status` and `git log --oneline -5`.
- `reports/` and `research_notes/` are untracked and belong to the
  maintainer. Do not add or remove them.
- After both pull requests merge, ADR-0001 and ADR-0022 follow as two
  separate pull requests, `Part of #10` (spec 10). They are not part of
  this plan.
- Issue #28 tracks the replay evaluation. It is not part of this plan.
