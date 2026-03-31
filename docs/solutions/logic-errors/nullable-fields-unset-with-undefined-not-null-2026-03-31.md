---
title: "Optional fields cannot be cleared on edit due to Drizzle ORM undefined vs null semantics"
date: 2026-03-31
problem_type: logic_error
component: database
root_cause: logic_error
resolution_type: code_fix
severity: high
tags:
  - drizzle-orm
  - nullable-columns
  - undefined-vs-null
  - zod
  - update-semantics
symptoms:
  - "User clears an optional field and saves, but the old value reappears"
  - "Empty string converted to undefined via || undefined"
  - "Drizzle ORM .set() silently skips undefined fields, preserving the previous database value"
---

# Optional fields cannot be cleared on edit due to Drizzle ORM undefined vs null semantics

## Problem

Users could not clear optional invoice fields (clientEmail, clientAddress, notes) through the edit form. The form converted empty input strings to `undefined` via `|| undefined`. Drizzle ORM's `.set()` method silently skips any property whose value is `undefined`, preserving the old database values.

## Symptoms

- User clears an optional field (e.g., client email) and saves
- The form shows success, but the old value reappears on reload
- No error thrown — Drizzle silently omits the column from the UPDATE SET clause

## What Didn't Work

- Using `.optional()` in the Zod schema with `undefined` values seems like it should work — the schema accepts the value, the property exists on the object. But Drizzle draws a hard semantic line: `undefined` means "omit from SQL UPDATE" not "set to NULL".

## Solution

Three coordinated changes across form, schema, and mutation layers:

```typescript
// 1. Form submission — convert empty strings to null, never undefined
clientEmail: value.clientEmail || null,
clientAddress: value.clientAddress || null,
notes: value.notes || null,

// 2. Zod schema — use .nullish() to accept both null and undefined
clientEmail: z.string().email().nullish().describe("Client email"),
clientAddress: z.string().nullish().describe("Client address"),
notes: z.string().nullish().describe("Notes"),

// 3. Drizzle .set() — coalesce to null as a safety net
clientEmail: invoiceData.clientEmail ?? null,
clientAddress: invoiceData.clientAddress ?? null,
notes: invoiceData.notes ?? null,
```

## Why This Works

`null` is a real SQL value. When Drizzle sees `null` in `.set({ clientEmail: null })`, it generates `SET client_email = NULL`. `undefined` is JavaScript's "absent" signal that Drizzle honors by skipping the column entirely.

| JavaScript value | Drizzle behavior | SQL generated |
|---|---|---|
| `"alice@test.com"` | Includes in SET | `SET client_email = 'alice@test.com'` |
| `null` | Includes in SET | `SET client_email = NULL` |
| `undefined` | Skips column | Column omitted from SET clause |

The `?? null` coalesce at the Drizzle layer is the critical safety net — even if something upstream accidentally passes `undefined`, it gets converted to `null` before Drizzle sees it.

## Prevention

- **Convention**: In any ORM that distinguishes null from undefined (Drizzle, Prisma, MikroORM), establish a clear rule: `null` = "clear this field", `undefined` = "don't touch this field".
- **Zod schemas**: Use `.nullish()` (not `.optional()`) for optional-clearable fields.
- **Form layer**: Use `|| null` (not `|| undefined`) when converting empty form inputs.
- **ORM boundary**: Add `?? null` coalescing as a defensive layer before `.set()`.
- **Test**: Add a test that creates a record with an optional field set, then updates with null, and verifies the field is cleared.

## Related Issues

- Drizzle ORM partial update semantics: undefined is intentionally skipped to support partial updates
- Same pattern applies to Prisma's `undefined` vs `null` in update operations
