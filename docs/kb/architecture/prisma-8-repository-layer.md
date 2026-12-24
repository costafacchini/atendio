# Prisma 8 repository layer

How data access works after the Prisma 7 → 8 migration. Read before touching `src/app/repositories/` or writing a `*.prisma.spec.ts`.

## Shape
- Each repository extends `PrismaRepository` (`repository.ts`) and implements `collection()` returning `getDb().orm.public.<Model>` (`getDb()` lives in `src/config/postgres.ts`).
- Callers still pass Prisma-7-style `where` objects (including Mongo spellings such as `$gt`). `buildPredicate(params, fkFields)` in `prismaWhere.ts` turns them into v8 predicates, so call sites did not change. `findPaged` covers the page/limit/order pattern.
- v8 object `where` is equality only and `undefined` throws; `buildPredicate` skips `undefined` and supports in/not/gt/lt, case-insensitive text matching and OR/AND/NOT. An empty OR/AND list throws with the offending value.
- A write needs a filter. `filtered(params)` falls back to `all()` when `params` is empty, so `delete({})` removes every row: always pass a filter.

## Raw SQL
Analytics queries (message, room) use `rawSql.ts`: the `sql` tag auto-parameterizes Date, integer and string values, `intList` builds `IN (...)`, `queryRows` runs a row spec. `trustedSql` is for constants only (e.g. `EXCLUDE_SYSTEM_CLOSE_SQL`); never pass user input to it.

## Specs
- `*.prisma.spec.ts` are integration specs, gated by `RUN_POSTGRES_TESTS=1`. They write and delete rows: run them **only** against the test database, never against real data. Confirm the database name first without printing credentials: `node -e "require('dotenv').config(); console.log(new URL(process.env.DATABASE_URL).pathname.slice(1))"`.
- Setup and teardown use `specDb` (`specDb.ts`), which keeps the Prisma-7 `{ data }` / `{ where }` call shape on top of the v8 client and does not depend on the repository under test.
- Unit specs use `RepositoryMemory` and need no database.

## Related
- [prisma-8-migrations](prisma-8-migrations.md), [prisma-8-module-system](prisma-8-module-system.md)
