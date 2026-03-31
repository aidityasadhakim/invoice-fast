import { relations } from "drizzle-orm";
import { pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth";

export const businessProfiles = pgTable("business_profiles", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id)
    .unique(),
  businessName: text("business_name").notNull(),
  address: text("address"),
  email: text("email"),
  phone: text("phone"),
  logoUrl: text("logo_url"),
  currency: text("currency").notNull().default("IDR"),
  locale: text("locale").notNull().default("id-ID"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
});

export const businessProfileRelations = relations(businessProfiles, ({ one }) => ({
  user: one(user, {
    fields: [businessProfiles.userId],
    references: [user.id],
  }),
}));
