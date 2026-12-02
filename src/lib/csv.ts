import { parse } from "csv-parse/sync";
import { dedupeByDate, parseDate, parseNumber, type DedupeResult } from "./parse";
import type { BlockTrade, NavPoint, Trade } from "./types";

type Rec = Record<string, string>;

function records(text: string): Rec[] {
  return parse(text.replace(/^﻿/, ""), { columns: true, skip_empty_lines: true, trim: true }) as Rec[];
}

function field(r: Rec, name: string, line: number): string {
  const v = r[name];
  if (v === undefined) throw new Error(`Row ${line}: missing column "${name}"`);
  return v;
}

/** trades.csv: date,open,close,low,high,volume,value_mnt,deals */
export function readTradesCsv(text: string): Trade[] {
  const rows = records(text).map((r, i) => ({
    date: parseDate(field(r, "date", i + 2)),
    open: parseNumber(field(r, "open", i + 2)),
    close: parseNumber(field(r, "close", i + 2)),
    low: parseNumber(field(r, "low", i + 2)),
    high: parseNumber(field(r, "high", i + 2)),
    volume: parseNumber(field(r, "volume", i + 2)),
    valueMnt: parseNumber(field(r, "value_mnt", i + 2)),
    deals: parseNumber(field(r, "deals", i + 2)),
  }));
  return strictUnique(rows, "trades.csv");
}

/** block.csv: date,low,high,volume,value_mnt,deals */
export function readBlockCsv(text: string): BlockTrade[] {
  const rows = records(text).map((r, i) => ({
    date: parseDate(field(r, "date", i + 2)),
    low: parseNumber(field(r, "low", i + 2)),
    high: parseNumber(field(r, "high", i + 2)),
    volume: parseNumber(field(r, "volume", i + 2)),
    valueMnt: parseNumber(field(r, "value_mnt", i + 2)),
    deals: parseNumber(field(r, "deals", i + 2)),
  }));
  return strictUnique(rows, "block.csv");
}

/**
 * NAV CSV in either form:
 *  - "date,nav" header with ISO dates (spec format), or
 *  - header-less export rows like `10/30/2026,"1,939.86"` (newest first, CRLF).
 * Repeated dates are de-duplicated; conflicting repeats are reported.
 */
export function readNavCsv(text: string): DedupeResult<NavPoint> {
  const clean = text.replace(/^﻿/, "");
  const firstLine = clean.split(/\r?\n/, 1)[0]!.trim().toLowerCase();
  const hasHeader = firstLine.startsWith("date");
  const rows = (parse(clean, { columns: false, skip_empty_lines: true, trim: true, from_line: hasHeader ? 2 : 1 }) as string[][])
    .map(([d, v], i) => {
      if (d === undefined || v === undefined) throw new Error(`NAV row ${i + 1}: expected 2 columns`);
      return { date: parseDate(d), nav: parseNumber(v) };
    });
  return dedupeByDate(rows);
}

function strictUnique<T extends { date: string }>(rows: T[], file: string): T[] {
  const { rows: out, conflicts, duplicates } = dedupeByDate(rows);
  if (conflicts.length) throw new Error(`${file}: conflicting rows for ${conflicts.map((c) => c.date).join(", ")}`);
  if (duplicates.length) console.warn(`${file}: dropped exact duplicate dates ${duplicates.join(", ")}`);
  return out;
}
