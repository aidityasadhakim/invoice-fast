---
title: "feat: Build dashboard, invoice list, and settings UI"
type: feat
status: completed
date: 2026-03-31
origin: docs/PRD.md
---

# feat: Build dashboard, invoice list, and settings UI

## Overview

Implement the three "read-heavy" pages that form the core navigation experience: the dashboard with summary cards, the invoice list with filtering and search, and the business profile settings form. These pages consume existing tRPC procedures and require adding several shadcn/ui components.

## Problem Frame

All dashboard routes are currently placeholder stubs with "coming soon" text. The tRPC backend (dashboardStats, invoice.list, businessProfile.get/upsert) is fully implemented and tested. Users need functional pages to view their invoice summary, browse their invoices, and configure their business profile. (see origin: docs/PRD.md, sections 6.2, 6.3, 6.6)

## Requirements Trace

- R1. Dashboard page displays summary cards: Total Invoices, Total Paid, Total Outstanding (PRD 6.2, P0)
- R2. Dashboard page has a prominent "Buat Invoice Baru" button linking to `/dashboard/invoices/new` (PRD 6.2, P0)
- R3. Dashboard page shows 5 most recent invoices with status badges (PRD 6.2, P1)
- R4. Invoice list page displays a table with columns: No, Client, Date, Due Date, Total, Status (PRD 6.3, P0)
- R5. Invoice list page supports filter by status: All, Draft, Sent, Paid (PRD 6.3, P1)
- R6. Invoice list page supports search by client name or invoice number (PRD 6.3, P1)
- R7. Settings page displays a form for all business profile fields: name, address, email, phone, logo URL, currency, locale (PRD 6.6)
- R8. Settings page saves profile via businessProfile.upsert mutation (PRD 6.6)
- R9. All pages are mobile responsive (min 375px) (PRD 12)
- R10. Each dashboard route should have `loading.tsx` and `error.tsx` segments (apps/web/AGENTS.md)

## Scope Boundaries

- No invoice create/edit/detail/delete UI — that is Phase 2
- No PDF generation — that is Phase 3
- No onboarding modal — that is Phase 4
- No logo upload — just a URL text input per PRD
- Currency formatting uses the profile's currency and locale but no i18n framework

## Context & Research

### Relevant Code and Patterns

- tRPC client pattern: `apps/web/src/utils/trpc.ts` — uses `createTRPCOptionsProxy` with `useSuspenseQuery`
- Form pattern: `apps/web/src/components/sign-in-form.tsx` — TanStack Form with Zod validators, `form.Field` render props, `form.Subscribe` for submit state
- Auth guard pattern: every dashboard page does `await auth.api.getSession({ headers: await headers() })` then redirects
- Existing UI components: button, input, label, card, skeleton, dropdown-menu, checkbox, sonner
- tRPC procedures available: `invoice.dashboardStats`, `invoice.list`, `businessProfile.get`, `businessProfile.upsert`
- Layout: root layout uses `grid-rows-[auto_1fr]` with persistent Header

### External References

- shadcn/ui components to add: table, badge, select, textarea, separator, dialog (via `npx shadcn@latest add <component> -c packages/ui`)

## Key Technical Decisions

- **Server Components for initial data, Client Components for interactivity**: Dashboard page is a Server Component that renders client sub-components. Invoice list needs client-side filtering/search so the list component is a Client Component. Settings form is a Client Component.
- **useSuspenseQuery for data fetching**: Matches the established tRPC client pattern. Pairs with `loading.tsx` for Suspense boundaries.
- **TanStack Form for settings**: Consistent with the existing sign-in/sign-up form pattern. No new form library.
- **Status badges use shadcn Badge component**: Color-coded by status (draft=secondary, sent=default, paid=success-like green).
- **Currency formatting via Intl.NumberFormat**: Uses the business profile's `currency` and `locale` fields. No external i18n library needed.
- **Debounced search input**: Invoice list search should debounce 300ms before triggering a refetch to avoid excessive API calls.

## Open Questions

### Resolved During Planning

- **How to handle currency display without a business profile?**: Default to "IDR" and "id-ID" when no profile exists. The dashboardStats procedure returns string amounts — format them client-side.
- **Should the invoice list use server-side or client-side pagination?**: No pagination in MVP per PRD. The list procedure returns all non-deleted invoices. Pagination can be added later.

### Deferred to Implementation

- **Exact Tailwind classes for responsive breakpoints**: Determine during implementation based on shadcn table's responsive behavior.
- **Whether shadcn/ui table component needs customization**: Check the default table styling after installation.

## Implementation Units

- [x] **Unit 1: Add required shadcn/ui components**

**Goal:** Install table, badge, select, textarea, and separator components from shadcn/ui.

**Requirements:** Foundation for R4, R5, R7

**Dependencies:** None

**Files:**
- Create: `packages/ui/src/components/table.tsx`
- Create: `packages/ui/src/components/badge.tsx`
- Create: `packages/ui/src/components/select.tsx`
- Create: `packages/ui/src/components/textarea.tsx`
- Create: `packages/ui/src/components/separator.tsx`

**Approach:**
- Run `npx shadcn@latest add table badge select textarea separator -c packages/ui`
- Verify each component is exported and importable via `@code-fast-example/ui/components/<name>`

**Patterns to follow:**
- Existing component files in `packages/ui/src/components/`
- Check `packages/ui/package.json` exports to ensure subpath exports work

**Test scenarios:**
- Each component is importable from its package subpath
- No TypeScript errors after installation

**Verification:**
- `pnpm run check-types` passes
- Components are available for use in subsequent units

---

- [x] **Unit 2: Build dashboard page with summary cards and recent invoices**

**Goal:** Replace the dashboard stub with functional summary cards, a "Create Invoice" button, and a recent invoices list.

**Requirements:** R1, R2, R3, R9, R10

**Dependencies:** Unit 1 (badge component for status badges)

**Files:**
- Create: `apps/web/src/app/dashboard/dashboard-content.tsx` — Client Component with tRPC queries
- Create: `apps/web/src/app/dashboard/loading.tsx`
- Create: `apps/web/src/app/dashboard/error.tsx`
- Modify: `apps/web/src/app/dashboard/page.tsx` — Server Component renders auth guard + DashboardContent

**Approach:**
- `page.tsx` remains a Server Component with auth guard, renders `<DashboardContent />`
- `dashboard-content.tsx` is `"use client"` — uses `useSuspenseQuery` with `trpc.invoice.dashboardStats.queryOptions()` for summary cards
- Uses `useSuspenseQuery` with `trpc.invoice.list.queryOptions({})` to get recent invoices (take first 5 client-side)
- Summary cards use the Card component: Total Invoices (count), Total Paid (formatted currency), Total Outstanding (formatted currency)
- "Buat Invoice Baru" button links to `/dashboard/invoices/new` using Next.js `Link`
- Recent invoices rendered as a simple card/list with invoice number, client name, date, total, and status Badge
- Each invoice row links to `/dashboard/invoices/[id]`
- Currency formatting via `Intl.NumberFormat` using hardcoded defaults (IDR/id-ID) initially — business profile integration comes with settings page
- `loading.tsx` uses Skeleton components for cards and list
- `error.tsx` is `"use client"` with error message and retry button

**Patterns to follow:**
- Auth guard pattern from existing dashboard `page.tsx`
- tRPC client usage from `apps/web/src/utils/trpc.ts`
- Card component usage from `@code-fast-example/ui/components/card`
- Badge component for status display

**Test scenarios:**
- Dashboard shows 3 summary cards with correct labels
- "Buat Invoice Baru" button navigates to create page
- Recent invoices section shows up to 5 invoices
- Status badges display correct variant per status
- Loading state shows skeletons
- Error state shows retry button
- Responsive layout works at 375px width

**Verification:**
- Dashboard page renders with real data from tRPC
- `pnpm run check-types` passes
- `pnpm run build` succeeds

---

- [x] **Unit 3: Build invoice list page with table, filter, and search**

**Goal:** Replace the invoice list stub with a data table, status filter dropdown, and search input.

**Requirements:** R4, R5, R6, R9, R10

**Dependencies:** Unit 1 (table, badge, select components)

**Files:**
- Create: `apps/web/src/app/dashboard/invoices/invoice-list.tsx` — Client Component
- Create: `apps/web/src/app/dashboard/invoices/loading.tsx`
- Create: `apps/web/src/app/dashboard/invoices/error.tsx`
- Modify: `apps/web/src/app/dashboard/invoices/page.tsx` — Server Component renders auth guard + InvoiceList

**Approach:**
- `page.tsx` remains Server Component with auth guard, renders `<InvoiceList />`
- `invoice-list.tsx` is `"use client"` — manages filter/search state with `useState`
- Uses `useSuspenseQuery` with `trpc.invoice.list.queryOptions({ status, search })` — query re-runs when filters change
- Search input with debounce (300ms) using a simple `useEffect` + `setTimeout` pattern — no external debounce library
- Status filter uses Select component with options: All, Draft, Sent, Paid
- Table columns: Invoice Number, Client Name, Invoice Date, Due Date, Total, Status (Badge)
- Each row is clickable, navigates to `/dashboard/invoices/[id]`
- "Buat Invoice Baru" button at top right links to `/dashboard/invoices/new`
- Empty state when no invoices match filters
- Currency formatting via `Intl.NumberFormat`
- `loading.tsx` shows skeleton table rows
- `error.tsx` with retry

**Patterns to follow:**
- shadcn Table component pattern (Table, TableHeader, TableBody, TableRow, TableCell, etc.)
- Select component for filter dropdown
- Input component for search
- Badge for status display

**Test scenarios:**
- Table renders all invoices with correct columns
- Status filter changes the displayed invoices
- Search input filters by client name or invoice number (debounced)
- Clicking a row navigates to invoice detail
- Empty state displays when no results
- "Buat Invoice Baru" button is present and links correctly
- Responsive: table scrolls horizontally on mobile

**Verification:**
- Invoice list page renders with real data
- Filter and search work correctly
- `pnpm run check-types` passes
- `pnpm run build` succeeds

---

- [x] **Unit 4: Build business profile settings form**

**Goal:** Replace the settings stub with a form that loads and saves the business profile.

**Requirements:** R7, R8, R9, R10

**Dependencies:** Unit 1 (textarea, select, separator components)

**Files:**
- Create: `apps/web/src/app/dashboard/settings/settings-form.tsx` — Client Component
- Create: `apps/web/src/app/dashboard/settings/loading.tsx`
- Create: `apps/web/src/app/dashboard/settings/error.tsx`
- Modify: `apps/web/src/app/dashboard/settings/page.tsx` — Server Component renders auth guard + SettingsForm

**Approach:**
- `page.tsx` remains Server Component with auth guard, renders `<SettingsForm />`
- `settings-form.tsx` is `"use client"` — uses `useSuspenseQuery` with `trpc.businessProfile.get.queryOptions()` to load existing profile
- TanStack Form with Zod validator for all fields
- Fields: Business Name (required text), Address (textarea), Email (email input), Phone (text), Logo URL (URL input with preview), Currency (select: IDR, USD, SGD, MYR), Locale (select: id-ID, en-US)
- Logo URL field shows an `<img>` preview when a valid URL is entered
- On submit, calls `trpc.businessProfile.upsert.mutate()` and shows toast on success/error
- After successful save, invalidate the businessProfile.get query
- Form pre-fills with existing profile data or empty defaults for new profiles

**Patterns to follow:**
- TanStack Form pattern from `apps/web/src/components/sign-in-form.tsx`
- `form.Field` render prop for each field
- `form.Subscribe` for submit button state
- Toast via `sonner` on success/error

**Test scenarios:**
- Form loads with existing profile data pre-filled
- Form loads with empty defaults when no profile exists
- Business name is required — form shows validation error if empty
- Logo URL preview renders when valid URL is entered
- Currency and locale selects show correct options
- Save triggers upsert mutation and shows success toast
- Error during save shows error toast
- Responsive layout works at 375px

**Verification:**
- Settings form loads and saves correctly
- Data persists across page reloads
- `pnpm run check-types` passes
- `pnpm run build` succeeds

## System-Wide Impact

- **Interaction graph:** Dashboard and invoice list consume `invoice.dashboardStats` and `invoice.list` tRPC procedures. Settings form consumes `businessProfile.get` and `businessProfile.upsert`. No new server-side procedures needed.
- **Error propagation:** tRPC errors are caught by the global QueryCache `onError` handler (toast with retry). Route-level `error.tsx` catches rendering errors. `loading.tsx` provides Suspense fallbacks.
- **State lifecycle risks:** Settings form mutation should invalidate `businessProfile.get` query after save. Dashboard stats query should be fresh on navigation (default React Query stale behavior is fine).
- **API surface parity:** No API changes — all procedures already exist and are tested.

## Risks & Dependencies

- **shadcn/ui component compatibility**: Components are generated via CLI into `packages/ui`. The CLI may need configuration adjustments for the monorepo setup — verify with a single component first.
- **TanStack Form + Select component integration**: The shadcn Select component uses Radix-like controlled state. Need to wire it through TanStack Form's `field.handleChange`. The sign-in form pattern only shows text inputs — Select may need a slightly different integration approach.
- **tRPC useSuspenseQuery requires Suspense boundary**: The `loading.tsx` file at each route segment provides this. Without it, the page would suspend without a fallback.

## Sources & References

- **Origin document:** [docs/PRD.md](docs/PRD.md) — sections 6.2, 6.3, 6.6
- Related code: `apps/web/src/utils/trpc.ts`, `apps/web/src/components/sign-in-form.tsx`
- tRPC procedures: `packages/api/src/routers/invoice.ts`, `packages/api/src/routers/business-profile.ts`
