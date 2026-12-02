import { describe, expect, it } from "vitest";
import { dedupeByDate, parseDate, parseNumber, splitRange } from "@/lib/parse";

describe("parseNumber", () => {
  it.each([
    ["4,076,032.00", 4076032],
    ["1,958.16", 1958.16],
    ["3225", 3225],
    [" 1 280.00 ₮", 1280],
    ["1 280", 1280],
    ["-12.5", -12.5],
    ["0.00", 0],
  ])("%j → %d", (input, expected) => expect(parseNumber(input)).toBe(expected));

  it.each(["", "-", "abc", "1,2,3.4.5", "1.2e5", "NaN"])("rejects %j", (input) => {
    expect(() => parseNumber(input)).toThrow(/Not a number/);
  });
});

describe("parseDate", () => {
  it("passes ISO dates through", () => expect(parseDate("2026-12-01")).toBe("2026-12-01"));
  it("pads single-digit ISO parts", () => expect(parseDate("2021-8-20")).toBe("2021-08-20"));
  it("reads month-first exports", () => {
    expect(parseDate("8/20/2021")).toBe("2021-08-20");
    expect(parseDate("10/30/2026")).toBe("2026-10-30");
  });
  it("trims whitespace", () => expect(parseDate(" 2026-12-01 ")).toBe("2026-12-01"));
  it.each(["2026-02-30", "13/1/2026", "2026/12/01", "01.12.2026", ""])("rejects %j", (input) => {
    expect(() => parseDate(input)).toThrow();
  });
});

describe("splitRange", () => {
  it.each([
    ["1253 - 1280", 1253, 1280],
    ["1,253.00 - 1,280.00", 1253, 1280],
    ["1,253.00 – 1,280.00", 1253, 1280],
    ["1253-1280", 1253, 1280],
    ["1280 - 1253", 1253, 1280],
    ["1,050.00", 1050, 1050],
  ])("%j → %d..%d", (input, low, high) => expect(splitRange(input)).toEqual({ low, high }));

  it.each(["", "1 - 2 - 3", "a - b"])("rejects %j", (input) => expect(() => splitRange(input)).toThrow());
});

describe("dedupeByDate", () => {
  it("drops exact repeats, sorts ascending, reports them", () => {
    const r = dedupeByDate([
      { date: "2026-12-01", nav: 1958.16 },
      { date: "2026-11-30", nav: 1955.02 },
      { date: "2026-11-30", nav: 1955.02 },
    ]);
    expect(r.rows).toEqual([{ date: "2026-11-30", nav: 1955.02 }, { date: "2026-12-01", nav: 1958.16 }]);
    expect(r.duplicates).toEqual(["2026-11-30"]);
    expect(r.conflicts).toEqual([]);
  });

  it("keeps the first value on conflict and reports it", () => {
    const r = dedupeByDate([{ date: "2026-11-30", nav: 1 }, { date: "2026-11-30", nav: 2 }]);
    expect(r.rows).toEqual([{ date: "2026-11-30", nav: 1 }]);
    expect(r.conflicts).toEqual([{ date: "2026-11-30", kept: { date: "2026-11-30", nav: 1 }, dropped: { date: "2026-11-30", nav: 2 } }]);
  });
});
