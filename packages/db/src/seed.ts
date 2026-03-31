import dotenv from "dotenv";

dotenv.config({
  path: "../../apps/web/.env",
});

import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { todo } from "./schema/todo";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL is not set");
}
const sql = neon(databaseUrl);
const db = drizzle(sql);

async function seed() {
  console.log("Clearing existing todos...");
  await db.delete(todo);

  console.log("Inserting seed todos...");
  const inserted = await db
    .insert(todo)
    .values([
      { text: "Learn TypeScript", completed: true },
      { text: "Build a tRPC API", completed: true },
      { text: "Set up authentication", completed: false },
      { text: "Deploy to production", completed: false },
      { text: "Write documentation", completed: false },
    ])
    .returning();

  console.log(`Seeded ${inserted.length} todos`);
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
