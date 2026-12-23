# Task: Migrate licensee, user, contact repositories

**Plan**: Prisma 8 Migration
**Phase**: 2
**Task ID (phase-local)**: task-05
**Task Path**: phase-2/task-05-licensee-user-contact
**Spec References**: Story 2 (P1), FR-002, FR-005
**Depends On**: `phase-2/task-10-repository-translator`
**JIRA**: N/A

## Objective

Port the three core-entity repositories (about 550 lines) to the v8 ORM API.

## Context

`licensee` (109), `user` (191), `contact` (252). `contact` has the largest query surface (group/filters, pagination). Check for cursor pagination (`skip: 1`) and Json/optional-DateTime fields. If `repository.ts` base class needs a v8 hook, this task owns that change.

Guide: https://www.prisma.io/docs/guides/upgrade-prisma-orm/postgresql-incremental

## Before You Start

- [ ] Verify branch `plan/prisma-8-migration/phase-2/task-05-licensee-user-contact` is created from the plan base branch (`main`) and up to date
- [ ] Verify every task in `Depends On` is `complete` or `adapted` in its `status.md`
- [ ] Check this task's `status.md` — if already `in-progress` or `complete`, stop and investigate
- [ ] Read the `prisma-8` skill (`.claude/skills/prisma-8`) and `docs/kb/README.md` for matching docs
- [ ] Check `docs/kb/ai-patterns/mistake-log.md` (ESM/CJS under Jest, real lint command, characterization tests first)
- [ ] Mark this task `in-progress` in `status.md`

## File Ownership

| File | Action | Notes |
|------|--------|-------|
| `src/app/repositories/licensee.ts` | modify | port to v8 |
| `src/app/repositories/user.ts` | modify | port to v8 |
| `src/app/repositories/contact.ts` | modify | port to v8 |
| `src/app/repositories/repository.ts` | modify | only if a shared base change is required |
| `src/app/repositories/licensee.prisma.spec.ts` | modify | assert parity |
| `src/app/repositories/user.prisma.spec.ts` | modify | assert parity |
| `src/app/repositories/contact.prisma.spec.ts` | modify | assert parity |

### Do NOT Modify

- task-04 and task-06 repository files
- controllers and use cases — behaviour must be unchanged

## Implementation Steps

1. Characterization tests first for any uncovered public method.
2. Port `licensee`, then `user`, then `contact`; run each spec after.
3. Confirm no cursor pagination now shifts by one row.

## Testing

Existing specs (`*.prisma.spec.ts`, controller specs) are the acceptance harness for this migration; no new pending stubs are generated because the spec scenarios describe parity with current behaviour. Tests must assert returned values, not only that calls were made.

**Spec scenarios covered**:
- [ ] Each `*.prisma.spec.ts` passes with behavioural assertions
- [ ] `npx jest` for controllers that use these repositories passes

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
