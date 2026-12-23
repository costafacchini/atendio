# Task: Remove Prisma 7 packages, config and generated client

**Plan**: Prisma 8 Migration
**Phase**: 4
**Task ID (phase-local)**: task-08
**Task Path**: phase-4/task-08-remove-v7
**Spec References**: Story 4 (P2), FR-002
**Depends On**: `phase-3/task-07-migration-ownership`
**JIRA**: N/A

## Objective

Delete every Prisma 7 artifact once nothing imports it.

## Context

Guide phase 5. Removing code requires approval per CLAUDE.md. Targets: `@prisma/prisma7`, `@prisma/client`, `@prisma/adapter-pg`, `prisma7.config.ts`, `generated/prisma`, `prisma/migrations`, `getPrismaClient`, the v7 `prisma7 generate` step in `build`, the `generated/prisma` entry in `tsconfig.json`, and the `generator client` block in `prisma/schema.prisma` (ignored by v8). Keep `prisma/schema.prisma` itself.

Guide: https://www.prisma.io/docs/guides/upgrade-prisma-orm/postgresql-incremental

## Before You Start

- [ ] Verify branch `plan/prisma-8-migration/phase-4/task-08-remove-v7` is created from the plan base branch (`main`) and up to date
- [ ] Verify every task in `Depends On` is `complete` or `adapted` in its `status.md`
- [ ] Check this task's `status.md` — if already `in-progress` or `complete`, stop and investigate
- [ ] Read the `prisma-8` skill (`.claude/skills/prisma-8`) and `docs/kb/README.md` for matching docs
- [ ] Check `docs/kb/ai-patterns/mistake-log.md` (ESM/CJS under Jest, real lint command, characterization tests first)
- [ ] Mark this task `in-progress` in `status.md`

## File Ownership

| File | Action | Notes |
|------|--------|-------|
| `package.json` | modify | remove v7 packages and scripts |
| `yarn.lock` | modify | lockfile |
| `prisma7.config.ts` | delete | no longer used |
| `prisma/migrations/` | delete | history moved to v8 migrations |
| `generated/prisma/` | delete | v7 client |
| `src/config/postgres.ts` | modify | remove v7 client |
| `tsconfig.json` | modify | drop `generated/prisma` |
| `Dockerfile` | modify | drop v7 config copy |

### Do NOT Modify

- `prisma/schema.prisma` data model

## Implementation Steps

1. `grep -rn "generated/prisma\b\|@prisma/client\|adapter-pg\|prisma7" .` must be empty before deleting (outside `.plans` and docs history).
2. Get explicit approval for the deletions, then remove.
3. Run `yarn run build`, `npx tsc --noEmit`, `npx jest`.

## Testing

Existing specs (`*.prisma.spec.ts`, controller specs) are the acceptance harness for this migration; no new pending stubs are generated because the spec scenarios describe parity with current behaviour. Tests must assert returned values, not only that calls were made.

**Spec scenarios covered**:
- [ ] Zero `@prisma/client` imports remain
- [ ] `yarn run build`, `npx tsc --noEmit`, `npx jest` pass

**Additional verification**:
- [ ] Run the real lint command (`npx eslint .` on the touched areas) and confirm exit status 0
- [ ] Existing tests still pass (`npx jest`)
- [ ] `pre-commit-check` passes

## Documentation / KB Updates

- [ ] Update docs that still mention `prisma7`.
- [ ] If KB files change, run `check-kb-index`

## Completion Criteria

- [ ] All items under Testing pass
- [ ] No schema or DB changes were executed by the agent; any required DB command was handed to Alan as instructions
- [ ] Documentation / KB updates completed or explicitly marked not needed
- [ ] Status updated in `status.md`
