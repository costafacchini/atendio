# Status: Migrate body, whatsappsession, inbox, department, template, trigger repositories

**Current Status**: complete
**Last Updated**: 2026-12-23
**Agent**: —
**Branch**: feat/prisma-8-migration
**PR**: —

## Status History

| Timestamp | Status | Agent | Notes |
|-----------|--------|-------|-------|
| 2026-12-23 | not-started | — | Task created |
| 2026-12-23 | complete | Claude | body/whatsappsession/inbox needed only collection() (task-10); department.findIds uses jsonb @> via fns.raw; template/trigger findMany use new findPaged helper; added 6 characterization tests; 31 specs pass on test DB |

## Blockers

None

## Artifacts

None

## Adaptations

None
