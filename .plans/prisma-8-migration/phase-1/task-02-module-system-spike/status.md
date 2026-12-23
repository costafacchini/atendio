# Status: Spike: make the contract importable under CJS + Jest

**Current Status**: complete
**Last Updated**: 2026-12-23
**Agent**: —
**Branch**: feat/prisma-8-migration
**PR**: —

## Status History

| Timestamp | Status | Agent | Notes |
|-----------|--------|-------|-------|
| 2026-12-23 | not-started | — | Task created |
| 2026-12-23 | complete | Claude | Probe loaded under node (require of ESM, Node 26) and Jest. tsconfig `moduleResolution: bundler` + Jest ESM allow-list. Probe deleted. build, tsc and jest (2693 passed) green |

## Blockers

None

## Artifacts

None

## Adaptations

### Deviation 1: bundler instead of nodenext
- **Task file said**: guide recommends `nodenext` for tsc output run by node
- **Reality**: root package.json has `"type": "module"`, so `nodenext` would emit ESM while `dist/package.json` is commonjs
- **Action taken**: kept `module: CommonJS`, set `moduleResolution: bundler`; verified under tsc, node and Jest. Documented in `docs/kb/architecture/prisma-8-module-system.md`

Kill criterion not triggered.
