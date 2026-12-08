import Link from "next/link";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { ensureSeeded } from "@/lib/seed";
import { getRuntimeConfig } from "@/lib/settings";
import {
  CATEGORY_LABELS,
  normalizeLang,
  resolveArticleLocale,
  UI_LABELS,
} from "@/lib/i18n";
import { NewspaperHeader } from "@/components/NewspaperHeader";
import { NewspaperFooter } from "@/components/NewspaperFooter";

export const dynamic = "force-dynamic";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  await ensureSeeded();
  const [{ q = "" }, cookieStore, config] = await Promise.all([
    searchParams,
    cookies(),
    getRuntimeConfig(),
  ]);
  const query = q.trim();
  const lang = normalizeLang(cookieStore.get("avs_lang")?.value);
  const ui = UI_LABELS[lang];
  const catLabels = CATEGORY_LABELS[lang];

  const articles = query
    ? await prisma.article.findMany({
        where: {
          status: "PUBLISHED",
          OR: [
            { title: { contains: query, mode: "insensitive" } },
            { summary: { contains: query, mode: "insensitive" } },
            { content: { contains: query, mode: "insensitive" } },
            { translations: { contains: query, mode: "insensitive" } },
            { tags: { contains: query, mode: "insensitive" } },
            { people: { contains: query, mode: "insensitive" } },
            { locations: { contains: query, mode: "insensitive" } },
          ],
        },
        orderBy: { publishedAt: "desc" },
        take: 30,
      })
    : [];

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F4]">
      <NewspaperHeader
        siteName={config.siteName}
        tagline={config.tagline}
        edition={config.edition}
        lang={lang}
      />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8">
        <div className="border-b-2 border-[#141414] pb-2 mb-6">
          <h2 className="font-display text-2xl font-bold text-[#111827]">
            {ui.archiveSearch}
            {query ? `: "${query}"` : ""}
          </h2>
          <p className="text-xs text-[#6B7280] mt-1">{articles.length}</p>
        </div>

        <div className="space-y-4">
          {articles.map((item) => {
            const loc = resolveArticleLocale(item, lang);
            return (
              <article key={item.id} className="bg-white border border-[#D4CFC5] p-5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#B91C1C]">
                  {catLabels[item.category] || item.category} • {loc.dateline}
                </div>
                <Link href={`/news/${item.slug}`} className="group block mt-1">
                  <h3 className="font-display text-xl font-bold text-[#111827] group-hover:text-[#133B5C]">
                    {loc.title}
                  </h3>
                </Link>
                <p className="mt-1.5 text-sm text-[#4B5563]">{loc.summary}</p>
              </article>
            );
          })}

          {query && articles.length === 0 && (
            <div className="bg-white border border-[#D4CFC5] p-8 text-center text-sm text-[#4B5563]">
              No matching articles found for &ldquo;{query}&rdquo;.
            </div>
          )}
        </div>
      </main>

      <NewspaperFooter siteName={config.siteName} lang={lang} />
    </div>
  );
}
