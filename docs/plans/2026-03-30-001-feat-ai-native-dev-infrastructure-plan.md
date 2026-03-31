---
title: "feat: Add AI-native development infrastructure"
type: feat
status: active
date: 2026-03-30
---

# feat: Add AI-native development infrastructure

## Overview

Add the foundational developer infrastructure that enables AI agents to iterate confidently on this codebase: tests, linting/formatting, DB seed/reset, error boundary pages, Zod input descriptions, and documented codegen patterns.

## Problem Frame

This is a freshly scaffolded Better-T-Stack starter template. It has zero tests, no linter, no formatter, no seed data, no error boundaries, and no codegen patterns. An AI agent working on this codebase cannot verify changes, enforce code style, reset to a known DB state, or follow established patterns for adding new features. These gaps make AI-native development slow and error-prone.

## Requirements Trace

- R1. Add a test framework with working `pnpm run test` command and example tests for tRPC routers
- R2. Add linting and formatting with `pnpm run lint` and `pnpm run format` commands
- R3. Add DB seed and reset scripts (`pnpm run db:seed`, `pnpm run db:reset`)
- R4. Add Next.js error handling pages (`error.tsx`, `global-error.tsx`, `not-found.tsx`, `loading.tsx`)
- R5. Add `.describe()` calls to all Zod schemas in tRPC inputs
- R6. Document codegen patterns in CLAUDE.md for adding new routers, tables, and pages
- R7. Update CLAUDE.md with all new commands and conventions

## Scope Boundaries

- No local dev database (continue using Neon PostgreSQL)
- No E2E tests (Playwright/Cypress) — only unit/integration tests via Vitest
- No CI/CD pipeline — commands are local-only for now
- No `next lint` / ESLint — use Biome as the single tool for linting + formatting
- No tRPC OpenAPI generation — Zod descriptions are for documentation and agent comprehension, not spec generation

## Context & Research

### Relevant Code and Patterns

- tRPC init with `publicProcedure` and `protectedProcedure`: `packages/api/src/index.ts`
- tRPC context from Next.js request: `packages/api/src/context.ts`
- Router composition pattern: `packages/api/src/routers/index.ts`
- Todo router (reference CRUD pattern): `packages/api/src/routers/todo.ts`
- DB client factory: `packages/db/src/index.ts` — uses Neon HTTP driver
- Schema pattern (one file per entity): `packages/db/src/schema/todo.ts`, `packages/db/src/schema/auth.ts`
- Env validation: `packages/env/src/server.ts` — uses `@t3-oss/env-core`
- Drizzle config reads env from `../../apps/web/.env`: `packages/db/drizzle.config.ts`
- Turborepo has a `lint` task defined but no package implements it

### External References

- Vitest 3+ uses `test.projects` (not the deprecated `vitest.workspace.ts`)
- tRPC v11 provides `t.createCallerFactory()` for server-side/test calling
- Biome v2 supports monorepo `extends` via `"//"` syntax
- Zod v4 retains `.describe()` as shorthand for `.meta({ description: "..." })`
- Next.js App Router: `error.tsx` and `global-error.tsx` require `"use client"`, `not-found.tsx` and `loading.tsx` do not

## Key Technical Decisions

- **Vitest over Jest**: Native ESM, fast, built-in TypeScript support. Aligns with the ESM-first (`"type": "module"`) project setup.
- **Biome over ESLint+Prettier**: Single tool for both linting and formatting. No need for plugin ecosystem — the project doesn't use Next.js-specific lint rules today. Massively simpler config.
- **tRPC tests call procedures via `createCallerFactory` against the real Neon DB**: The todo router imports `db` at module scope, so tests hit the real database. This is acceptable for a starter template — the seed/reset scripts enable a known state. Refactoring to context-injected `db` is a future improvement if test isolation becomes important.
- **Manual seed script over `drizzle-seed`**: Deterministic seed data (known IDs, predictable state) is more useful for AI agents than random faker data. Use standard Drizzle insert API.
- **Root-level Biome config with no per-package overrides**: The project is small enough that a single `biome.json` at the root is sufficient. Per-package overrides can be added later.

## Open Questions

### Resolved During Planning

- **Which test runner?** Vitest — ESM-native, monorepo workspace support, fast.
- **How to test tRPC routers?** `t.createCallerFactory()` creates a direct caller with mock context. No HTTP layer needed.
- **Should we inject `db` into tRPC context?** Not now — adds complexity to a starter template. Tests will use the real Neon DB via the existing module-level import.
- **Which Biome version/schema?** Target Biome v2 with `$schema: "https://biomejs.dev/schemas/2.0.0/schema.json"`.
- **Where does the seed script live?** `packages/db/src/seed.ts` — alongside the schema and DB client it depends on.

### Deferred to Implementation

- **Exact seed data values**: The specific todo items and user records to insert will be determined during implementation.
- **Biome rule tuning**: Start with `recommended` rules. Adjust after running against the existing codebase to see what fires.
- **Whether `drizzle-kit push --force` works for reset**: Verify during implementation — may need a manual DROP approach instead.

## Implementation Units

- [ ] **Unit 1: Add Vitest with tRPC router tests**

**Goal:** Set up Vitest across the monorepo and write tests for the todo router and auth-guarded procedures.

**Requirements:** R1

**Dependencies:** None

**Files:**
- Create: `vitest.config.ts` (root)
- Create: `packages/api/vitest.config.ts`
- Create: `packages/api/src/routers/__tests__/todo.test.ts`
- Modify: `packages/api/src/index.ts` — export `createCallerFactory`
- Modify: `packages/api/package.json` — add `test` script
- Modify: `package.json` — add root `test` script, add vitest devDependency
- Modify: `turbo.json` — add `test` task

**Approach:**
- Install `vitest` and `vite-tsconfig-paths` as root devDependencies
- Root `vitest.config.ts` uses `test.projects: ['packages/*']` (Vitest 3+ syntax)
- `packages/api/vitest.config.ts` sets `environment: 'node'` and uses `vite-tsconfig-paths`
- Export `createCallerFactory` from `packages/api/src/index.ts` via `t.createCallerFactory`
- Tests create a caller with `{ auth: null, session: null }` context for public procedures
- Tests create a caller with a mock session object for protected procedures
- Tests verify: todo CRUD operations work, `protectedProcedure` rejects without session, `protectedProcedure` passes with session

**Patterns to follow:**
- tRPC `createCallerFactory` pattern from tRPC v11 docs
- Existing context type in `packages/api/src/context.ts`

**Test scenarios:**
- `todo.getAll` returns an array
- `todo.create` inserts a todo and `getAll` includes it
- `todo.toggle` changes completion status
- `todo.delete` removes a todo
- `healthCheck` returns "OK"
- `privateData` throws UNAUTHORIZED without session
- `privateData` returns user data with valid session

**Verification:**
- `pnpm run test` runs successfully from root
- `pnpm vitest --project api` runs only API tests

---

- [ ] **Unit 2: Add Biome linting and formatting**

**Goal:** Configure Biome as the project's linter and formatter with root-level config.

**Requirements:** R2

**Dependencies:** None (can run in parallel with Unit 1)

**Files:**
- Create: `biome.json` (root)
- Modify: `package.json` — add `lint`, `lint:fix`, `format` scripts, add `@biomejs/biome` devDependency
- Modify: `turbo.json` — configure `lint` task as root task

**Approach:**
- Install `@biomejs/biome` as root devDependency
- Root `biome.json` with `recommended` rules, `noUnusedImports`, `noUnusedVariables`
- Use `vcs.useIgnoreFile: true` so `.gitignore` patterns are respected (skips `node_modules`, `.next`, etc.)
- Formatter: 2-space indent, double quotes (match existing code style), semicolons always
- Run Biome as root tasks (`//#lint`, `//#format`) since the project is small
- Scripts: `lint` runs `biome check .`, `lint:fix` runs `biome check --write .`, `format` runs `biome format . --write`

**Patterns to follow:**
- Existing code uses double quotes, 2-space indentation, semicolons — match this in Biome config

**Test scenarios:**
- `pnpm run lint` exits cleanly on existing code (or surfaces known issues to fix)
- `pnpm run lint:fix` auto-fixes fixable issues
- `pnpm run format` formats all files consistently

**Verification:**
- `pnpm run lint` runs without errors after fixing any issues in existing code
- Biome respects `.gitignore` (doesn't lint `node_modules` or `.next`)

---

- [ ] **Unit 3: Add DB seed and reset scripts**

**Goal:** Create seed and reset commands that establish a known database state.

**Requirements:** R3

**Dependencies:** None (can run in parallel with Units 1 and 2)

**Files:**
- Create: `packages/db/src/seed.ts`
- Create: `packages/db/src/reset.ts`
- Modify: `packages/db/package.json` — add `db:seed` and `db:reset` scripts
- Modify: `package.json` — add root `db:seed` and `db:reset` scripts

**Approach:**
- `seed.ts` uses the existing `createDb()` factory and Drizzle insert API to insert deterministic sample data (known todos, optionally a test user)
- `reset.ts` drops all tables in `public` schema via raw SQL, then the `db:reset` script chains: `reset.ts` → `drizzle-kit push` → `seed.ts`
- Both scripts load env from `../../apps/web/.env` using dotenv (same pattern as `drizzle.config.ts`)
- Run scripts with `tsx` (already available as a transitive dependency, or add explicitly)
- Seed data should be idempotent — use `onConflictDoNothing()` or clear tables before inserting

**Patterns to follow:**
- Env loading pattern from `packages/db/drizzle.config.ts`
- DB client creation from `packages/db/src/index.ts`
- Schema imports from `packages/db/src/schema/todo.ts`

**Test scenarios:**
- `pnpm run db:seed` inserts sample todos into the database
- `pnpm run db:reset` drops all tables, recreates schema, and seeds
- Running `db:seed` twice doesn't cause duplicate key errors

**Verification:**
- After `pnpm run db:reset`, the database has a clean set of known sample data
- `pnpm run db:studio` shows the seeded records

---

- [ ] **Unit 4: Add Next.js error handling pages**

**Goal:** Add `error.tsx`, `global-error.tsx`, `not-found.tsx`, and `loading.tsx` to the web app.

**Requirements:** R4

**Dependencies:** None (can run in parallel with other units)

**Files:**
- Create: `apps/web/src/app/error.tsx`
- Create: `apps/web/src/app/global-error.tsx`
- Create: `apps/web/src/app/not-found.tsx`
- Create: `apps/web/src/app/loading.tsx`

**Approach:**
- `error.tsx`: Client Component with `"use client"`. Shows error message and a "Try again" button that calls `reset()`. Uses existing UI components (Button from `@code-fast-example/ui`).
- `global-error.tsx`: Client Component. Must include its own `<html>` and `<body>` tags. Minimal fallback for root layout errors.
- `not-found.tsx`: Server Component (no `"use client"`). Shows 404 message with link back to home.
- `loading.tsx`: Server Component. Shows a spinner/skeleton using existing Loader component or a simple Tailwind spinner.
- Style all pages using Tailwind classes consistent with the existing design (Geist font, centered layout).

**Patterns to follow:**
- Existing page layout pattern in `apps/web/src/app/page.tsx`
- Existing Loader component at `apps/web/src/components/loader.tsx`
- UI imports: `@code-fast-example/ui/components/button`

**Test scenarios:**
- `error.tsx` renders an error message and retry button
- `global-error.tsx` renders a minimal error page with its own HTML shell
- `not-found.tsx` renders a 404 message with a home link
- `loading.tsx` renders a loading indicator

**Verification:**
- Navigating to a non-existent route shows the custom 404 page
- The app builds successfully with all error handling pages in place

---

- [ ] **Unit 5: Add Zod descriptions to tRPC inputs**

**Goal:** Add `.describe()` calls to all Zod schemas in tRPC procedure inputs for better agent comprehension.

**Requirements:** R5

**Dependencies:** None (can run in parallel with other units)

**Files:**
- Modify: `packages/api/src/routers/todo.ts` — add `.describe()` to all input fields

**Approach:**
- Add `.describe()` to each field in every Zod input schema
- Keep descriptions concise and focused on what the field represents
- Example: `z.string().min(1).describe("The todo item text")`
- Example: `z.number().describe("The todo item ID")`
- Example: `z.boolean().describe("Whether the todo is completed")`

**Patterns to follow:**
- Zod v4 `.describe()` syntax (unchanged from v3 for this use case)

**Test scenarios:**
- Descriptions are present on all input fields
- tRPC procedures continue to work correctly after adding descriptions

**Verification:**
- All tRPC input schemas have descriptive `.describe()` calls
- Existing tests (from Unit 1) still pass

---

- [ ] **Unit 6: Update CLAUDE.md with codegen patterns and new commands**

**Goal:** Document all new commands and add codegen recipe patterns for adding new routers, tables, and pages.

**Requirements:** R6, R7

**Dependencies:** Units 1-5 (should reflect the final state of all additions)

**Files:**
- Modify: `CLAUDE.md`

**Approach:**
- Add new commands: `test`, `lint`, `lint:fix`, `format`, `db:seed`, `db:reset`
- Add a "Codegen Recipes" section documenting the step-by-step process for:
  - Adding a new tRPC router (create file in `packages/api/src/routers/`, wire into `appRouter`, add test file)
  - Adding a new DB table (create schema file in `packages/db/src/schema/`, export from barrel, run `db:push`)
  - Adding a new page (create directory in `apps/web/src/app/`, add `page.tsx`, optionally add `error.tsx`/`loading.tsx`)
- Keep recipes as ordered steps, not full code examples — enough for an agent to follow

**Patterns to follow:**
- Existing CLAUDE.md structure and tone

**Test scenarios:**
- CLAUDE.md accurately reflects all available commands
- Codegen recipes are complete enough for an AI agent to follow without ambiguity

**Verification:**
- All commands documented in CLAUDE.md work when run
- An AI agent can follow the codegen recipes to add a new feature

## System-Wide Impact

- **Interaction graph:** Vitest config at root orchestrates per-package test configs. Biome config at root applies to all packages. Turborepo gains `test` and `lint` tasks.
- **Error propagation:** Error boundary pages catch runtime errors at the Next.js route level. tRPC errors are handled by the existing global QueryClient error handler (toast).
- **State lifecycle risks:** DB seed/reset scripts modify database state. The `db:reset` script is destructive — drops all tables. Should only be used in development.
- **API surface parity:** No changes to tRPC API surface. Zod `.describe()` is metadata-only.

## Risks & Dependencies

- **Test isolation:** Tests hit the real Neon DB. Running tests concurrently from multiple agents could cause conflicts. Mitigated by: tests should clean up after themselves, and `db:reset` can restore known state.
- **Biome compatibility:** Some existing code may trigger Biome lint errors. The `lint:fix` command should handle most auto-fixable issues. Manual fixes may be needed for the rest.
- **`tsx` availability:** The seed/reset scripts need `tsx` to run `.ts` files directly. May need to add it as a devDependency if not already available transitively.

## Sources & References

- tRPC `createCallerFactory`: tRPC v11 server-side calls documentation
- Vitest workspace projects: Vitest 3+ `test.projects` configuration
- Biome monorepo config: Biome v2 big projects guide
- Drizzle seed patterns: Drizzle ORM documentation
- Next.js error handling: Next.js App Router `error.tsx`, `global-error.tsx`, `not-found.tsx`, `loading.tsx` conventions
- Zod v4 `.describe()`: Zod metadata documentation
