# Task: Translate Prisma 7 where/data in the PrismaRepository base class

**Plan**: Prisma 8 Migration
**Phase**: 2
**Task ID (phase-local)**: task-10
**Task Path**: phase-2/task-10-repository-translator
**Spec References**: Story 2 (P1), FR-002, FR-005
**Depends On**: `phase-1/task-03-v8-client-factory`
**JIRA**: N/A

## Objective

Move the shared CRUD of `PrismaRepository` (`findFirst`, `find`, `count`, `create`, `update`, `updateMany`, `delete`, `save`) to the Prisma 8 ORM, with a translator that turns the Prisma 7 style `where` objects callers already pass into v8 predicates.

## Context

Added during execution (adaptation of the plan): all 11 repositories extend `PrismaRepository`, and callers pass Prisma 7 style where objects (`contains` + `mode: 'insensitive'`, `in`/`notIn`, `not`, `gt`/`lt`, `$gt`/`$lt`, `OR`/`AND`/`NOT`). The v8 object `where` only does equality and rejects `undefined`, so a translator is required before any repository can migrate. Tasks 04-06 depend on it.

## File Ownership

| File | Action | Notes |
|------|--------|-------|
| `src/app/repositories/prismaWhere.ts` | create | `buildPredicate(params, fks)` |
| `src/app/repositories/prismaWhere.prisma.spec.ts` | create | integration tests against the test database |
| `src/app/repositories/repository.ts` | modify | `collection()`, `filtered()`, CRUD on v8, `toData` drops `undefined` |
| `src/app/repositories/{body,contact,department,inbox,licensee,message,room,template,trigger,user,whatsappsession}.ts` | modify | add one-line `collection()` only |

### Do NOT Modify

- Repository-specific queries that use `delegate()` / `getPrismaClient()` — owned by task-04, task-05, task-06

## Implementation Steps

1. Write `buildPredicate` covering equality, null, in/notIn, not, range operators (Prisma and `$` spellings), contains/startsWith/endsWith with escaped wildcards and insensitive mode, OR/AND/NOT.
2. Skip `undefined` values (Prisma 7 behaviour); throw with the offending value on an empty `OR`/`AND` list.
3. Switch the base CRUD to `collection()`; empty params use `where(all())` to match every row as before.
4. Add `collection()` to all 11 repositories.

## Testing

**Spec scenarios covered**:
- [x] Equality, null, undefined skipping, in/notIn/not, ranges, text operators, OR/AND/NOT, unknown field, empty OR — `prismaWhere.prisma.spec.ts` (9 tests)
- [x] All 11 existing `*.prisma.spec.ts` suites pass unchanged on the v8 base CRUD (116 tests against `atendio_v8_test`)

**Additional verification**:
- [x] `npx tsc --noEmit`, lint on touched files, full `npx jest`

## Documentation / KB Updates

- [x] No KB/doc updates required (module-system note already covers imports)

## Completion Criteria

- [x] Base CRUD runs on v8 with identical results in the existing integration specs
- [x] Status updated in `status.md`
