# Task: Hand over migration ownership (db sign) and update deploy flow

**Plan**: Prisma 8 Migration
**Phase**: 3
**Task ID (phase-local)**: task-07
**Task Path**: phase-3/task-07-migration-ownership
**Spec References**: Story 3 (P2), FR-004
**Depends On**: `phase-2/task-04-simple-repositories`, `phase-2/task-05-licensee-user-contact`, `phase-2/task-06-room-message-maintenance`
**JIRA**: N/A

## Objective

Prepare and document the switch from `prisma7 migrate` to v8 `db sign` / `db migrate` / `db verify`, and update scripts, CI and docs.

## Context

Guide phase 4. `prisma db sign` must run on every existing database (dev, staging, production); empty databases skip it. After handover, schema changes follow: `contract emit`, `migration plan --name <name>`, `db migrate`, `db verify`. Callers of migrate today: `Procfile` release, `start-combined.sh`, `.github/workflows/config.yml`, `Dockerfile`, and `docs/kb/features/deploy-heroku|fly|ecs.md`. DB-CHANGING COMMANDS ARE NEVER RUN BY THE AGENT; this task only writes instructions and edits files. Alan runs them.

Guide: https://www.prisma.io/docs/guides/upgrade-prisma-orm/postgresql-incremental

## Before You Start

- [ ] Verify branch `plan/prisma-8-migration/phase-3/task-07-migration-ownership` is created from the plan base branch (`main`) and up to date
- [ ] Verify every task in `Depends On` is `complete` or `adapted` in its `status.md`
- [ ] Check this task's `status.md` — if already `in-progress` or `complete`, stop and investigate
- [ ] Read the `prisma-8` skill (`.claude/skills/prisma-8`) and `docs/kb/README.md` for matching docs
- [ ] Check `docs/kb/ai-patterns/mistake-log.md` (ESM/CJS under Jest, real lint command, characterization tests first)
- [ ] Mark this task `in-progress` in `status.md`

## File Ownership

| File | Action | Notes |
|------|--------|-------|
| `package.json` | modify | add `prisma8:migrate` / verify scripts; remove `prisma7 migrate` ones |
| `Procfile` | modify | release command |
| `start-combined.sh` | modify | migrate command |
| `.github/workflows/config.yml` | modify | migrate/verify steps |
| `Dockerfile` | modify | copy the new config and migration folder |
| `docs/kb/features/deploy-heroku.md` | modify | commands |
| `docs/kb/features/deploy-fly.md` | modify | commands |
| `docs/kb/features/deploy-ecs.md` | modify | commands |
| `docs/kb/ai-patterns/prisma-8-handover.md` | create | runbook: per-environment sign/verify steps and rollback |

### Do NOT Modify

- `src/**` repository code

## Implementation Steps

1. Write the runbook with exact commands per environment and a rollback note (the `_prisma_migrations` table may stay).
2. Update scripts, CI and Dockerfile; this touches more than 5 files, which is flagged for approval in the PR description.
3. Ask Alan to run `db sign` on dev first, then staging, then production; record each result in `status.md`.

## Testing

Existing specs (`*.prisma.spec.ts`, controller specs) are the acceptance harness for this migration; no new pending stubs are generated because the spec scenarios describe parity with current behaviour. Tests must assert returned values, not only that calls were made.

**Spec scenarios covered**:
- [ ] CI workflow runs `db verify` green against the CI database
- [ ] `yarn run build` passes
- [ ] Dry-read of the runbook by Alan

**Additional verification**:
- [ ] Run the real lint command (`npx eslint .` on the touched areas) and confirm exit status 0
- [ ] Existing tests still pass (`npx jest`)
- [ ] `pre-commit-check` passes

## Documentation / KB Updates

- [ ] Update the three deploy docs and run `check-kb-index`.
- [ ] If KB files change, run `check-kb-index`

## Completion Criteria

- [ ] All items under Testing pass
- [ ] No schema or DB changes were executed by the agent; any required DB command was handed to Alan as instructions
- [ ] Documentation / KB updates completed or explicitly marked not needed
- [ ] Status updated in `status.md`
