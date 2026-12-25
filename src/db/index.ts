import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error("DATABASE_URL chưa được cấu hình");
}

// Reuse one client across hot reloads in dev; serverless functions get their own.
const globalForDb = globalThis as unknown as { pgClient?: ReturnType<typeof postgres> };

const client =
  globalForDb.pgClient ??
  postgres(url, {
    max: process.env.NODE_ENV === "production" ? 3 : 5,
    // Required for transaction-mode poolers (Neon pooled URL / PgBouncer).
    prepare: false,
  });

if (process.env.NODE_ENV !== "production") globalForDb.pgClient = client;

export const db = drizzle(client, { schema });
export { schema };
