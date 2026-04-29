import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { getServerEnv } from "@/lib/env.server";

const connectionString =
  getServerEnv().DATABASE_URL || "postgres://postgres:postgres@localhost:5432/pilothub";
const pool = new Pool({ connectionString });

export const db = drizzle(pool);
