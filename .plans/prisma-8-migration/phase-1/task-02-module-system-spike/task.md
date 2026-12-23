# Task: Spike: make the contract importable under CJS + Jest

**Plan**: Prisma 8 Migration
**Phase**: 1
**Task ID (phase-local)**: task-02
**Task Path**: phase-1/task-02-module-system-spike
**Spec References**: Story 1 (P1), FR-003
**Depends On**: `phase-1/task-01-v8-packages-contract`
**JIRA**: N/A

## Objective

Prove that `@prisma/orm-postgres` runtime and the contract JSON load under this repo's `tsc` CommonJS output and `babel-jest`, and fix tsconfig/Jest accordingly. This is the plan's decision gate.

## Context

`package.json` has `"type": "module"` but `tsconfig.json` uses `module: CommonJS` / `moduleResolution: node10`, and `build` writes `dist/package.json` as `{"type":"commonjs"}`. The guide requires `module`/`moduleResolution: nodenext` for tsc output run by node, and says to drop the `with { type: "json" }` import attribute in the non-ESM case. Jest uses `babel-jest` (CJS) with a `transformIgnorePatterns` allow-list. Mistake log 2026-04-21: ESM-only packages broke Jest when adopted without checking the transform pipeline.

Guide: https://www.prisma.io/docs/guides/upgrade-prisma-orm/postgresql-incremental

## Before You Start

- [ ] Verify branch `plan/prisma-8-migration/phase-1/task-02-module-system-spike` is created from the plan base branch (`main`) and up to date
- [ ] Verify every task in `Depends On` is `complete` or `adapted` in its `status.md`
- [ ] Check this task's `status.md` — if already `in-progress` or `complete`, stop and investigate
- [ ] Read the `prisma-8` skill (`.claude/skills/prisma-8`) and `docs/kb/README.md` for matching docs
- [ ] Check `docs/kb/ai-patterns/mistake-log.md` (ESM/CJS under Jest, real lint command, characterization tests first)
- [ ] Mark this task `in-progress` in `status.md`

## File Ownership

| File | Action | Notes |
|------|--------|-------|
| `tsconfig.json` | modify | `nodenext` settings, `resolveJsonModule`, include `generated/prisma8` |
| `jest.config.mjs` | modify | only if a transform or `moduleNameMapper` entry is needed |
| `babel.config.json` | modify | only if needed |
| `src/config/__spike__/` | create | throwaway probe, deleted before the task completes |

### Do NOT Modify

- `package.json` — owned by task-01
- `src/config/postgres.ts` — owned by task-03

## Implementation Steps

1. Write a throwaway probe importing `postgres` from `@prisma/orm-postgres/runtime`, `contractFromJson` from `@prisma/orm-postgres/static`, and the emitted JSON.
2. Run it through `tsc` + `node dist/...` and through a throwaway Jest spec.
3. If tsconfig must move to `nodenext`, run `npx tsc --noEmit` and fix only what the setting breaks (relative import extensions are NOT required in the non-ESM case). Record every deviation.
4. KILL CRITERION: if the runtime cannot load under both tsc/node and Jest without large changes, stop and report options to Alan (nodenext migration vs Jest ESM transform vs dynamic import wrapper).
5. Delete the probe. Record the final tsconfig/Jest decision in `status.md`.

## Testing

Existing specs (`*.prisma.spec.ts`, controller specs) are the acceptance harness for this migration; no new pending stubs are generated because the spec scenarios describe parity with current behaviour. Tests must assert returned values, not only that calls were made.

**Spec scenarios covered**:
- [ ] Probe loads under `node dist` and under Jest (then deleted)
- [ ] `npx tsc --noEmit` clean
- [ ] Full `npx jest` and `yarn run build` pass

**Additional verification**:
- [ ] Run the real lint command (`npx eslint .` on the touched areas) and confirm exit status 0
- [ ] Existing tests still pass (`npx jest`)
- [ ] `pre-commit-check` passes

## Documentation / KB Updates

- [ ] Add a short KB note in `docs/kb/` about the module-system decision (run `document-solution`, then `check-kb-index`).
- [ ] If KB files change, run `check-kb-index`

## Completion Criteria

- [ ] All items under Testing pass
- [ ] No schema or DB changes were executed by the agent; any required DB command was handed to Alan as instructions
- [ ] Documentation / KB updates completed or explicitly marked not needed
- [ ] Status updated in `status.md`
