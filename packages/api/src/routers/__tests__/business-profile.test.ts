import { db } from "@code-fast-example/db";
import { businessProfiles } from "@code-fast-example/db/schema/business-profile";
import { like } from "drizzle-orm";
import { afterEach, describe, expect, it } from "vitest";
import { createCallerFactory } from "../../index";
import { appRouter } from "../index";

const createCaller = createCallerFactory(appRouter);
const TEST_PREFIX = "vitest::";

const mockSession = {
  user: {
    id: "test-bp-user",
    name: "Test User",
    email: "test-bp@test.com",
    emailVerified: true,
    image: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  session: {
    id: "session-bp",
    token: "test-token-bp",
    userId: "test-bp-user",
    expiresAt: new Date(Date.now() + 86400000),
    createdAt: new Date(),
    updatedAt: new Date(),
    ipAddress: null,
    userAgent: null,
  },
};

afterEach(async () => {
  await db.delete(businessProfiles).where(like(businessProfiles.businessName, `${TEST_PREFIX}%`));
});

describe("businessProfile", () => {
  it("get returns null when no profile exists", async () => {
    const caller = createCaller({ auth: null, session: mockSession });
    const result = await caller.businessProfile.get();
    expect(result).toBeNull();
  });

  it("upsert creates a new profile and get retrieves it", async () => {
    const caller = createCaller({ auth: null, session: mockSession });

    const created = await caller.businessProfile.upsert({
      businessName: `${TEST_PREFIX}Test Business`,
      currency: "IDR",
      locale: "id-ID",
    });
    expect(created).toBeDefined();
    expect(created.businessName).toBe(`${TEST_PREFIX}Test Business`);

    const fetched = await caller.businessProfile.get();
    expect(fetched).toBeDefined();
    expect(fetched?.businessName).toBe(`${TEST_PREFIX}Test Business`);
  });

  it("upsert updates an existing profile", async () => {
    const caller = createCaller({ auth: null, session: mockSession });

    await caller.businessProfile.upsert({
      businessName: `${TEST_PREFIX}Original Name`,
    });

    const updated = await caller.businessProfile.upsert({
      businessName: `${TEST_PREFIX}Updated Name`,
      currency: "USD",
    });
    expect(updated.businessName).toBe(`${TEST_PREFIX}Updated Name`);
    expect(updated.currency).toBe("USD");
  });
});
