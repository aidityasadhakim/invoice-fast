import { protectedProcedure, publicProcedure, router } from "../index";
import { businessProfileRouter } from "./business-profile";
import { invoiceRouter } from "./invoice";

export const appRouter = router({
  healthCheck: publicProcedure.query(() => {
    return "OK";
  }),
  privateData: protectedProcedure.query(({ ctx }) => {
    return {
      message: "This is private",
      user: ctx.session.user,
    };
  }),
  businessProfile: businessProfileRouter,
  invoice: invoiceRouter,
});
export type AppRouter = typeof appRouter;
