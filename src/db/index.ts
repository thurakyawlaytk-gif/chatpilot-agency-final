import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import * as schema from "./schema";
const connectionString =
  process.env.DATABASE_URL || "postgresql://postgres:postgres@localhost:5432/pilothub";

const queryClient = postgres(connectionString, {
  max: 5,
  prepare: false,
});

export const db = drizzle(queryClient, { schema });
