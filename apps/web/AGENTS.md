# apps/web — Agent Instructions

## Rules

- New routes go in `src/app/<route>/page.tsx`
- Every new route SHOULD include `error.tsx` (must be `"use client"`) and `loading.tsx`
- Import UI components from `@code-fast-example/ui/components/<name>`, not from relative paths
- Use `@/` path alias for app-internal imports (maps to `src/`)
- tRPC hooks are accessed via `useSuspenseQuery` / `useMutation` from the trpc client in `src/utils/trpc.ts`
- This is Next.js 16 with App Router — default to Server Components, add `"use client"` only when needed (event handlers, hooks, browser APIs)
- Tailwind v4 — no `tailwind.config` file. Theme tokens are CSS variables in `packages/ui/src/styles/globals.css`

## Auth

- Server-side: use `auth.api.getSession({ headers })` from `@code-fast-example/auth`
- Client-side: use `authClient` from `@/lib/auth-client`
- Protected pages should check session and redirect to `/login` if unauthenticated

## Verification

After adding or modifying pages:

```bash
pnpm run build          # Ensure the app builds
pnpm run check-types    # Ensure no type errors
pnpm run lint           # Ensure no lint errors
```
