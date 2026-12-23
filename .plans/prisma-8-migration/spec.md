# Feature Specification: Prisma 8 Migration

**Plan**: prisma-8-migration
**Created**: 2026-12-23
**Status**: Draft
**Input**: Upgrade Prisma ORM 7.10.1 to 8.0.1 following https://www.prisma.io/docs/guides/upgrade-prisma-orm/postgresql-incremental; app currently on v7 behind the `@prisma/prisma7` compat CLI.

---

## User Stories

### Story 1 — Safe coexistence (P1)

Prisma 8 is installed beside Prisma 7 so the codebase can migrate incrementally without breaking builds or tests.

**Why this priority**: every later story depends on it.

**Independent Test**: install v8, emit the contract and run build and tests.

**Acceptance Scenarios**:

1. **Given** v7 runs via `prisma7`, **When** v8 packages and `prisma.config.ts` are added, **Then** `npx prisma contract emit` writes `generated/prisma8/contract.json` and `contract.d.ts`.
2. **Given** the v8 runtime is imported, **When** `yarn run build` and `npx jest` run, **Then** both pass under the CJS/babel-jest pipeline.

### Story 2 — Repository parity (P1)

Each repository returns the same results on v8 as on v7.

**Why this priority**: it is the actual migration; controllers must not notice.

**Independent Test**: run each `*.prisma.spec.ts` against the migrated repository.

**Acceptance Scenarios**:

1. **Given** a populated database, **When** a repository method runs on v8, **Then** it returns the same rows, field types and ordering as v7.
2. **Given** cursor pagination, **When** the next page is requested, **Then** no row is skipped or repeated (`skip: 1` removed).
3. **Given** analytics aggregates in `message.ts`, **When** run on the same fixture, **Then** values and bucket boundaries match v7.
4. **Given** a transactional operation fails midway, **When** the error propagates, **Then** no partial writes remain.

### Story 3 — Migration ownership (P2)

Prisma 8 owns migrations in every environment.

**Why this priority**: required before v7 removal; touches real databases.

**Independent Test**: run `db sign` then `db verify` on a copy of the database.

**Acceptance Scenarios**:

1. **Given** an existing database, **When** Alan runs `npx prisma db sign`, **Then** `npx prisma db verify` reports no drift.
2. **Given** a new schema change, **When** `contract emit` and `migration plan` and `db migrate` run, **Then** `db verify` is clean.

### Story 4 — Prisma 7 removed (P2)

No Prisma 7 artifact remains.

**Why this priority**: finishes the upgrade and removes duplicate tooling.

**Independent Test**: grep and build.

**Acceptance Scenarios**:

1. **Given** all repositories use v8, **When** v7 packages, config and generated client are removed, **Then** `npx tsc --noEmit`, `yarn run build` and `npx jest` pass.

---

## Functional Requirements

- **FR-001**: `src/config/postgres.ts` exposes a v8 client factory with connect/disconnect parity.
- **FR-002**: Public repository interfaces and return shapes do not change.
- **FR-003**: tsconfig and Jest load the v8 runtime and contract JSON in the repository's module setup.
- **FR-004**: The agent never executes database-changing commands; it provides instructions only.
- **FR-005**: No magic strings; use constants or config.

## Success Criteria

- **SC-001**: `yarn run build`, `npx tsc --noEmit` and `npx jest` pass.
- **SC-002**: `prisma db verify` is clean on dev, staging and production.
- **SC-003**: Zero `@prisma/client` imports remain.
- **SC-004**: Deploy docs and scripts match the real commands.

## Assumptions

- Node 26 and PostgreSQL 15+ satisfy the guide's prerequisites.
- Schema has no Citext, `@db.Date`/`@db.Time`, `@ignore` or `Unsupported` fields (verified).
- Only `message.ts` and `room.ts` use raw SQL, `$transaction` or `Prisma.*` types.
