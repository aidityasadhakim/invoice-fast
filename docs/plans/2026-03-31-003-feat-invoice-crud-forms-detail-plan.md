---
title: "feat: Build invoice create/edit forms and detail view"
type: feat
status: completed
date: 2026-03-31
origin: docs/PRD.md
---

# feat: Build invoice create/edit forms and detail view

## Overview

Implement the invoice CRUD UI: a create form with dynamic line items, an edit form that reuses the same form component, a detail view page with status update buttons and delete confirmation, and navigation wiring between all invoice pages. These pages consume existing tRPC mutations and queries.

## Problem Frame

The tRPC backend for invoice CRUD is fully implemented and tested (create, update, getById, delete, updateStatus). All four invoice page routes exist as placeholder stubs. Users need functional forms to create and edit invoices with dynamic line items, a detail page to view invoices and manage their lifecycle (status updates, deletion), and smooth navigation between these views. (see origin: docs/PRD.md, sections 6.3, 6.4, 7.2, 7.3)

## Requirements Trace

- R1. Create invoice form with all fields: client name (required), client email, client address, invoice date, due date, discount %, tax %, notes (PRD 6.4)
- R2. Dynamic line items: add/remove rows with description, quantity, unit price, auto-calculated subtotal per row (PRD 6.4)
- R3. Invoice number is auto-generated (INV-XXX) — not shown in create form, visible in edit/detail (PRD 6.4)
- R4. Invoice date defaults to today, due date defaults to 14 days from today (PRD 6.4)
- R5. Total is auto-calculated: subtotal - discount + tax, displayed as read-only (PRD 6.4)
- R6. Save creates invoice as "draft" status by default (PRD 6.4)
- R7. Edit form loads existing invoice data and allows updating all fields except invoice number (PRD 6.3)
- R8. Detail page shows full invoice with all fields, line items table, and calculated totals (PRD 6.3)
- R9. Detail page has status update buttons: "Mark as Sent", "Mark as Paid" (PRD 6.3, 7.3)
- R10. Detail page has delete button with confirmation dialog (soft delete) (PRD 6.3)
- R11. After create/edit, navigate to the detail page (PRD 7.2)
- R12. All forms have client-side validation via Zod (PRD 12)
- R13. Mobile responsive (min 375px) (PRD 12)

## Scope Boundaries

- No PDF generation or download button — that is Phase 3
- No inline editing from the list page — edit requires navigating to the edit route
- No drag-and-drop reordering of line items — sortOrder is based on array index
- No client auto-complete or saved clients — manual entry per invoice per PRD 5.2
- Minimum 1 line item enforced by form validation

## Context & Research

### Relevant Code and Patterns

- TanStack Form pattern: `apps/web/src/components/sign-in-form.tsx` — `useForm`, `form.Field`, `form.Subscribe`, Zod validators
- tRPC mutations: `invoice.create` and `invoice.update` in `packages/api/src/routers/invoice.ts`
- tRPC queries: `invoice.getById` returns `{ ...invoice, items }` including line items
- tRPC mutations: `invoice.updateStatus`, `invoice.delete`
- Auth guard: all pages use server-side session check
- Navigation: Next.js `useRouter().push()` for programmatic navigation after mutations
- Toast: `sonner` for success/error notifications

### External References

- shadcn/ui dialog component needed for delete confirmation (install via `npx shadcn@latest add dialog -c packages/ui`)
- Date picker: will need a date input solution — either native HTML date input or a shadcn-compatible date picker

## Key Technical Decisions

- **Shared InvoiceForm component for create and edit**: A single `"use client"` form component that accepts optional initial data. When `initialData` is provided, it's edit mode; otherwise, create mode. This avoids duplicating complex form logic.
- **TanStack Form with dynamic array for line items**: Use TanStack Form's field array capabilities. Each line item is a nested form field with description, quantity, unitPrice, and auto-calculated subtotal.
- **Native HTML date inputs**: Use `<Input type="date">` for invoice date and due date. Simpler than a custom date picker and sufficient for MVP. The date format matches the tRPC input format (YYYY-MM-DD).
- **Auto-calculation in the form**: Subtotal per line item = qty * unitPrice. Invoice subtotal = sum of line subtotals. Discount and tax calculated from percentages. Total displayed as read-only. Calculations happen on every field change using TanStack Form's reactive values.
- **Optimistic navigation after mutations**: After successful create/update, immediately navigate to the detail page. No optimistic cache updates — rely on query invalidation.
- **Delete confirmation via Dialog component**: Standard shadcn Dialog with "Are you sure?" prompt. On confirm, calls `invoice.delete` mutation, then navigates to invoice list.

## Open Questions

### Resolved During Planning

- **How to handle line item subtotal calculation?**: Calculate client-side in the form on every qty/unitPrice change. Send the calculated subtotal to the server (the server also validates/recalculates).
- **Should edit page allow changing invoice status?**: No — status changes happen only on the detail page via dedicated buttons. The edit form handles data fields only.
- **What happens when getById returns null?**: Show a "not found" state or redirect. Use the Next.js `notFound()` function to trigger the not-found page.

### Deferred to Implementation

- **Exact form layout for mobile**: Determine column arrangement during implementation. Desktop may use 2-column grid for client fields; mobile stacks vertically.
- **TanStack Form array field API specifics**: The exact API for dynamic arrays needs to be verified against TanStack Form docs during implementation.

## High-Level Technical Design

> *This illustrates the intended approach and is directional guidance for review, not implementation specification. The implementing agent should treat it as context, not code to reproduce.*

```
InvoiceForm component (shared):
  Props: { initialData?: Invoice & { items }, mode: "create" | "edit" }
  
  Form sections:
    1. Client Info: name*, email, address
    2. Dates: invoiceDate (default today), dueDate (default +14 days)
    3. Line Items: dynamic array
       - Each row: description, qty, unitPrice, subtotal (auto)
       - "Add Item" button appends a row
       - Remove button per row (disabled if only 1 item)
    4. Totals: discount%, tax%, subtotal (auto), discount amount (auto), tax amount (auto), total (auto)
    5. Notes: optional textarea
    6. Actions: "Save as Draft" / "Save" button

  On submit:
    - create mode -> invoice.create.mutate() -> navigate to /dashboard/invoices/[id]
    - edit mode -> invoice.update.mutate() -> navigate to /dashboard/invoices/[id]

InvoiceDetail component:
  Loads invoice via getById
  Displays all fields in read-only layout
  Action buttons:
    - "Edit" -> navigate to /dashboard/invoices/[id]/edit
    - "Mark as Sent" (if draft) -> updateStatus({ status: "sent" })
    - "Mark as Paid" (if sent) -> updateStatus({ status: "paid" })
    - "Delete" -> confirmation dialog -> delete mutation -> navigate to list
```

## Implementation Units

- [x] **Unit 1: Add dialog component from shadcn/ui**

**Goal:** Install the dialog component needed for delete confirmation.

**Requirements:** Foundation for R10

**Dependencies:** None

**Files:**
- Create: `packages/ui/src/components/dialog.tsx`

**Approach:**
- Run `npx shadcn@latest add dialog -c packages/ui`
- Verify importable via `@code-fast-example/ui/components/dialog`

**Patterns to follow:**
- Existing component installation pattern in `packages/ui`

**Test scenarios:**
- Component is importable with no TypeScript errors

**Verification:**
- `pnpm run check-types` passes

---

- [x] **Unit 2: Build shared InvoiceForm component**

**Goal:** Create a reusable form component for both creating and editing invoices, with dynamic line items and auto-calculated totals.

**Requirements:** R1, R2, R4, R5, R12, R13

**Dependencies:** Phase 1 Unit 1 (textarea, separator components)

**Files:**
- Create: `apps/web/src/components/invoice-form.tsx` — Client Component

**Approach:**
- TanStack Form with Zod validation schema matching the tRPC create/update input
- Accept `initialData` prop for edit mode (pre-fill all fields) and `onSubmit` callback
- Client info section: name (required Input), email (Input type="email"), address (Textarea)
- Date section: invoiceDate (Input type="date", default today), dueDate (Input type="date", default +14 days)
- Line items section: dynamic array of items, each with description (Input), quantity (Input type="number"), unitPrice (Input type="number"), subtotal (read-only calculated)
- "Add Item" button to append a new empty row; remove button per row (disabled when only 1 item remains)
- Totals section: discountPercent (Input type="number"), taxPercent (Input type="number"), then read-only display of subtotal, discount amount, tax amount, and total
- Notes section: Textarea
- Auto-calculation: on any qty/unitPrice/discount/tax change, recalculate all derived values and display them
- Submit button text varies: "Create Invoice" vs "Update Invoice" based on mode
- All monetary inputs accept decimal strings to match tRPC input schema

**Patterns to follow:**
- TanStack Form pattern from `apps/web/src/components/sign-in-form.tsx`
- `form.Field` for each field, `form.Subscribe` for submit state
- UI imports from `@code-fast-example/ui/components/*`

**Test scenarios:**
- Form renders all sections with correct field types
- Default dates are set (today and +14 days)
- Adding a line item appends a new row
- Removing a line item removes the row (minimum 1 enforced)
- Changing qty or unitPrice recalculates line subtotal
- Changing discount/tax percentages recalculates totals
- Form validation prevents submit without required fields (client name, at least 1 item with description)
- Form pre-fills when initialData is provided

**Verification:**
- Component renders without errors in both create and edit contexts
- `pnpm run check-types` passes

---

- [x] **Unit 3: Wire up create invoice page**

**Goal:** Replace the create invoice stub with the InvoiceForm in create mode.

**Requirements:** R1, R2, R3, R4, R5, R6, R11, R13

**Dependencies:** Unit 2

**Files:**
- Create: `apps/web/src/app/dashboard/invoices/new/new-invoice-content.tsx` — Client Component
- Create: `apps/web/src/app/dashboard/invoices/new/loading.tsx`
- Create: `apps/web/src/app/dashboard/invoices/new/error.tsx`
- Modify: `apps/web/src/app/dashboard/invoices/new/page.tsx` — Server Component renders auth guard + NewInvoiceContent

**Approach:**
- `page.tsx` keeps auth guard, renders `<NewInvoiceContent />`
- `new-invoice-content.tsx` renders `<InvoiceForm mode="create" />` with an `onSubmit` handler that calls `trpc.invoice.create.mutate()`, shows success toast, and navigates to `/dashboard/invoices/[newId]`
- Invoice number is not shown in the create form (auto-generated server-side)
- After successful creation, invalidate invoice list and dashboard stats queries

**Patterns to follow:**
- tRPC mutation via `useMutation` from TanStack React Query
- Toast on success/error via sonner
- Navigation via `useRouter().push()`

**Test scenarios:**
- Create form renders with empty fields and default dates
- Submitting a valid form creates an invoice and navigates to detail page
- Submitting with missing required fields shows validation errors
- Error during creation shows error toast

**Verification:**
- New invoice appears in the list after creation
- `pnpm run check-types` passes
- `pnpm run build` succeeds

---

- [x] **Unit 4: Build invoice detail page**

**Goal:** Replace the detail stub with a full invoice view showing all data, status update buttons, edit link, and delete with confirmation.

**Requirements:** R3, R8, R9, R10, R13

**Dependencies:** Unit 1 (dialog), Phase 1 Units (table, badge)

**Files:**
- Create: `apps/web/src/app/dashboard/invoices/[id]/invoice-detail.tsx` — Client Component
- Create: `apps/web/src/app/dashboard/invoices/[id]/loading.tsx`
- Create: `apps/web/src/app/dashboard/invoices/[id]/error.tsx`
- Modify: `apps/web/src/app/dashboard/invoices/[id]/page.tsx` — Server Component passes id to InvoiceDetail

**Approach:**
- `page.tsx` keeps auth guard, extracts `id` from params, renders `<InvoiceDetail id={id} />`
- `invoice-detail.tsx` uses `useSuspenseQuery` with `trpc.invoice.getById.queryOptions({ id })`
- If query returns null, call `notFound()` to trigger the not-found page
- Display sections: invoice header (number, status badge, dates), client info, line items table (using shadcn Table), totals breakdown (subtotal, discount, tax, total), notes
- Action buttons bar:
  - "Edit" — Link to `/dashboard/invoices/[id]/edit`
  - "Mark as Sent" — visible when status is "draft", calls `updateStatus({ id, status: "sent" })`
  - "Mark as Paid" — visible when status is "sent", calls `updateStatus({ id, status: "paid" })`
  - "Delete" — opens confirmation Dialog, on confirm calls `invoice.delete`, navigates to list
- After status update, invalidate the getById query to refresh display
- After delete, invalidate list and stats queries, navigate to `/dashboard/invoices`
- Currency formatting via `Intl.NumberFormat`

**Patterns to follow:**
- shadcn Table for line items display
- shadcn Badge for status
- shadcn Dialog for delete confirmation
- Toast on mutation success/error

**Test scenarios:**
- Detail page renders all invoice fields and line items
- Status badge shows correct variant
- "Mark as Sent" button appears for draft invoices only
- "Mark as Paid" button appears for sent invoices only
- Neither status button appears for paid invoices
- Edit button navigates to edit page
- Delete button shows confirmation dialog
- Confirming delete removes invoice and navigates to list
- Canceling delete dialog keeps user on detail page
- Non-existent invoice ID shows 404

**Verification:**
- Detail page renders correctly with real data
- Status transitions work (draft -> sent -> paid)
- Delete with confirmation works
- `pnpm run check-types` passes
- `pnpm run build` succeeds

---

- [x] **Unit 5: Wire up edit invoice page**

**Goal:** Replace the edit stub with the InvoiceForm in edit mode, pre-filled with existing data.

**Requirements:** R7, R11, R12, R13

**Dependencies:** Unit 2, Unit 4

**Files:**
- Create: `apps/web/src/app/dashboard/invoices/[id]/edit/edit-invoice-content.tsx` — Client Component
- Create: `apps/web/src/app/dashboard/invoices/[id]/edit/loading.tsx`
- Create: `apps/web/src/app/dashboard/invoices/[id]/edit/error.tsx`
- Modify: `apps/web/src/app/dashboard/invoices/[id]/edit/page.tsx` — Server Component passes id

**Approach:**
- `page.tsx` keeps auth guard, extracts `id`, renders `<EditInvoiceContent id={id} />`
- `edit-invoice-content.tsx` loads invoice via `useSuspenseQuery` with `trpc.invoice.getById.queryOptions({ id })`
- If null, call `notFound()`
- Renders `<InvoiceForm mode="edit" initialData={invoice} />` with `onSubmit` that calls `trpc.invoice.update.mutate()`, shows toast, navigates to detail page
- Invoice number is displayed as read-only text above the form
- After update, invalidate getById, list, and stats queries

**Patterns to follow:**
- Same mutation/navigation pattern as create page
- InvoiceForm reuse with initialData prop

**Test scenarios:**
- Edit form loads with all existing data pre-filled
- Line items are pre-populated from the existing invoice
- Invoice number is visible but not editable
- Submitting updates the invoice and navigates to detail
- Non-existent invoice ID shows 404

**Verification:**
- Edit page loads and saves correctly
- Updated data appears on the detail page
- `pnpm run check-types` passes
- `pnpm run build` succeeds

## System-Wide Impact

- **Interaction graph:** Create and edit pages call `invoice.create` and `invoice.update` mutations. Detail page calls `invoice.getById` query, `invoice.updateStatus` and `invoice.delete` mutations. After mutations, relevant queries (list, stats, getById) need invalidation.
- **Error propagation:** Form validation errors are shown inline via TanStack Form. tRPC mutation errors are caught by the form's onSubmit error handler and shown as toasts. Route-level `error.tsx` catches rendering errors.
- **State lifecycle risks:** Query invalidation after mutations must cover all affected queries (list, stats, getById) to prevent stale data. Race condition if user navigates away during a mutation — mutations should complete in the background.
- **API surface parity:** No API changes needed. All required procedures exist.

## Risks & Dependencies

- **TanStack Form dynamic arrays**: The line items feature requires TanStack Form's array field support. This is a more advanced pattern than what's used in the sign-in form. If the API is awkward, consider a simpler `useState`-based array with TanStack Form for the non-array fields.
- **Date input cross-browser behavior**: Native `<input type="date">` renders differently across browsers. On Safari/Firefox mobile, the date picker may look different. This is acceptable for MVP.
- **Form state complexity**: The invoice form has many interdependent calculated fields. Need to ensure auto-calculations don't cause excessive re-renders. TanStack Form's subscription model should handle this efficiently.

## Sources & References

- **Origin document:** [docs/PRD.md](docs/PRD.md) — sections 6.3, 6.4, 7.2, 7.3
- Related code: `packages/api/src/routers/invoice.ts` (create/update input schemas)
- Form pattern: `apps/web/src/components/sign-in-form.tsx`
- tRPC client: `apps/web/src/utils/trpc.ts`
