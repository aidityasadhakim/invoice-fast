import { relations } from "drizzle-orm";
import {
  date,
  decimal,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth";

export const invoiceStatusEnum = pgEnum("invoice_status", ["draft", "sent", "paid"]);

export const invoices = pgTable(
  "invoices",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id),
    invoiceNumber: text("invoice_number").notNull(),
    invoiceSequence: integer("invoice_sequence").notNull(),
    clientName: text("client_name").notNull(),
    clientEmail: text("client_email"),
    clientAddress: text("client_address"),
    invoiceDate: date("invoice_date").notNull(),
    dueDate: date("due_date").notNull(),
    status: invoiceStatusEnum("status").notNull().default("draft"),
    discountPercent: decimal("discount_percent", { precision: 5, scale: 2 }).notNull().default("0"),
    taxPercent: decimal("tax_percent", { precision: 5, scale: 2 }).notNull().default("0"),
    subtotal: decimal("subtotal", { precision: 15, scale: 2 }).notNull().default("0"),
    discountAmount: decimal("discount_amount", { precision: 15, scale: 2 }).notNull().default("0"),
    taxAmount: decimal("tax_amount", { precision: 15, scale: 2 }).notNull().default("0"),
    total: decimal("total", { precision: 15, scale: 2 }).notNull().default("0"),
    notes: text("notes"),
    deletedAt: timestamp("deleted_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (t) => [unique().on(t.userId, t.invoiceSequence)],
);

export const invoiceItems = pgTable("invoice_items", {
  id: uuid("id").defaultRandom().primaryKey(),
  invoiceId: uuid("invoice_id")
    .notNull()
    .references(() => invoices.id, { onDelete: "cascade" }),
  description: text("description").notNull(),
  quantity: decimal("quantity", { precision: 10, scale: 2 }).notNull(),
  unitPrice: decimal("unit_price", { precision: 15, scale: 2 }).notNull(),
  subtotal: decimal("subtotal", { precision: 15, scale: 2 }).notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const invoiceRelations = relations(invoices, ({ one, many }) => ({
  user: one(user, {
    fields: [invoices.userId],
    references: [user.id],
  }),
  items: many(invoiceItems),
}));

export const invoiceItemRelations = relations(invoiceItems, ({ one }) => ({
  invoice: one(invoices, {
    fields: [invoiceItems.invoiceId],
    references: [invoices.id],
  }),
}));
