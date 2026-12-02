/**
 * Integration test for the ingest pipeline. Needs a disposable Postgres database:
 *   TEST_DATABASE_URL=postgres://.../mfg_test npm test
 * Skipped when TEST_DATABASE_URL is not set. All tables in that database are truncated.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { DataSource, SourceData } from "@/ingest/source";
import type { Trade } from "@/lib/types";

const url = process.env.TEST_DATABASE_URL;
const tr = (date: string, close: number): Trade => ({ date, open: close, close, low: close - 5, high: close + 5, volume: 10, valueMnt: close * 10, deals: 1 });

function fakeSource(data: Partial<SourceData>, failTimes = 0): DataSource & { calls: (string | null)[] } {
  const calls: (string | null)[] = [];
  return {
    name: "fake",
    calls,
    async fetch({ since }) {
      calls.push(since);
      if (calls.length <= failTimes) throw new Error("boom");
      return { trades: [], nav: [], block: [], warnings: [], ...data };
    },
  };
}

describe.skipIf(!url)("runIngest (integration)", () => {
  let mod: typeof import("@/ingest/run");
  let dbm: typeof import("@/db");
  let sql: (q: string) => Promise<Record<string, unknown>[]>;

  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    dbm = await import("@/db");
    const { migrate } = await import("drizzle-orm/postgres-js/migrator");
    await migrate(dbm.getDb(), { migrationsFolder: "./drizzle" });
    mod = await import("@/ingest/run");
    const { sql: tag } = await import("drizzle-orm");
    sql = async (q) => (await dbm.getDb().execute(tag.raw(q))) as unknown as Record<string, unknown>[];
  });
  afterAll(async () => dbm?.closeDb());
  beforeEach(async () => {
    await sql("truncate trades, nav, block_trades, scrape_runs restart identity");
  });

  it("writes only dates after the latest stored trade and backfills missing NAV", async () => {
    await mod.runIngest({ source: fakeSource({ trades: [tr("2026-11-28", 1250), tr("2026-11-30", 1275)], nav: [{ date: "2026-11-28", nav: 1950 }] }), log: () => {} });

    const src = fakeSource({
      trades: [tr("2026-11-28", 9999), tr("2026-11-30", 1275), tr("2026-12-01", 1258)],
      nav: [{ date: "2026-11-28", nav: 1 }, { date: "2026-11-30", nav: 1955.02 }, { date: "2026-12-01", nav: 1958.16 }],
    });
    const r = await mod.runIngest({ source: src, log: () => {} });

    expect(src.calls).toEqual(["2026-11-30"]);
    expect(r).toMatchObject({ rowsTrades: 1, rowsNav: 2, latestDate: "2026-12-01" });
    expect(await sql("select date::text, close::float from trades order by date")).toEqual([
      { date: "2026-11-28", close: 1250 }, // not overwritten by the stale 9999
      { date: "2026-11-30", close: 1275 },
      { date: "2026-12-01", close: 1258 },
    ]);
    expect(await sql("select date::text, nav::float from nav order by date")).toEqual([
      { date: "2026-11-28", nav: 1950 },
      { date: "2026-11-30", nav: 1955.02 },
      { date: "2026-12-01", nav: 1958.16 },
    ]);
  });

  it("--full re-syncs everything", async () => {
    await mod.runIngest({ source: fakeSource({ trades: [tr("2026-11-28", 1250)] }), log: () => {} });
    const src = fakeSource({ trades: [tr("2026-11-28", 1251)] });
    await mod.runIngest({ source: src, full: true, log: () => {} });
    expect(src.calls).toEqual([null]);
    expect(await sql("select close::float from trades")).toEqual([{ close: 1251 }]);
  });

  it("retries once and logs both attempts", async () => {
    const src = fakeSource({ trades: [tr("2026-12-01", 1258)] }, 1);
    await mod.runIngest({ source: src, retryDelayMs: 0, log: () => {} });
    expect(await sql("select attempt, status, message from scrape_runs order by id")).toEqual([
      { attempt: 1, status: "failed", message: "boom" },
      { attempt: 2, status: "success", message: null },
    ]);
  });

  it("gives up after two failures", async () => {
    await expect(mod.runIngest({ source: fakeSource({}, 5), retryDelayMs: 0, log: () => {} })).rejects.toThrow("boom");
    expect(await sql("select count(*)::int n from scrape_runs where status = 'failed'")).toEqual([{ n: 2 }]);
  });

  it("refuses to write rows that fail validation", async () => {
    const bad = { ...tr("2026-12-01", 1258), close: 2000 };
    await expect(mod.runIngest({ source: fakeSource({ trades: [bad] }), retryDelayMs: 0, log: () => {} })).rejects.toThrow(/close 2000 outside/);
    expect(await sql("select count(*)::int n from trades")).toEqual([{ n: 0 }]);
  });
});
