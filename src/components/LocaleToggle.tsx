"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { locales, type Locale } from "@/lib/i18n";

/** Switches /mn/... ↔ /en/... keeping the rest of the path and query string. */
export function LocaleToggle({ locale }: { locale: Locale }) {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const rest = pathname.replace(/^\/(mn|en)(?=\/|$)/, "");
  return (
    <div className="flex rounded-md border border-line bg-white p-0.5 text-xs font-medium" role="group" aria-label="Language">
      {locales.map((l) => (
        <Link
          key={l}
          href={`/${l}${rest}${search ? `?${search}` : ""}`}
          hrefLang={l}
          aria-current={l === locale ? "true" : undefined}
          className={`rounded px-2.5 py-1 uppercase ${l === locale ? "bg-brand text-white" : "text-ink-soft hover:text-ink"}`}
        >
          {l}
        </Link>
      ))}
    </div>
  );
}
