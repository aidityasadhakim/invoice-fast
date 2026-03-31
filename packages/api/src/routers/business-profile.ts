import { db } from "@code-fast-example/db";
import { businessProfiles } from "@code-fast-example/db/schema/business-profile";
import { eq } from "drizzle-orm";
import z from "zod";

import { protectedProcedure, router } from "../index";

export const businessProfileRouter = router({
  get: protectedProcedure.query(async ({ ctx }) => {
    const [profile] = await db
      .select()
      .from(businessProfiles)
      .where(eq(businessProfiles.userId, ctx.session.user.id));
    return profile ?? null;
  }),

  upsert: protectedProcedure
    .input(
      z.object({
        businessName: z.string().min(1).describe("The business name"),
        address: z.string().optional().describe("Business address"),
        email: z.string().email().optional().describe("Business email"),
        phone: z.string().optional().describe("Business phone number"),
        logoUrl: z.string().url().optional().describe("Business logo URL"),
        currency: z.enum(["IDR", "USD", "SGD", "MYR"]).default("IDR").describe("Currency code"),
        locale: z.enum(["id-ID", "en-US"]).default("id-ID").describe("Locale"),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const [existing] = await db
        .select()
        .from(businessProfiles)
        .where(eq(businessProfiles.userId, ctx.session.user.id));

      if (existing) {
        const [updated] = await db
          .update(businessProfiles)
          .set(input)
          .where(eq(businessProfiles.userId, ctx.session.user.id))
          .returning();
        return updated;
      }

      const [created] = await db
        .insert(businessProfiles)
        .values({
          userId: ctx.session.user.id,
          ...input,
        })
        .returning();
      return created;
    }),
});
