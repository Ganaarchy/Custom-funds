import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { readBlockCsv, readNavCsv, readTradesCsv } from "@/lib/csv";
import type { BlockTrade, NavPoint, Trade } from "@/lib/types";

export interface SourceData {
  trades: Trade[];
  nav: NavPoint[];
  block: BlockTrade[];
  warnings: string[];
}

export interface FetchOptions {
  /** Latest trade date already stored, or null for a full re-sync. Sources may return more; the runner filters. */
  since: string | null;
}

export interface DataSource {
  name: string;
  fetch(opts: FetchOptions): Promise<SourceData>;
}

/** Reads trades.csv / nav.csv / block.csv from a folder. For local testing and manual recovery. */
export function csvDirSource(dir: string): DataSource {
  return {
    name: `csv:${dir}`,
    async fetch() {
      const read = (f: string) => (existsSync(path.join(dir, f)) ? readFileSync(path.join(dir, f), "utf8") : null);
      const navText = read("nav.csv");
      const navResult = navText ? readNavCsv(navText) : { rows: [], conflicts: [] };
      return {
        trades: read("trades.csv") ? readTradesCsv(read("trades.csv")!) : [],
        nav: navResult.rows,
        block: read("block.csv") ? readBlockCsv(read("block.csv")!) : [],
        warnings: navResult.conflicts.map((c) => `nav ${c.date}: conflicting values ${c.kept.nav} / ${c.dropped.nav}, kept first`),
      };
    },
  };
}

/**
 * Resolve INGEST_SOURCE. Supported:
 *   csv:<folder>   read CSVs from a folder
 * The MSE adapter is added once MSE confirms how automated access is provided
 * (see docs/mse-data-request.md); open.mse.mn blocks automated browsers on /securities/.
 */
export function resolveSource(spec: string | undefined): DataSource {
  if (!spec) {
    throw new Error("INGEST_SOURCE is not set. No MSE data source is configured yet; see docs/mse-data-request.md.");
  }
  if (spec.startsWith("csv:")) return csvDirSource(spec.slice(4));
  throw new Error(`Unknown INGEST_SOURCE "${spec}"`);
}
