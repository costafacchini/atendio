# Migrating mistake-log.md to per-category tables

Offered by `review-mistakes` Step 5 only once
`docs/kb/ai-patterns/mistake-log.md` crosses roughly 25 entries in the flat
format. Below that size, skip this entirely — a small log does not need a
structural change.

## Current (flat) format

One file. Entries look like:

```markdown
## [YYYY-MM-DD] [Brief description]

**Wrong**: What the AI did
**Correct**: What should have been done
**Area**: Part of the codebase/workflow
**Prevention**: How to avoid this
**Count**: 1
**Last seen**: YYYY-MM-DD   <!-- present once a merge has happened -->
```

## New (split) format

`docs/kb/ai-patterns/mistake-log.md` becomes an index: one row per category
with a link, entry count, and last-updated date. Entries become rows in
`docs/kb/ai-patterns/mistake-log/<category>.md` tables with columns `Date |
Mistake | Correction | Prevention | Area | Count | Last seen`.

## Procedure

1. Confirm a clean working tree for `docs/kb/ai-patterns/` (or commit first)
   — git history is the backup of the flat file.
2. Dry run: read every entry, propose a category per entry (see Mapping
   rules below), and show the full entry-to-category assignment before
   writing anything. Let the user override any assignment.
3. On confirmation, write one `docs/kb/ai-patterns/mistake-log/<category>.md`
   per category used, and rewrite `docs/kb/ai-patterns/mistake-log.md` as the
   index.
4. Verify: total rows written across all category tables equals the number
   of entries parsed in step 2. Report the count. If they don't match, stop
   and investigate before continuing — do not leave the log half-migrated.
5. Spot-check one multi-line entry renders correctly as a table row (line
   breaks become `<br>`, `|` is escaped as `\|`), then resume `review-mistakes`
   Steps 2–4 against the new category tables.
6. Run `check-kb-index` — `docs/kb/ai-patterns/` structure changed.

## Mapping rules

Categorize using the entry's `Area` field and description, case-insensitively:

| Area/description mentions | Category |
|---|---|
| test(s), testing, spec | testing |
| convention, process, security, style | conventions |
| data, migration(s), schema, multi-tenant | data-and-migrations |
| integration, tooling, infra(structure), env, setup | tooling-and-env |
| git, branch, pr, commit, merge | git-and-prs |
| scope, intent, requirement, communication | communication |
| anything else | other |

Entries missing a `Wrong` or `Correct` field are kept verbatim in
`mistake-log/unparsed.md` rather than forced into a category; fold each one
in during the next `review-mistakes` run once its category is clear from
context, then remove it from `unparsed.md`.

## Field handling

- `Last seen`: if the entry predates `review-mistakes` (never merged), use
  its `Date` as `Last seen`.
- Multi-paragraph fields keep their text; paragraph/list breaks become
  `<br>` inside the cell.
