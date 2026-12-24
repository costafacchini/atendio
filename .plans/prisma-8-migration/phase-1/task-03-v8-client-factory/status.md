# Status: Add the v8 client factory next to the v7 one

**Current Status**: complete
**Last Updated**: 2026-12-23
**Agent**: —
**Branch**: feat/prisma-8-migration
**PR**: —

## Status History

| Timestamp | Status | Agent | Notes |
|-----------|--------|-------|-------|
| 2026-12-23 | not-started | — | Task created |
| 2026-12-23 | complete | Claude | Added getDb()/contract, connect/disconnect cover both clients, 5 specs; full jest 2698 passed, lint clean |

## Blockers

None

## Artifacts

None

## Adaptations

### Deviation 1: contract emit wired into build/CI
- **Task file said**: only touch `src/config/postgres.ts` and its spec
- **Reality**: `postgres.ts` now imports `generated/prisma8` (gitignored), so tsc, Jest and Docker need it emitted first
- **Action taken**: added `prisma contract emit` to `build`, `build:fly`, `typecheck` and a CI step in `.github/workflows/config.yml`

### Note
`npx jest <single-spec>` prints "Jest did not exit one second after the test run" for specs such as UsersQuery; reproduced on main's `postgres.ts`, so pre-existing.
