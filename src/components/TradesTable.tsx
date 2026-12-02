import { fmtInt, fmtPct, fmtPrice } from "@/lib/format";
import type { Dict } from "@/lib/i18n";
import type { Trade } from "@/lib/types";

/**
 * Rows newest-first. `prevClose` maps a date to the previous session's close so change can be shown
 * (pass the session before the oldest visible row via `olderClose`).
 */
export function TradesTable({ rows, t, olderClose }: { rows: Trade[]; t: Dict; olderClose?: number }) {
  if (!rows.length) return <p className="py-8 text-center text-sm text-ink-soft">{t.noRows}</p>;
  return (
    <div className="overflow-x-auto">
      <table className="num w-full min-w-[640px] text-sm">
        <thead>
          <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-ink-soft">
            <th className="py-2 pr-3 font-medium">{t.col_date}</th>
            <th className="py-2 px-3 text-right font-medium">{t.col_open}</th>
            <th className="py-2 px-3 text-right font-medium">{t.col_close}</th>
            <th className="py-2 px-3 text-right font-medium">{t.col_change}</th>
            <th className="py-2 px-3 text-right font-medium">{t.col_range}</th>
            <th className="py-2 px-3 text-right font-medium">{t.col_volume}</th>
            <th className="py-2 px-3 text-right font-medium">{t.col_value}</th>
            <th className="py-2 pl-3 text-right font-medium">{t.col_deals}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => {
            const prev = rows[i + 1]?.close ?? olderClose;
            const chg = prev ? r.close / prev - 1 : null;
            return (
              <tr key={r.date} className="border-b border-line/70 last:border-0 hover:bg-paper">
                <td className="py-2 pr-3 whitespace-nowrap">{r.date}</td>
                <td className="py-2 px-3 text-right">{fmtPrice(r.open)}</td>
                <td className="py-2 px-3 text-right font-medium">{fmtPrice(r.close)}</td>
                <td className={`py-2 px-3 text-right ${chg === null || chg === 0 ? "text-ink-soft" : chg > 0 ? "text-up" : "text-down"}`}>
                  {chg === null ? "—" : fmtPct(chg)}
                </td>
                <td className="py-2 px-3 text-right whitespace-nowrap text-ink-soft">{fmtPrice(r.low)} – {fmtPrice(r.high)}</td>
                <td className="py-2 px-3 text-right">{fmtInt(r.volume)}</td>
                <td className="py-2 px-3 text-right">{fmtInt(r.valueMnt)}</td>
                <td className="py-2 pl-3 text-right">{fmtInt(r.deals)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
