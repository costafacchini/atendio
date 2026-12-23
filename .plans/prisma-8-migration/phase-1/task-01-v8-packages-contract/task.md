# Task: Install Prisma 8 packages and emit the contract

**Plan**: Prisma 8 Migration
**Phase**: 1
**Task ID (phase-local)**: task-01
**Task Path**: phase-1/task-01-v8-packages-contract
**Spec References**: Story 1 (P1), FR-003, FR-004
**Depends On**: None
**JIRA**: N/A

## Objective

Add the Prisma 8 packages next to the Prisma 7 compat CLI, create the v8 config and emit `contract.json` / `contract.d.ts` from `prisma/schema.prisma`.

## Context

Guide phase 2. The app runs on v7 through `@prisma/prisma7` (`prisma7.config.ts`, commit 4e3b2cf8). The v8 `prisma` binary must coexist with `prisma7` and the existing `generated/prisma` client. Version rule from CLAUDE.md: look up current versions with `npm show` before installing; the CLI and every `@prisma/orm-*` package must share the same major.minor (8.0.x).

Guide: https://www.prisma.io/docs/guides/upgrade-prisma-orm/postgresql-incremental

## Before You Start

- [ ] Verify branch `plan/prisma-8-migration/phase-1/task-01-v8-packages-contract` is created from the plan base branch (`main`) and up to date
- [ ] Verify every task in `Depends On` is `complete` or `adapted` in its `status.md`
- [ ] Check this task's `status.md` — if already `in-progress` or `complete`, stop and investigate
- [ ] Read the `prisma-8` skill (`.claude/skills/prisma-8`) and `docs/kb/README.md` for matching docs
- [ ] Check `docs/kb/ai-patterns/mistake-log.md` (ESM/CJS under Jest, real lint command, characterization tests first)
- [ ] Mark this task `in-progress` in `status.md`

## File Ownership

| File | Action | Notes |
|------|--------|-------|
| `package.json` | modify | add `prisma` and `@prisma/orm-*` packages, `temporal-polyfill`, `@types/pg`; add `prisma8:*` scripts |
| `yarn.lock` | modify | lockfile |
| `prisma.config.ts` | create | `definePrismaConfig` with `prisma7Schema(...)`, output `generated/prisma8`, oldest PostgreSQL version in use |
| `.gitignore` | modify | decide whether `generated/prisma8` is committed (match how `generated/prisma` is handled) |

### Do NOT Modify

- `src/**` — no application code changes in this task
- `tsconfig.json`, `jest.config.mjs`, `babel.config.json` — owned by task-02

## Implementation Steps

1. Run `npm show prisma version` and `npm show @prisma/orm-postgres version`; confirm both are 8.0.x. Check `pg` >= 8.22 and `@types/pg` >= 8.20 (repo has `pg` 8.23.1). NEW DEPENDENCIES: list them and get approval before installing.
2. `yarn add -D prisma@<ver>` and `yarn add @prisma/orm-postgres @prisma/orm-framework @prisma/orm-family-sql @prisma/orm-target-postgres @prisma/orm-toolchain temporal-polyfill` at the looked-up versions (do not pin from memory).
3. Create `prisma.config.ts` per the guide. Confirm the oldest Postgres version in dev/staging/prod and use the matching `postgres15..18` capability spread.
4. Run `npx prisma contract emit`; confirm `generated/prisma8/contract.json` and `contract.d.ts` exist. This command does not touch the database.
5. Confirm `yarn run build` still works (it uses `prisma7 generate`) and `npx prisma7 migrate status` is unchanged.

## Testing

Existing specs (`*.prisma.spec.ts`, controller specs) are the acceptance harness for this migration; no new pending stubs are generated because the spec scenarios describe parity with current behaviour. Tests must assert returned values, not only that calls were made.

**Spec scenarios covered**:
- [ ] `yarn run build` passes
- [ ] `npx jest` passes (no source change expected)
- [ ] `npx prisma contract emit` exits 0

**Additional verification**:
- [ ] Run the real lint command (`npx eslint .` on the touched areas) and confirm exit status 0
- [ ] Existing tests still pass (`npx jest`)
- [ ] `pre-commit-check` passes

## Documentation / KB Updates

- [ ] No KB/doc updates required until task-09.
- [ ] If KB files change, run `check-kb-index`

## Completion Criteria

- [ ] All items under Testing pass
- [ ] No schema or DB changes were executed by the agent; any required DB command was handed to Alan as instructions
- [ ] Documentation / KB updates completed or explicitly marked not needed
- [ ] Status updated in `status.md`
