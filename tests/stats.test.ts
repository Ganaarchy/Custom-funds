import { describe, expect, it } from "vitest";
import { navOnOrBefore, summarize } from "@/lib/stats";
import type { Trade } from "@/lib/types";

const t = (date: string, close: number, extra: Partial<Trade> = {}): Trade => ({
  date, open: close, close, low: close, high: close, volume: 100, valueMnt: close * 100, deals: 1, ...extra,
});

describe("summarize", () => {
  it("returns null without trades", () => expect(summarize([], [])).toBeNull());

  it("computes headline figures", () => {
    const trades = [
      t("2025-11-01", 900, { low: 850, high: 950 }),      // outside 52w window
      t("2025-12-31", 980),
      t("2026-01-05", 1100, { low: 1090, high: 1300 }),
      t("2026-11-30", 1275),
      t("2026-12-01", 1258, { low: 1253, high: 1280, volume: 3225, valueMnt: 4076032 }),
    ];
    const navs = [{ date: "2026-10-30", nav: 1939.86 }, { date: "2026-12-02", nav: 2000 }];
    const s = summarize(trades, navs)!;
    expect(s.lastClose).toBe(1258);
    expect(s.change).toBe(-17);
    expect(s.changePct).toBeCloseTo(-17 / 1275, 10);
    expect(s.nav).toEqual({ date: "2026-10-30", nav: 1939.86 }); // never a NAV dated after the trade
    expect(s.premium).toBeCloseTo(1258 / 1939.86 - 1, 10);
    expect(s.week52High).toBe(1300);
    expect(s.week52Low).toBe(980);
    expect(s.valueYtd).toBe(1100 * 100 + 1275 * 100 + 4076032);
    expect(s.returnSinceListing).toBeCloseTo(0.258, 10);
    expect(s.avgVolume30).toBe((100 * 4 + 3225) / 5);
  });
});

describe("navOnOrBefore", () => {
  const navs = [{ date: "2026-01-01", nav: 1 }, { date: "2026-02-01", nav: 2 }];
  it.each([
    ["2025-12-31", null],
    ["2026-01-01", 1],
    ["2026-01-15", 1],
    ["2026-03-01", 2],
  ])("%s → %s", (d, v) => expect(navOnOrBefore(navs, d)?.nav ?? null).toBe(v));
});
