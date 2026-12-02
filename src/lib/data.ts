import "server-only";
import { and, asc, count, desc, eq, gte, lte, type SQL } from "drizzle-orm";
import { getDb } from "@/db";
import { blockTrades, nav, scrapeRuns, trades } from "@/db/schema";
import type { BlockTrade, NavPoint, Trade } from "./types";

const tradeCols = {
  date: trades.date, open: trades.open, close: trades.close, low: trades.low, high: trades.high,
  volume: trades.volume, valueMnt: trades.valueMnt, deals: trades.deals,
};
const blockCols = {
  date: blockTrades.date, low: blockTrades.low, high: blockTrades.high,
  volume: blockTrades.volume, valueMnt: blockTrades.valueMnt, deals: blockTrades.deals,
};

export async function getAllTrades(): Promise<Trade[]> {
  return getDb().select(tradeCols).from(trades).orderBy(asc(trades.date));
}

export async function getAllNav(): Promise<NavPoint[]> {
  return getDb().select({ date: nav.date, nav: nav.nav }).from(nav).orderBy(asc(nav.date));
}

export async function getBlockTrades(limit?: number): Promise<BlockTrade[]> {
  const q = getDb().select(blockCols).from(blockTrades).orderBy(desc(blockTrades.date));
  return limit ? q.limit(limit) : q;
}

export interface Range { from?: string; to?: string }

function rangeWhere(col: typeof trades.date | typeof blockTrades.date | typeof nav.date, r: Range): SQL | undefined {
  return and(r.from ? gte(col, r.from) : undefined, r.to ? lte(col, r.to) : undefined);
}

/**
 * Newest-first page of trades. Fetches one extra (older) row so the last visible row can show its change;
 * `page` is clamped to the available range.
 */
export async function getTradesPage(r: Range, requestedPage: number, pageSize: number) {
  const db = getDb();
  const where = rangeWhere(trades.date, r);
  const [totalRow] = await db.select({ n: count() }).from(trades).where(where);
  const total = totalRow?.n ?? 0;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(1, requestedPage), pages);
  const rows = await db.select(tradeCols).from(trades).where(where).orderBy(desc(trades.date)).limit(pageSize + 1).offset((page - 1) * pageSize);
  return { rows: rows.slice(0, pageSize), olderClose: rows[pageSize]?.close, total, page, pages };
}

export async function getTradesInRange(r: Range): Promise<Trade[]> {
  return getDb().select(tradeCols).from(trades).where(rangeWhere(trades.date, r)).orderBy(asc(trades.date));
}
export async function getNavInRange(r: Range): Promise<NavPoint[]> {
  return getDb().select({ date: nav.date, nav: nav.nav }).from(nav).where(rangeWhere(nav.date, r)).orderBy(asc(nav.date));
}
export async function getBlockInRange(r: Range): Promise<BlockTrade[]> {
  return getDb().select(blockCols).from(blockTrades).where(rangeWhere(blockTrades.date, r)).orderBy(asc(blockTrades.date));
}

/** Finish time of the most recent successful ingest or seed. */
export async function getLastUpdated(): Promise<Date | null> {
  const [row] = await getDb()
    .select({ at: scrapeRuns.finishedAt })
    .from(scrapeRuns)
    .where(eq(scrapeRuns.status, "success"))
    .orderBy(desc(scrapeRuns.finishedAt))
    .limit(1);
  return row?.at ?? null;
}
