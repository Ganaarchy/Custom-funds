// MSE publishes numbers with comma grouping in both languages; we keep that convention.
const fmt = (min: number, max: number) => new Intl.NumberFormat("en-US", { minimumFractionDigits: min, maximumFractionDigits: max });
const int = fmt(0, 0);
const price = fmt(2, 2);
const pct = new Intl.NumberFormat("en-US", { style: "percent", minimumFractionDigits: 2, maximumFractionDigits: 2, signDisplay: "exceptZero" });
const signed = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2, signDisplay: "exceptZero" });

export const fmtInt = (n: number) => int.format(n);
export const fmtPrice = (n: number) => price.format(n);
export const fmtPct = (n: number) => pct.format(n);
export const fmtSigned = (n: number) => signed.format(n);

/** Compact MNT for large values: "2.18 тэрбум ₮" / "₮2.18B" */
export function fmtCompactMnt(n: number, locale: "mn" | "en"): string {
  const units = locale === "mn"
    ? ([[1e12, "их наяд"], [1e9, "тэрбум"], [1e6, "сая"]] as const)
    : ([[1e12, "T"], [1e9, "B"], [1e6, "M"]] as const);
  const wrap = (body: string) => (locale === "mn" ? `${body} ₮` : `₮${body}`);
  for (const [v, label] of units) {
    if (Math.abs(n) >= v) return wrap(`${(n / v).toFixed(2)}${locale === "mn" ? " " : ""}${label}`);
  }
  return wrap(int.format(n));
}

export function fmtTimestamp(d: Date): string {
  // Display in Ulaanbaatar time; the exchange's local time.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ulaanbaatar", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false,
  }).format(d).replace(",", "") + " (UTC+8)";
}
