import { getTableColumns, sql, type SQL } from "drizzle-orm";
import type { PgTable } from "drizzle-orm/pg-core";
import { getDb } from "./index";
import { blockTrades, nav, trades, type BlockRow, type NavRow, type TradeRow } from "./schema";

const BATCH = 500;

/** `SET col = excluded.col` for every column except the key; bumps updated_at. */
function excludedSet(table: PgTable, key: string): Record<string, SQL> {
  const set: Record<string, SQL> = {};
  for (const [prop, col] of Object.entries(getTableColumns(table))) {
    if (prop === key) continue;
    set[prop] = prop === "updatedAt" ? sql`now()` : sql.raw(`excluded."${col.name}"`);
  }
  return set;
}

async function upsert<T extends PgTable>(table: T, rows: T["$inferInsert"][]): Promise<number> {
  const db = getDb();
  const cols = getTableColumns(table);
  for (let i = 0; i < rows.length; i += BATCH) {
    await db
      .insert(table)
      .values(rows.slice(i, i + BATCH))
      .onConflictDoUpdate({ target: cols.date!, set: excludedSet(table, "date") });
  }
  return rows.length;
}

export const upsertTrades = (rows: TradeRow[]) => upsert(trades, rows);
export const upsertNav = (rows: NavRow[]) => upsert(nav, rows);
export const upsertBlockTrades = (rows: BlockRow[]) => upsert(blockTrades, rows);
