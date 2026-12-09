import Image from "next/image";
import Link from "next/link";
import { NEWS_CATEGORIES, categoryToSlug } from "@/lib/constants";
import { CATEGORY_LABELS, DEFAULT_LANG, SupportedLang, UI_LABELS } from "@/lib/i18n";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { Search } from "lucide-react";

interface BreakingItem {
  slug: string;
  title: string;
  category: string;
}

export function NewspaperHeader({
  siteName,
  tagline,
  edition,
  activeCategory,
  breakingArticles = [],
  lang = DEFAULT_LANG,
}: {
  siteName: string;
  tagline?: string;
  edition?: string;
  activeCategory?: string;
  breakingArticles?: BreakingItem[];
  autoPilot?: boolean;
  lang?: SupportedLang;
}) {
  const ui = UI_LABELS[lang];
  const catLabels = CATEGORY_LABELS[lang];

  const todayFormatted = new Intl.DateTimeFormat(ui.localeCode, {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date());

  const displayTagline = lang === "en" && tagline ? tagline : ui.tagline;
  const displayEdition = lang === "en" && edition ? edition : ui.edition;

  return (
    <header className="bg-white border-b border-[#D4CFC5]">
      {/* Top Edition, Date & Language Switcher Strip */}
      <div className="border-b border-[#E7E3DA] bg-[#F5F2EB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#4B5563]">
          <div className="flex items-center gap-3">
            <span className="font-semibold text-[#141414]">{todayFormatted}</span>
            <span className="hidden sm:inline text-[#9CA3AF]">|</span>
            <span className="hidden sm:inline tracking-wider uppercase font-medium text-[#133B5C]">
              {displayEdition}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden md:flex items-center gap-3 text-[11px] font-semibold uppercase tracking-wider text-[#374151]">
              <Link href="/category/national" className="hover:text-[#B91C1C]">
                {ui.india}
              </Link>
              <span className="text-[#D4CFC5]">•</span>
              <Link href="/category/world" className="hover:text-[#B91C1C]">
                {ui.world}
              </Link>
              <span className="text-[#D4CFC5]">•</span>
              <Link href="/category/business" className="hover:text-[#B91C1C]">
                {ui.markets}
              </Link>
            </div>

            <LanguageSwitcher currentLang={lang} />
          </div>
        </div>
      </div>

      {/* Centered Broadsheet Masthead */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 pb-3 text-center">
        <Link href="/" className="inline-block group">
          <h1 className="sr-only">{siteName}</h1>
          <Image
            src="/logo.jpeg"
            alt={siteName}
            width={1600}
            height={533}
            priority
            className="mx-auto h-20 sm:h-28 md:h-32 w-auto object-contain transition-opacity group-hover:opacity-90"
          />
        </Link>
        {lang !== "en" && (
          <p className="mt-1 text-xs sm:text-sm tracking-[0.06em] text-[#57534E] font-medium">
            {displayTagline}
          </p>
        )}
      </div>

      {/* Double Rule & Category Navigation */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="broadsheet-double-rule" />
        <div className="py-2.5 flex flex-wrap items-center justify-between gap-3">
          <nav className="flex items-center gap-1 sm:gap-2 overflow-x-auto pb-1 sm:pb-0">
            <Link
              href="/"
              className={`px-2.5 py-1 text-xs sm:text-[13px] font-bold tracking-wider whitespace-nowrap transition-colors ${
                !activeCategory
                  ? "text-[#B91C1C] border-b-2 border-[#B91C1C]"
                  : "text-[#1F2937] hover:text-[#B91C1C]"
              }`}
            >
              {ui.frontPage}
            </Link>
            {NEWS_CATEGORIES.map((cat) => {
              const isActive = activeCategory?.toLowerCase() === cat.toLowerCase();
              return (
                <Link
                  key={cat}
                  href={`/category/${categoryToSlug(cat)}`}
                  className={`px-2.5 py-1 text-xs sm:text-[13px] font-semibold tracking-wider whitespace-nowrap transition-colors ${
                    isActive
                      ? "text-[#B91C1C] border-b-2 border-[#B91C1C]"
                      : "text-[#374151] hover:text-[#B91C1C]"
                  }`}
                >
                  {catLabels[cat] || cat}
                </Link>
              );
            })}
          </nav>

          <form action="/search" method="GET" className="relative flex items-center">
            <input
              type="text"
              name="q"
              placeholder={ui.searchPlaceholder}
              className="w-44 sm:w-52 pl-3 pr-8 py-1 text-xs bg-[#FAF8F4] border border-[#D4CFC5] rounded-sm focus:outline-none focus:border-[#133B5C]"
            />
            <button
              type="submit"
              aria-label="Search"
              className="absolute right-2 text-[#6B7280] hover:text-[#141414]"
            >
              <Search className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      </div>

      {/* Breaking Wire Strip */}
      {breakingArticles.length > 0 && (
        <div className="bg-[#B91C1C] text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex items-center gap-3 overflow-x-auto">
            <span className="shrink-0 bg-white text-[#B91C1C] text-[10px] font-extrabold tracking-widest uppercase px-2 py-0.5 rounded-sm">
              {ui.breaking}
            </span>
            <div className="flex items-center gap-6 text-xs sm:text-sm font-medium whitespace-nowrap">
              {breakingArticles.map((b) => (
                <Link
                  key={b.slug}
                  href={`/news/${b.slug}`}
                  className="hover:underline flex items-center gap-1.5"
                >
                  <span className="text-red-200 text-[11px] font-bold">
                    [{catLabels[b.category] || b.category}]
                  </span>
                  <span>{b.title}</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
