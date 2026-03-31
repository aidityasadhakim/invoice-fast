import { db } from "@code-fast-example/db";
import { todo } from "@code-fast-example/db/schema/todo";
import { like } from "drizzle-orm";
import { afterEach, describe, expect, it } from "vitest";
import { createCallerFactory } from "../../index";
import { appRouter } from "../index";

const createCaller = createCallerFactory(appRouter);
const TEST_PREFIX = "vitest::";

afterEach(async () => {
  await db.delete(todo).where(like(todo.text, `${TEST_PREFIX}%`));
});

describe("appRouter", () => {
  describe("healthCheck", () => {
    it("returns OK", async () => {
      const caller = createCaller({ auth: null, session: null });
      const result = await caller.healthCheck();
      expect(result).toBe("OK");
    });
  });

  describe("privateData", () => {
    it("throws UNAUTHORIZED when session is null", async () => {
      const caller = createCaller({ auth: null, session: null });
      await expect(caller.privateData()).rejects.toThrow("Authentication required");
    });

    it("returns user data when session has a user", async () => {
      const caller = createCaller({
        auth: null,
        session: {
          user: {
            id: "test-id",
            name: "Test User",
            email: "test@test.com",
            emailVerified: true,
            image: null,
            createdAt: new Date(),
            updatedAt: new Date(),
          },
          session: {
            id: "session-id",
            token: "test-token",
            userId: "test-id",
            expiresAt: new Date(Date.now() + 86400000),
            createdAt: new Date(),
            updatedAt: new Date(),
            ipAddress: null,
            userAgent: null,
          },
        },
      });
      const result = await caller.privateData();
      expect(result).toEqual({
        message: "This is private",
        user: expect.objectContaining({
          id: "test-id",
          name: "Test User",
          email: "test@test.com",
        }),
      });
    });
  });

  describe("todo", () => {
    it("getAll returns an array", async () => {
      const caller = createCaller({ auth: null, session: null });
      const result = await caller.todo.getAll();
      expect(Array.isArray(result)).toBe(true);
    });

    it("create creates a todo, then verify it exists in getAll", async () => {
      const caller = createCaller({ auth: null, session: null });
      await caller.todo.create({ text: `${TEST_PREFIX}create-test` });

      const todos = await caller.todo.getAll();
      const created = todos.find((t) => t.text === `${TEST_PREFIX}create-test`);
      expect(created).toBeDefined();
      expect(created?.completed).toBe(false);
    });

    it("toggle toggles completion status", async () => {
      const caller = createCaller({ auth: null, session: null });
      await caller.todo.create({ text: `${TEST_PREFIX}toggle-test` });

      let todos = await caller.todo.getAll();
      const created = todos.find((t) => t.text === `${TEST_PREFIX}toggle-test`);
      expect(created).toBeDefined();
      expect(created?.completed).toBe(false);

      await caller.todo.toggle({ id: created?.id, completed: true });

      todos = await caller.todo.getAll();
      const toggled = todos.find((t) => t.id === created?.id);
      expect(toggled?.completed).toBe(true);
    });

    it("delete removes a todo", async () => {
      const caller = createCaller({ auth: null, session: null });
      await caller.todo.create({ text: `${TEST_PREFIX}delete-test` });

      let todos = await caller.todo.getAll();
      const created = todos.find((t) => t.text === `${TEST_PREFIX}delete-test`);
      expect(created).toBeDefined();

      await caller.todo.delete({ id: created?.id });

      todos = await caller.todo.getAll();
      const deleted = todos.find((t) => t.id === created?.id);
      expect(deleted).toBeUndefined();
    });
  });
});
