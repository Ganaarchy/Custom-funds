/**
 * Load seed CSVs into the database. Idempotent: rows are upserted by date.
 *   npm run db:seed                 # reads ./seed/{trades,nav,block}.csv
 *   npm run db:seed -- --dir path   # another folder
 * Missing files are skipped with a notice.
 */
import "dotenv/config";
import { eq } from "drizzle-orm";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { closeDb, getDb } from "../src/db";
import { scrapeRuns } from "../src/db/schema";
import { upsertBlockTrades, upsertNav, upsertTrades } from "../src/db/upsert";
import { readBlockCsv, readNavCsv, readTradesCsv } from "../src/lib/csv";

const { values } = parseArgs({ options: { dir: { type: "string", default: "seed" } } });
const dir = path.resolve(values.dir!);

function load<T>(file: string, read: (text: string) => T): T | null {
  const p = path.join(dir, file);
  if (!existsSync(p)) {
    console.log(`- ${file}: not found, skipped`);
    return null;
  }
  return read(readFileSync(p, "utf8"));
}

const db = getDb();
const [run] = await db.insert(scrapeRuns).values({ status: "running", source: "seed", mode: "seed" }).returning();

try {
  const trades = load("trades.csv", readTradesCsv) ?? [];
  const navResult = load("nav.csv", readNavCsv);
  const block = load("block.csv", readBlockCsv) ?? [];

  if (navResult?.conflicts.length) {
    for (const c of navResult.conflicts) console.warn(`  nav ${c.date}: kept ${c.kept.nav}, dropped ${c.dropped.nav}`);
  }
  const navRows = navResult?.rows ?? [];

  const counts = {
    rowsTrades: await upsertTrades(trades),
    rowsNav: await upsertNav(navRows),
    rowsBlock: await upsertBlockTrades(block),
  };
  const latestDate = trades.at(-1)?.date ?? null;
  await db
    .update(scrapeRuns)
    .set({ status: "success", finishedAt: new Date(), latestDate, ...counts })
    .where(eq(scrapeRuns.id, run!.id));
  console.log(`Seeded trades=${counts.rowsTrades} nav=${counts.rowsNav} block=${counts.rowsBlock} (latest trade ${latestDate ?? "-"})`);
} catch (err) {
  await db
    .update(scrapeRuns)
    .set({ status: "failed", finishedAt: new Date(), message: String(err) })
    .where(eq(scrapeRuns.id, run!.id));
  throw err;
} finally {
  await closeDb();
}
