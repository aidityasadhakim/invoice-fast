import { db } from "@code-fast-example/db";
import { todo } from "@code-fast-example/db/schema/todo";
import { eq } from "drizzle-orm";
import z from "zod";

import { publicProcedure, router } from "../index";

export const todoRouter = router({
  getAll: publicProcedure.query(async () => {
    return await db.select().from(todo);
  }),

  create: publicProcedure
    .input(z.object({ text: z.string().min(1).describe("The todo item text") }))
    .mutation(async ({ input }) => {
      return await db.insert(todo).values({
        text: input.text,
      });
    }),

  toggle: publicProcedure
    .input(
      z.object({
        id: z.number().describe("The todo item ID"),
        completed: z.boolean().describe("Whether the todo is completed"),
      }),
    )
    .mutation(async ({ input }) => {
      return await db.update(todo).set({ completed: input.completed }).where(eq(todo.id, input.id));
    }),

  delete: publicProcedure
    .input(z.object({ id: z.number().describe("The todo item ID to delete") }))
    .mutation(async ({ input }) => {
      return await db.delete(todo).where(eq(todo.id, input.id));
    }),
});
