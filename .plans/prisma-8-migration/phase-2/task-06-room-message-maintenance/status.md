# Status: Migrate room, message repositories and schedule-maintence

**Current Status**: complete
**Last Updated**: 2026-12-23
**Agent**: —
**Branch**: feat/prisma-8-migration
**PR**: —

## Status History

| Timestamp | Status | Agent | Notes |
|-----------|--------|-------|-------|
| 2026-12-23 | not-started | — | Task created |
| 2026-12-23 | complete | Claude | room, message and schedule-maintence on v8; raw SQL via new rawSql.ts composer; 25 value-asserting integration tests added; full suite 2850 passed (integration included) |

## Blockers

None

## Artifacts

None

## Adaptations

### Deviation 1: raw SQL composer
- **Task file said**: map each raw query to `db.sql` / `db.query`
- **Reality**: the v8 raw lane (`db.raw.sql`) has no nested fragments and needs explicit parameter codecs
- **Action taken**: added `src/app/repositories/rawSql.ts` (`sql`, `trustedSql`, `emptySql`, `intList`, `queryRows`) with its own integration spec; `ANY(${ids})` became `IN (${intList(ids)})`

### Deviation 2: NOT semantics verified against v7
- Compared Prisma 7 and the translator on NULL `text` rows for `NOT`, `NOT AND` and `{not}`; results are identical (NULL text rows are excluded by the system-close filter on both)

### Note
- `schedule-maintence.ts` is a process-exiting script with no test; typechecked only
