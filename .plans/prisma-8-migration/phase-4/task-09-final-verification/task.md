# Task: Final verification, KB and mistake-log review

**Plan**: Prisma 8 Migration
**Phase**: 4
**Task ID (phase-local)**: task-09
**Task Path**: phase-4/task-09-final-verification
**Spec References**: Story 4 (P2), SC-001..SC-004
**Depends On**: `phase-4/task-08-remove-v7`
**JIRA**: N/A

## Objective

Run the full verification loop, confirm environments are verified, and capture learnings.

## Context

Use the `verification-loop` skill. Confirm with Alan that `npx prisma db verify` is clean on every environment. Review the mistake log for patterns hit during the plan.

Guide: https://www.prisma.io/docs/guides/upgrade-prisma-orm/postgresql-incremental

## Before You Start

- [ ] Verify branch `plan/prisma-8-migration/phase-4/task-09-final-verification` is created from the plan base branch (`main`) and up to date
- [ ] Verify every task in `Depends On` is `complete` or `adapted` in its `status.md`
- [ ] Check this task's `status.md` — if already `in-progress` or `complete`, stop and investigate
- [ ] Read the `prisma-8` skill (`.claude/skills/prisma-8`) and `docs/kb/README.md` for matching docs
- [ ] Check `docs/kb/ai-patterns/mistake-log.md` (ESM/CJS under Jest, real lint command, characterization tests first)
- [ ] Mark this task `in-progress` in `status.md`

## File Ownership

| File | Action | Notes |
|------|--------|-------|
| `docs/kb/` | modify | final notes and index |
| `.plans/prisma-8-migration/overview.md` | modify | status, success criteria |
| `.plans/README.md` | modify | move to completed |

### Do NOT Modify

- application source code

## Implementation Steps

1. Run `verification-loop`.
2. Update KB and run `check-kb-index`.
3. Mark plan complete once Done-When criteria are all checked.

## Testing

Existing specs (`*.prisma.spec.ts`, controller specs) are the acceptance harness for this migration; no new pending stubs are generated because the spec scenarios describe parity with current behaviour. Tests must assert returned values, not only that calls were made.

**Spec scenarios covered**:
- [ ] `verification-loop` report is PASS
- [ ] `prisma db verify` clean on dev, staging, production (reported by Alan)

**Additional verification**:
- [ ] Run the real lint command (`npx eslint .` on the touched areas) and confirm exit status 0
- [ ] Existing tests still pass (`npx jest`)
- [ ] `pre-commit-check` passes

## Documentation / KB Updates

- [ ] Run `document-solution` for non-obvious Prisma 8 findings.
- [ ] If KB files change, run `check-kb-index`

## Completion Criteria

- [ ] All items under Testing pass
- [ ] No schema or DB changes were executed by the agent; any required DB command was handed to Alan as instructions
- [ ] Documentation / KB updates completed or explicitly marked not needed
- [ ] Status updated in `status.md`
