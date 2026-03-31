import { db } from "@code-fast-example/db";
import { invoiceItems, invoices } from "@code-fast-example/db/schema/invoice";
import { TRPCError } from "@trpc/server";
import { and, desc, eq, ilike, isNull, or, sql } from "drizzle-orm";
import z from "zod";

import { protectedProcedure, router } from "../index";

const numericString = z.string().refine(
  (v) => {
    const n = Number.parseFloat(v);
    return !Number.isNaN(n) && n >= 0;
  },
  { message: "Must be a non-negative number" },
);

const lineItemSchema = z.object({
  description: z.string().min(1).describe("Item description"),
  quantity: numericString.describe("Quantity as decimal string"),
  unitPrice: numericString.describe("Unit price as decimal string"),
  sortOrder: z.number().int().default(0).describe("Display order"),
});

const percentString = z
  .string()
  .default("0")
  .refine(
    (v) => {
      const n = Number.parseFloat(v);
      return !Number.isNaN(n) && n >= 0 && n <= 100;
    },
    { message: "Must be a number between 0 and 100" },
  );

function computeLineSubtotal(item: { quantity: string; unitPrice: string }): number {
  return Number.parseFloat(item.quantity) * Number.parseFloat(item.unitPrice);
}

function calculateTotals(
  items: { quantity: string; unitPrice: string }[],
  discountPercent: string,
  taxPercent: string,
) {
  const subtotal = items.reduce((sum, item) => sum + computeLineSubtotal(item), 0);
  const discountAmount = subtotal * (Number.parseFloat(discountPercent) / 100);
  const taxAmount = (subtotal - discountAmount) * (Number.parseFloat(taxPercent) / 100);
  const total = subtotal - discountAmount + taxAmount;
  return {
    subtotal: subtotal.toFixed(2),
    discountAmount: discountAmount.toFixed(2),
    taxAmount: taxAmount.toFixed(2),
    total: total.toFixed(2),
  };
}

function buildItemValues(invoiceId: string, items: z.infer<typeof lineItemSchema>[]) {
  return items.map((item, index) => ({
    invoiceId,
    description: item.description,
    quantity: item.quantity,
    unitPrice: item.unitPrice,
    subtotal: computeLineSubtotal(item).toFixed(2),
    sortOrder: item.sortOrder ?? index,
  }));
}

export const invoiceRouter = router({
  dashboardStats: protectedProcedure.query(async ({ ctx }) => {
    const userId = ctx.session.user.id;

    const [stats] = await db
      .select({
        totalInvoices: sql<number>`count(*)::int`,
        totalPaid: sql<string>`coalesce(sum(case when ${invoices.status} = 'paid' then ${invoices.total}::numeric else 0 end), 0)::text`,
        totalOutstanding: sql<string>`coalesce(sum(case when ${invoices.status} = 'sent' then ${invoices.total}::numeric else 0 end), 0)::text`,
      })
      .from(invoices)
      .where(and(eq(invoices.userId, userId), isNull(invoices.deletedAt)));

    return stats;
  }),

  list: protectedProcedure
    .input(
      z.object({
        status: z.enum(["draft", "sent", "paid"]).optional().describe("Filter by invoice status"),
        search: z.string().optional().describe("Search by client name or invoice number"),
      }),
    )
    .query(async ({ ctx, input }) => {
      const userId = ctx.session.user.id;
      const conditions = [eq(invoices.userId, userId), isNull(invoices.deletedAt)];

      if (input.status) {
        conditions.push(eq(invoices.status, input.status));
      }

      if (input.search) {
        const escaped = input.search.replace(/[%_\\]/g, "\\$&");
        const term = `%${escaped}%`;
        conditions.push(
          or(ilike(invoices.clientName, term), ilike(invoices.invoiceNumber, term)) ?? sql`true`,
        );
      }

      return await db
        .select()
        .from(invoices)
        .where(and(...conditions))
        .orderBy(desc(invoices.createdAt));
    }),

  getById: protectedProcedure
    .input(z.object({ id: z.string().uuid().describe("Invoice ID") }))
    .query(async ({ ctx, input }) => {
      const [invoice] = await db
        .select()
        .from(invoices)
        .where(
          and(
            eq(invoices.id, input.id),
            eq(invoices.userId, ctx.session.user.id),
            isNull(invoices.deletedAt),
          ),
        );

      if (!invoice) {
        return null;
      }

      const items = await db
        .select()
        .from(invoiceItems)
        .where(eq(invoiceItems.invoiceId, invoice.id))
        .orderBy(invoiceItems.sortOrder);

      return { ...invoice, items };
    }),

  create: protectedProcedure
    .input(
      z.object({
        clientName: z.string().min(1).describe("Client name"),
        clientEmail: z.string().email().nullish().describe("Client email"),
        clientAddress: z.string().nullish().describe("Client address"),
        invoiceDate: z.string().describe("Invoice date (YYYY-MM-DD)"),
        dueDate: z.string().describe("Due date (YYYY-MM-DD)"),
        discountPercent: percentString.describe("Discount percentage"),
        taxPercent: percentString.describe("Tax percentage"),
        notes: z.string().nullish().describe("Notes for the client"),
        items: z.array(lineItemSchema).min(1).describe("Line items"),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const userId = ctx.session.user.id;
      const totals = calculateTotals(input.items, input.discountPercent, input.taxPercent);

      return await db.transaction(async (tx) => {
        const [seqResult] = await tx
          .select({
            maxSeq: sql<number>`coalesce(max(${invoices.invoiceSequence}), 0)`,
          })
          .from(invoices)
          .where(eq(invoices.userId, userId));

        const nextSeq = (seqResult?.maxSeq ?? 0) + 1;
        const invoiceNumber = `INV-${String(nextSeq).padStart(3, "0")}`;

        const [invoice] = await tx
          .insert(invoices)
          .values({
            userId,
            invoiceNumber,
            invoiceSequence: nextSeq,
            clientName: input.clientName,
            clientEmail: input.clientEmail ?? null,
            clientAddress: input.clientAddress ?? null,
            invoiceDate: input.invoiceDate,
            dueDate: input.dueDate,
            discountPercent: input.discountPercent,
            taxPercent: input.taxPercent,
            ...totals,
            notes: input.notes ?? null,
          })
          .returning();

        await tx.insert(invoiceItems).values(buildItemValues(invoice.id, input.items));

        return invoice;
      });
    }),

  update: protectedProcedure
    .input(
      z.object({
        id: z.string().uuid().describe("Invoice ID"),
        clientName: z.string().min(1).describe("Client name"),
        clientEmail: z.string().email().nullish().describe("Client email"),
        clientAddress: z.string().nullish().describe("Client address"),
        invoiceDate: z.string().describe("Invoice date (YYYY-MM-DD)"),
        dueDate: z.string().describe("Due date (YYYY-MM-DD)"),
        discountPercent: percentString.describe("Discount percentage"),
        taxPercent: percentString.describe("Tax percentage"),
        notes: z.string().nullish().describe("Notes for the client"),
        items: z.array(lineItemSchema).min(1).describe("Line items"),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const { id, items, ...invoiceData } = input;
      const totals = calculateTotals(items, invoiceData.discountPercent, invoiceData.taxPercent);

      return await db.transaction(async (tx) => {
        const [invoice] = await tx
          .update(invoices)
          .set({
            clientName: invoiceData.clientName,
            clientEmail: invoiceData.clientEmail ?? null,
            clientAddress: invoiceData.clientAddress ?? null,
            invoiceDate: invoiceData.invoiceDate,
            dueDate: invoiceData.dueDate,
            discountPercent: invoiceData.discountPercent,
            taxPercent: invoiceData.taxPercent,
            notes: invoiceData.notes ?? null,
            ...totals,
          })
          .where(
            and(
              eq(invoices.id, id),
              eq(invoices.userId, ctx.session.user.id),
              isNull(invoices.deletedAt),
            ),
          )
          .returning();

        if (!invoice) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Invoice not found" });
        }

        await tx.delete(invoiceItems).where(eq(invoiceItems.invoiceId, id));
        await tx.insert(invoiceItems).values(buildItemValues(id, items));

        return invoice;
      });
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.string().uuid().describe("Invoice ID to soft-delete") }))
    .mutation(async ({ ctx, input }) => {
      const [invoice] = await db
        .update(invoices)
        .set({ deletedAt: new Date() })
        .where(
          and(
            eq(invoices.id, input.id),
            eq(invoices.userId, ctx.session.user.id),
            isNull(invoices.deletedAt),
          ),
        )
        .returning();
      if (!invoice) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Invoice not found" });
      }
      return invoice;
    }),

  updateStatus: protectedProcedure
    .input(
      z.object({
        id: z.string().uuid().describe("Invoice ID"),
        status: z.enum(["draft", "sent", "paid"]).describe("New status"),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const [invoice] = await db
        .update(invoices)
        .set({ status: input.status })
        .where(
          and(
            eq(invoices.id, input.id),
            eq(invoices.userId, ctx.session.user.id),
            isNull(invoices.deletedAt),
          ),
        )
        .returning();
      if (!invoice) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Invoice not found" });
      }
      return invoice;
    }),
});
