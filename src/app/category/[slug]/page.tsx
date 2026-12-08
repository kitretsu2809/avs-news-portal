import Link from "next/link";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { ensureSeeded } from "@/lib/seed";
import { getRuntimeConfig } from "@/lib/settings";
import { slugToCategory } from "@/lib/constants";
import {
  CATEGORY_LABELS,
  normalizeLang,
  resolveArticleLocale,
  UI_LABELS,
} from "@/lib/i18n";
import { NewspaperHeader } from "@/components/NewspaperHeader";
import { NewspaperFooter } from "@/components/NewspaperFooter";

export const dynamic = "force-dynamic";

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await ensureSeeded();
  const [{ slug }, cookieStore, config] = await Promise.all([
    params,
    cookies(),
    getRuntimeConfig(),
  ]);
  const category = slugToCategory(slug);
  const lang = normalizeLang(cookieStore.get("avs_lang")?.value);
  const ui = UI_LABELS[lang];
  const localizedCat = CATEGORY_LABELS[lang][category] || category;

  const articles = await prisma.article.findMany({
    where: { status: "PUBLISHED", category },
    orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
    take: 30,
  });

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F4]">
      <NewspaperHeader
        siteName={config.siteName}
        tagline={config.tagline}
        edition={config.edition}
        activeCategory={category}
        lang={lang}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">
        <div className="border-b-2 border-[#141414] pb-2 mb-6 flex items-baseline justify-between">
          <h2 className="font-display text-3xl font-extrabold text-[#111827]">{localizedCat}</h2>
          <span className="text-xs uppercase tracking-widest text-[#6B7280] font-semibold">
            {articles.length}
          </span>
        </div>

        {articles.length === 0 ? (
          <div className="bg-white border border-[#D4CFC5] p-8 text-center">
            <p className="text-sm text-[#4B5563]">
              No stories published in <strong>{localizedCat}</strong> at the moment.
            </p>
            <Link
              href="/"
              className="mt-4 inline-block px-4 py-2 bg-[#133B5C] text-white text-xs font-bold uppercase tracking-wider rounded-sm"
            >
              {ui.backToFrontPage}
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {articles.map((story) => {
              const loc = resolveArticleLocale(story, lang);
              return (
                <article
                  key={story.id}
                  className="bg-white border border-[#D4CFC5] p-4 flex flex-col justify-between"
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
                          alt={loc.title}
                          className="w-full aspect-video object-cover"
                        />
                      </Link>
                    )}
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#B91C1C]">
                      {loc.dateline}
                    </span>
                    <Link href={`/news/${story.slug}`} className="group block mt-1">
                      <h3 className="font-display text-xl font-bold text-[#111827] group-hover:text-[#133B5C] leading-snug">
                        {loc.title}
                      </h3>
                    </Link>
                    <p className="mt-2 text-xs text-[#4B5563] line-clamp-3 leading-relaxed">
                      {loc.summary}
                    </p>
                  </div>
                  <div className="mt-4 pt-2 border-t border-[#F0ECE3] text-[11px] text-[#6B7280] flex justify-between">
                    <span>AVS News Bureau</span>
                    <Link href={`/news/${story.slug}`} className="text-[#133B5C] font-bold">
                      {ui.readFullReport}
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      <NewspaperFooter siteName={config.siteName} lang={lang} />
    </div>
  );
}
