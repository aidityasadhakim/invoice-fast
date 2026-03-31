import { db } from "@code-fast-example/db";
import { invoiceItems, invoices } from "@code-fast-example/db/schema/invoice";
import { and, desc, eq, ilike, isNull, or, sql } from "drizzle-orm";
import z from "zod";

import { protectedProcedure, router } from "../index";

const lineItemSchema = z.object({
  description: z.string().min(1).describe("Item description"),
  quantity: z.string().describe("Quantity as decimal string"),
  unitPrice: z.string().describe("Unit price as decimal string"),
  subtotal: z.string().describe("Line subtotal as decimal string"),
  sortOrder: z.number().int().default(0).describe("Display order"),
});

export const invoiceRouter = router({
  dashboardStats: protectedProcedure.query(async ({ ctx }) => {
    const userId = ctx.session.user.id;

    const [stats] = await db
      .select({
        totalInvoices: sql<number>`count(*)::int`,
        totalPaid: sql<string>`coalesce(sum(case when ${invoices.status} = 'paid' then ${invoices.total}::numeric else 0 end), 0)::text`,
        totalOutstanding: sql<string>`coalesce(sum(case when ${invoices.status} != 'paid' then ${invoices.total}::numeric else 0 end), 0)::text`,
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
        const term = `%${input.search}%`;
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
        clientEmail: z.string().email().optional().describe("Client email"),
        clientAddress: z.string().optional().describe("Client address"),
        invoiceDate: z.string().describe("Invoice date (YYYY-MM-DD)"),
        dueDate: z.string().describe("Due date (YYYY-MM-DD)"),
        discountPercent: z.string().default("0").describe("Discount percentage"),
        taxPercent: z.string().default("0").describe("Tax percentage"),
        notes: z.string().optional().describe("Notes for the client"),
        items: z.array(lineItemSchema).min(1).describe("Line items"),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const userId = ctx.session.user.id;

      // Get next invoice sequence for this user
      const [seqResult] = await db
        .select({
          maxSeq: sql<number>`coalesce(max(${invoices.invoiceSequence}), 0)`,
        })
        .from(invoices)
        .where(eq(invoices.userId, userId));

      const nextSeq = (seqResult?.maxSeq ?? 0) + 1;
      const invoiceNumber = `INV-${String(nextSeq).padStart(3, "0")}`;

      // Calculate totals
      const subtotal = input.items.reduce((sum, item) => sum + Number.parseFloat(item.subtotal), 0);
      const discountAmount = subtotal * (Number.parseFloat(input.discountPercent) / 100);
      const taxAmount = (subtotal - discountAmount) * (Number.parseFloat(input.taxPercent) / 100);
      const total = subtotal - discountAmount + taxAmount;

      const [invoice] = await db
        .insert(invoices)
        .values({
          userId,
          invoiceNumber,
          invoiceSequence: nextSeq,
          clientName: input.clientName,
          clientEmail: input.clientEmail,
          clientAddress: input.clientAddress,
          invoiceDate: input.invoiceDate,
          dueDate: input.dueDate,
          discountPercent: input.discountPercent,
          taxPercent: input.taxPercent,
          subtotal: subtotal.toFixed(2),
          discountAmount: discountAmount.toFixed(2),
          taxAmount: taxAmount.toFixed(2),
          total: total.toFixed(2),
          notes: input.notes,
        })
        .returning();

      await db.insert(invoiceItems).values(
        input.items.map((item, index) => ({
          invoiceId: invoice.id,
          description: item.description,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          subtotal: item.subtotal,
          sortOrder: item.sortOrder ?? index,
        })),
      );

      return invoice;
    }),

  update: protectedProcedure
    .input(
      z.object({
        id: z.string().uuid().describe("Invoice ID"),
        clientName: z.string().min(1).describe("Client name"),
        clientEmail: z.string().email().optional().describe("Client email"),
        clientAddress: z.string().optional().describe("Client address"),
        invoiceDate: z.string().describe("Invoice date (YYYY-MM-DD)"),
        dueDate: z.string().describe("Due date (YYYY-MM-DD)"),
        discountPercent: z.string().default("0").describe("Discount percentage"),
        taxPercent: z.string().default("0").describe("Tax percentage"),
        notes: z.string().optional().describe("Notes for the client"),
        items: z.array(lineItemSchema).min(1).describe("Line items"),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const { id, items, ...invoiceData } = input;

      // Calculate totals
      const subtotal = items.reduce((sum, item) => sum + Number.parseFloat(item.subtotal), 0);
      const discountAmount = subtotal * (Number.parseFloat(invoiceData.discountPercent) / 100);
      const taxAmount =
        (subtotal - discountAmount) * (Number.parseFloat(invoiceData.taxPercent) / 100);
      const total = subtotal - discountAmount + taxAmount;

      const [invoice] = await db
        .update(invoices)
        .set({
          ...invoiceData,
          subtotal: subtotal.toFixed(2),
          discountAmount: discountAmount.toFixed(2),
          taxAmount: taxAmount.toFixed(2),
          total: total.toFixed(2),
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
        return null;
      }

      // Replace all items
      await db.delete(invoiceItems).where(eq(invoiceItems.invoiceId, id));
      await db.insert(invoiceItems).values(
        items.map((item, index) => ({
          invoiceId: id,
          description: item.description,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          subtotal: item.subtotal,
          sortOrder: item.sortOrder ?? index,
        })),
      );

      return invoice;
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
      return invoice ?? null;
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
      return invoice ?? null;
    }),
});
