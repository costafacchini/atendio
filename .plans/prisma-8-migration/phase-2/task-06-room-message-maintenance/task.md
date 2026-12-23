# Task: Migrate room, message repositories and schedule-maintence

**Plan**: Prisma 8 Migration
**Phase**: 2
**Task ID (phase-local)**: task-06
**Task Path**: phase-2/task-06-room-message-maintenance
**Spec References**: Story 2 (P1), FR-002, FR-005
**Depends On**: `phase-2/task-10-repository-translator`
**JIRA**: N/A

## Objective

Port `room`, `message` and `schedule-maintence.ts`, including the raw SQL, `$transaction` and `Prisma.*` type usage (the riskiest code in the migration).

## Context

`message.ts` is 535 lines with 18 hits for `$queryRaw`/`$executeRaw`/`$transaction`/`Prisma.*`; `room.ts` has 2 and imports `Prisma` from `generated/prisma/client` (as does `message.ts`). `schedule-maintence.ts` calls `prisma.body.deleteMany`. v8 uses `db.sql` / `db.query` for raw SQL. Analytics queries (group by day/hour, averages) were added by plan `prisma-dashboard-rooms`. SPLIT THIS TASK in two (room + maintenance vs message) if it exceeds one session.

Guide: https://www.prisma.io/docs/guides/upgrade-prisma-orm/postgresql-incremental

## Before You Start

- [ ] Verify branch `plan/prisma-8-migration/phase-2/task-06-room-message-maintenance` is created from the plan base branch (`main`) and up to date
- [ ] Verify every task in `Depends On` is `complete` or `adapted` in its `status.md`
- [ ] Check this task's `status.md` — if already `in-progress` or `complete`, stop and investigate
- [ ] Read the `prisma-8` skill (`.claude/skills/prisma-8`) and `docs/kb/README.md` for matching docs
- [ ] Check `docs/kb/ai-patterns/mistake-log.md` (ESM/CJS under Jest, real lint command, characterization tests first)
- [ ] Mark this task `in-progress` in `status.md`

## File Ownership

| File | Action | Notes |
|------|--------|-------|
| `src/app/repositories/room.ts` | modify | port; replace `Prisma` type imports |
| `src/app/repositories/message.ts` | modify | port; raw SQL to v8 query builder |
| `schedule-maintence.ts` | modify | use v8 client |
| `src/app/repositories/room.prisma.spec.ts` | modify | assert parity |
| `src/app/repositories/message.prisma.spec.ts` | modify | assert parity |

### Do NOT Modify

- task-04 and task-05 repository files
- `DashboardController` / `RoomsController` — behaviour must be unchanged

## Implementation Steps

1. Inventory every raw query and `Prisma.*` usage in both files; map each to its v8 equivalent before editing.
2. Characterization tests first, especially analytics aggregates and scheduled-message queries.
3. Port `room`, then `message`, then `schedule-maintence.ts`.
4. Check timestamp handling: aggregates grouped by day/hour must keep identical time zone and bucket boundaries.

## Testing

Existing specs (`*.prisma.spec.ts`, controller specs) are the acceptance harness for this migration; no new pending stubs are generated because the spec scenarios describe parity with current behaviour. Tests must assert returned values, not only that calls were made.

**Spec scenarios covered**:
- [ ] Analytics aggregates return identical values to the v7 results on the same fixture
- [ ] Transactional paths roll back on error (asserted)
- [ ] `npx jest` for Dashboard and Rooms controllers passes

**Additional verification**:
- [ ] Run the real lint command (`npx eslint .` on the touched areas) and confirm exit status 0
- [ ] Existing tests still pass (`npx jest`)
- [ ] `pre-commit-check` passes

## Documentation / KB Updates

- [ ] Update any KB doc describing message/room analytics queries, if present.
- [ ] If KB files change, run `check-kb-index`

## Completion Criteria

- [ ] All items under Testing pass
- [ ] No schema or DB changes were executed by the agent; any required DB command was handed to Alan as instructions
- [ ] Documentation / KB updates completed or explicitly marked not needed
- [ ] Status updated in `status.md`
