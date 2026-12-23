#!/usr/bin/env node
// Validates the YAML front matter of every Markdown file under docs/.
//
// The folder decides the kind of document, and each kind has its own fields:
//   - spec:     docs/specs/YYYY-MM-DD-<topic>.md   (point-in-time record)
//   - plan:     docs/plans/YYYY-MM-DD-<topic>.md   (point-in-time record)
//   - adr:      docs/adr/NNNN-<topic>.md           (point-in-time record)
//   - template: docs/templates/{spec,plan,adr}.md  (fields present, values
//               are placeholders and are not validated)
//   - living:   everything else under docs/
// README.md files are maps and are exempt, and so is the supporting research
// under docs/adr/research/. A spec, plan, ADR or template sits directly in
// its folder, and a plan's "spec" names a file that exists.
//
// Zero dependencies on purpose: front matter in this repo is flat
// `key: value` lines, so no YAML parser is needed.
//
// Usage: node scripts/check-front-matter.mjs [docs-dir]
// Tests: node --test scripts/*.test.mjs

import { existsSync, readdirSync, readFileSync, realpathSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

/** True for a real calendar date written as YYYY-MM-DD. */
export function isIsoDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

const DATED_FILENAME = /^\d{4}-\d{2}-\d{2}-[a-z0-9-]+\.md$/;
const ADR_FILENAME = /^(\d{4})-[a-z0-9-]+\.md$/;
const SPEC_STATUSES = ["draft", "approved", "implemented", "superseded"];
const TEMPLATE_KINDS = { "spec.md": "spec", "plan.md": "plan", "adr.md": "adr" };

const SCHEMAS = {
  spec: {
    required: ["title", "status", "date", "authors", "supersedes", "superseded-by", "living-docs"],
    statuses: SPEC_STATUSES,
    dates: ["date"],
  },
  plan: {
    required: ["title", "status", "date", "authors", "issue", "spec"],
    statuses: ["draft", "approved", "done", "abandoned"],
    dates: ["date"],
  },
  adr: {
    required: ["title", "status", "date", "deciders", "supersedes", "superseded-by"],
    statuses: ["proposed", "accepted", "superseded", "withdrawn"],
    dates: ["date"],
  },
  living: {
    required: ["title", "status", "last-verified", "owner", "depends-on-adrs"],
    statuses: ["living"],
    dates: ["last-verified"],
  },
};

const KIND_BY_FOLDER = { specs: "spec", plans: "plan", adr: "adr", templates: "template" };
const NO_FRONT_MATTER = "missing front matter (file must start with a --- block)";

/** Removes one pair of surrounding quotes, single or double, if there is one. */
function unquote(value) {
  const quoted = value.length >= 2 && (value[0] === '"' || value[0] === "'") && value.endsWith(value[0]);
  return quoted ? value.slice(1, -1) : value;
}

function markdownFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return markdownFiles(path);
    return entry.name.endsWith(".md") ? [path] : [];
  });
}

/** Returns the front-matter fields, or null when the text has no front matter. */
export function parseFrontMatter(text) {
  const lines = text.split(/\r?\n/).map((line) => line.trimEnd());
  if (lines[0] !== "---") return null;
  const end = lines.indexOf("---", 1);
  if (end === -1) return null;
  const fields = {};
  for (const line of lines.slice(1, end)) {
    const match = /^([A-Za-z][\w-]*):\s*(.*)$/.exec(line);
    if (match) fields[match[1]] = match[2].trim();
  }
  return fields;
}

/**
 * Returns the problems with one document. `path` is relative to the docs
 * directory and uses forward slashes, for example "specs/2026-01-02-x.md".
 * `exists` says whether a path, relative to the same directory, is a file.
 */
export function checkDocument(path, text, exists = () => true) {
  const parts = path.split("/");
  const name = parts[parts.length - 1];
  if (name === "README.md" || path.startsWith("adr/research/")) return [];

  const kind = Object.hasOwn(KIND_BY_FOLDER, parts[0]) ? KIND_BY_FOLDER[parts[0]] : "living";
  if (kind !== "living" && parts.length !== 2) return [`must sit directly in docs/${parts[0]}/`];
  if (kind === "template") return checkTemplate(name, text);

  const schema = SCHEMAS[kind];
  const dated = kind === "spec" || kind === "plan";
  const adrNumber = kind === "adr" ? ADR_FILENAME.exec(name)?.[1] : undefined;
  const errors = [];

  if (dated && !DATED_FILENAME.test(name)) {
    errors.push(`${kind} filename must be YYYY-MM-DD-<topic>.md`);
  }
  if (kind === "adr" && !adrNumber) errors.push("ADR filename must be NNNN-<topic>.md");

  const raw = parseFrontMatter(text);
  if (raw === null) return [...errors, NO_FRONT_MATTER];
  // A value may be quoted, as one holding a colon or a leading # must be.
  const fields = Object.fromEntries(Object.entries(raw).map(([key, value]) => [key, unquote(value)]));

  for (const key of schema.required) {
    if (!fields[key]) errors.push(`missing or empty field "${key}"`);
  }
  if (fields.status && !schema.statuses.includes(fields.status)) {
    errors.push(`status "${fields.status}" must be one of: ${schema.statuses.join(", ")}`);
  }
  for (const key of schema.dates) {
    if (fields[key] && !isIsoDate(fields[key])) {
      errors.push(`"${key}" must be an ISO date (YYYY-MM-DD), got "${fields[key]}"`);
    }
  }
  if (dated && fields.date && !name.startsWith(fields.date)) {
    errors.push(`"date" (${fields.date}) must match the date in the filename`);
  }
  if (kind === "plan" && fields.spec && fields.spec !== "none") {
    if (!/^docs\/specs\/[^/]+\.md$/.test(fields.spec)) {
      errors.push('"spec" must be "none" or a path under docs/specs/');
    } else if (!exists(fields.spec.slice("docs/".length))) {
      errors.push(`"spec" names a file that does not exist: ${fields.spec}`);
    }
  }
  if (adrNumber && fields.title && !fields.title.startsWith(`ADR-${adrNumber}:`)) {
    errors.push(`title must start with "ADR-${adrNumber}:" to match the filename`);
  }
  return errors;
}

/**
 * A template carries the fields of the kind its filename names. The values
 * are placeholders, so only the presence of each field is checked.
 */
function checkTemplate(name, text) {
  const kind = TEMPLATE_KINDS[name];
  if (!kind) return ["template must be named spec.md, plan.md or adr.md"];
  const fields = parseFrontMatter(text);
  if (fields === null) return [NO_FRONT_MATTER];
  return SCHEMAS[kind].required
    .filter((key) => !(key in fields))
    .map((key) => `template is missing field "${key}"`);
}

function main(docsDir) {
  let files;
  try {
    files = markdownFiles(docsDir);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    console.log(`front matter: no ${docsDir}/ directory, nothing to check`);
    return 0;
  }

  let failures = 0;
  for (const file of files.sort()) {
    const path = relative(docsDir, file).split(sep).join("/");
    for (const message of checkDocument(path, readFileSync(file, "utf8"), (other) => existsSync(join(docsDir, other)))) {
      console.error(`${file}: ${message}`);
      failures += 1;
    }
  }

  if (failures > 0) {
    console.error(`front matter: ${failures} problem(s) in ${files.length} file(s)`);
    return 1;
  }
  console.log(`front matter: ${files.length} file(s) checked, all valid`);
  return 0;
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(main(process.argv[2] ?? "docs"));
}
