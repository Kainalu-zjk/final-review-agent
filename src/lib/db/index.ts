import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";

import { getServerEnv } from "@/lib/env";

import * as schema from "./schema";

export function createDatabase(databaseUrl?: string) {
  const sql = neon(databaseUrl ?? getServerEnv().DATABASE_URL);

  return drizzle(sql, { schema });
}

export type Database = ReturnType<typeof createDatabase>;

let database: Database | null = null;

export function getDatabase() {
  database ??= createDatabase();

  return database;
}
