import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import { buildWorkbook } from "@/lib/xlsx";

describe("buildWorkbook", () => {
  it("writes trades, NAV and block sheets with real dates and numbers", async () => {
    const buf = await buildWorkbook(
      {
        trades: [{ date: "2026-12-01", open: 1279, close: 1258, low: 1253, high: 1280, volume: 3225, valueMnt: 4076032, deals: 21 }],
        nav: [{ date: "2026-10-30", nav: 1939.86 }],
        block: [],
      },
      "en",
    );
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buf as unknown as ExcelJS.Buffer);
    expect(wb.worksheets.map((w) => w.name)).toEqual(["Trades", "NAV", "Block trades", "Info"]);

    const trades = wb.getWorksheet("Trades")!;
    expect(trades.getRow(1).values).toEqual([undefined, "Date", "Open", "Close", "Low", "High", "Volume", "Value (₮)", "Deals"]);
    const row = trades.getRow(2);
    expect((row.getCell(1).value as Date).toISOString().slice(0, 10)).toBe("2026-12-01");
    expect(row.getCell(1).numFmt).toBe("yyyy-mm-dd");
    expect([2, 3, 4, 5, 6, 7, 8].map((c) => row.getCell(c).value)).toEqual([1279, 1258, 1253, 1280, 3225, 4076032, 21]);
    expect(row.getCell(7).numFmt).toBe("#,##0");

    expect(wb.getWorksheet("NAV")!.getRow(2).getCell(2).value).toBe(1939.86);
    expect(wb.getWorksheet("Block trades")!.rowCount).toBe(1); // header only
  });

  it("uses Mongolian headers for mn", async () => {
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load((await buildWorkbook({ trades: [], nav: [], block: [] }, "mn")) as unknown as ExcelJS.Buffer);
    expect(wb.worksheets.map((w) => w.name)).toEqual(["Арилжаа", "NAV", "Багцын арилжаа", "Мэдээлэл"]);
    expect(wb.getWorksheet("Арилжаа")!.getRow(1).getCell(1).value).toBe("Огноо");
  });
});
