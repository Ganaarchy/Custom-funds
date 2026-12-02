import * as cheerio from "cheerio";
import { dedupeByDate, parseDate, parseNumber, splitRange, type DedupeResult } from "./parse";
import type { BlockTrade, NavPoint, Trade } from "./types";

/**
 * Parser for the "Арилжааны мэдээлэл" tab of open.mse.mn/securities/<id>.
 * Panes: #other3 trade history, #other2 NAV, #other4 block trades.
 * Columns are located by header text, not position, so a reordered table still parses.
 */

type $ = cheerio.CheerioAPI;

const norm = (s: string) => s.replace(/\s+/g, " ").trim().toUpperCase();

function table($: $, paneId: string) {
  const pane = $(`#${paneId}`);
  if (!pane.length) throw new Error(`Pane #${paneId} not found`);
  const headers = pane.find("table thead th").map((_, el) => norm($(el).text())).get();
  if (!headers.length) throw new Error(`Pane #${paneId}: table header not found`);
  const rows = pane
    .find("table tbody tr")
    .map((_, tr) => [$(tr).find("td").map((__, td) => $(td).text().trim()).get()])
    .get() as string[][];
  // Placeholder rows ("Мэдээлэл олдсонгүй") have a single colspan cell.
  return { headers, rows: rows.filter((r) => r.length === headers.length) };
}

function col(headers: string[], ...needles: string[]): number {
  const i = headers.findIndex((h) => needles.some((n) => h.includes(n)));
  if (i < 0) throw new Error(`Column not found: ${needles.join(" / ")} (have: ${headers.join(" | ")})`);
  return i;
}

function tradeLikeColumns(headers: string[]) {
  return {
    date: col(headers, "ОГНОО"),
    range: col(headers, "ХЯЗГААР"),
    volume: col(headers, "ШИРХЭГ"),
    value: col(headers, "ДҮН"),
    deals: col(headers, "ХЭЛЦЛ"),
  };
}

export function parseTradeHistory(html: string): Trade[] {
  const $ = cheerio.load(html);
  const { headers, rows } = table($, "other3");
  const c = { ...tradeLikeColumns(headers), open: col(headers, "НЭЭЛТ"), close: col(headers, "ХААЛТ") };
  const out = rows.map((r) => {
    const { low, high } = splitRange(r[c.range]!);
    return {
      date: parseDate(r[c.date]!),
      open: parseNumber(r[c.open]!),
      close: parseNumber(r[c.close]!),
      low,
      high,
      volume: parseNumber(r[c.volume]!),
      valueMnt: parseNumber(r[c.value]!),
      deals: parseNumber(r[c.deals]!),
    };
  });
  return dedupeByDate(out).rows;
}

export function parseBlockTrades(html: string): BlockTrade[] {
  const $ = cheerio.load(html);
  const { headers, rows } = table($, "other4");
  const c = tradeLikeColumns(headers);
  const out = rows.map((r) => {
    const { low, high } = splitRange(r[c.range]!);
    return {
      date: parseDate(r[c.date]!),
      low,
      high,
      volume: parseNumber(r[c.volume]!),
      valueMnt: parseNumber(r[c.value]!),
      deals: parseNumber(r[c.deals]!),
    };
  });
  return dedupeByDate(out).rows;
}

/** NAV pane repeats some dates; duplicates are collapsed and conflicts reported. */
export function parseNav(html: string): DedupeResult<NavPoint> {
  const $ = cheerio.load(html);
  const { headers, rows } = table($, "other2");
  const c = { date: col(headers, "ОГНОО"), nav: col(headers, "ЦЭВЭР ХӨРӨНГ") };
  return dedupeByDate(rows.map((r) => ({ date: parseDate(r[c.date]!), nav: parseNumber(r[c.nav]!) })));
}
