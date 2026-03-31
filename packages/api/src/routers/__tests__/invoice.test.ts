import { db } from "@code-fast-example/db";
import { invoiceItems, invoices } from "@code-fast-example/db/schema/invoice";
import { like } from "drizzle-orm";
import { afterEach, describe, expect, it } from "vitest";
import { createCallerFactory } from "../../index";
import { appRouter } from "../index";

const createCaller = createCallerFactory(appRouter);
const TEST_PREFIX = "vitest::";

const mockSession = {
  user: {
    id: "test-inv-user",
    name: "Test User",
    email: "test-inv@test.com",
    emailVerified: true,
    image: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  session: {
    id: "session-inv",
    token: "test-token-inv",
    userId: "test-inv-user",
    expiresAt: new Date(Date.now() + 86400000),
    createdAt: new Date(),
    updatedAt: new Date(),
    ipAddress: null,
    userAgent: null,
  },
};

afterEach(async () => {
  // Items cascade-delete with invoices
  const testInvoices = await db
    .select({ id: invoices.id })
    .from(invoices)
    .where(like(invoices.clientName, `${TEST_PREFIX}%`));

  for (const inv of testInvoices) {
    await db.delete(invoiceItems).where(like(invoiceItems.invoiceId, inv.id));
  }
  await db.delete(invoices).where(like(invoices.clientName, `${TEST_PREFIX}%`));
});

describe("invoice", () => {
  const sampleInput = {
    clientName: `${TEST_PREFIX}Acme Corp`,
    invoiceDate: "2026-03-01",
    dueDate: "2026-03-15",
    discountPercent: "0",
    taxPercent: "0",
    items: [
      {
        description: "Web Development",
        quantity: "10",
        unitPrice: "500000",
        subtotal: "5000000",
        sortOrder: 0,
      },
    ],
  };

  it("create creates an invoice with items", async () => {
    const caller = createCaller({ auth: null, session: mockSession });
    const invoice = await caller.invoice.create(sampleInput);

    expect(invoice).toBeDefined();
    expect(invoice.invoiceNumber).toBe("INV-001");
    expect(invoice.clientName).toBe(`${TEST_PREFIX}Acme Corp`);
    expect(invoice.total).toBe("5000000.00");
  });

  it("list returns user invoices", async () => {
    const caller = createCaller({ auth: null, session: mockSession });
    await caller.invoice.create(sampleInput);

    const list = await caller.invoice.list({});
    expect(list.length).toBeGreaterThanOrEqual(1);
    expect(list.some((inv) => inv.clientName === `${TEST_PREFIX}Acme Corp`)).toBe(true);
  });

  it("getById returns invoice with items", async () => {
    const caller = createCaller({ auth: null, session: mockSession });
    const created = await caller.invoice.create(sampleInput);

    const invoice = await caller.invoice.getById({ id: created.id });
    expect(invoice).toBeDefined();
    expect(invoice?.items).toHaveLength(1);
    expect(invoice?.items[0].description).toBe("Web Development");
  });

  it("updateStatus changes invoice status", async () => {
    const caller = createCaller({ auth: null, session: mockSession });
    const created = await caller.invoice.create(sampleInput);

    const updated = await caller.invoice.updateStatus({ id: created.id, status: "sent" });
    expect(updated?.status).toBe("sent");
  });

  it("delete soft-deletes an invoice", async () => {
    const caller = createCaller({ auth: null, session: mockSession });
    const created = await caller.invoice.create(sampleInput);

    await caller.invoice.delete({ id: created.id });

    const fetched = await caller.invoice.getById({ id: created.id });
    expect(fetched).toBeNull();
  });

  it("dashboardStats returns totals", async () => {
    const caller = createCaller({ auth: null, session: mockSession });
    await caller.invoice.create(sampleInput);

    const stats = await caller.invoice.dashboardStats();
    expect(stats.totalInvoices).toBeGreaterThanOrEqual(1);
  });
});
