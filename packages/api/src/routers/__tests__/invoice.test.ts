import { db } from "@code-fast-example/db";
import { invoices } from "@code-fast-example/db/schema/invoice";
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

const otherUserSession = {
  user: {
    id: "test-inv-other",
    name: "Other User",
    email: "test-inv-other@test.com",
    emailVerified: true,
    image: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  session: {
    id: "session-inv-other",
    token: "test-token-inv-other",
    userId: "test-inv-other",
    expiresAt: new Date(Date.now() + 86400000),
    createdAt: new Date(),
    updatedAt: new Date(),
    ipAddress: null,
    userAgent: null,
  },
};

afterEach(async () => {
  // Items cascade-delete with invoices via ON DELETE CASCADE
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

  it("create with discount and tax calculates totals correctly", async () => {
    const caller = createCaller({ auth: null, session: mockSession });
    const invoice = await caller.invoice.create({
      ...sampleInput,
      clientName: `${TEST_PREFIX}Tax Corp`,
      discountPercent: "10",
      taxPercent: "11",
      items: [
        {
          description: "Consulting",
          quantity: "1",
          unitPrice: "1000000",
          sortOrder: 0,
        },
      ],
    });

    // subtotal: 1000000, discount: 100000, taxable: 900000, tax: 99000, total: 999000
    expect(invoice.subtotal).toBe("1000000.00");
    expect(invoice.discountAmount).toBe("100000.00");
    expect(invoice.taxAmount).toBe("99000.00");
    expect(invoice.total).toBe("999000.00");
  });

  it("create generates sequential invoice numbers", async () => {
    const caller = createCaller({ auth: null, session: mockSession });
    const first = await caller.invoice.create(sampleInput);
    const second = await caller.invoice.create({
      ...sampleInput,
      clientName: `${TEST_PREFIX}Second Client`,
    });

    expect(first.invoiceNumber).toBe("INV-001");
    expect(second.invoiceNumber).toBe("INV-002");
  });

  it("list returns user invoices", async () => {
    const caller = createCaller({ auth: null, session: mockSession });
    await caller.invoice.create(sampleInput);

    const list = await caller.invoice.list({});
    expect(list.length).toBeGreaterThanOrEqual(1);
    expect(list.some((inv) => inv.clientName === `${TEST_PREFIX}Acme Corp`)).toBe(true);
  });

  it("list filters by status", async () => {
    const caller = createCaller({ auth: null, session: mockSession });
    const created = await caller.invoice.create(sampleInput);
    await caller.invoice.updateStatus({ id: created.id, status: "sent" });

    const drafts = await caller.invoice.list({ status: "draft" });
    const sent = await caller.invoice.list({ status: "sent" });

    expect(drafts.some((inv) => inv.id === created.id)).toBe(false);
    expect(sent.some((inv) => inv.id === created.id)).toBe(true);
  });

  it("list filters by search term", async () => {
    const caller = createCaller({ auth: null, session: mockSession });
    await caller.invoice.create(sampleInput);
    await caller.invoice.create({
      ...sampleInput,
      clientName: `${TEST_PREFIX}Banana Inc`,
    });

    const results = await caller.invoice.list({ search: "Acme" });
    expect(results.every((inv) => inv.clientName.includes("Acme"))).toBe(true);
  });

  it("getById returns invoice with items", async () => {
    const caller = createCaller({ auth: null, session: mockSession });
    const created = await caller.invoice.create(sampleInput);

    const invoice = await caller.invoice.getById({ id: created.id });
    expect(invoice).toBeDefined();
    expect(invoice?.items).toHaveLength(1);
    expect(invoice?.items[0].description).toBe("Web Development");
  });

  it("getById returns null for non-existent invoice", async () => {
    const caller = createCaller({ auth: null, session: mockSession });
    const result = await caller.invoice.getById({ id: "00000000-0000-0000-0000-000000000000" });
    expect(result).toBeNull();
  });

  it("getById returns null for other user's invoice", async () => {
    const caller = createCaller({ auth: null, session: mockSession });
    const created = await caller.invoice.create(sampleInput);

    const otherCaller = createCaller({ auth: null, session: otherUserSession });
    const result = await otherCaller.invoice.getById({ id: created.id });
    expect(result).toBeNull();
  });

  it("update modifies invoice and replaces items", async () => {
    const caller = createCaller({ auth: null, session: mockSession });
    const created = await caller.invoice.create(sampleInput);

    const updated = await caller.invoice.update({
      id: created.id,
      clientName: `${TEST_PREFIX}Updated Corp`,
      invoiceDate: "2026-04-01",
      dueDate: "2026-04-15",
      discountPercent: "5",
      taxPercent: "10",
      items: [
        {
          description: "Design",
          quantity: "2",
          unitPrice: "1000000",
          sortOrder: 0,
        },
        {
          description: "Dev",
          quantity: "3",
          unitPrice: "500000",
          sortOrder: 1,
        },
      ],
    });

    expect(updated.clientName).toBe(`${TEST_PREFIX}Updated Corp`);
    // subtotal: 3500000, discount: 175000, taxable: 3325000, tax: 332500, total: 3657500
    expect(updated.subtotal).toBe("3500000.00");
    expect(updated.total).toBe("3657500.00");

    const fetched = await caller.invoice.getById({ id: created.id });
    expect(fetched?.items).toHaveLength(2);
    expect(fetched?.items[0].description).toBe("Design");
    expect(fetched?.items[1].description).toBe("Dev");
  });

  it("update throws NOT_FOUND for non-existent invoice", async () => {
    const caller = createCaller({ auth: null, session: mockSession });
    await expect(
      caller.invoice.update({
        id: "00000000-0000-0000-0000-000000000000",
        clientName: `${TEST_PREFIX}Ghost`,
        invoiceDate: "2026-01-01",
        dueDate: "2026-01-15",
        items: [{ description: "x", quantity: "1", unitPrice: "1", sortOrder: 0 }],
      }),
    ).rejects.toThrow("NOT_FOUND");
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

  it("dashboardStats returns correct paid vs outstanding totals", async () => {
    const caller = createCaller({ auth: null, session: mockSession });

    await caller.invoice.create(sampleInput);
    const sent = await caller.invoice.create({
      ...sampleInput,
      clientName: `${TEST_PREFIX}Sent Corp`,
    });
    await caller.invoice.updateStatus({ id: sent.id, status: "sent" });

    const paid = await caller.invoice.create({
      ...sampleInput,
      clientName: `${TEST_PREFIX}Paid Corp`,
    });
    await caller.invoice.updateStatus({ id: paid.id, status: "sent" });
    await caller.invoice.updateStatus({ id: paid.id, status: "paid" });

    const stats = await caller.invoice.dashboardStats();
    expect(stats.totalInvoices).toBeGreaterThanOrEqual(3);

    // Only sent invoices count as outstanding, not drafts
    const outstanding = Number.parseFloat(stats.totalOutstanding);
    const paidTotal = Number.parseFloat(stats.totalPaid);
    expect(outstanding).toBeGreaterThanOrEqual(5000000);
    expect(paidTotal).toBeGreaterThanOrEqual(5000000);
  });

  it("update rejects other user's invoice", async () => {
    const caller = createCaller({ auth: null, session: mockSession });
    const created = await caller.invoice.create(sampleInput);

    const otherCaller = createCaller({ auth: null, session: otherUserSession });
    await expect(
      otherCaller.invoice.update({
        id: created.id,
        clientName: `${TEST_PREFIX}Hacked`,
        invoiceDate: "2026-01-01",
        dueDate: "2026-01-15",
        items: [{ description: "x", quantity: "1", unitPrice: "1", sortOrder: 0 }],
      }),
    ).rejects.toThrow("NOT_FOUND");
  });

  it("updateStatus rejects other user's invoice", async () => {
    const caller = createCaller({ auth: null, session: mockSession });
    const created = await caller.invoice.create(sampleInput);

    const otherCaller = createCaller({ auth: null, session: otherUserSession });
    await expect(
      otherCaller.invoice.updateStatus({ id: created.id, status: "sent" }),
    ).rejects.toThrow("NOT_FOUND");
  });

  it("delete rejects other user's invoice", async () => {
    const caller = createCaller({ auth: null, session: mockSession });
    const created = await caller.invoice.create(sampleInput);

    const otherCaller = createCaller({ auth: null, session: otherUserSession });
    await expect(otherCaller.invoice.delete({ id: created.id })).rejects.toThrow("NOT_FOUND");

    // Verify invoice still exists for the owner
    const fetched = await caller.invoice.getById({ id: created.id });
    expect(fetched).not.toBeNull();
  });
});
