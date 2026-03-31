# packages/api — Agent Instructions

## Rules

- Every new router MUST have a corresponding test file at `src/routers/__tests__/<name>.test.ts`
- All Zod input fields MUST have `.describe()` with a concise description
- New routers must be wired into `appRouter` in `src/routers/index.ts`
- Use `publicProcedure` for unauthenticated endpoints, `protectedProcedure` for auth-required ones
- Tests use `createCallerFactory(appRouter)` — no HTTP layer, no mocking the DB

## Test Pattern

```ts
import { describe, expect, it } from "vitest";
import { createCallerFactory } from "../../index";
import { appRouter } from "../index";

const createCaller = createCallerFactory(appRouter);

// Public procedure: pass { auth: null, session: null }
const caller = createCaller({ auth: null, session: null });

// Protected procedure: pass a mock session object
const authedCaller = createCaller({
  auth: null,
  session: { user: { id: "test-id", ... }, session: { ... } },
});
```

## Verification

After adding or modifying a router, run:

```bash
pnpm vitest --project api
```
