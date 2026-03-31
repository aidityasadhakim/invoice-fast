import dotenv from "dotenv";

dotenv.config({
  path: "../../apps/web/.env",
});

import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { businessProfiles } from "./schema/business-profile";
import { invoiceItems, invoices } from "./schema/invoice";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL is not set");
}
const sql = neon(databaseUrl);
const db = drizzle(sql);

async function seed() {
  console.log("Clearing existing invoice data...");
  await db.delete(invoiceItems);
  await db.delete(invoices);
  await db.delete(businessProfiles);

  console.log("Seed complete (no user-dependent data to insert).");
  console.log("Business profiles and invoices are created per-user via the app.");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
