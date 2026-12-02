import { getLastUpdated } from "@/lib/data";
import { fmtTimestamp } from "@/lib/format";
import { getDict, type Locale } from "@/lib/i18n";

export async function SiteFooter({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  const updated = await getLastUpdated();
  return (
    <footer className="border-t border-line bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-xs text-ink-soft sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>
          <a href="https://open.mse.mn/securities/997" className="underline decoration-line underline-offset-2 hover:text-ink" rel="noopener">
            {t.source}
          </a>
          {" · "}
          {t.lastUpdated}: <span className="num">{updated ? fmtTimestamp(updated) : "—"}</span>
        </p>
        <p>{t.disclaimer}</p>
      </div>
    </footer>
  );
}
