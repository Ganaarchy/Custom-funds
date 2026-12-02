import Link from "next/link";
import { notFound } from "next/navigation";
import { BlockTradesTable } from "@/components/BlockTradesTable";
import { PriceChart, type ChartPoint, type NavChartPoint } from "@/components/PriceChart";
import { TradesTable } from "@/components/TradesTable";
import { getAllNav, getAllTrades, getBlockTrades } from "@/lib/data";
import { fmtCompactMnt, fmtInt, fmtPct, fmtPrice, fmtSigned } from "@/lib/format";
import { getDict, isLocale } from "@/lib/i18n";
import { LISTING_DATE, summarize } from "@/lib/stats";

// Rebuilt on demand by /api/revalidate after each ingest; hourly fallback.
export const revalidate = 3600;

export default async function FundPage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDict(locale);

  const [trades, navs, blocks] = await Promise.all([getAllTrades(), getAllNav(), getBlockTrades(10)]);
  const s = summarize(trades, navs);

  if (!s) {
    return <p className="py-24 text-center text-ink-soft">{t.noData}</p>;
  }

  const recent = trades.slice(-20).reverse();
  const olderClose = trades.at(-21)?.close;
  const chartPrices = trades.map((tr): ChartPoint => [tr.date, tr.close, tr.volume]);
  const chartNavs = navs.map((n): NavChartPoint => [n.date, n.nav]);
  const dir = s.change === null || s.change === 0 ? "flat" : s.change > 0 ? "up" : "down";
  const navStale = s.nav && s.nav.date < s.lastDate;

  return (
    <>
      {/* Identity + headline price */}
      <section className="pt-8 pb-6 sm:pt-12">
        <p className="text-xs font-medium uppercase tracking-[0.14em] text-ink-soft">
          MSE: MFG · ISIN MN00MFG40026 · {t.listedOn} {LISTING_DATE}
        </p>
        <h1 className="mt-2 font-serif text-3xl font-bold tracking-tight sm:text-4xl">{t.fundName}</h1>
        <p className="mt-1 text-sm text-ink-soft">{t.fundType}</p>

        <div className="mt-8 grid gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-[1.4fr_1fr_1fr]">
          <div className="bg-white p-5 sm:p-6">
            <p className="text-xs font-medium text-ink-soft">{t.lastClose} <span className="font-normal">· {t.marketPriceNote}</span></p>
            <p className="num mt-2 flex items-baseline gap-3">
              <span className="text-4xl font-semibold tracking-tight">{fmtPrice(s.lastClose)}<span className="ml-1 text-2xl text-ink-soft">₮</span></span>
            </p>
            {s.change !== null && s.changePct !== null && (
              <p className={`num mt-1 text-sm font-medium ${dir === "up" ? "text-up" : dir === "down" ? "text-down" : "text-ink-soft"}`}>
                {dir === "up" ? "▲" : dir === "down" ? "▼" : "■"} {fmtSigned(s.change)}₮ ({fmtPct(s.changePct)})
                <span className="ml-1 font-normal text-ink-soft">{t.change}</span>
              </p>
            )}
            <p className="num mt-3 text-xs text-ink-soft">{t.asOf}: <span className="text-ink">{s.lastDate}</span></p>
          </div>

          <div className="bg-white p-5 sm:p-6">
            <p className="flex items-center gap-1.5 text-xs font-medium text-ink-soft">
              <span className="inline-block w-3 border-t-2 border-dashed border-nav" aria-hidden />
              {t.navPerUnit}
            </p>
            <p className="num mt-2 text-2xl font-semibold">{s.nav ? <>{fmtPrice(s.nav.nav)}<span className="ml-1 text-lg text-ink-soft">₮</span></> : "—"}</p>
            <p className="mt-1 text-xs text-ink-soft">{t.navNote}</p>
            {s.nav && <p className="num mt-3 text-xs text-ink-soft">{t.navAsOf}: <span className={navStale ? "font-medium text-nav" : "text-ink"}>{s.nav.date}</span></p>}
          </div>

          <div className="bg-white p-5 sm:p-6">
            <p className="text-xs font-medium text-ink-soft">{t.premiumDiscount}</p>
            {s.premium !== null ? (
              <>
                <p className={`num mt-2 text-2xl font-semibold ${s.premium < 0 ? "text-down" : "text-up"}`}>{fmtPct(s.premium)}</p>
                <p className="mt-1 text-xs text-ink-soft">{s.premium < 0 ? t.discount : t.premium}</p>
              </>
            ) : <p className="mt-2 text-2xl">—</p>}
            {navStale && <p className="num mt-3 text-xs text-nav">{t.navStale.replace("{date}", s.nav!.date)}</p>}
          </div>
        </div>
      </section>

      {/* Chart */}
      <section className="rounded-lg border border-line bg-white p-4 sm:p-6">
        <h2 className="mb-4 font-serif text-lg font-bold">{t.chartTitle}</h2>
        <PriceChart
          prices={chartPrices}
          navs={chartNavs}
          locale={locale}
          labels={{ price: t.marketPrice, nav: "NAV", volume: t.volume, all: t.all, ytd: t.ytd }}
        />
      </section>

      {/* Key stats */}
      <section className="mt-6">
        <h2 className="sr-only">{t.keyStats}</h2>
        <dl className="num grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line lg:grid-cols-5 [&>*:last-child]:col-span-2 lg:[&>*:last-child]:col-span-1">
          {[
            [t.week52High, `${fmtPrice(s.week52High)}₮`],
            [t.week52Low, `${fmtPrice(s.week52Low)}₮`],
            [t.avgVolume30, `${fmtInt(Math.round(s.avgVolume30))} ${t.units}`],
            [t.valueYtd, fmtCompactMnt(s.valueYtd, locale)],
            [t.returnSinceListing, fmtPct(s.returnSinceListing)],
          ].map(([label, value]) => (
            <div key={label} className="bg-white p-4 sm:p-5">
              <dt className="text-xs text-ink-soft">{label}</dt>
              <dd className="mt-1.5 text-lg font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Recent trades */}
      <section className="mt-6 rounded-lg border border-line bg-white p-4 sm:p-6">
        <div className="mb-3 flex items-baseline justify-between gap-4">
          <h2 className="font-serif text-lg font-bold">{t.recentTrades}</h2>
          <Link href={`/${locale}/history`} className="text-sm font-medium text-brand hover:underline">{t.viewAll} →</Link>
        </div>
        <TradesTable rows={recent} t={t} olderClose={olderClose} />
      </section>

      {/* Block trades */}
      <section className="mt-6 rounded-lg border border-line bg-white p-4 sm:p-6">
        <h2 className="font-serif text-lg font-bold">{t.blockTrades}</h2>
        <p className="mb-2 mt-1 text-sm text-ink-soft">{t.blockTradesNote}</p>
        <BlockTradesTable rows={blocks} t={t} />
      </section>
    </>
  );
}
