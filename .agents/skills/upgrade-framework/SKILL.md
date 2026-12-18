---
name: upgrade-framework
description: Updates AI dev framework in a consumer repo. Copies updated skills, patches AGENTS.md without touching customizations, syncs CLAUDE.md.
trigger: User says "upgrade framework", "update framework", "sync framework skills"
auto: false
argument-hint: "[--source <path-to-ai-dev-framework>]"
---

# Upgrade Framework

## Context Required
HIGH-CONTEXT: AGENTS.md, current skill state, framework changelog

## Setup

1. Load `.agents/memory/project-profile.md` (always)
2. Load `.agents/memory/decisions.md` if this skill touches architecture
3. Check `docs/kb/README.md`; read any matching doc before grepping code
4. Explore codebase patterns only after steps 1–3

Skip steps not relevant to this skill's scope.

## Triggers

### Manual
- `/upgrade-framework`
- `/upgrade-framework --source /path/to/ai-dev-framework`
- "upgrade framework", "update framework", "sync framework skills"
- "update my skills", "I want the latest skills"

### Automatic
Consider offering when:
- User reports a skill is missing that the framework now provides
- Session start finds `.agents/skills/` has fewer skills than expected

---

## What Is Safe to Overwrite

| Path | Action |
|------|--------|
| `.agents/skills/` | **Overwrite** — unless `skills-lock.json` shows the installed copy diverged from the framework's canonical hash (see Step 2); a hash mismatch means confirm before overwriting that skill, never assume it's safe |
| `.claude/skills/` | **Overwrite** — shim, always mirrors `.agents/skills/` |
| `AGENTS.md` Skills table | **Additive only** — add new rows, never remove or edit existing |
| `CLAUDE.md` | **Overwrite** — always synced from `AGENTS.md` |
| `docs/kb/` content | **Never touch** — user-owned knowledge base |
| `docs/kb/ai-patterns/mistake-log.md` | **Never touch** |

---

## Steps

### Step 1: Locate the Source

Ask the user for the framework source path if not provided:

```
Where is your ai-dev-framework clone?
(e.g. ~/Developer/ai-dev-framework or /path/to/ai-dev-framework)
```

Validate the source:
```bash
ls {source}/template/.agents/skills/
```

If the path is invalid, stop and report.

### Step 2: Inventory Current Install

If `{source}/scripts/gen-skills-lock` exists, use the lockfile diff instead
of a plain directory listing:

```bash
{source}/scripts/gen-skills-lock --consumer .
```

This prints one line per skill:
- `NEW <name>` — in the framework source, not installed here
- `MATCH <name>` — installed copy is byte-identical to the framework's canonical copy (nothing to do)
- `MISMATCH <name>` — installed copy differs from the framework's canonical copy — **locally customized, confirm before overwrite**; never assume this is just an upstream update
- `REPO-SPECIFIC <name>` — installed here, not shipped by the framework (user-created — leave alone)

Categorize using these four buckets.

**Fallback** — if the command prints an `INFO:` line instead of per-skill
results (no `skills-lock.json` in the source yet, or nothing installed), or
if `{source}/scripts/gen-skills-lock` doesn't exist at all (an older
framework checkout that predates this feature), fall back to the previous
directory listing:

```bash
# Skills currently installed
ls .agents/skills/

# Skills available in source
ls {source}/template/.agents/skills/
```

and categorize as **New** / **Updated** (compare `SKILL.md` content) /
**Repo-specific**, same as before. This is an older-install fallback, never
a hard failure — absence of a lockfile is `INFO`, not `FAIL` (AGENTS.md
"Things to Avoid" #6: "Breaking existing installs").

### Step 3: Show Diff and Confirm

Present findings (lockfile diff path):

```
## Framework Upgrade — Preview

Source: {source} (template/)

NEW skills to install (N):
  + create-plan       Creates structured plans for multi-step features
  + execute-task      Runs a specific task from a plan
  ...

UP TO DATE (N): installed copy already matches the framework — skipped
  = pre-commit-check
  ...

LOCALLY CUSTOMIZED (N) — confirm individually before overwrite:
  ! log-mistake       installed copy differs from the framework's canonical copy

REPO-SPECIFIC skills (kept as-is):
  = my-custom-skill

AGENTS.md: N new skill rows will be added to the Skills table.
CLAUDE.md: will be synced from AGENTS.md.
docs/kb/: not touched.

Proceed with NEW skills? (y/n)
```

For each **LOCALLY CUSTOMIZED** skill, ask separately before overwriting it —
a mismatch must never be silently resolved either way:

```
log-mistake was locally customized (hash mismatch vs. framework). Overwrite
with the framework's version anyway? Your changes will be lost. (y/n)
```

If the fallback directory-listing path was used instead (Step 2), present
the old New / Updated / Repo-specific breakdown unchanged.

Wait for confirmation before making any changes.

### Step 4: Copy Skills

For each **NEW** skill, and each **LOCALLY CUSTOMIZED** skill the user
explicitly confirmed overwriting in Step 3:
```bash
cp -r {source}/template/.agents/skills/{skill-name} .agents/skills/
```

Skip **UP TO DATE** skills (nothing changed) and any **LOCALLY CUSTOMIZED**
skill the user declined to overwrite — leave it untouched.

If `.claude/skills/` exists, mirror it:
```bash
cp -r {source}/template/.agents/skills/{skill-name} .claude/skills/
```

### Step 5: Update AGENTS.md — Additive Only

For each **new** skill installed:
1. Read its `SKILL.md` frontmatter (`name`, `description`, `auto`)
2. Find the Skills table in `AGENTS.md`
3. Append a new row — do NOT reorder or modify existing rows:

```markdown
| `skill-name` | auto/manual | Description from frontmatter |
```

Do NOT touch:
- Project Context section
- Critical Constraints
- Things to Avoid
- Any `<!-- CUSTOMIZE -->` sections
- Existing skill rows (even if description changed — user may have edited them)

### Step 6: Sync CLAUDE.md

```bash
cp AGENTS.md CLAUDE.md
```

### Step 7: Validate

If `scripts/validate.sh` exists:
```bash
bash scripts/validate.sh
```

Report any errors. Fix if straightforward (e.g. missing file that setup.sh should have created).

### Step 8: Commit

```bash
git add .agents/skills/ AGENTS.md CLAUDE.md
git commit -m "chore: upgrade AI dev framework skills"
```

Run `pre-commit-check` first.

### Step 9: Report

```
## Framework Upgrade — Complete

New skills installed (N): [list]
Locally customized skills overwritten, by confirmation (N): [list, or "none"]
Locally customized skills left untouched (N): [list, or "none"]
Up to date, skipped (N): [list]
AGENTS.md: N rows added to Skills table
CLAUDE.md: synced
Validation: PASS / N warnings

Repo-specific skills (untouched): [list if any]

Next: review any overwritten skill SKILL.md files if you had
      custom workflows that depended on them.
```
