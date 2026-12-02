import { getBlockInRange, getNavInRange, getTradesInRange } from "@/lib/data";
import { isLocale } from "@/lib/i18n";
import { isoParam } from "@/lib/query";
import { buildWorkbook } from "@/lib/xlsx";

/**
 * GET /api/export?from=YYYY-MM-DD&to=YYYY-MM-DD
 *   &type=trades|nav|block   → CSV (same columns as the seed files)
 *   &format=xlsx&lang=mn|en  → Excel workbook with Trades, NAV and Block-trade sheets
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const type = url.searchParams.get("type") ?? "trades";
  const range = { from: isoParam(url.searchParams.get("from")), to: isoParam(url.searchParams.get("to")) };

  if (url.searchParams.get("format") === "xlsx") {
    const lang = url.searchParams.get("lang") ?? "mn";
    const [trades, nav, block] = await Promise.all([getTradesInRange(range), getNavInRange(range), getBlockInRange(range)]);
    const body = await buildWorkbook({ trades, nav, block }, isLocale(lang) ? lang : "mn");
    const name = ["mfg", range.from, range.to].filter(Boolean).join("_");
    return new Response(new Uint8Array(body), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${name}.xlsx"`,
        "Cache-Control": "public, max-age=300",
      },
    });
  }

  let lines: string[];
  if (type === "trades") {
    const rows = await getTradesInRange(range);
    lines = ["date,open,close,low,high,volume,value_mnt,deals", ...rows.map((r) => [r.date, r.open, r.close, r.low, r.high, r.volume, r.valueMnt, r.deals].join(","))];
  } else if (type === "nav") {
    const rows = await getNavInRange(range);
    lines = ["date,nav", ...rows.map((r) => `${r.date},${r.nav}`)];
  } else if (type === "block") {
    const rows = await getBlockInRange(range);
    lines = ["date,low,high,volume,value_mnt,deals", ...rows.map((r) => [r.date, r.low, r.high, r.volume, r.valueMnt, r.deals].join(","))];
  } else {
    return Response.json({ error: "type must be trades, nav or block" }, { status: 400 });
  }

  const name = ["mfg", type, range.from, range.to].filter(Boolean).join("_");
  return new Response(lines.join("\n") + "\n", {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${name}.csv"`,
      "Cache-Control": "public, max-age=300",
    },
  });
}
