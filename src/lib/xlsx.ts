import ExcelJS from "exceljs";
import { getDict, type Locale } from "./i18n";
import type { BlockTrade, NavPoint, Trade } from "./types";

const PRICE = "#,##0.00";
const INT = "#,##0";
const DATE = "yyyy-mm-dd";

/** ISO date → JS Date at UTC midnight (exceljs serialises dates in UTC, so the cell shows the same day). */
const toDate = (iso: string) => new Date(`${iso}T00:00:00Z`);

interface Col { header: string; key: string; width: number; numFmt?: string }

function addSheet(wb: ExcelJS.Workbook, name: string, cols: Col[], rows: Record<string, unknown>[]) {
  const ws = wb.addWorksheet(name, { views: [{ state: "frozen", ySplit: 1 }] });
  ws.columns = cols.map((c) => ({ header: c.header, key: c.key, width: c.width, style: c.numFmt ? { numFmt: c.numFmt } : {} }));
  ws.addRows(rows);
  const header = ws.getRow(1);
  header.font = { bold: true, color: { argb: "FFFFFFFF" } };
  header.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1D3B6E" } };
  header.alignment = { vertical: "middle" };
  if (rows.length) ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: cols.length } };
  return ws;
}

/** Workbook with Trades, NAV and Block-trade sheets (ascending by date), headers in the page language. */
export async function buildWorkbook(
  data: { trades: Trade[]; nav: NavPoint[]; block: BlockTrade[] },
  locale: Locale,
): Promise<Buffer> {
  const t = getDict(locale);
  const wb = new ExcelJS.Workbook();
  wb.creator = "MFG market data";
  wb.created = new Date();

  const date: Col = { header: t.col_date, key: "date", width: 12, numFmt: DATE };
  const tradeLike: Col[] = [
    { header: t.col_low, key: "low", width: 11, numFmt: PRICE },
    { header: t.col_high, key: "high", width: 11, numFmt: PRICE },
    { header: t.col_volume, key: "volume", width: 12, numFmt: INT },
    { header: t.col_value, key: "valueMnt", width: 17, numFmt: INT },
    { header: t.col_deals, key: "deals", width: 9, numFmt: INT },
  ];

  addSheet(
    wb,
    t.sheet_trades,
    [date, { header: t.col_open, key: "open", width: 11, numFmt: PRICE }, { header: t.col_close, key: "close", width: 11, numFmt: PRICE }, ...tradeLike],
    data.trades.map((r) => ({ ...r, date: toDate(r.date) })),
  );
  addSheet(wb, "NAV", [date, { header: t.col_nav, key: "nav", width: 12, numFmt: PRICE }], data.nav.map((r) => ({ ...r, date: toDate(r.date) })));
  addSheet(wb, t.sheet_block, [date, ...tradeLike], data.block.map((r) => ({ ...r, date: toDate(r.date) })));

  // Source note on its own sheet so the data sheets stay filter/sort friendly.
  const info = wb.addWorksheet(t.sheet_info);
  info.columns = [{ width: 28 }, { width: 60 }];
  info.addRows([
    [t.fundName, "MSE: MFG · ISIN MN00MFG40026"],
    [t.source, "https://open.mse.mn/securities/997"],
    [t.exportedAt, new Date().toISOString().replace("T", " ").slice(0, 16) + " UTC"],
  ]);
  info.getColumn(1).font = { bold: true };

  return Buffer.from(await wb.xlsx.writeBuffer());
}
