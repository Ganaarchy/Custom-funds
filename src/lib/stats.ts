import type { NavPoint, Trade } from "./types";

/** MFG listed on MSE on 2021-08-20 at an IPO price of 1,000 ₮ per unit. */
export const IPO_PRICE = 1000;
export const LISTING_DATE = "2021-08-20";

export interface Summary {
  lastDate: string;
  lastClose: number;
  prevClose: number | null;
  change: number | null;
  changePct: number | null;
  /** Latest NAV published on or before the last trade date. */
  nav: NavPoint | null;
  /** close / NAV − 1. Negative = discount, positive = premium. */
  premium: number | null;
  week52High: number;
  week52Low: number;
  /** Mean daily volume over the last 30 trading sessions. */
  avgVolume30: number;
  /** Sum of order-book traded value since 1 January of the last trade date's year. */
  valueYtd: number;
  /** last close / IPO price − 1 */
  returnSinceListing: number;
}

function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Latest NAV on or before `date` (input sorted ascending). */
export function navOnOrBefore(navs: NavPoint[], date: string): NavPoint | null {
  let lo = 0, hi = navs.length - 1, found: NavPoint | null = null;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (navs[mid]!.date <= date) { found = navs[mid]!; lo = mid + 1; } else hi = mid - 1;
  }
  return found;
}

/** `trades` and `navs` must be sorted ascending by date. Returns null when there are no trades. */
export function summarize(trades: Trade[], navs: NavPoint[]): Summary | null {
  const last = trades.at(-1);
  if (!last) return null;
  const prev = trades.at(-2) ?? null;

  const yearAgo = addDays(last.date, -365);
  const lastYear = trades.filter((t) => t.date > yearAgo);
  const last30 = trades.slice(-30);
  const ytdStart = `${last.date.slice(0, 4)}-01-01`;

  const nav = navOnOrBefore(navs, last.date);
  const change = prev ? last.close - prev.close : null;

  return {
    lastDate: last.date,
    lastClose: last.close,
    prevClose: prev?.close ?? null,
    change,
    changePct: prev && change !== null ? change / prev.close : null,
    nav,
    premium: nav ? last.close / nav.nav - 1 : null,
    week52High: Math.max(...lastYear.map((t) => t.high)),
    week52Low: Math.min(...lastYear.map((t) => t.low)),
    avgVolume30: last30.reduce((s, t) => s + t.volume, 0) / last30.length,
    valueYtd: trades.filter((t) => t.date >= ytdStart).reduce((s, t) => s + t.valueMnt, 0),
    returnSinceListing: last.close / IPO_PRICE - 1,
  };
}
