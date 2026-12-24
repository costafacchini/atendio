# Plan: Prisma 8 Migration

**Status**: complete
**Created**: 2026-12-23
**Last Updated**: 2026-12-24
**Assigned Dev**: Alan
**PR Strategy**: single
**Spec**: [spec.md](spec.md) — 4 user stories · 8 acceptance scenarios · 4 success criteria

## Objective

Move the application from Prisma ORM 7 (`@prisma/client` + `@prisma/adapter-pg`, currently behind the `@prisma/prisma7` compat CLI) to Prisma ORM 8 (contract + `db.orm` API), following the incremental PostgreSQL guide, and remove every Prisma 7 artifact.

## Scope

### In Scope
- Prisma 8 packages, `prisma.config.ts`, contract emit
- tsconfig/Jest changes needed to load the v8 runtime
- v8 client factory in `src/config/postgres.ts`
- All 11 repositories and `schedule-maintence.ts`
- Migration ownership handover (`db sign`, `db migrate`, `db verify`), scripts, CI, Dockerfile, deploy docs
- Removal of Prisma 7 packages, config, generated client and migration folder

### Out of Scope
- Schema/data-model changes — the migration must be behaviour-neutral
- `RepositoryMemory` implementations — unchanged
- Controllers, use cases and routes — public repository interfaces stay identical
- Prisma Compute / Prisma Postgres hosting — not requested

## Kill Criteria

- If the v8 runtime cannot load under tsc/node and Jest without large changes (task-02) — stop and choose between nodenext, a Jest ESM transform, or an import wrapper
- If any repository cannot reach parity (results differ from v7 on the same fixture) — stop and report before continuing
- If `prisma db sign` fails on any environment — stop; do not proceed to v7 removal
- If `contract.json` emit requires a schema change — stop and assess

## Phases

| Phase | Name | Tasks | Dependencies | Description |
|-------|------|-------|--------------|-------------|
| 1 | Foundation | task-01, task-02, task-03 | None | v8 packages, module-system spike, client factory |
| 2 | Repositories | task-10, task-04, task-05, task-06 | Phase 1 | Shared translator first (task-10), then port repositories with parity tests (04-06 are parallel) |
| 3 | Ownership handover | task-07 | Phase 2 | `db sign`, deploy scripts, CI, docs |
| 4 | Cleanup | task-08, task-09 | Phase 3 | Remove v7, final verification |

## Task Summary

| Task Path | Title | Phase | Status | Depends On |
|-----------|-------|-------|--------|------------|
| phase-1/task-01-v8-packages-contract | Install Prisma 8 packages and emit the contract | 1 | complete | — |
| phase-1/task-02-module-system-spike | Spike: make the contract importable under CJS + Jest | 1 | complete | phase-1/task-01-v8-packages-contract |
| phase-1/task-03-v8-client-factory | Add the v8 client factory next to the v7 one | 1 | complete | phase-1/task-02-module-system-spike |
| phase-2/task-10-repository-translator | Translate Prisma 7 where/data in the PrismaRepository base class | 2 | complete | phase-1/task-03-v8-client-factory |
| phase-2/task-04-simple-repositories | Migrate body, whatsappsession, inbox, department, template, trigger repositories | 2 | complete | phase-2/task-10-repository-translator |
| phase-2/task-05-licensee-user-contact | Migrate licensee, user, contact repositories | 2 | complete | phase-2/task-10-repository-translator |
| phase-2/task-06-room-message-maintenance | Migrate room, message repositories and schedule-maintence | 2 | complete | phase-2/task-10-repository-translator |
| phase-3/task-07-migration-ownership | Hand over migration ownership (db sign) and update deploy flow | 3 | complete | phase-2/task-04-simple-repositories, phase-2/task-05-licensee-user-contact, phase-2/task-06-room-message-maintenance |
| phase-4/task-08-remove-v7 | Remove Prisma 7 packages, config and generated client | 4 | complete | phase-3/task-07-migration-ownership |
| phase-4/task-09-final-verification | Final verification, KB and mistake-log review | 4 | complete | phase-4/task-08-remove-v7 |

## Branch Convention

Pattern: `plan/prisma-8-migration/{task-path}`

Base branch: main. PR Strategy is `single`: task branches merge into one integration branch and one PR is opened at the end.

## Key Files

| File/Directory | Relevance |
|----------------|-----------|
| `src/config/postgres.ts` | v7 client factory, add v8 `getDb()` |
| `src/app/repositories/*.ts` | all data access (11 repositories, ~1,570 lines) |
| `src/app/repositories/*.prisma.spec.ts` | parity harness |
| `prisma/schema.prisma` | contract source (`prisma7Schema`) |
| `prisma7.config.ts`, `prisma.config.ts` | v7 and v8 configs |
| `tsconfig.json`, `jest.config.mjs`, `babel.config.json` | module-system compatibility |
| `Procfile`, `start-combined.sh`, `Dockerfile`, `.github/workflows/config.yml` | migration commands |
| `docs/kb/features/deploy-*.md` | deploy docs to update |

## Risks

- ESM-only runtime under CJS tsc output and babel-jest — task-02 spike is the gate
- `message.ts` raw SQL and analytics aggregates may differ subtly — characterization tests first
- `db sign` on production is irreversible in practice — Alan runs it, dev and staging first
- Json fields and optional DateTime handling may change shape — assert return values in parity tests
- Renovate will keep proposing `prisma` bumps — keep `renovate.json` aligned during the migration

## Success Criteria

- [x] `yarn run build`, `npx tsc --noEmit` and `npx jest` pass (134 suites / 2850 tests with RUN_POSTGRES_TESTS=1 on the test DB)
- [~] `npx prisma db verify` clean on the test DB; the user runs `db sign` / `db verify` on `ecomanda_delivery` (not in production anymore)
- [x] Zero `@prisma/client`, `@prisma/adapter-pg`, `@prisma/prisma7` references remain
- [x] Deploy docs and scripts match the real commands
- [x] Required KB / documentation updates are complete
- [x] No regressions in existing functionality

## References

- **Guide**: https://www.prisma.io/docs/guides/upgrade-prisma-orm/postgresql-incremental
- **JIRA Epic**: N/A
- **Related Plans**: [mongo-to-postgres](../mongo-to-postgres/overview.md), [prisma-dashboard-rooms](../prisma-dashboard-rooms/overview.md)
