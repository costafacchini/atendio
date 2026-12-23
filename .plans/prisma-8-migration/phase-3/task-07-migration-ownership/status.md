# Status: Hand over migration ownership (db sign) and update deploy flow

**Current Status**: complete
**Last Updated**: 2026-12-23
**Agent**: —
**Branch**: feat/prisma-8-migration
**PR**: —

## Status History

| Timestamp | Status | Agent | Notes |
|-----------|--------|-------|-------|
| 2026-12-23 | not-started | — | Task created |
| 2026-12-23 | complete | Claude | Alan ran `prisma db sign` on atendio_v8_test; baseline planned offline (`migrations/app/20261223T2338_baseline`); `db migrate --dry-run` and `db verify` clean; scripts, Procfile, start-combined, Dockerfile, CI and deploy docs now use `prisma db migrate` |

## Blockers

None

## Artifacts

None

## Adaptations

### Deviation 1: no staging/production
- **Task file said**: run `db sign` on dev, staging and production
- **Reality**: the app is no longer in production; only local Docker databases exist
- **Action taken**: signed `atendio_v8_test` (done by Alan). `ecomanda_delivery` still needs `npx prisma db sign` before the `.env` is pointed back at it (unsigned databases work but warn on connect)

### Deviation 2: migrations location and runbook
- The v8 migrations are in `migrations/` at the repo root, not `prisma/migrations`; the runbook is `docs/kb/architecture/prisma-8-migrations.md` instead of `docs/kb/ai-patterns/prisma-8-handover.md`

### Not verified
- `prisma db migrate` on an EMPTY database (what CI does) was not run; it writes to a database, so Alan should run it once against a new empty database
