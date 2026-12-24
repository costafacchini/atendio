# Prisma 8 under CommonJS output and babel-jest

**Last Updated**: 2026-12-23
**Context**: `.plans/prisma-8-migration` task-02 (spike). Read before touching `tsconfig.json`, `jest.config.mjs`, or importing `@prisma/orm-*`.

## Problem

`@prisma/orm-*` packages are ESM-only (`.mjs`, `"type": "module"`). The repo compiles with `tsc` to CommonJS (`dist/package.json` is written as `{"type":"commonjs"}`) and runs Jest through `babel-jest` (CJS).

## Decision

| Area | Setting | Why |
|------|---------|-----|
| `tsconfig.json` | keep `module: CommonJS`, change `moduleResolution` to `bundler` | `node10` cannot resolve the package `exports` map. The guide's `nodenext` would emit ESM here because the root `package.json` has `"type": "module"`, which breaks the commonjs `dist/` |
| Runtime (`node dist`) | no change | Node >= 22.12 supports `require()` of ESM (verified on Node 26: `db.orm.public.Licensee` loads) |
| Jest | `.mjs` added to the babel transform; ESM-only packages added to `transformIgnorePatterns` | Jest must transpile the ESM dependency tree |

Allow-list added to `transformIgnorePatterns`: `@prisma/*`, `arktype`, `@ark/*`, `arkregex`, `uniku`, `@noble/hashes`. A new ESM-only transitive dependency shows up as `Must use import to load ES Module: <path>`; add its package name to the list.

## Contract import

Import the emitted contract with a plain default JSON import (no `with { type: "json" }`) and `resolveJsonModule: true`. `generated/prisma8` is gitignored; run `yarn prisma8:emit` before `tsc`.
