# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
pnpm run dev          # Start all apps (web at http://localhost:3001)
pnpm run dev:web      # Start only the web app
pnpm run build        # Build all apps
pnpm run check-types  # TypeScript type-check across all packages

# Testing (Vitest)
pnpm run test         # Run all tests
pnpm vitest --project api  # Run only API package tests

# Linting & Formatting (Biome)
pnpm run lint         # Check lint + formatting
pnpm run lint:fix     # Auto-fix lint + formatting issues
pnpm run format       # Format all files

# Database (Drizzle + Neon PostgreSQL)
pnpm run db:push      # Push schema changes to database
pnpm run db:generate  # Generate migration files
pnpm run db:migrate   # Run migrations
pnpm run db:studio    # Open Drizzle Studio UI
pnpm run db:seed      # Seed database with sample data
pnpm run db:reset     # Drop all tables, recreate schema, and seed

# Add shared UI components
npx shadcn@latest add <component> -c packages/ui
```

## Architecture

Turborepo monorepo (pnpm workspaces) with a single Next.js app and shared packages.

### Packages

- **`packages/api`** - tRPC router and procedures. Defines `publicProcedure` and `protectedProcedure` (session-guarded). Context is created from Next.js request headers via Better Auth. Add new routers in `src/routers/` and wire them into `appRouter` in `src/routers/index.ts`.
- **`packages/auth`** - Better Auth config with Drizzle adapter, email/password auth, and `nextCookies()` plugin. Auth schema lives in `packages/db/src/schema/auth.ts`.
- **`packages/db`** - Drizzle ORM over Neon serverless PostgreSQL. Schema files in `src/schema/`. Drizzle config reads `.env` from `../../apps/web/.env`.
- **`packages/env`** - Type-safe env validation via `@t3-oss/env-core`. Server vars in `src/server.ts`, client vars in `src/web.ts`. Required server vars: `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `CORS_ORIGIN`.
- **`packages/ui`** - Shared shadcn/ui components and Tailwind styles. Global CSS in `src/styles/globals.css`.
- **`packages/config`** - Shared base `tsconfig.json`.

### Web App (`apps/web`)

- Next.js 16 with React Compiler enabled and `typedRoutes: true`
- tRPC client uses `@trpc/tanstack-react-query` via `createTRPCOptionsProxy` (see `src/utils/trpc.ts`)
- tRPC API route: `src/app/api/trpc/[trpc]/route.ts`
- Auth API route: `src/app/api/auth/[...all]/route.ts`
- Auth client: `src/lib/auth-client.ts` (Better Auth React client)
- Providers wrap the app with ThemeProvider (next-themes), QueryClientProvider, and Toaster (sonner)
- Path alias `@/` maps to `src/`

### Data Flow

Client components call tRPC procedures via React Query hooks -> Next.js API route (`/api/trpc`) -> tRPC router in `packages/api` -> Drizzle queries against Neon PostgreSQL.

Auth flows go through `/api/auth/[...all]` -> Better Auth in `packages/auth`.

## Key Conventions

- Env file with DB credentials lives at `apps/web/.env` (not root `.env`)
- Package imports use workspace names: `@code-fast-example/db`, `@code-fast-example/auth`, etc.
- DB schema subpath exports: `@code-fast-example/db/schema/invoice`, `@code-fast-example/db/schema/business-profile`, `@code-fast-example/db/schema/auth`
- Tailwind v4 with PostCSS (no `tailwind.config` file - config via CSS)
- Zod v4 for validation — use `.describe()` on all tRPC input fields
- Biome for linting and formatting (no ESLint/Prettier) — run `pnpm run lint:fix` before committing
- tRPC router tests use `createCallerFactory` from `packages/api/src/index.ts` to call procedures directly
- Test data must be prefixed with `vitest::` — `afterEach` cleanup deletes all `vitest::*` rows automatically
- See `packages/api/AGENTS.md`, `packages/db/AGENTS.md`, and `apps/web/AGENTS.md` for package-specific agent rules

## Adding New Features

### New tRPC Router

1. Create `packages/api/src/routers/<name>.ts` — define router using `router`, `publicProcedure`/`protectedProcedure` from `../index`
2. Add `.describe()` to all Zod input fields
3. Wire into `appRouter` in `packages/api/src/routers/index.ts`
4. Create `packages/api/src/routers/__tests__/<name>.test.ts` — use `createCallerFactory(appRouter)` to test

### New Database Table

1. Create `packages/db/src/schema/<name>.ts` — define table with `pgTable`
2. Export from `packages/db/src/schema/index.ts`
3. Run `pnpm run db:push` to apply schema
4. Add seed data to `packages/db/src/seed.ts`

### New Page

1. Create `apps/web/src/app/<route>/page.tsx`
2. Optionally add `error.tsx` (must be `"use client"`) and `loading.tsx` for the route segment

