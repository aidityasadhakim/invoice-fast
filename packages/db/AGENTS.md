# packages/db — Agent Instructions

## Rules

- New schema files go in `src/schema/<name>.ts` using `pgTable` from `drizzle-orm/pg-core`
- Every new schema MUST be exported from `src/schema/index.ts`
- After adding a schema, add seed data to `src/seed.ts` with deterministic values (no random/faker data)
- Seed must be idempotent — clear the table before inserting
- Run `pnpm run db:push` after schema changes to apply them

## Schema Pattern

```ts
import { boolean, pgTable, serial, text } from "drizzle-orm/pg-core";

export const example = pgTable("example", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  active: boolean("active").default(false),
});
```

## Env

The `.env` file lives at `../../apps/web/.env`, not at the package root. Scripts that need env should load it from there (see `drizzle.config.ts` and `seed.ts` for the pattern).

## Verification

After schema changes:

```bash
pnpm run db:push        # Apply schema
pnpm run db:seed        # Re-seed with sample data
pnpm vitest --project api  # Ensure API tests still pass
```
