import { config } from "dotenv";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

config({ path: ".env.local" });
config();

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.warn("[migrate] DATABASE_URL chưa có — bỏ qua migrate.");
    return;
  }
  const client = postgres(url, { max: 1, prepare: false });
  try {
    await migrate(drizzle(client), { migrationsFolder: "./drizzle" });
    console.log("[migrate] Đã cập nhật cấu trúc database.");
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error("[migrate] Lỗi:", err);
  process.exit(1);
});
