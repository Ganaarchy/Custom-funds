import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

function createDb() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  // prepare:false keeps us compatible with transaction-mode poolers (Supabase/Neon pooled URLs).
  const client = postgres(url, { max: 5, prepare: false });
  return { db: drizzle(client, { schema }), client };
}

type Db = ReturnType<typeof createDb>;
const g = globalThis as unknown as { __mfgDb?: Db };

/** Lazily-created singleton (survives Next.js dev hot reloads). */
export function getDb(): Db["db"] {
  g.__mfgDb ??= createDb();
  return g.__mfgDb.db;
}

export async function closeDb() {
  await g.__mfgDb?.client.end();
  g.__mfgDb = undefined;
}

export { schema };
