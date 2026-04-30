import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import * as schema from "./schema";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is not configured");
}

const queryClient = postgres(connectionString, {
  max: 5,
  prepare: false,
});

export const db = drizzle(queryClient, { schema });
