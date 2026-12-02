import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseBlockTrades, parseNav, parseTradeHistory } from "@/lib/mse-html";

const html = readFileSync(new URL("./fixtures/tradeinfo.synthetic.html", import.meta.url), "utf8");

describe("MSE tradeinfo parser (synthetic fixture)", () => {
  it("parses trade history and matches the 2026-12-01 sanity row", () => {
    const rows = parseTradeHistory(html);
    expect(rows.map((r) => r.date)).toEqual(["2021-08-20", "2026-11-30", "2026-12-01"]);
    expect(rows.at(-1)).toEqual({
      date: "2026-12-01", open: 1279, close: 1258, low: 1253, high: 1280, volume: 3225, valueMnt: 4076032, deals: 21,
    });
  });

  it("dedupes NAV and returns 1958.16 for 2026-12-01", () => {
    const { rows, duplicates, conflicts } = parseNav(html);
    expect(rows).toEqual([
      { date: "2026-10-30", nav: 1939.86 },
      { date: "2026-11-30", nav: 1955.02 },
      { date: "2026-12-01", nav: 1958.16 },
    ]);
    expect(duplicates).toEqual(["2026-11-30"]);
    expect(conflicts).toEqual([]);
  });

  it("parses block trades, ignoring the zero open/close columns", () => {
    expect(parseBlockTrades(html)).toEqual([
      { date: "2025-06-12", low: 1050, high: 1050, volume: 250000, valueMnt: 262500000, deals: 1 },
    ]);
  });

  it("returns no rows for the 'no data' placeholder", () => {
    const empty = readFileSync(new URL("./fixtures/empty-block.synthetic.html", import.meta.url), "utf8");
    expect(parseBlockTrades(empty)).toEqual([]);
  });

  it("fails loudly when a pane or column is missing", () => {
    expect(() => parseTradeHistory("<div></div>")).toThrow(/#other3/);
    expect(() => parseNav('<div id="other2"><table><thead><tr><th>X</th></tr></thead></table></div>')).toThrow(/Column not found/);
  });
});
