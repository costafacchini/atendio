---
name: doctor
description: >-
  Proactive four-layer health check for the AI framework: memory initialization,
  KB index consistency, skills sync, and hooks configuration. Backed by
  scripts/doctor/*.sh detectors with --strict (CI gate) and --fix (safe
  repairs) modes. Run at session start in a new repo or after pulling updates.
auto: false
tags: [health, diagnostics, onboarding]
argument-hint: "[memory | kb | skills | hooks | all] [--strict] [--fix]"
---

# Doctor

## Triggers

### Manual
- `/doctor [memory|kb|skills|hooks|all] [--strict] [--fix]`
- "run doctor", "health check", "framework health"
- "check if framework is set up", "diagnose", "preflight check"
- "is the framework configured", "check my setup"

Also consider running when:
- Starting work in a repo for the first time
- After running `setup.sh` or `upgrade-framework`
- When skills seem to not be firing correctly

---

Four-layer preflight. Layers 2–4 (KB, Skills, Hooks) are backed by real
detector scripts under `scripts/doctor/*.sh` — run all of them with
`scripts/doctor/run-doctor.sh`, or run a single detector standalone (e.g.
`sh scripts/doctor/kb-index.sh`). Each detector prints `OK:`/`INFO:`/`WARN:`/`FAIL:`
lines; nothing here is interpreted freshly each run.

- **Default** (no flags): advisory, always exits 0. Run this for a session-start check.
- **`--strict`**: nonzero exit if any detector reports `FAIL`. Used by
  `.github/workflows/framework-doctor.yml` to gate PRs.
- **`--fix`**: runs `scripts/doctor/apply_safe_fixes.py` first — a narrow,
  explicitly-enumerated set of deterministic repairs (recreate a missing
  `CLAUDE.md` `@AGENTS.md` shim, restore a missing `.claude/skills/` mirror,
  regenerate a missing `.codex/agents/*.toml` adapter). It refuses anything
  requiring judgment (an orphaned mirror with no source, two diverging
  forks) instead of guessing.

Layer 1 (Memory) has no script backing yet — it stays conversational, per
the checklist below.

---

## Layer 1: Memory (`memory`)

Check `.agents/memory/`:

- [ ] `project-profile.md` — exists and is not the placeholder template?
  - **If missing or placeholder**: "Memory not initialized. Run `/bootstrap-memory` before starting work."
  - **If present**: read first 5 lines — does the project name match the actual repo?
- [ ] `decisions.md` — exists? If it has 10+ entries, suggest `consolidate-memory`.
- [ ] `preferences.md` — exists? If empty after 10+ sessions (check `log.md` entry count), the AI isn't capturing learnings.
- [ ] `log.md` — exists? Count entries since last `consolidate-memory` event.
- [ ] `context-map.md` — exists? If not, note that adding it improves context loading.

**Verdict for layer**:
- `READY` — project-profile initialized and non-placeholder
- `WARN` — initialized but stale (last updated >90 days, or project name mismatch)
- `FAIL` — missing or placeholder (blocks: run bootstrap-memory first)

---

## Layer 2: KB (`kb`)

Backed by `scripts/doctor/kb-index.sh` — the spec that script codifies:

- [ ] `docs/kb/README.md` exists?
- [ ] All `.md` files in `docs/kb/` (excluding README) are listed in the index?
  - If mismatch: "KB index out of sync. Run `/check-kb-index`."
- [ ] `docs/kb/ai-patterns/mistake-log.md` exists? (Critical — session-start reads it)
- [ ] Mistake log has entries? If empty, note that `log-mistake` isn't being used.

```bash
sh scripts/doctor/kb-index.sh
```

**Verdict**: `READY` (script reports `OK`) | `WARN` (script reports `WARN` — index drift) | `FAIL` (missing mistake-log)

---

## Layer 3: Skills (`skills`)

Backed by `scripts/doctor/skill-spec.sh` (frontmatter validity) and
`scripts/doctor/skill-mirror.sh` (`.claude/skills/` symlinks resolve,
`.agents/agents/` ↔ `.codex/agents/` parity):

- [ ] `.agents/skills/` exists with at least 1 skill?
- [ ] `.claude/skills/` symlinks are not broken? (Broken = skill won't fire in Claude Code)
- [ ] Core skills present: `pre-commit-check`, `session-end-checklist`, `log-mistake`, `document-solution`?
- [ ] AGENTS.md skill table matches actual skills in `.agents/skills/`? (Run `check-agent-drift` if unsure)
- [ ] AGENTS.md under 200 lines?

```bash
sh scripts/doctor/skill-spec.sh
sh scripts/doctor/skill-mirror.sh
wc -l AGENTS.md
```

**Verdict**: `READY` (both report `OK`) | `WARN` (broken symlinks, missing mirror, or drift) | `FAIL` (no skills, core skills missing, or a dangling symlink/missing adapter)

---

## Layer 4: Hooks (`hooks`)

Backed by `scripts/doctor/hook-health.sh`:

- [ ] `.claude/settings.json` has a `hooks` key?
  - If missing: "Hooks not configured. Run `node scripts/hooks-admin.js on` to activate defaults."
- [ ] `.claude/hooks/registry.json` exists, and every entry's `command` points at a script that exists?
- [ ] Any installed git hooks (`pre-commit`, `post-commit`) executable?

```bash
sh scripts/doctor/hook-health.sh
```

**Verdict**: `READY` (script reports `OK`, or `INFO` — not configured is not a failure) | `WARN` (partial — some hooks inactive) | `FAIL` (registry references a missing script, or a git hook isn't executable)

---

## Lockfile (cross-cutting, not a numbered layer)

`scripts/doctor/lockfile-validity.sh` reads `skills-lock.json` (schema owned
by `scripts/gen-skills-lock`) and reports `frameworkHash`/`localHash`
mismatches. Missing lockfile is `INFO` (not yet adopted), never `FAIL` — this
is additive to the four layers above, not a fifth gate.

---

## Running All Detectors

```bash
scripts/doctor/run-doctor.sh            # advisory, exits 0 always
scripts/doctor/run-doctor.sh --strict   # CI mode: nonzero exit if any FAIL
scripts/doctor/run-doctor.sh --fix      # apply safe fixes, then report
```

`run-doctor.sh` discovers every `*.sh` file in `scripts/doctor/` dynamically
(no central registration) and aggregates their `OK:`/`INFO:`/`WARN:`/`FAIL:`
lines into the summary below.

## Report Format

```
## Doctor Report — [YYYY-MM-DD]

| Layer  | Status | Issue |
|--------|--------|-------|
| Memory | READY / WARN / FAIL | [description or "—"] |
| KB     | READY / WARN / FAIL | [description or "—"] |
| Skills | READY / WARN / FAIL | [description or "—"] |
| Hooks  | READY / WARN / FAIL | [description or "—"] |

### Actions Required
- [ ] [action if FAIL layers exist]

### Recommended
- [ ] [action if WARN layers exist]

Overall: HEALTHY / DEGRADED / NOT READY
```

**HEALTHY** = all READY
**DEGRADED** = any WARN (work can proceed; fix when convenient)
**NOT READY** = any FAIL (fix before starting work — results will be unreliable)
