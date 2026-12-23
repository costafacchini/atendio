# Task: Add the v8 client factory next to the v7 one

**Plan**: Prisma 8 Migration
**Phase**: 1
**Task ID (phase-local)**: task-03
**Task Path**: phase-1/task-03-v8-client-factory
**Spec References**: Story 1 (P1), FR-001, FR-005
**Depends On**: `phase-1/task-02-module-system-spike`
**JIRA**: N/A

## Objective

Expose a lazily created v8 `db` (and `contract`) from `src/config/postgres.ts` with connect/disconnect parity, while leaving `getPrismaClient()` untouched.

## Context

`src/config/postgres.ts` currently exports `getPrismaClient`, `connectPostgres`, `disconnectPostgres` using `PrismaPg` from `@prisma/adapter-pg` and `generated/prisma/client`. Guide phase 3 shows `postgres({ url, contract })`. Reuse `DATABASE_URL`; no new env names (no magic strings).

Guide: https://www.prisma.io/docs/guides/upgrade-prisma-orm/postgresql-incremental

## Before You Start

- [ ] Verify branch `plan/prisma-8-migration/phase-1/task-03-v8-client-factory` is created from the plan base branch (`main`) and up to date
- [ ] Verify every task in `Depends On` is `complete` or `adapted` in its `status.md`
- [ ] Check this task's `status.md` — if already `in-progress` or `complete`, stop and investigate
- [ ] Read the `prisma-8` skill (`.claude/skills/prisma-8`) and `docs/kb/README.md` for matching docs
- [ ] Check `docs/kb/ai-patterns/mistake-log.md` (ESM/CJS under Jest, real lint command, characterization tests first)
- [ ] Mark this task `in-progress` in `status.md`

## File Ownership

| File | Action | Notes |
|------|--------|-------|
| `src/config/postgres.ts` | modify | add `getDb()`; extend connect/disconnect to cover it |
| `src/config/postgres.spec.ts` | create | behaviour tests with a named fake driver |

### Do NOT Modify

- `src/app/repositories/**` — owned by phase-2 tasks
- `tsconfig.json` — owned by task-02

## Implementation Steps

1. Read the existing connect/disconnect flow and its callers (`server.ts`, `worker.ts`, `schedule-*.ts`).
2. Add a lazily created `getDb()` mirroring `getPrismaClient()`; keep functions 4-20 lines.
3. Extend `connectPostgres`/`disconnectPostgres` so both clients open and close; log with the existing `logger`.
4. Add tests asserting singleton behaviour and that disconnect resets state.

## Testing

Existing specs (`*.prisma.spec.ts`, controller specs) are the acceptance harness for this migration; no new pending stubs are generated because the spec scenarios describe parity with current behaviour. Tests must assert returned values, not only that calls were made.

**Spec scenarios covered**:
- [ ] `getDb()` returns the same instance on repeated calls
- [ ] `disconnectPostgres()` closes both clients and allows re-creation
- [ ] Existing prisma specs still pass

**Additional verification**:
- [ ] Run the real lint command (`npx eslint .` on the touched areas) and confirm exit status 0
- [ ] Existing tests still pass (`npx jest`)
- [ ] `pre-commit-check` passes

## Documentation / KB Updates

- [ ] No KB/doc updates required.
- [ ] If KB files change, run `check-kb-index`

## Completion Criteria

- [ ] All items under Testing pass
- [ ] No schema or DB changes were executed by the agent; any required DB command was handed to Alan as instructions
- [ ] Documentation / KB updates completed or explicitly marked not needed
- [ ] Status updated in `status.md`
