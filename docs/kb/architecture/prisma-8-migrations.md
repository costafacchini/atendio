# Prisma 8 migrations workflow

**Last Updated**: 2026-12-23
**Context**: `.plans/prisma-8-migration` task-07. Read before changing `prisma/schema.prisma` or the deploy/migrate commands.

## Source of truth

`prisma/schema.prisma` is the contract source (`prisma7Schema(...)` in `prisma.config.ts`). The v8 migrations live in `migrations/` at the repo root (`migrations/app/<timestamp>_<name>`, `refs/db.json`, `snapshots/`); they replace the old `prisma/migrations` history (removed in task-08). `generated/prisma8` is gitignored and rebuilt by `prisma contract emit`.

## Changing the schema

```bash
npx prisma contract emit
npx prisma migration plan --name <name>   # offline, writes migrations/app/<timestamp>_<name>
npx prisma db migrate                     # applies pending migrations (changes the database)
npx prisma db verify                      # read-only: signature + live schema match the contract
```

## Adopting an existing database (once per database)

```bash
npx prisma db sign      # writes the contract signature; the schema must already match
npx prisma db verify
```

An unsigned database still works but prints `CONTRACT.SIGNATURE_MISSING` on every connection. An empty database needs no `db sign`: `npx prisma db migrate` creates the schema from the baseline migration.

## Where it runs

| Place | Command |
|-------|---------|
| Heroku release (`Procfile`), Fly and Docker start (`start-combined.sh`) | `prisma db migrate` |
| ECS one-off task, Fly/Heroku manual run | `prisma db migrate` |
| CI (`.github/workflows/config.yml`) | `prisma db migrate` then `prisma db verify` |

The Docker image copies `prisma/`, `prisma.config.ts` and `migrations/`.

## Rollback note

The old `_prisma_migrations` table can stay in existing databases; Prisma 8 ignores it.
