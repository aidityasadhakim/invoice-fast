---
title: "feat: Add PDF generation and download for invoices"
type: feat
status: completed
date: 2026-03-31
origin: docs/PRD.md
---

# feat: Add PDF generation and download for invoices

## Overview

Add server-side PDF generation for invoices using `@react-pdf/renderer`. Users can download a professional PDF from the invoice detail page. The PDF includes business profile header, invoice metadata, client info, line items table, totals breakdown, and footer notes.

## Problem Frame

Users need to generate and download professional invoices as PDF files to send to their clients. This is the core value proposition of InvoiceFast — without PDF download, the app is just a database of invoice records. The PDF must look professional, include all invoice data plus the user's business profile information, and respect their currency/locale settings. (see origin: docs/PRD.md, sections 6.5, 7.4)

## Requirements Trace

- R1. PDF generation from the invoice detail page via a "Download PDF" button (PRD 6.3, 7.4)
- R2. PDF header: business logo (if set), business name, address, email, phone (PRD 6.5)
- R3. PDF invoice metadata: invoice number, invoice date, due date (PRD 6.5)
- R4. PDF "Bill to" section: client name, email, address (PRD 6.5)
- R5. PDF line items table: No, Description, Qty, Unit Price, Subtotal (PRD 6.5)
- R6. PDF totals summary: Subtotal, Discount, Tax, Total (bold) (PRD 6.5)
- R7. PDF notes section: optional notes from seller to client (PRD 6.5)
- R8. PDF footer: "Terima kasih" + business name (PRD 6.5)
- R9. Currency formatting uses the business profile's currency and locale settings (PRD 6.5)
- R10. PDF generation completes within 5 seconds for invoices with 10 line items (PRD 12)

## Scope Boundaries

- One fixed PDF template — no multiple template options (PRD 5.1)
- No email sending — download only (PRD 5.2)
- No PDF preview in-browser — direct download on button click
- No custom font uploads — use a bundled professional font

## Context & Research

### Relevant Code and Patterns

- Invoice data: `trpc.invoice.getById` returns `{ ...invoice, items }` with all needed fields
- Business profile: `trpc.businessProfile.get` returns profile or null
- Auth: server-side session check via `auth.api.getSession({ headers })`
- Route Handler pattern: existing at `apps/web/src/app/api/trpc/[trpc]/route.ts` and `apps/web/src/app/api/auth/[...all]/route.ts`
- DB direct access: `packages/db` exports `db` and schemas for direct Drizzle queries

### External References

- `@react-pdf/renderer@^4.3.0` — supports React 19, ESM-only, custom React reconciler
- `renderToBuffer` API generates a Node.js Buffer from a PDF Document component
- Must add `serverExternalPackages: ['@react-pdf/renderer']` to `next.config.ts` to prevent bundler issues
- PDF tables are built with flexbox `<View>` rows — no native `<Table>` component
- Font files should be bundled locally (not CDN) for reliable Vercel cold-start performance
- The React Compiler does not interfere with server-side PDF generation via Route Handlers

## Key Technical Decisions

- **Server-side generation via Next.js Route Handler**: Keeps the ~5MB library out of the client bundle. Uses `renderToBuffer` in a GET Route Handler at `/api/invoice/[id]/pdf`. The client triggers download via fetch + blob approach for loading states, or a simple `<a>` tag.
- **PDF logic lives in `apps/web`**: The PDF template and Route Handler are tightly coupled to the web app. No need for a separate `packages/pdf` package — the template is only used in one place and the overhead of a new package isn't justified for MVP.
- **Direct Drizzle queries in the Route Handler**: The Route Handler fetches invoice data and business profile directly from the DB (not via tRPC) to avoid the overhead of going through the tRPC HTTP layer. Auth is checked via `auth.api.getSession({ headers })` directly.
- **Bundled font for professional output**: Register a clean sans-serif font (e.g., Inter or the system Geist font) via `Font.register()` with font files in `public/fonts/`. This ensures consistent rendering across environments.
- **Currency formatting via Intl.NumberFormat**: Uses the business profile's `currency` and `locale` fields. Falls back to IDR/id-ID when no profile exists. Runs server-side in Node.js with full ICU support.

## Open Questions

### Resolved During Planning

- **Server-side or client-side PDF generation?**: Server-side via Route Handler. Avoids client bundle bloat, SSR issues, and React Compiler conflicts.
- **Where does the PDF template code live?**: In `apps/web/src/lib/pdf/` — close to the Route Handler that uses it. No separate package needed.
- **How to authenticate the PDF download?**: The Route Handler checks the session via `auth.api.getSession({ headers: request.headers })`. The fetch call from the client includes credentials.
- **How to verify the user owns the invoice?**: The Drizzle query in the Route Handler filters by both `invoices.id` and `invoices.userId` matching the session user.

### Deferred to Implementation

- **Exact PDF styling and spacing**: Fine-tune during implementation based on visual output.
- **Whether to use Geist font or Inter**: Check which is easier to bundle and register with react-pdf. Either works.
- **Logo image handling**: If the logoUrl is an external URL, `renderToBuffer` will fetch it during generation. Verify this works reliably. May need to convert to base64 first.

## High-Level Technical Design

> *This illustrates the intended approach and is directional guidance for review, not implementation specification. The implementing agent should treat it as context, not code to reproduce.*

```
Request flow:
  Client clicks "Download PDF"
    -> fetch("/api/invoice/[id]/pdf", { credentials: "include" })
    -> Route Handler:
         1. Check session (auth.api.getSession)
         2. Query invoice + items (Drizzle, scoped to userId)
         3. Query business profile (Drizzle, scoped to userId)
         4. Build props object with formatted data
         5. renderToBuffer(<InvoiceDocument {...props} />)
         6. Return Response with Content-Type: application/pdf, Content-Disposition: attachment
    -> Client receives blob, triggers download

PDF Document structure:
  <Document>
    <Page size="A4">
      [Header] Logo + Business Name/Address/Email/Phone
      [Meta Row] Invoice #, Date, Due Date  |  Bill To: Client Name/Address
      [Line Items Table] No | Description | Qty | Unit Price | Subtotal
      [Totals] Subtotal, Discount (X%), Tax (X%), Total (bold)
      [Notes] Optional seller notes
      [Footer] "Terima kasih — {businessName}"
    </Page>
  </Document>
```

## Implementation Units

- [x] **Unit 1: Install @react-pdf/renderer and configure Next.js**

**Goal:** Add the PDF library dependency and configure Next.js to handle it correctly.

**Requirements:** Foundation for all R1-R10

**Dependencies:** None

**Files:**
- Modify: `apps/web/package.json` — add `@react-pdf/renderer` dependency
- Modify: `apps/web/next.config.ts` — add `serverExternalPackages: ['@react-pdf/renderer']`

**Approach:**
- Install via `pnpm add @react-pdf/renderer --filter web` (or the workspace name)
- Add `serverExternalPackages: ['@react-pdf/renderer']` to the Next.js config object
- Verify the app still builds after adding the dependency

**Patterns to follow:**
- Existing `next.config.ts` structure

**Test scenarios:**
- App builds successfully with the new dependency
- No bundler errors related to Node.js native modules

**Verification:**
- `pnpm run check-types` passes
- `pnpm run build` succeeds (with env vars)

---

- [x] **Unit 2: Create PDF invoice template component**

**Goal:** Build the react-pdf Document component that renders a professional invoice PDF.

**Requirements:** R2, R3, R4, R5, R6, R7, R8, R9

**Dependencies:** Unit 1

**Files:**
- Create: `apps/web/src/lib/pdf/invoice-template.tsx` — PDF Document component
- Create: `apps/web/src/lib/pdf/styles.ts` — StyleSheet for the PDF template
- Create: `apps/web/src/lib/pdf/fonts.ts` — Font registration

**Approach:**
- `fonts.ts` registers a professional font via `Font.register()`. Bundle font files in `apps/web/public/fonts/`. Register regular and bold weights.
- `styles.ts` defines a `StyleSheet.create()` object with all PDF styles: page margins, header layout, table columns (percentage-based widths), totals alignment, footer positioning.
- `invoice-template.tsx` exports an `InvoiceDocument` component accepting typed props:
  - Business profile data (name, address, email, phone, logoUrl, currency, locale)
  - Invoice data (number, date, dueDate, clientName, clientEmail, clientAddress, notes)
  - Line items array
  - Calculated totals (subtotal, discountPercent, discountAmount, taxPercent, taxAmount, total)
- Template sections: Header (logo + business info), Meta + Bill To (two-column), Line Items Table (flexbox rows with header), Totals (right-aligned), Notes (conditional), Footer (fixed, repeats on multi-page)
- Currency formatting helper using `Intl.NumberFormat(locale, { style: 'currency', currency })`
- All data is pre-formatted before rendering — no business logic in the template

**Patterns to follow:**
- react-pdf component API: `Document`, `Page`, `View`, `Text`, `Image`, `StyleSheet`
- Flexbox layout for table-like structures

**Test scenarios:**
- Template renders without errors when given complete data
- Template handles missing optional fields (no logo, no email, no notes)
- Currency formatting works for IDR, USD, SGD, MYR
- Line items table renders correct number of rows
- Totals section shows discount and tax only when non-zero

**Verification:**
- Template component is importable and TypeScript-clean
- `pnpm run check-types` passes

---

- [x] **Unit 3: Create PDF download Route Handler**

**Goal:** Build the API route that generates and serves the PDF.

**Requirements:** R1, R10

**Dependencies:** Unit 2

**Files:**
- Create: `apps/web/src/app/api/invoice/[id]/pdf/route.ts`

**Approach:**
- Export a GET handler that:
  1. Checks session via `auth.api.getSession({ headers: request.headers })` — return 401 if no session
  2. Parses and validates `id` param (UUID format)
  3. Queries the invoice with items from DB (Drizzle), scoped to `userId` from session and `deletedAt IS NULL`
  4. Returns 404 if invoice not found
  5. Queries the business profile from DB, scoped to `userId`
  6. Calls `renderToBuffer(<InvoiceDocument {...data} />)`
  7. Returns `new NextResponse(buffer)` with headers: `Content-Type: application/pdf`, `Content-Disposition: attachment; filename="INV-XXX.pdf"`
- Import db and schemas directly from `@code-fast-example/db`
- Import auth from `@code-fast-example/auth`

**Patterns to follow:**
- Auth check pattern from existing dashboard pages (adapted for Route Handler)
- DB query pattern from `packages/api/src/routers/invoice.ts` (getById logic)
- Route Handler pattern from existing `apps/web/src/app/api/` routes

**Test scenarios:**
- Authenticated user can download their own invoice as PDF
- Unauthenticated request returns 401
- Request for non-existent invoice returns 404
- Request for another user's invoice returns 404
- PDF Content-Type and Content-Disposition headers are correct
- Generation completes within 5 seconds for 10 line items

**Verification:**
- Downloading via curl or browser produces a valid PDF file
- PDF contains all expected sections
- `pnpm run check-types` passes

---

- [x] **Unit 4: Add "Download PDF" button to invoice detail page**

**Goal:** Add a download button to the invoice detail page that fetches and downloads the PDF.

**Requirements:** R1

**Dependencies:** Unit 3, Phase 2 Unit 4 (invoice detail page must exist)

**Files:**
- Modify: `apps/web/src/app/dashboard/invoices/[id]/invoice-detail.tsx` — add Download PDF button

**Approach:**
- Add a "Download PDF" button to the action buttons bar on the detail page
- On click, use a fetch-based download approach:
  1. Set a loading state on the button
  2. Fetch `/api/invoice/${id}/pdf` with `credentials: "include"`
  3. Convert response to blob
  4. Create an object URL and trigger download via a temporary anchor element
  5. Clear loading state
- Show error toast if the fetch fails
- Button shows "Downloading..." state while loading

**Patterns to follow:**
- Button component from `@code-fast-example/ui/components/button`
- Toast via sonner for error handling
- Loading state pattern from existing form submit buttons

**Test scenarios:**
- Download button is visible on the detail page
- Clicking triggers a PDF download with correct filename
- Loading state shows while generating
- Error toast appears if download fails
- Button is not disabled for any invoice status (can download draft, sent, or paid)

**Verification:**
- Full end-to-end: create invoice -> view detail -> download PDF -> PDF contains correct data
- `pnpm run check-types` passes
- `pnpm run build` succeeds

## System-Wide Impact

- **Interaction graph:** The PDF Route Handler directly queries the DB (bypassing tRPC). It depends on `@code-fast-example/db` and `@code-fast-example/auth` packages. The client-side download button on the detail page calls this route.
- **Error propagation:** Route Handler returns HTTP error codes (401, 404, 500). Client-side fetch catches these and shows toasts. No tRPC error handling involved.
- **State lifecycle risks:** No state mutations — PDF generation is read-only. No cache invalidation needed.
- **API surface parity:** This adds a new HTTP endpoint (`/api/invoice/[id]/pdf`) outside the tRPC router. It follows REST conventions for file download.

## Risks & Dependencies

- **@react-pdf/renderer bundle size**: The library adds ~5-10MB to the serverless function. Well within Vercel's 50MB limit but worth monitoring.
- **Font bundling**: Font files in `public/fonts/` need to be accessible at build time. Verify the `Font.register()` path resolves correctly in both dev and production (Vercel).
- **Logo URL fetching**: If the business profile has a `logoUrl`, `renderToBuffer` will fetch it during generation. External URLs may be slow or fail. Consider a timeout or fallback to generating without logo if fetch fails.
- **Cold start latency**: First PDF generation on a cold Vercel function may take 1-2 seconds for library initialization + font loading. Subsequent calls are fast. Within the 5-second requirement.
- **React Compiler**: Not a concern for server-side Route Handlers — the PDF template components are never processed by the React Compiler.

## Sources & References

- **Origin document:** [docs/PRD.md](docs/PRD.md) — sections 6.5, 7.4
- @react-pdf/renderer v4.3 documentation: https://react-pdf.org
- React 19 compatibility: https://react-pdf.org/compatibility
- Next.js serverExternalPackages: https://nextjs.org/docs/app/api-reference/config/next-config-js/serverExternalPackages
- Route Handler pattern: `apps/web/src/app/api/trpc/[trpc]/route.ts`
- Invoice data schema: `packages/api/src/routers/invoice.ts` (getById procedure)
