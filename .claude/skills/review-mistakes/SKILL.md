---
name: review-mistakes
description: >-
  Curates docs/kb/ai-patterns/mistake-log.md: merges duplicate entries,
  retires entries that no longer apply, and promotes patterns seen 3+ times
  into AGENTS.md "Things to Avoid" — enforcing the escalation rule the log's
  own header already documents but nothing else executes. Every merge,
  retirement, and promotion requires explicit per-row confirmation; nothing
  is ever silently deleted. Use when the user says /review-mistakes, "review
  the mistake log", or "clean up mistakes".
---

# Review Mistakes

## Context Required
LOW-CONTEXT: `docs/kb/ai-patterns/mistake-log.md` and AGENTS.md only

## Setup

1. Load `.agents/memory/project-profile.md` (always)
2. Check `docs/kb/README.md`; confirm the mistake-log entry there
3. Read the target AGENTS.md file(s) before any promotion (Step 4) so line
   counts are known going in

Skip steps not relevant to this run (e.g. no promotion candidates this time).

## Purpose

`log-mistake` only appends rows. This skill curates them: merge duplicates,
retire what no longer applies, and promote recurring patterns into AGENTS.md
— so the log stays small and the "Count 3+ escalates" rule it documents
actually happens. History is never deleted outright: retired and promoted
rows move to `retired.md` with a reason.

## Layout it works on

- Log: `docs/kb/ai-patterns/mistake-log.md` — flat `## [YYYY-MM-DD]
  [description]` entries with `**Wrong**`, `**Correct**`, `**Area**`,
  `**Prevention**`, `**Count**` fields (the shape `log-mistake` writes). A
  merged entry additionally carries `**Last seen**` once it has more than one
  occurrence date.
- Retired: `docs/kb/ai-patterns/retired.md` (created on first use) — same
  fields plus `**Retired on**` and `**Reason**`.
- The flat file is the only supported layout until it outgrows one file (see
  Step 5 and `references/migration.md`); do not split it preemptively.

## Triggers

### Manual
- `/review-mistakes`
- "review the mistake log"
- "clean up mistakes"

### Suggested at session start — never auto-run
State in one line, then continue the user's task, when either is true:
- the log's `Last Updated`/`Last reviewed` marker is more than 30 days old, or
- the log holds roughly 25+ entries.

Suggest at most once per session. If the user declines or ignores it, do not
repeat the suggestion this session.

## Instructions

### Step 1: Load and size-check
Read `docs/kb/ai-patterns/mistake-log.md`. If the file is missing or has no
entries below the header, report "mistake log is empty — nothing to review"
and stop (no-op). Otherwise count entries for Step 5's threshold check.

### Step 2: Merge duplicates
Find rows describing the same underlying mistake and correction (matching
intent, not just similar wording). For each candidate pair/group, show every
row involved and the proposed merged result:
- Keep the clearest `Wrong`/`Correct`/`Prevention` text (ask if ambiguous
  which is clearest)
- `Count` = sum of the merged rows' counts
- `Date` = earliest of the merged rows
- `Last seen` = latest date among the merged rows (add this field if absent)
- `Area` = union of distinct `Area` values, semicolon-joined

Apply only on confirmation. On decline, leave every row in the group
untouched and do not re-ask about that group again this run.

### Step 3: Retire stale entries
For each remaining row, check whether any file/script/rule it names (scan
`Wrong`/`Correct`/`Area`/`Prevention` for path-like or backticked tokens)
still exists in the repo. For each candidate, show the row and the specific
missing-path evidence, then require explicit confirmation — never retire on
age alone. On confirmation, move the full row to
`docs/kb/ai-patterns/retired.md`, adding `**Retired on**: <today>` and
`**Reason**: <one line, e.g. "referenced file no longer exists: path/to/x">`,
and remove it from `mistake-log.md`. On decline, leave it untouched.

### Step 4: Promote recurring patterns (Count >= 3)
For each row with `Count >= 3` not already merged/retired this run, draft one
imperative "Things to Avoid" line (numbered-list style, matching the existing
entries in `AGENTS.md`/`template/AGENTS.md`) from its `Prevention` text (fall
back to `Wrong`/`Correct` if `Prevention` is thin). Before showing it:
- Identify the target file: repo-root `AGENTS.md` for a process/workflow
  mistake, `template/AGENTS.md` for a framework/template-specific one — ask if
  unclear
- `wc -l` the target file now
- Check the rule, or a close paraphrase, isn't already present under "Things
  to Avoid"

Show the exact proposed line and target file. Apply only on confirmation; if
inserting would put the target file at or over its 200-line limit, do not
insert — report that it must be trimmed first and leave the row in place. On
confirmation, move the promoted row to `retired.md` with `**Reason**:
promoted to AGENTS.md: <rule summary>`.

### Step 5: Offer the category-table split, conditionally
Only when the flat log holds roughly 25+ entries (after Steps 2–4), offer —
never force — the migration in `references/migration.md`. Below that
threshold, skip this step entirely; a small log does not need a structural
change.

### Step 6: Update header and summarize
Verify today's date with `date` (never guess). Set `mistake-log.md`'s `Last
Updated:` line to today. Print:

```text
Mistake log reviewed (YYYY-MM-DD)
Merged: N   Retired: N   Promoted: N (rules added to <file(s)>)
Entries remaining: N. Next review suggested after <today+30d>.
```

## Exception Protocol

- Log missing or empty: report and stop (no-op) — do not create `retired.md`
  or touch AGENTS.md.
- User declines a merge, retirement, or promotion: leave that row untouched
  and move on; never re-ask about it again in the same run.
- Never delete a row outright — retired and promoted rows always move to
  `retired.md` first.
- Never retire on age alone — stale-reference evidence is required.
- Never insert an AGENTS.md rule that would push the file to or over its
  200-line limit.

## Output

Updated `mistake-log.md`, `retired.md` (created if this is the first
retirement/promotion), any confirmed AGENTS.md insertions, and the Step 6
summary.
