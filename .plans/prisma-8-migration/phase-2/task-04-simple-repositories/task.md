# Task: Migrate body, whatsappsession, inbox, department, template, trigger repositories

**Plan**: Prisma 8 Migration
**Phase**: 2
**Task ID (phase-local)**: task-04
**Task Path**: phase-2/task-04-simple-repositories
**Spec References**: Story 2 (P1), FR-002, FR-005
**Depends On**: `phase-2/task-10-repository-translator`
**JIRA**: N/A

## Objective

Port the six smaller repositories to the v8 ORM API with identical public behaviour.

## Context

Files total about 360 lines (`body` 27, `whatsappsession` 27, `inbox` 33, `department` 59, `template` 99, `trigger` 114). `department` filters on a JSON array (see plan `prisma-dashboard-rooms` task-04). Translation table is in the guide phase 3: `findMany` becomes `db.orm.public.Model...all()`, `create(data)` becomes `Model.create(body)`, cursor pagination drops `skip: 1`. Consult the `prisma-8` skill reference before writing queries.

Guide: https://www.prisma.io/docs/guides/upgrade-prisma-orm/postgresql-incremental

## Before You Start

- [ ] Verify branch `plan/prisma-8-migration/phase-2/task-04-simple-repositories` is created from the plan base branch (`main`) and up to date
- [ ] Verify every task in `Depends On` is `complete` or `adapted` in its `status.md`
- [ ] Check this task's `status.md` — if already `in-progress` or `complete`, stop and investigate
- [ ] Read the `prisma-8` skill (`.claude/skills/prisma-8`) and `docs/kb/README.md` for matching docs
- [ ] Check `docs/kb/ai-patterns/mistake-log.md` (ESM/CJS under Jest, real lint command, characterization tests first)
- [ ] Mark this task `in-progress` in `status.md`

## File Ownership

| File | Action | Notes |
|------|--------|-------|
| `src/app/repositories/body.ts` | modify | port to v8 |
| `src/app/repositories/whatsappsession.ts` | modify | port to v8 |
| `src/app/repositories/inbox.ts` | modify | port to v8 |
| `src/app/repositories/department.ts` | modify | port to v8 |
| `src/app/repositories/template.ts` | modify | port to v8 |
| `src/app/repositories/trigger.ts` | modify | port to v8 |
| `src/app/repositories/body.prisma.spec.ts` | modify | assert parity |
| `src/app/repositories/whatsappsession.prisma.spec.ts` | modify | assert parity |
| `src/app/repositories/inbox.prisma.spec.ts` | modify | assert parity |
| `src/app/repositories/department.prisma.spec.ts` | modify | assert parity |
| `src/app/repositories/template.prisma.spec.ts` | modify | assert parity |
| `src/app/repositories/trigger.prisma.spec.ts` | modify | assert parity |

### Do NOT Modify

- `src/app/repositories/licensee|user|contact|room|message.ts` — owned by task-05 / task-06
- `src/app/repositories/repository.ts` — shared base, read-only here unless task-05 owns the change

## Implementation Steps

1. Before editing, check each `*.prisma.spec.ts` covers every public method; add characterization tests first where it does not (mistake log 2026-04-22).
2. Port one repository at a time; keep method signatures and return shapes (Date vs string, Json fields) unchanged.
3. Run that repository's spec after each port.

## Testing

Existing specs (`*.prisma.spec.ts`, controller specs) are the acceptance harness for this migration; no new pending stubs are generated because the spec scenarios describe parity with current behaviour. Tests must assert returned values, not only that calls were made.

**Spec scenarios covered**:
- [ ] Each repository's `*.prisma.spec.ts` passes and asserts returned values, not just calls
- [ ] Json filter in `department` returns the same ids as before
- [ ] Full `npx jest` passes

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
