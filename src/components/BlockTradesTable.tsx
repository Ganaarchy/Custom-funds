import { fmtInt, fmtPrice } from "@/lib/format";
import type { Dict } from "@/lib/i18n";
import type { BlockTrade } from "@/lib/types";

export function BlockTradesTable({ rows, t }: { rows: BlockTrade[]; t: Dict }) {
  if (!rows.length) return <p className="py-6 text-sm text-ink-soft">{t.noBlockTrades}</p>;
  return (
    <div className="overflow-x-auto">
      <table className="num w-full min-w-[520px] text-sm">
        <thead>
          <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-ink-soft">
            <th className="py-2 pr-3 font-medium">{t.col_date}</th>
            <th className="py-2 px-3 text-right font-medium">{t.col_range}</th>
            <th className="py-2 px-3 text-right font-medium">{t.col_volume}</th>
            <th className="py-2 px-3 text-right font-medium">{t.col_value}</th>
            <th className="py-2 pl-3 text-right font-medium">{t.col_deals}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.date} className="border-b border-line/70 last:border-0">
              <td className="py-2 pr-3 whitespace-nowrap">{r.date}</td>
              <td className="py-2 px-3 text-right whitespace-nowrap">
                {r.low === r.high ? fmtPrice(r.low) : `${fmtPrice(r.low)} – ${fmtPrice(r.high)}`}
              </td>
              <td className="py-2 px-3 text-right">{fmtInt(r.volume)}</td>
              <td className="py-2 px-3 text-right">{fmtInt(r.valueMnt)}</td>
              <td className="py-2 pl-3 text-right">{fmtInt(r.deals)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
