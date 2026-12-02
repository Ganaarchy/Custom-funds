import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { readNavCsv, readTradesCsv } from "@/lib/csv";

describe("readNavCsv", () => {
  it("reads the header-less M/D/YYYY export and dedupes", () => {
    const r = readNavCsv(readFileSync(new URL("./fixtures/nav-export.csv", import.meta.url), "utf8"));
    expect(r.rows).toEqual([
      { date: "2021-08-20", nav: 1000.07 },
      { date: "2026-04-09", nav: 1630.86 },
      { date: "2026-10-29", nav: 1932.44 },
      { date: "2026-10-30", nav: 1939.86 },
    ]);
    expect(r.duplicates).toEqual(["2026-04-09"]);
  });

  it("reads the canonical date,nav format", () => {
    expect(readNavCsv("date,nav\n2026-12-01,1958.16\n").rows).toEqual([{ date: "2026-12-01", nav: 1958.16 }]);
  });
});

describe("readTradesCsv", () => {
  const header = "date,open,close,low,high,volume,value_mnt,deals\n";
  it("parses rows", () => {
    expect(readTradesCsv(header + "2026-12-01,1279,1258,1253,1280,3225,4076032,21\n")).toEqual([
      { date: "2026-12-01", open: 1279, close: 1258, low: 1253, high: 1280, volume: 3225, valueMnt: 4076032, deals: 21 },
    ]);
  });
  it("rejects conflicting duplicate dates", () => {
    expect(() => readTradesCsv(header + "2026-12-01,1,1,1,1,1,1,1\n2026-12-01,2,2,2,2,2,2,2\n")).toThrow(/conflicting/);
  });
});
