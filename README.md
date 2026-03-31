# code-fast-example

AI-native fullstack TypeScript boilerplate built on [Better-T-Stack](https://github.com/AmanVarshney01/create-better-t-stack). Designed to bootstrap a project in a day with both human and AI agent workflows in mind.

## Features

- **Next.js 16** - App Router, React Compiler, typed routes
- **tRPC** - End-to-end type-safe APIs with Zod v4 validation
- **Drizzle ORM** - TypeScript-first ORM over Neon serverless PostgreSQL
- **Better Auth** - Email/password authentication with Drizzle adapter
- **Tailwind CSS v4** - Utility-first CSS via PostCSS (no config file)
- **shadcn/ui** - Shared component primitives in `packages/ui`
- **Turborepo** - Optimized monorepo build system with pnpm workspaces
- **Vitest** - Unit and integration tests with tRPC caller factory
- **Biome** - Single tool for linting and formatting (no ESLint/Prettier)
- **AI-native** - CLAUDE.md, AGENTS.md per package, hooks, and allowed commands for Claude Code

## Getting Started

```bash
pnpm install
```

### Environment Setup

Copy the example env and fill in your Neon PostgreSQL credentials:

```bash
cp apps/web/.env.example apps/web/.env
```

Required variables: `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `CORS_ORIGIN`.

### Database Setup

```bash
pnpm run db:push    # Apply schema to database
pnpm run db:seed    # Seed with sample data
```

### Run Development Server

```bash
pnpm run dev
```

Open [http://localhost:3001](http://localhost:3001) in your browser.

## Available Scripts

| Command | Description |
|---|---|
| `pnpm run dev` | Start all apps in development mode |
| `pnpm run dev:web` | Start only the web app |
| `pnpm run build` | Build all apps |
| `pnpm run check-types` | TypeScript type-check across all packages |
| `pnpm run test` | Run all tests (Vitest) |
| `pnpm run lint` | Check lint + formatting (Biome) |
| `pnpm run lint:fix` | Auto-fix lint + formatting issues |
| `pnpm run format` | Format all files |
| `pnpm run db:push` | Push schema changes to database |
| `pnpm run db:generate` | Generate migration files |
| `pnpm run db:migrate` | Run migrations |
| `pnpm run db:studio` | Open Drizzle Studio UI |
| `pnpm run db:seed` | Seed database with sample data |
| `pnpm run db:reset` | Drop all tables, recreate schema, and seed |

## Project Structure

```
code-fast-example/
├── apps/
│   └── web/              # Next.js 16 fullstack app
│       └── AGENTS.md     # Agent instructions for web app
├── packages/
│   ├── api/              # tRPC routers and procedures
│   │   └── AGENTS.md     # Agent instructions for API
│   ├── auth/             # Better Auth config with Drizzle adapter
│   ├── db/               # Drizzle ORM schema, seed, and reset scripts
│   │   └── AGENTS.md     # Agent instructions for DB
│   ├── env/              # Type-safe env validation (@t3-oss/env-core)
│   ├── ui/               # Shared shadcn/ui components and styles
│   └── config/           # Shared base tsconfig
├── .claude/              # Claude Code settings, hooks, and skills
├── CLAUDE.md             # AI development guidance and codegen recipes
└── docs/plans/           # Implementation plans
```

## UI Customization

Shared shadcn/ui primitives live in `packages/ui`.

- Design tokens and global styles: `packages/ui/src/styles/globals.css`
- Shared components: `packages/ui/src/components/*`
- shadcn config: `packages/ui/components.json` and `apps/web/components.json`

### Add shared components

```bash
npx shadcn@latest add accordion dialog popover sheet table -c packages/ui
```

Import shared components:

```tsx
import { Button } from "@code-fast-example/ui/components/button";
```

## AI-Native Development

This project is configured for AI-native development with Claude Code:

- **CLAUDE.md** at root with commands, architecture, conventions, and codegen recipes
- **AGENTS.md** per package with package-specific rules for AI agents
- **Hooks** auto-format code on every edit via Biome
- **Allowed commands** pre-approved so agents don't get permission-prompted
- **Test isolation** with `vitest::` prefix convention for safe parallel agent runs
- **Zod `.describe()`** on all tRPC inputs for agent comprehension
- **Skills** for Next.js patterns, shadcn/ui, and TypeScript development
