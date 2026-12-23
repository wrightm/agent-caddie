// Tests for check-front-matter.mjs. Run with: node --test scripts/*.test.mjs

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, describe, test } from "node:test";
import { fileURLToPath } from "node:url";

import { checkDocument, isIsoDate, parseFrontMatter } from "./check-front-matter.mjs";

const SCRIPT = fileURLToPath(new URL("./check-front-matter.mjs", import.meta.url));

const LIVING = {
  title: "Flows",
  status: "living",
  "last-verified": "2026-11-11",
  owner: "maintainers",
  "depends-on-adrs": "[0002, 0007]",
};
const SPEC = {
  title: "Design",
  status: "approved",
  date: "2026-11-11",
  authors: "[someone]",
  supersedes: "none",
  "superseded-by": "none",
  "living-docs": "[docs/architecture/overview.md]",
};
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

/** Builds a document from front-matter fields; a null value drops the field. */
function doc(base, changes = {}) {
  const fields = { ...base, ...changes };
  const lines = Object.entries(fields)
    .filter(([, value]) => value !== null)
    .map(([key, value]) => `${key}: ${value}`);
  return `---\n${lines.join("\n")}\n---\n\n# Heading\n\nBody.\n`;
}

describe("isIsoDate", () => {
  test("accepts real dates", () => {
    assert.equal(isIsoDate("2026-11-11"), true);
    assert.equal(isIsoDate("2024-02-29"), true); // leap year
  });

  test("rejects other formats and impossible dates", () => {
    for (const value of ["2026-1-1", "11/11/2026", "2026-11-11T00:00", "yesterday", "", "2026-13-01", "2026-02-30", "2025-02-29"]) {
      assert.equal(isIsoDate(value), false, value);
    }
  });
});

describe("parseFrontMatter", () => {
  test("returns null when there is no front matter", () => {
    assert.equal(parseFrontMatter("# Title\n\nBody.\n"), null);
    assert.equal(parseFrontMatter(""), null);
    assert.equal(parseFrontMatter("\n---\ntitle: x\n---\n"), null); // must be the first line
  });

  test("returns null when the block is never closed", () => {
    assert.equal(parseFrontMatter("---\ntitle: x\n\n# Title\n"), null);
  });

  test("reads flat key: value fields", () => {
    assert.deepEqual(parseFrontMatter("---\ntitle: Flows\nlast-verified: 2026-11-11\n---\nbody\n"), {
      title: "Flows",
      "last-verified": "2026-11-11",
    });
  });

  test("keeps colons and brackets inside a value", () => {
    const fields = parseFrontMatter("---\ntitle: Caddie: a coach\ndepends-on-adrs: [0002, 0007]\n---\n");
    assert.deepEqual(fields, { title: "Caddie: a coach", "depends-on-adrs": "[0002, 0007]" });
  });

  test("handles CRLF line endings and trailing spaces", () => {
    assert.deepEqual(parseFrontMatter("---  \r\ntitle: Flows  \r\n--- \r\nbody\r\n"), { title: "Flows" });
  });

  test("reads an empty value as empty, and ignores lines that are not fields", () => {
    assert.deepEqual(parseFrontMatter("---\ntitle:\n# a comment\n  - item\n---\n"), { title: "" });
  });

  test("stops at the closing line, ignoring later rules in the body", () => {
    assert.deepEqual(parseFrontMatter("---\ntitle: a\n---\n\nowner: b\n\n---\n"), { title: "a" });
  });
});

describe("checkDocument", () => {
  test("accepts a valid living document", () => {
    assert.deepEqual(checkDocument("architecture/flows.md", doc(LIVING)), []);
  });

  test("accepts a valid spec, in every allowed status", () => {
    for (const status of ["draft", "approved", "implemented", "superseded"]) {
      assert.deepEqual(checkDocument("specs/2026-11-11-agent-caddie-design.md", doc(SPEC, { status })), []);
    }
  });

  test("exempts README files and ADR research", () => {
    for (const path of [
      "README.md",
      "specs/README.md",
      "adr/README.md",
      "templates/README.md",
      "adr/research/0018-notes.md",
    ]) {
      assert.deepEqual(checkDocument(path, "# No front matter\n"), [], path);
    }
  });

  test("accepts a valid ADR, in every allowed status", () => {
    for (const status of ["proposed", "accepted", "superseded", "withdrawn"]) {
      assert.deepEqual(checkDocument("adr/0018-llm-coaching.md", doc(ADR, { status })), []);
    }
  });

  test("accepts an ADR title with or without quotes", () => {
    const unquoted = doc(ADR, { title: "ADR-0018: LLM coaching" });
    assert.deepEqual(checkDocument("adr/0018-llm-coaching.md", unquoted), []);
  });

  test("reports an ADR whose filename has no number", () => {
    assert.deepEqual(checkDocument("adr/llm-coaching.md", doc(ADR)), ["ADR filename must be NNNN-<topic>.md"]);
  });

  test("reports an ADR whose title number differs from its filename", () => {
    assert.deepEqual(checkDocument("adr/0019-x.md", doc(ADR)), [
      'title must start with "ADR-0019:" to match the filename',
    ]);
  });

  test("reports an ADR with a spec status", () => {
    assert.deepEqual(checkDocument("adr/0018-llm-coaching.md", doc(ADR, { status: "approved" })), [
      'status "approved" must be one of: proposed, accepted, superseded, withdrawn',
    ]);
  });

  test("reports an ADR with a bad date or a missing field", () => {
    assert.deepEqual(checkDocument("adr/0018-llm-coaching.md", doc(ADR, { date: "2026-13-01" })), [
      '"date" must be an ISO date (YYYY-MM-DD), got "2026-13-01"',
    ]);
    assert.deepEqual(checkDocument("adr/0018-llm-coaching.md", doc(ADR, { deciders: null })), [
      'missing or empty field "deciders"',
    ]);
    // A missing title is one mistake and gives one message.
    assert.deepEqual(checkDocument("adr/0018-llm-coaching.md", doc(ADR, { title: null })), [
      'missing or empty field "title"',
    ]);
  });

  test("accepts a valid plan, in every allowed status", () => {
    for (const status of ["draft", "approved", "done", "abandoned"]) {
      assert.deepEqual(checkDocument("plans/2026-12-22-x.md", doc(PLAN, { status })), []);
    }
  });

  test("reports a plan with a spec status", () => {
    assert.deepEqual(checkDocument("plans/2026-12-22-x.md", doc(PLAN, { status: "implemented" })), [
      'status "implemented" must be one of: draft, approved, done, abandoned',
    ]);
  });

  test("treats a folder named like a built-in property as living documents", () => {
    for (const folder of ["constructor", "toString", "__proto__"]) {
      assert.deepEqual(checkDocument(`${folder}/guide.md`, doc(LIVING)), [], folder);
    }
  });

  test("accepts values in single or double quotes", () => {
    const quoted = doc(PLAN, { status: '"draft"', date: "'2026-12-22'", spec: '"docs/specs/2026-12-22-x-design.md"' });
    assert.deepEqual(checkDocument("plans/2026-12-22-x.md", quoted), []);
    const single = doc(ADR, { title: "'ADR-0018: LLM coaching'" });
    assert.deepEqual(checkDocument("adr/0018-llm-coaching.md", single), []);
  });

  test("reports a quoted empty value as empty", () => {
    assert.deepEqual(checkDocument("plans/2026-12-22-x.md", doc(PLAN, { issue: '""' })), [
      'missing or empty field "issue"',
    ]);
  });

  test("reports a record in a subfolder, and nothing else about it", () => {
    assert.deepEqual(checkDocument("adr/drafts/notes.md", "# Notes\n"), [
      "must sit directly in docs/adr/",
    ]);
    assert.deepEqual(checkDocument("adr/sub/0018-llm-coaching.md", doc(ADR)), [
      "must sit directly in docs/adr/",
    ]);
    assert.deepEqual(checkDocument("plans/sub/2026-12-22-x.md", doc(PLAN)), [
      "must sit directly in docs/plans/",
    ]);
    assert.deepEqual(checkDocument("specs/sub/2026-11-11-x.md", doc(SPEC)), [
      "must sit directly in docs/specs/",
    ]);
    assert.deepEqual(checkDocument("templates/sub/adr.md", doc(ADR)), [
      "must sit directly in docs/templates/",
    ]);
  });

  test("reports a plan whose spec is not a Markdown file", () => {
    assert.deepEqual(checkDocument("plans/2026-12-22-x.md", doc(PLAN, { spec: "docs/specs/" })), [
      '"spec" must be "none" or a path under docs/specs/',
    ]);
  });

  test("reports a plan whose spec file does not exist", () => {
    const asked = [];
    const exists = (path) => {
      asked.push(path);
      return false;
    };
    assert.deepEqual(checkDocument("plans/2026-12-22-x.md", doc(PLAN), exists), [
      '"spec" names a file that does not exist: docs/specs/2026-12-22-x-design.md',
    ]);
    assert.deepEqual(asked, ["specs/2026-12-22-x-design.md"]);
    assert.deepEqual(checkDocument("plans/2026-12-22-x.md", doc(PLAN), () => true), []);
  });

  test("accepts a plan whose spec is none", () => {
    assert.deepEqual(checkDocument("plans/2026-12-22-x.md", doc(PLAN, { spec: "none" })), []);
  });

  test("reports a plan whose spec is not under docs/specs/", () => {
    assert.deepEqual(checkDocument("plans/2026-12-22-x.md", doc(PLAN, { spec: "notes.md" })), [
      '"spec" must be "none" or a path under docs/specs/',
    ]);
  });

  test("reports a plan whose filename is not dated, or whose date differs", () => {
    assert.deepEqual(checkDocument("plans/x.md", doc(PLAN)), [
      "plan filename must be YYYY-MM-DD-<topic>.md",
      '"date" (2026-12-22) must match the date in the filename',
    ]);
    assert.deepEqual(checkDocument("plans/2026-12-22-x.md", doc(PLAN, { date: "2026-12-23" })), [
      '"date" (2026-12-23) must match the date in the filename',
    ]);
  });

  test("reports a plan with a missing field", () => {
    assert.deepEqual(checkDocument("plans/2026-12-22-x.md", doc(PLAN, { issue: null })), [
      'missing or empty field "issue"',
    ]);
  });

  test("accepts a template with placeholder values", () => {
    const placeholders = { title: '"ADR-NNNN: <decision>"', status: "<status>", date: "YYYY-MM-DD", supersedes: "" };
    assert.deepEqual(checkDocument("templates/adr.md", doc(ADR, placeholders)), []);
    assert.deepEqual(checkDocument("templates/spec.md", doc(SPEC, { status: "<status>" })), []);
    assert.deepEqual(checkDocument("templates/plan.md", doc(PLAN, { date: "YYYY-MM-DD" })), []);
  });

  test("reports a template with a missing field", () => {
    assert.deepEqual(checkDocument("templates/plan.md", doc(PLAN, { issue: null })), [
      'template is missing field "issue"',
    ]);
    assert.deepEqual(checkDocument("templates/adr.md", "# No front matter\n"), [
      "missing front matter (file must start with a --- block)",
    ]);
  });

  test("reports a template with an unknown name", () => {
    assert.deepEqual(checkDocument("templates/notes.md", doc(SPEC)), [
      "template must be named spec.md, plan.md or adr.md",
    ]);
  });

  test("reports a document with no front matter", () => {
    assert.deepEqual(checkDocument("architecture/flows.md", "# Flows\n"), [
      "missing front matter (file must start with a --- block)",
    ]);
  });

  test("reports each missing or empty required field", () => {
    assert.deepEqual(checkDocument("architecture/flows.md", doc(LIVING, { owner: null, title: "" })), [
      'missing or empty field "title"',
      'missing or empty field "owner"',
    ]);
    for (const key of Object.keys(SPEC)) {
      const errors = checkDocument("specs/2026-11-11-x.md", doc(SPEC, { [key]: null }));
      assert.ok(errors.includes(`missing or empty field "${key}"`), key);
    }
    for (const key of Object.keys(LIVING)) {
      const errors = checkDocument("dev/guide.md", doc(LIVING, { [key]: null }));
      assert.ok(errors.includes(`missing or empty field "${key}"`), key);
    }
  });

  test("keeps the two kinds apart by status", () => {
    assert.deepEqual(checkDocument("architecture/flows.md", doc(LIVING, { status: "approved" })), [
      'status "approved" must be one of: living',
    ]);
    assert.deepEqual(checkDocument("specs/2026-11-11-x.md", doc(SPEC, { status: "living" })), [
      'status "living" must be one of: draft, approved, implemented, superseded',
    ]);
  });

  test("reports a date that is not a real ISO date", () => {
    assert.deepEqual(checkDocument("architecture/flows.md", doc(LIVING, { "last-verified": "11 Nov 2026" })), [
      '"last-verified" must be an ISO date (YYYY-MM-DD), got "11 Nov 2026"',
    ]);
    assert.deepEqual(checkDocument("architecture/flows.md", doc(LIVING, { "last-verified": "2026-02-30" })), [
      '"last-verified" must be an ISO date (YYYY-MM-DD), got "2026-02-30"',
    ]);
  });

  test("reports a spec whose filename is not dated", () => {
    assert.deepEqual(checkDocument("specs/agent-caddie-design.md", doc(SPEC)), [
      "spec filename must be YYYY-MM-DD-<topic>.md",
      '"date" (2026-11-11) must match the date in the filename',
    ]);
    assert.deepEqual(checkDocument("specs/2026-11-11-Design_Notes.md", doc(SPEC)), [
      "spec filename must be YYYY-MM-DD-<topic>.md",
    ]);
  });

  test("reports a spec whose date differs from its filename", () => {
    assert.deepEqual(checkDocument("specs/2026-11-12-x.md", doc(SPEC)), [
      '"date" (2026-11-11) must match the date in the filename',
    ]);
  });

  test("treats only docs/specs/ as specs", () => {
    // A dated file elsewhere is a living document and needs living fields.
    const errors = checkDocument("architecture/2026-11-11-x.md", doc(SPEC));
    assert.ok(errors.includes('missing or empty field "owner"'));
  });
});

describe("the script", () => {
  const root = mkdtempSync(join(tmpdir(), "check-front-matter-test-"));
  after(() => rmSync(root, { recursive: true, force: true }));

  /** Creates a docs directory holding the given files and returns its path. */
  const docsDir = (name, files) => {
    const dir = join(root, name);
    for (const [path, text] of Object.entries(files)) {
      mkdirSync(dirname(join(dir, path)), { recursive: true });
      writeFileSync(join(dir, path), text);
    }
    return dir;
  };
  const run = (dir) => spawnSync(process.execPath, [SCRIPT, dir], { encoding: "utf8" });

  test("exits 0 when every document is valid, counting nested files", () => {
    const dir = docsDir("valid", {
      "README.md": "# Map\n",
      "architecture/flows.md": doc(LIVING),
      "architecture/deep/er.md": doc(LIVING),
      "specs/2026-11-11-design.md": doc(SPEC),
      "adr/0001-x.md": doc(ADR, { title: "ADR-0001: X" }),
      "adr/research/0001-notes.md": "# Exempt\n",
      "notes.txt": "not markdown",
    });
    const result = run(dir);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /front matter: 6 file\(s\) checked, all valid/);
  });

  test("exits 1 and names each file and problem", () => {
    const dir = docsDir("invalid", {
      "architecture/flows.md": doc(LIVING, { owner: null }),
      "specs/2026-11-11-design.md": "# No front matter\n",
      "architecture/ok.md": doc(LIVING),
    });
    const result = run(dir);
    assert.equal(result.status, 1);
    assert.ok(result.stderr.includes(`${join(dir, "architecture", "flows.md")}: missing or empty field "owner"`));
    assert.ok(result.stderr.includes(`${join(dir, "specs", "2026-11-11-design.md")}: missing front matter`));
    assert.match(result.stderr, /front matter: 2 problem\(s\) in 3 file\(s\)/);
  });

  test("looks for a plan's spec beside the plans folder", () => {
    const plan = doc(PLAN, { spec: "docs/specs/2026-11-11-design.md" });
    const found = docsDir("spec-found", {
      "plans/2026-12-22-x.md": plan,
      "specs/2026-11-11-design.md": doc(SPEC),
    });
    assert.equal(run(found).status, 0, run(found).stderr);

    const missing = docsDir("spec-missing", { "plans/2026-12-22-x.md": plan });
    const result = run(missing);
    assert.equal(result.status, 1);
    assert.ok(result.stderr.includes('"spec" names a file that does not exist: docs/specs/2026-11-11-design.md'));
  });

  test("exits 0 when the docs directory does not exist", () => {
    const result = run(join(root, "absent"));
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /nothing to check/);
  });
});
