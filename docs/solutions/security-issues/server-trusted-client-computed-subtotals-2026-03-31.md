---
title: "Server trusted client-provided line item subtotals instead of computing server-side"
date: 2026-03-31
problem_type: security_issue
component: service_object
root_cause: missing_validation
resolution_type: code_fix
severity: critical
tags:
  - trpc
  - input-validation
  - monetary-computation
  - never-trust-client
  - invoice
symptoms:
  - "Malicious client could send inflated subtotal values that the server summed without verification"
  - "calculateTotals function accepted and used client-provided subtotal fields directly"
  - "quantity and unitPrice had no numeric validation, allowing NaN propagation"
---

# Server trusted client-provided line item subtotals instead of computing server-side

## Problem

The invoice creation endpoint accepted a `subtotal` field on each line item, and `calculateTotals` summed these client-provided subtotals to produce the invoice total. A malicious client could send `{ quantity: "2", unitPrice: "100", subtotal: "999" }` and the server would record 999 as the subtotal. Additionally, `quantity` and `unitPrice` used bare `z.string()` with no numeric checks — values like `"abc"` would produce NaN that propagated silently.

## Symptoms

- `calculateTotals` summed `item.subtotal` directly from client input
- `subtotal` field accepted by the Zod schema without verification against `quantity * unitPrice`
- Non-numeric strings passed validation and produced NaN stored as "NaN" in the database

## What Didn't Work

- The client-side form correctly recomputed subtotals before submitting. But client-side computation is a UI convenience, not a security boundary. Any HTTP client can send arbitrary JSON to the tRPC endpoint.

## Solution

Three changes: remove derived field from input, add numeric validation, compute server-side.

```typescript
// 1. Numeric string validator — rejects non-numeric and negative values
const numericString = z.string().refine(
  (v) => {
    const n = Number.parseFloat(v);
    return !Number.isNaN(n) && n >= 0;
  },
  { message: "Must be a non-negative number" },
);

// 2. Line item schema — subtotal REMOVED entirely
const lineItemSchema = z.object({
  description: z.string().min(1),
  quantity: numericString,
  unitPrice: numericString,
  sortOrder: z.number().int().default(0),
});

// 3. Server-side computation — single source of truth
function computeLineSubtotal(item: { quantity: string; unitPrice: string }): number {
  return Number.parseFloat(item.quantity) * Number.parseFloat(item.unitPrice);
}

function buildItemValues(invoiceId: string, items: z.infer<typeof lineItemSchema>[]) {
  return items.map((item, index) => ({
    invoiceId,
    description: item.description,
    quantity: item.quantity,
    unitPrice: item.unitPrice,
    subtotal: computeLineSubtotal(item).toFixed(2), // computed, not from input
    sortOrder: item.sortOrder ?? index,
  }));
}
```

## Why This Works

Removing `subtotal` from `lineItemSchema` makes the trust boundary explicit at the schema level — the server literally cannot receive a client-provided subtotal because Zod strips unknown fields. The server computes `quantity * unitPrice` itself. The `numericString` refine ensures inputs are parseable non-negative numbers, preventing NaN propagation.

**The trust boundary principle:** API input schemas define what the server accepts from the outside world. Derived values — anything computable from other accepted inputs — must not appear in the schema. If it's in the schema, someone will send a tampered version.

## Prevention

- **Never include derived/computed values in API input schemas.** The server computes: subtotals, totals, tax amounts, discount amounts, grand totals, running balances, aggregates.
- **Validate all numeric string inputs** with a refine that checks parseability and range (non-negative, within business limits).
- **The client computes for display, the server computes for record.** Client-side calculation is a UX optimization, not a data integrity mechanism.
- **Test with tampered inputs**: Send a request where derived fields don't match their inputs and verify the server ignores or rejects them.

## Related Issues

- OWASP: Mass Assignment / Insecure Direct Object References
- CWE-20: Improper Input Validation
