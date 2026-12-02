/**
 * Daily ingest. Fetches dates after the latest stored trade (or everything with --full),
 * backfills missing NAV dates, upserts, logs to scrape_runs, retries once, then triggers revalidation.
 *   npm run ingest                       # incremental, source from INGEST_SOURCE
 *   npm run ingest -- --full             # full re-sync
 *   npm run ingest -- --source csv:seed  # override source
 *   npm run ingest -- --dry-run          # fetch + validate only, no writes
 */
import "dotenv/config";
import { parseArgs } from "node:util";
import { closeDb } from "../src/db";
import { runIngest, triggerRevalidate } from "../src/ingest/run";
import { resolveSource } from "../src/ingest/source";

const { values } = parseArgs({
  options: {
    full: { type: "boolean", default: false },
    "dry-run": { type: "boolean", default: false },
    source: { type: "string" },
  },
});

let exitCode = 0;
try {
  const source = resolveSource(values.source ?? process.env.INGEST_SOURCE);
  const r = await runIngest({ source, full: values.full, dryRun: values["dry-run"] });
  console.log(`${values["dry-run"] ? "[dry run] would write" : "wrote"} trades=${r.rowsTrades} nav=${r.rowsNav} block=${r.rowsBlock}; latest trade ${r.latestDate}`);
  for (const w of r.warnings) console.warn(`warning: ${w}`);

  const { SITE_URL, REVALIDATE_SECRET } = process.env;
  if (!values["dry-run"] && SITE_URL && REVALIDATE_SECRET) {
    try {
      await triggerRevalidate(SITE_URL, REVALIDATE_SECRET);
      console.log(`revalidated ${SITE_URL}`);
    } catch (err) {
      // Data is stored; surface the failure so the workflow goes red, but don't undo the run.
      console.error(String(err));
      exitCode = 1;
    }
  } else if (!values["dry-run"]) {
    console.log("SITE_URL / REVALIDATE_SECRET not set; skipped revalidation.");
  }
} catch (err) {
  console.error(err instanceof Error ? err.message : err);
  exitCode = 1;
} finally {
  await closeDb();
}
process.exit(exitCode);
