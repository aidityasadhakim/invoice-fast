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
        address: z.string().nullish().describe("Business address"),
        email: z.string().email().nullish().describe("Business email"),
        phone: z.string().nullish().describe("Business phone number"),
        logoUrl: z
          .string()
          .url()
          .refine((url) => url.startsWith("https://"), {
            message: "Logo URL must use HTTPS",
          })
          .nullish()
          .describe("Business logo URL"),
        currency: z.enum(["IDR", "USD", "SGD", "MYR"]).default("IDR").describe("Currency code"),
        locale: z.enum(["id-ID", "en-US"]).default("id-ID").describe("Locale"),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const [result] = await db
        .insert(businessProfiles)
        .values({
          userId: ctx.session.user.id,
          businessName: input.businessName,
          address: input.address ?? null,
          email: input.email ?? null,
          phone: input.phone ?? null,
          logoUrl: input.logoUrl ?? null,
          currency: input.currency,
          locale: input.locale,
        })
        .onConflictDoUpdate({
          target: businessProfiles.userId,
          set: {
            businessName: input.businessName,
            address: input.address ?? null,
            email: input.email ?? null,
            phone: input.phone ?? null,
            logoUrl: input.logoUrl ?? null,
            currency: input.currency,
            locale: input.locale,
          },
        })
        .returning();
      return result;
    }),
});
