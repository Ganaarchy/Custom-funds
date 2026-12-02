import { bigint, date, integer, numeric, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

const price = (name: string) => numeric(name, { precision: 14, scale: 2, mode: "number" });
const money = (name: string) => numeric(name, { precision: 20, scale: 2, mode: "number" });
const updatedAt = () => timestamp("updated_at", { withTimezone: true }).notNull().defaultNow();

/** Daily order-book trading for MFG. One row per trading day. */
export const trades = pgTable("trades", {
  date: date("date", { mode: "string" }).primaryKey(),
  open: price("open").notNull(),
  close: price("close").notNull(),
  low: price("low").notNull(),
  high: price("high").notNull(),
  volume: bigint("volume", { mode: "number" }).notNull(),
  valueMnt: money("value_mnt").notNull(),
  deals: integer("deals").notNull(),
  updatedAt: updatedAt(),
});

/** Net asset value per unit, as published by the fund. */
export const nav = pgTable("nav", {
  date: date("date", { mode: "string" }).primaryKey(),
  nav: numeric("nav", { precision: 14, scale: 4, mode: "number" }).notNull(),
  updatedAt: updatedAt(),
});

/** Negotiated block trades (no open/close). */
export const blockTrades = pgTable("block_trades", {
  date: date("date", { mode: "string" }).primaryKey(),
  low: price("low").notNull(),
  high: price("high").notNull(),
  volume: bigint("volume", { mode: "number" }).notNull(),
  valueMnt: money("value_mnt").notNull(),
  deals: integer("deals").notNull(),
  updatedAt: updatedAt(),
});

/** One row per ingest attempt (seed, scheduled or manual). */
export const scrapeRuns = pgTable("scrape_runs", {
  id: serial("id").primaryKey(),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
  status: text("status", { enum: ["running", "success", "failed"] }).notNull(),
  source: text("source").notNull(),
  mode: text("mode", { enum: ["incremental", "full", "seed"] }).notNull(),
  attempt: integer("attempt").notNull().default(1),
  rowsTrades: integer("rows_trades").notNull().default(0),
  rowsNav: integer("rows_nav").notNull().default(0),
  rowsBlock: integer("rows_block").notNull().default(0),
  latestDate: date("latest_date", { mode: "string" }),
  message: text("message"),
});

export type TradeRow = typeof trades.$inferInsert;
export type NavRow = typeof nav.$inferInsert;
export type BlockRow = typeof blockTrades.$inferInsert;
