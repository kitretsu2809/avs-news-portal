import Link from "next/link";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { ensureSeeded } from "@/lib/seed";
import { getRuntimeConfig } from "@/lib/settings";
import { NewspaperHeader } from "@/components/NewspaperHeader";
import { NewspaperFooter } from "@/components/NewspaperFooter";
import { NEWS_CATEGORIES, categoryToSlug } from "@/lib/constants";
import {
  CATEGORY_LABELS,
  normalizeLang,
  resolveArticleLocale,
  UI_LABELS,
} from "@/lib/i18n";
import { Clock, MapPin } from "lucide-react";

export const dynamic = "force-dynamic";

function formatDate(date: Date | null, localeCode: string): string {
  if (!date) return "";
  return new Intl.DateTimeFormat(localeCode, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(date));
}

export default async function HomePage() {
  await ensureSeeded();
  const [cookieStore, config] = await Promise.all([cookies(), getRuntimeConfig()]);
  const lang = normalizeLang(cookieStore.get("avs_lang")?.value);
  const ui = UI_LABELS[lang];
  const catLabels = CATEGORY_LABELS[lang];

  const publishedRaw = await prisma.article.findMany({
    where: { status: "PUBLISHED" },
    orderBy: [{ isFeatured: "desc" }, { publishedAt: "desc" }, { createdAt: "desc" }],
    take: 24,
  });

  const published = publishedRaw.map((art) => {
    const loc = resolveArticleLocale(art, lang);
    return {
      ...art,
      locTitle: loc.title,
      locSubtitle: loc.subtitle,
      locSummary: loc.summary,
      locDateline: loc.dateline,
      locCategory: catLabels[art.category] || art.category,
    };
  });

  const breakingArticles = config.breakingTickerEnabled
    ? published
        .filter((a) => a.isBreaking)
        .slice(0, 4)
        .map((a) => ({ slug: a.slug, title: a.locTitle, category: a.category }))
    : [];

  const leadStory = published[0] ?? null;
  const subLeads = published.slice(1, 3);
  const leftWire = published.slice(3, 8);
  const opinionSpotlight = published.filter((a) => a.category === "Opinion").slice(0, 2);
  const rightRail =
    opinionSpotlight.length > 0 ? opinionSpotlight : published.slice(3, 5);
  const lowerGrid = published.slice(5, 13);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F4]">
      <NewspaperHeader
        siteName={config.siteName}
        tagline={config.tagline}
        edition={config.edition}
        breakingArticles={breakingArticles}
        lang={lang}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {published.length === 0 ? (
          <div className="bg-white border border-[#D4CFC5] p-10 text-center">
            <h2 className="font-display text-2xl font-bold text-[#141414]">
              Latest Edition Updating
            </h2>
            <p className="mt-2 text-sm text-[#4B5563]">
              New reports are currently being prepared by our editorial desk. Please check back
              shortly.
            </p>
          </div>
        ) : (
          <>
            {/* Classic 3-Column Broadsheet Hero */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 pb-8 border-b-2 border-[#141414]">
              {/* Left Rail: Latest News */}
              <aside className="lg:col-span-3 lg:border-r lg:border-[#D4CFC5] lg:pr-5 order-2 lg:order-1">
                <div className="flex items-center justify-between border-b-2 border-[#B91C1C] pb-1.5 mb-4">
                  <h2 className="text-xs font-extrabold uppercase tracking-widest text-[#B91C1C]">
                    {ui.latestNews}
                  </h2>
                  <span className="text-[10px] font-semibold uppercase text-[#6B7280]">
                    {ui.today}
                  </span>
                </div>

                <div className="divide-y divide-[#E5E0D5]">
                  {(leftWire.length > 0 ? leftWire : published.slice(1, 5)).map((item) => (
                    <article key={item.id} className="py-3.5 first:pt-0">
                      <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#133B5C] mb-1">
                        <span>{item.locCategory}</span>
                        <span className="text-[#6B7280] font-normal">
                          {formatDate(item.publishedAt || item.createdAt, ui.localeCode)}
                        </span>
                      </div>
                      <Link href={`/news/${item.slug}`} className="group block">
                        <h3 className="font-display text-[17px] font-bold leading-snug text-[#111827] group-hover:text-[#B91C1C] transition-colors">
                          {item.locTitle}
                        </h3>
                      </Link>
                      <p className="mt-1.5 text-xs text-[#4B5563] line-clamp-2 leading-relaxed">
                        {item.locSummary}
                      </p>
                    </article>
                  ))}
                </div>
              </aside>

              {/* Center Broadsheet Lead */}
              <div className="lg:col-span-6 order-1 lg:order-2">
                {leadStory && (
                  <article className="pb-6 border-b border-[#D4CFC5]">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#B91C1C] mb-2">
                      <span>{leadStory.locCategory}</span>
                      <span className="text-[#9CA3AF]">•</span>
                      <span className="text-[#133B5C] inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        {leadStory.locDateline}
                      </span>
                    </div>

                    <Link href={`/news/${leadStory.slug}`} className="group block">
                      <h2 className="font-display text-3xl sm:text-4xl font-extrabold leading-[1.16] text-[#111827] group-hover:text-[#133B5C] transition-colors">
                        {leadStory.locTitle}
                      </h2>
                    </Link>

                    {leadStory.locSubtitle && (
                      <p className="mt-2.5 font-editorial text-base sm:text-lg text-[#4B5563] leading-snug">
                        {leadStory.locSubtitle}
                      </p>
                    )}

                    {leadStory.imageUrl && (
                      <Link
                        href={`/news/${leadStory.slug}`}
                        className="relative block mt-4 overflow-hidden border border-[#D4CFC5] bg-white"
                      >
                        {leadStory.videoUrl && (
                          <span className="absolute top-2.5 left-2.5 z-10 px-2 py-0.5 bg-[#B91C1C] text-white text-[10px] font-extrabold uppercase tracking-wider rounded-sm shadow">
                            ▶ Video
                          </span>
                        )}
                        <img
                          src={leadStory.imageUrl}
                          alt={leadStory.locTitle}
                          className="w-full aspect-video object-cover hover:scale-[1.01] transition-transform duration-300"
                        />
                        {leadStory.imageCaption && (
                          <p className="px-3 py-1.5 text-[11px] text-[#57534E] bg-[#F5F2EB] border-t border-[#E5E0D5]">
                            {leadStory.imageCaption}
                          </p>
                        )}
                      </Link>
                    )}

                    <p className="mt-4 font-editorial text-[15px] text-[#1F2937] leading-relaxed">
                      <span className="font-bold tracking-wide text-xs text-[#111827] mr-1.5">
                        {leadStory.locDateline}:
                      </span>
                      {leadStory.locSummary}
                    </p>

                    <div className="mt-3 flex items-center justify-between text-xs text-[#6B7280]">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {leadStory.readTimeMinutes} {ui.minRead} • AVS News Bureau
                      </span>
                      <Link
                        href={`/news/${leadStory.slug}`}
                        className="font-bold tracking-wider text-[#B91C1C] hover:underline"
                      >
                        {ui.readFullReport}
                      </Link>
                    </div>
                  </article>
                )}

                {/* Secondary 2-Column Sub-Leads */}
                {subLeads.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-5">
                    {subLeads.map((story) => (
                      <article key={story.id} className="flex flex-col">
                        {story.imageUrl && (
                          <Link
                            href={`/news/${story.slug}`}
                            className="relative block mb-3 border border-[#D4CFC5] overflow-hidden"
                          >
                            {story.videoUrl && (
                              <span className="absolute top-2 left-2 z-10 px-1.5 py-0.5 bg-[#B91C1C] text-white text-[9px] font-extrabold uppercase rounded-sm">
                                ▶ Video
                              </span>
                            )}
                            <img
                              src={story.imageUrl}
                              alt={story.locTitle}
                              className="w-full aspect-video object-cover"
                            />
                          </Link>
                        )}
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#B91C1C]">
                          {story.locCategory} • {story.locDateline}
                        </span>
                        <Link href={`/news/${story.slug}`} className="group mt-1">
                          <h3 className="font-display text-lg font-bold leading-snug text-[#111827] group-hover:text-[#133B5C]">
                            {story.locTitle}
                          </h3>
                        </Link>
                        <p className="mt-1.5 text-xs text-[#4B5563] line-clamp-3 leading-relaxed">
                          {story.locSummary}
                        </p>
                      </article>
                    ))}
                  </div>
                )}
              </div>

              {/* Right Rail: Editorial, Spotlight & Sections */}
              <aside className="lg:col-span-3 lg:border-l lg:border-[#D4CFC5] lg:pl-5 order-3 space-y-6">
                <div>
                  <div className="border-b-2 border-[#133B5C] pb-1.5 mb-4">
                    <h2 className="text-xs font-extrabold uppercase tracking-widest text-[#133B5C]">
                      {ui.editorialAnalysis}
                    </h2>
                  </div>

                  <div className="divide-y divide-[#E5E0D5]">
                    {rightRail.map((item) => (
                      <article key={item.id} className="py-3.5 first:pt-0">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-[#B91C1C]">
                          {item.locCategory}
                        </span>
                        <Link href={`/news/${item.slug}`} className="group block mt-1">
                          <h3 className="font-display text-lg font-bold leading-snug text-[#111827] group-hover:text-[#133B5C]">
                            {item.locTitle}
                          </h3>
                        </Link>
                        <p className="mt-1.5 text-xs text-[#4B5563] leading-relaxed line-clamp-3">
                          {item.locSummary}
                        </p>
                      </article>
                    ))}
                  </div>
                </div>

                <div className="bg-white border border-[#D4CFC5] p-4">
                  <h3 className="text-xs font-extrabold uppercase tracking-widest text-[#111827] border-b border-[#E5E0D5] pb-2 mb-3">
                    {ui.browseSections}
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {NEWS_CATEGORIES.map((cat) => (
                      <Link
                        key={cat}
                        href={`/category/${categoryToSlug(cat)}`}
                        className="px-2.5 py-1 bg-[#F5F2EB] hover:bg-[#133B5C] hover:text-white text-[11px] font-semibold tracking-wider text-[#374151] rounded-sm transition-colors"
                      >
                        {catLabels[cat] || cat}
                      </Link>
                    ))}
                  </div>
                </div>
              </aside>
            </section>

            {/* Lower Broadsheet Section Grid */}
            {lowerGrid.length > 0 && (
              <section className="pt-8">
                <div className="flex items-center justify-between border-b-2 border-[#141414] pb-2 mb-6">
                  <h2 className="font-display text-2xl font-bold text-[#111827]">
                    {ui.acrossTheDesks}
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  {lowerGrid.map((story) => (
                    <article
                      key={story.id}
                      className="bg-white border border-[#E5E0D5] p-4 flex flex-col justify-between hover:border-[#133B5C] transition-colors"
                    >
                      <div>
                        {story.imageUrl && (
                          <Link
                            href={`/news/${story.slug}`}
                            className="relative block mb-3 overflow-hidden border border-[#E5E0D5]"
                          >
                            {story.videoUrl && (
                              <span className="absolute top-2 left-2 z-10 px-1.5 py-0.5 bg-[#B91C1C] text-white text-[9px] font-extrabold uppercase rounded-sm">
                                ▶ Video
                              </span>
                            )}
                            <img
                              src={story.imageUrl}
                              alt={story.locTitle}
                              className="w-full aspect-video object-cover"
                            />
                          </Link>
                        )}
                        <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#B91C1C]">
                          {story.locCategory}
                        </span>
                        <Link href={`/news/${story.slug}`} className="group block mt-1">
                          <h3 className="font-display text-base font-bold leading-snug text-[#111827] group-hover:text-[#133B5C]">
                            {story.locTitle}
                          </h3>
                        </Link>
                        <p className="mt-2 text-xs text-[#4B5563] line-clamp-3 leading-relaxed">
                          {story.locSummary}
                        </p>
                      </div>

                      <div className="mt-3 pt-2.5 border-t border-[#F0ECE3] flex items-center justify-between text-[11px] text-[#6B7280]">
                        <span>{story.locDateline}</span>
                        <span>{formatDate(story.publishedAt || story.createdAt, ui.localeCode)}</span>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>

      <NewspaperFooter siteName={config.siteName} lang={lang} />
    </div>
  );
}
