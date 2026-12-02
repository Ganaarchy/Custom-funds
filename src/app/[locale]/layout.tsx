import type { Metadata } from "next";
import { IBM_Plex_Sans, PT_Serif } from "next/font/google";
import { notFound } from "next/navigation";
import { getDict, isLocale, locales } from "@/lib/i18n";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import "../globals.css";

const plex = IBM_Plex_Sans({ subsets: ["latin", "cyrillic"], weight: ["400", "500", "600"], variable: "--font-plex", display: "swap" });
const ptSerif = PT_Serif({ subsets: ["latin", "cyrillic"], weight: ["400", "700"], variable: "--font-ptserif", display: "swap" });

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = getDict(locale);
  return {
    title: { default: `MFG · ${t.fundName}`, template: `%s · MFG` },
    description: `${t.fundName} (MSE: MFG, ISIN MN00MFG40026) — ${t.marketPrice}, NAV.`,
    alternates: { languages: { mn: "/mn", en: "/en" } },
  };
}

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <html lang={locale} className={`${plex.variable} ${ptSerif.variable}`}>
      <body className="min-h-screen font-sans">
        <SiteHeader locale={locale} />
        <main className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">{children}</main>
        <SiteFooter locale={locale} />
      </body>
    </html>
  );
}
