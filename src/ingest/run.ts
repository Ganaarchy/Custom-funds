import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { blockTrades, nav, scrapeRuns, trades } from "@/db/schema";
import { upsertBlockTrades, upsertNav, upsertTrades } from "@/db/upsert";
import type { DataSource } from "./source";
import { validate } from "./validate";

export interface IngestOptions {
  source: DataSource;
  full?: boolean;
  dryRun?: boolean;
  /** Total attempts (default 2 = one retry). */
  attempts?: number;
  retryDelayMs?: number;
  log?: (msg: string) => void;
}

export interface IngestResult {
  rowsTrades: number;
  rowsNav: number;
  rowsBlock: number;
  latestDate: string | null;
  warnings: string[];
}

async function latest(col: typeof trades.date | typeof nav.date | typeof blockTrades.date, table: typeof trades | typeof nav | typeof blockTrades) {
  const [row] = await getDb().select({ d: col }).from(table).orderBy(desc(col)).limit(1);
  return row?.d ?? null;
}

async function attemptOnce(opts: IngestOptions): Promise<IngestResult> {
  const log = opts.log ?? console.log;
  const db = getDb();
  const [lastTrade, lastBlock] = await Promise.all([latest(trades.date, trades), latest(blockTrades.date, blockTrades)]);
  const since = opts.full ? null : lastTrade;
  log(`source=${opts.source.name} mode=${opts.full ? "full" : "incremental"} since=${since ?? "(beginning)"}`);

  const data = await opts.source.fetch({ since });
  const newTrades = since ? data.trades.filter((t) => t.date > since) : data.trades;
  const newBlock = !opts.full && lastBlock ? data.block.filter((b) => b.date > lastBlock) : data.block;

  // NAV: anything newer, plus any date we don't have yet (backfills gaps where NAV was published late).
  let newNav = data.nav;
  if (!opts.full) {
    const have = new Set((await db.select({ d: nav.date }).from(nav)).map((r) => r.d));
    newNav = data.nav.filter((n) => !have.has(n.date));
  }

  const problems = validate(newTrades, newNav, newBlock);
  if (problems.length) throw new Error(`Validation failed:\n  ${problems.slice(0, 20).join("\n  ")}`);

  const result: IngestResult = {
    rowsTrades: newTrades.length,
    rowsNav: newNav.length,
    rowsBlock: newBlock.length,
    latestDate: newTrades.at(-1)?.date ?? lastTrade,
    warnings: data.warnings,
  };
  if (opts.dryRun) return result;

  await upsertTrades(newTrades);
  await upsertNav(newNav);
  await upsertBlockTrades(newBlock);
  return result;
}

/** Run the ingest with retry, logging every attempt to scrape_runs. Throws if all attempts fail. */
export async function runIngest(opts: IngestOptions): Promise<IngestResult> {
  const attempts = opts.attempts ?? 2;
  const log = opts.log ?? console.log;
  const db = getDb();
  let lastErr: unknown;

  for (let attempt = 1; attempt <= attempts; attempt++) {
    const [run] = opts.dryRun
      ? [null]
      : await db.insert(scrapeRuns).values({ status: "running", source: opts.source.name, mode: opts.full ? "full" : "incremental", attempt }).returning();
    try {
      const r = await attemptOnce(opts);
      if (run) {
        await db.update(scrapeRuns).set({
          status: "success", finishedAt: new Date(), rowsTrades: r.rowsTrades, rowsNav: r.rowsNav, rowsBlock: r.rowsBlock,
          latestDate: r.latestDate, message: r.warnings.length ? r.warnings.join("\n") : null,
        }).where(eq(scrapeRuns.id, run.id));
      }
      return r;
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      log(`attempt ${attempt}/${attempts} failed: ${msg}`);
      if (run) await db.update(scrapeRuns).set({ status: "failed", finishedAt: new Date(), message: msg }).where(eq(scrapeRuns.id, run.id));
      if (attempt < attempts) await new Promise((res) => setTimeout(res, opts.retryDelayMs ?? 60_000));
    }
  }
  throw lastErr;
}

/** Ask the website to rebuild its cached pages. */
export async function triggerRevalidate(siteUrl: string, secret: string): Promise<void> {
  const res = await fetch(new URL("/api/revalidate", siteUrl), { method: "POST", headers: { authorization: `Bearer ${secret}` } });
  if (!res.ok) throw new Error(`Revalidate failed: HTTP ${res.status}`);
}
