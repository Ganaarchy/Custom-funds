import Link from "next/link";
import { Suspense } from "react";
import { getDict, type Locale } from "@/lib/i18n";
import { LocaleToggle } from "./LocaleToggle";

export function SiteHeader({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  return (
    <header className="border-b border-line bg-white/80 backdrop-blur supports-[backdrop-filter]:bg-white/60 sticky top-0 z-20">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-4 sm:px-6">
        <Link href={`/${locale}`} className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-sm bg-brand font-serif text-sm font-bold text-white">M</span>
          <span className="hidden font-serif text-[15px] font-bold tracking-tight sm:inline">{t.fundName}</span>
          <span className="font-serif text-[15px] font-bold sm:hidden">MFG</span>
        </Link>
        <nav className="flex items-center gap-5 text-sm text-ink-soft">
          <Link href={`/${locale}`} className="hover:text-ink">{t.nav_home}</Link>
          <Link href={`/${locale}/history`} className="hover:text-ink">{t.nav_history}</Link>
        </nav>
        <div className="ml-auto">
          <Suspense fallback={<div className="h-7 w-[74px]" />}>
            <LocaleToggle locale={locale} />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
