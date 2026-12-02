import type { BlockTrade, NavPoint, Trade } from "@/lib/types";

/** Reject obviously broken rows before they reach the database. Returns a list of problems (empty = ok). */
export function validate(trades: Trade[], nav: NavPoint[], block: BlockTrade[]): string[] {
  const problems: string[] = [];
  for (const t of trades) {
    if (!(t.low > 0 && t.low <= t.high)) problems.push(`trade ${t.date}: low ${t.low} / high ${t.high}`);
    if (t.open < t.low || t.open > t.high) problems.push(`trade ${t.date}: open ${t.open} outside ${t.low}–${t.high}`);
    if (t.close < t.low || t.close > t.high) problems.push(`trade ${t.date}: close ${t.close} outside ${t.low}–${t.high}`);
    if (t.volume < 0 || t.deals < 0 || t.valueMnt < 0) problems.push(`trade ${t.date}: negative volume/value/deals`);
  }
  for (const n of nav) if (!(n.nav > 0)) problems.push(`nav ${n.date}: ${n.nav}`);
  for (const b of block) if (!(b.low > 0 && b.low <= b.high) || b.volume < 0) problems.push(`block ${b.date}: invalid`);
  return problems;
}
