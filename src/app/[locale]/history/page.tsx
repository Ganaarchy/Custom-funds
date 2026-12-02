import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TradesTable } from "@/components/TradesTable";
import { getTradesPage } from "@/lib/data";
import { fmtInt } from "@/lib/format";
import { getDict, isLocale } from "@/lib/i18n";
import { isoParam, pageParam } from "@/lib/query";
import { LISTING_DATE } from "@/lib/stats";

const PAGE_SIZE = 50;

export async function generateMetadata({ params }: PageProps<"/[locale]/history">): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: getDict(locale).historyTitle } : {};
}

export default async function HistoryPage({ params, searchParams }: PageProps<"/[locale]/history">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDict(locale);
  const sp = await searchParams;
  const from = isoParam(sp.from);
  const to = isoParam(sp.to);
  const requested = pageParam(sp.page);

  const { rows: visible, olderClose, total, page, pages } = await getTradesPage({ from, to }, requested, PAGE_SIZE);

  const qs = (over: Record<string, string | number | undefined>) => {
    const q = new URLSearchParams();
    const merged = { from, to, page, ...over };
    for (const [k, v] of Object.entries(merged)) if (v !== undefined && !(k === "page" && v === 1)) q.set(k, String(v));
    const s = q.toString();
    return s ? `?${s}` : "";
  };
  const exportQs = new URLSearchParams({ ...(from && { from }), ...(to && { to }) }).toString();
  const xlsxQs = new URLSearchParams({ ...(from && { from }), ...(to && { to }), format: "xlsx", lang: locale }).toString();

  return (
    <section className="pt-8 sm:pt-12">
      <h1 className="font-serif text-2xl font-bold sm:text-3xl">{t.historyTitle}</h1>
      <p className="mt-1 text-sm text-ink-soft">MFG · {t.fundName}</p>

      <form method="get" className="mt-6 flex flex-wrap items-end gap-3 rounded-lg border border-line bg-white p-4">
        <label className="flex flex-col gap-1 text-xs text-ink-soft">
          {t.from}
          <input type="date" name="from" defaultValue={from} min={LISTING_DATE} className="num rounded border border-line px-2 py-1.5 text-sm text-ink" />
        </label>
        <label className="flex flex-col gap-1 text-xs text-ink-soft">
          {t.to}
          <input type="date" name="to" defaultValue={to} min={LISTING_DATE} className="num rounded border border-line px-2 py-1.5 text-sm text-ink" />
        </label>
        <button type="submit" className="rounded bg-brand px-4 py-1.5 text-sm font-medium text-white hover:bg-brand/90">{t.apply}</button>
        {(from || to) && <Link href={`/${locale}/history`} className="px-2 py-1.5 text-sm text-ink-soft hover:text-ink">{t.reset}</Link>}
        <div className="ml-auto flex gap-2">
          <a href={`/api/export${exportQs ? `?${exportQs}` : ""}`} className="rounded border border-line px-4 py-1.5 text-sm font-medium hover:bg-paper" download>
            ↓ {t.downloadCsv}
          </a>
          <a href={`/api/export?${xlsxQs}`} className="rounded border border-up/40 bg-up/5 px-4 py-1.5 text-sm font-medium text-up hover:bg-up/10" download>
            ↓ {t.downloadExcel}
          </a>
        </div>
      </form>

      <div className="mt-4 rounded-lg border border-line bg-white p-4 sm:p-6">
        <p className="num mb-3 text-xs text-ink-soft">{fmtInt(total)} {t.rows}</p>
        <TradesTable rows={visible} t={t} olderClose={olderClose} />
        {pages > 1 && (
          <nav className="num mt-4 flex items-center justify-between text-sm" aria-label="Pagination">
            {page > 1 ? <Link href={qs({ page: page - 1 })} className="text-brand hover:underline">← {t.prev}</Link> : <span />}
            <span className="text-ink-soft">{t.page} {page} / {pages}</span>
            {page < pages ? <Link href={qs({ page: page + 1 })} className="text-brand hover:underline">{t.next} →</Link> : <span />}
          </nav>
        )}
      </div>
    </section>
  );
}
