import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { getServerEnv } from "@/lib/env.server";

const connectionString = getServerEnv().DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is not configured");
}
const pool = new Pool({ connectionString });

export const db = drizzle(pool);
