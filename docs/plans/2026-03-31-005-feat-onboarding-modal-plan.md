---
title: "feat: Add first-login onboarding modal"
type: feat
status: completed
date: 2026-03-31
origin: docs/PRD.md
---

# feat: Add first-login onboarding modal

## Overview

Add a modal that appears once when a user first logs in, requiring them to set their business name before accessing the app. This creates the business profile record and ensures all invoices have a business identity.

## Problem Frame

When a new user registers and logs in, they have no business profile. Without a business name, invoice PDFs and the app experience are incomplete. The onboarding modal forces the user to provide at least a business name on first login, creating a smooth path from registration to first invoice. (see origin: docs/PRD.md, sections 6.1, 6.6, 7.1)

## Requirements Trace

- R1. Modal appears automatically on first login when no business profile exists (PRD 6.1, P1)
- R2. Business name is required — modal cannot be dismissed without completing it (PRD 6.1)
- R3. Modal submits via businessProfile.upsert mutation (PRD 6.6)
- R4. After successful submission, modal closes and the dashboard is usable (PRD 7.1)
- R5. Modal does not appear again after the profile is created (PRD 6.1)

## Scope Boundaries

- Only business name is required in the modal — other profile fields (address, email, phone, logo, currency, locale) are set later in Settings
- No onboarding wizard or multi-step flow — single form with one required field
- No skip or dismiss option — the user must complete it

## Context & Research

### Relevant Code and Patterns

- `businessProfile.get` returns `null` when no profile exists — this is the trigger condition
- `businessProfile.upsert` creates or updates the profile — already handles first-time creation
- Dialog component: needs to be installed (may already be available from Phase 2 Unit 1)
- TanStack Form pattern: `apps/web/src/components/sign-in-form.tsx`
- tRPC client: `apps/web/src/utils/trpc.ts`
- Dashboard page: `apps/web/src/app/dashboard/page.tsx` — Server Component with auth guard
- Dashboard content: `apps/web/src/app/dashboard/dashboard-content.tsx` (created in Phase 1)

## Key Technical Decisions

- **Check profile in the dashboard content component**: The `DashboardContent` client component already fetches data via tRPC. Add a `businessProfile.get` query and conditionally render the onboarding modal when the result is null. This avoids adding a separate layout-level check.
- **Non-dismissable Dialog**: Use shadcn Dialog with `onOpenChange` that prevents closing when profile doesn't exist. The dialog has no close button and no backdrop click dismiss.
- **Inline in dashboard, not a separate route**: The modal overlays the dashboard rather than being a separate `/onboarding` route. This keeps the URL clean and the implementation simple.
- **Invalidate profile query after creation**: After successful upsert, invalidate the `businessProfile.get` query. When it returns a non-null value, the modal condition is no longer met and it disappears naturally.

## Open Questions

### Resolved During Planning

- **Where to check for profile existence?**: In the `DashboardContent` client component. It already has tRPC access and renders on every dashboard visit.
- **Should the modal block all dashboard routes or just the main dashboard?**: Just the main dashboard page. If the user navigates directly to `/dashboard/invoices/new`, they can still create invoices — the business profile is only mandatory for PDF generation (which checks separately). However, the natural first-login flow goes through `/dashboard` first.

### Deferred to Implementation

- **Exact modal styling and animation**: Determine during implementation using shadcn Dialog defaults.
- **Whether to also show a welcome message or tip in the modal**: Keep it minimal for MVP.

## Implementation Units

- [x] **Unit 1: Ensure dialog component is available**

**Goal:** Verify the dialog component from shadcn/ui is installed (may already exist from Phase 2).

**Requirements:** Foundation for R1

**Dependencies:** None

**Files:**
- Create (if not exists): `packages/ui/src/components/dialog.tsx`

**Approach:**
- Check if dialog component exists from Phase 2 Unit 1
- If not, install via `npx shadcn@latest add dialog -c packages/ui`

**Test scenarios:**
- Dialog component is importable from `@code-fast-example/ui/components/dialog`

**Verification:**
- `pnpm run check-types` passes

---

- [x] **Unit 2: Build onboarding modal component**

**Goal:** Create a modal component that prompts for business name and creates the profile.

**Requirements:** R1, R2, R3, R4, R5

**Dependencies:** Unit 1

**Files:**
- Create: `apps/web/src/components/onboarding-modal.tsx` — Client Component

**Approach:**
- `OnboardingModal` accepts an `open` prop (boolean) — rendered when no business profile exists
- Uses shadcn Dialog with `open` controlled by parent, `onOpenChange` prevents closing (returns early / does nothing)
- No close button in DialogContent — remove the default close "X" via appropriate styling or DialogContent props
- Contains a TanStack Form with:
  - Business name (required Input field)
  - Submit button ("Get Started" or similar)
- On submit, calls `trpc.businessProfile.upsert.mutate({ businessName })` 
- On success, shows success toast and invalidates `businessProfile.get` query
- On error, shows error toast
- The parent component's profile query re-evaluates, profile is now non-null, `open` becomes false, modal closes

**Patterns to follow:**
- TanStack Form pattern from `sign-in-form.tsx`
- Dialog from `@code-fast-example/ui/components/dialog`
- Toast via sonner

**Test scenarios:**
- Modal renders with business name input and submit button
- Empty business name shows validation error
- Successful submit creates profile and closes modal
- Error during submit shows toast but keeps modal open
- Modal cannot be dismissed by clicking backdrop or pressing Escape

**Verification:**
- Component renders correctly in isolation
- `pnpm run check-types` passes

---

- [x] **Unit 3: Integrate onboarding modal into dashboard**

**Goal:** Wire the onboarding modal into the dashboard page so it appears for first-time users.

**Requirements:** R1, R4, R5

**Dependencies:** Unit 2, Phase 1 Unit 2 (dashboard content component)

**Files:**
- Modify: `apps/web/src/app/dashboard/dashboard-content.tsx` — add profile query and conditional modal rendering

**Approach:**
- Add `useSuspenseQuery` for `trpc.businessProfile.get.queryOptions()` in DashboardContent
- If the profile query returns null, render `<OnboardingModal open={true} />`
- If the profile is non-null, render the normal dashboard content (summary cards, recent invoices)
- After the modal creates a profile and the query is invalidated, the component re-renders with profile data and the modal disappears
- The profile data can also be used for currency formatting in the dashboard (bonus: now the dashboard formats currency using the user's actual settings)

**Patterns to follow:**
- Conditional rendering based on query data
- Query invalidation after mutation

**Test scenarios:**
- New user (no profile): modal appears on dashboard
- Existing user (has profile): modal does not appear, dashboard renders normally
- After completing onboarding: modal closes, dashboard shows normally
- Refreshing the page after onboarding: no modal, dashboard shows directly

**Verification:**
- Full flow: register -> login -> dashboard shows modal -> fill business name -> modal closes -> dashboard shows stats
- `pnpm run check-types` passes
- `pnpm run build` succeeds

## System-Wide Impact

- **Interaction graph:** The onboarding modal adds a `businessProfile.get` query to the dashboard content component. This is a lightweight read that returns null or a single row. The `businessProfile.upsert` mutation is already used by the settings form.
- **Error propagation:** Form validation errors show inline. Mutation errors show as toasts. The modal remains open on error so the user can retry.
- **State lifecycle risks:** After mutation success, the `businessProfile.get` query must be invalidated. If invalidation fails or is delayed, the modal might briefly re-appear on next render — the query will resolve quickly and close it again.
- **API surface parity:** No new tRPC procedures. Uses existing `businessProfile.get` and `businessProfile.upsert`.

## Risks & Dependencies

- **Phase 1 dependency**: This unit modifies `dashboard-content.tsx` which is created in Phase 1 Unit 2. Phase 1 must be completed first.
- **Dialog dismiss prevention**: Need to verify that shadcn's Dialog component supports preventing dismiss on backdrop click and Escape key. If the Dialog's `onOpenChange` is called on these events, the handler can simply not update the open state.
- **Race condition on profile creation**: If the user somehow triggers two rapid submissions, `businessProfile.upsert` is idempotent (upsert pattern with unique userId constraint), so no data integrity risk.

## Sources & References

- **Origin document:** [docs/PRD.md](docs/PRD.md) — sections 6.1, 6.6, 7.1
- Business profile router: `packages/api/src/routers/business-profile.ts`
- Form pattern: `apps/web/src/components/sign-in-form.tsx`
- tRPC client: `apps/web/src/utils/trpc.ts`
