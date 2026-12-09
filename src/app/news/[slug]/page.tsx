import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { ensureSeeded } from "@/lib/seed";
import { getRuntimeConfig } from "@/lib/settings";
import { ensureArticleTranslations } from "@/lib/agents/translate";
import { sanitizeHttpUrl } from "@/lib/security";
import { resolveShareImageUrl, resolveSiteOrigin } from "@/lib/share";
import { NewspaperHeader } from "@/components/NewspaperHeader";
import { NewspaperFooter } from "@/components/NewspaperFooter";
import { ArticleBody } from "@/components/ArticleBody";
import { ArticleMediaPlayer } from "@/components/ArticleMediaPlayer";
import { WhatsAppShareCard } from "@/components/WhatsAppShareCard";
import { categoryToSlug } from "@/lib/constants";
import {
  CATEGORY_LABELS,
  normalizeLang,
  resolveArticleLocale,
  UI_LABELS,
} from "@/lib/i18n";
import { ArrowLeft, Clock, ExternalLink, MapPin, Tag, UserCheck } from "lucide-react";

export const dynamic = "force-dynamic";

interface SourceRef {
  title: string;
  url: string;
  source: string;
  publishedAt?: string;
}

const getCachedArticle = cache(async (slug: string) => {
  await ensureSeeded();
  return prisma.article.findUnique({ where: { slug } });
});

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}): Promise<Metadata> {
  const [{ slug }, sp, cookieStore, config] = await Promise.all([
    params,
    searchParams,
    cookies(),
    getRuntimeConfig(),
  ]);

  const article = await getCachedArticle(slug);
  if (!article) {
    return {
      title: `Report Not Found | ${config.siteName}`,
    };
  }

  const queryLang = typeof sp?.lang === "string" ? sp.lang : undefined;
  const lang = normalizeLang(queryLang || cookieStore.get("avs_lang")?.value);
  const loc = resolveArticleLocale(article, lang);
  const origin = resolveSiteOrigin(config.siteUrl);
  const canonicalUrl = `${origin}/news/${article.slug}`;
  const ogImage = resolveShareImageUrl(article.imageUrl, origin);
  const description = loc.summary || loc.subtitle || config.tagline;

  return {
    title: `${loc.title} | ${config.siteName}`,
    description,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      type: "article",
      url: canonicalUrl,
      siteName: config.siteName,
      title: loc.title,
      description,
      publishedTime: (article.publishedAt || article.createdAt).toISOString(),
      section: article.category,
      images: ogImage
        ? [
            {
              url: ogImage,
              alt: article.imageCaption || loc.title,
            },
          ]
        : [],
    },
    twitter: {
      card: "summary_large_image",
      title: loc.title,
      description,
      images: ogImage ? [ogImage] : [],
    },
  };
}

export default async function ArticleDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const [{ slug }, cookieStore, config] = await Promise.all([
    params,
    cookies(),
    getRuntimeConfig(),
  ]);
  const lang = normalizeLang(cookieStore.get("avs_lang")?.value);
  const ui = UI_LABELS[lang];
  const catLabels = CATEGORY_LABELS[lang];

  const article = await getCachedArticle(slug);

  if (!article) {
    return (
      <div className="min-h-screen flex flex-col bg-[#FAF8F4]">
        <NewspaperHeader
          siteName={config.siteName}
          tagline={config.tagline}
          edition={config.edition}
          lang={lang}
        />
        <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-16 text-center">
          <div className="bg-white border border-[#D4CFC5] p-10">
            <h1 className="font-display text-3xl font-bold text-[#111827]">
              Report Not Found
            </h1>
            <p className="mt-3 text-sm text-[#4B5563]">
              This story may have been moved, archived, or removed from the edition.
            </p>
            <Link
              href="/"
              className="mt-6 inline-block px-5 py-2.5 bg-[#133B5C] text-white text-xs font-bold uppercase tracking-wider rounded-sm"
            >
              {ui.backToFrontPage}
            </Link>
          </div>
        </main>
        <NewspaperFooter siteName={config.siteName} lang={lang} />
      </div>
    );
  }

  // Ensure Marathi / Hindi / English translations exist for this article
  const updatedTranslations = await ensureArticleTranslations(article);
  const articleWithTranslations = {
    ...article,
    translations: JSON.stringify(updatedTranslations),
  };
  const loc = resolveArticleLocale(articleWithTranslations, lang);

  let related = await prisma.article.findMany({
    where: {
      status: "PUBLISHED",
      id: { not: article.id },
      category: article.category,
    },
    orderBy: { publishedAt: "desc" },
    take: 4,
  });

  const isSameSection = related.length > 0;
  if (!isSameSection) {
    related = await prisma.article.findMany({
      where: {
        status: "PUBLISHED",
        id: { not: article.id },
      },
      orderBy: { publishedAt: "desc" },
      take: 4,
    });
  }

  const displayAuthor =
    article.authorAgent.includes("Synthesizer") || article.authorAgent.includes("AI Desk")
      ? "AVS News Bureau"
      : article.authorAgent;

  const cleanTags = article.tags
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s.length >= 2 && s.length <= 32);

  let sources: SourceRef[] = [];
  try {
    sources = JSON.parse(article.sourceUrls || "[]");
  } catch {
    sources = [];
  }

  const formattedDate = new Intl.DateTimeFormat(ui.localeCode, {
    dateStyle: "long",
    timeStyle: "short",
  }).format(new Date(article.publishedAt || article.createdAt));

  const localizedCategory = catLabels[article.category] || article.category;

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F4]">
      <NewspaperHeader
        siteName={config.siteName}
        tagline={config.tagline}
        edition={config.edition}
        activeCategory={article.category}
        lang={lang}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8">
        <div className="mb-4 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#133B5C] hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {ui.backToFrontPage}
          </Link>

          <Link
            href={`/category/${categoryToSlug(article.category)}`}
            className="text-xs font-extrabold uppercase tracking-widest text-[#B91C1C] hover:underline"
          >
            {localizedCategory} {ui.deskSuffix}
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Main Editorial Column */}
          <article className="lg:col-span-8 bg-white border border-[#D4CFC5] p-6 sm:p-10">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#B91C1C] mb-3">
              <span>{localizedCategory}</span>
              <span className="text-[#9CA3AF]">•</span>
              <span className="text-[#133B5C] inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" />
                {loc.dateline}
              </span>
              {article.status !== "PUBLISHED" && (
                <span className="ml-2 px-2 py-0.5 bg-amber-100 text-amber-800 rounded-sm text-[10px]">
                  {article.status}
                </span>
              )}
            </div>

            <h1 className="font-display text-3xl sm:text-4xl md:text-[40px] font-extrabold leading-[1.18] text-[#111827]">
              {loc.title}
            </h1>

            {loc.subtitle && (
              <p className="mt-3 font-editorial text-lg sm:text-xl text-[#4B5563] leading-snug">
                {loc.subtitle}
              </p>
            )}

            <div className="mt-5 py-3 border-y border-[#E5E0D5] flex flex-wrap items-center justify-between gap-3 text-xs text-[#57534E]">
              <div className="flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-[#133B5C]" />
                <span className="font-semibold text-[#111827]">{displayAuthor}</span>
              </div>
              <div className="flex items-center gap-4">
                <span>{formattedDate}</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {article.readTimeMinutes} {ui.minRead}
                </span>
              </div>
            </div>

            <ArticleMediaPlayer
              title={loc.title}
              imageUrl={article.imageUrl}
              videoUrl={article.videoUrl}
              caption={article.imageCaption}
            />

            <ArticleBody content={loc.content} />

            {/* Tags */}
            {cleanTags.length > 0 && (
              <div className="mt-8 pt-5 border-t border-[#E5E0D5] flex flex-wrap gap-2">
                {cleanTags.map((tag) => (
                  <Link
                    key={tag}
                    href={`/search?q=${encodeURIComponent(tag)}`}
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#F5F2EB] hover:bg-[#E7E2D8] text-xs font-medium text-[#374151] rounded-sm"
                  >
                    <Tag className="w-3 h-3" />
                    {tag}
                  </Link>
                ))}
              </div>
            )}

            {/* References */}
            {sources.length > 0 && (
              <div className="mt-8 bg-[#FAF8F4] border border-[#D4CFC5] p-4 rounded-sm">
                <h3 className="text-xs font-extrabold uppercase tracking-widest text-[#133B5C] mb-2.5">
                  {ui.sourcesAndReferences}
                </h3>
                <ul className="space-y-2 text-xs">
                  {sources.map((src, i) => (
                    <li key={i} className="flex items-start justify-between gap-3">
                      <div>
                        <span className="font-semibold text-[#111827]">{src.source}:</span>{" "}
                        <span className="text-[#4B5563]">
                          {src.title.replace(/\s+-\s+[^-]+$/, "")}
                        </span>
                      </div>
                      {(() => {
                        const safeHref = sanitizeHttpUrl(src.url);
                        if (!safeHref) return null;
                        return (
                          <a
                            href={safeHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="shrink-0 inline-flex items-center gap-1 text-[#133B5C] hover:underline font-medium"
                          >
                            {ui.readOriginal} <ExternalLink className="w-3 h-3" />
                          </a>
                        );
                      })()}
                    </li>
                  ))}
                </ul>
                <div className="mt-3 pt-2.5 border-t border-[#E5E0D5] flex justify-end">
                  <Link
                    href="/grievance"
                    className="text-[11px] font-medium text-[#57534E] hover:text-[#B91C1C] hover:underline"
                  >
                    {ui.reportIssueTakedown}
                  </Link>
                </div>
              </div>
            )}
          </article>

          {/* Right Sidebar: Share & Related */}
          <aside className="lg:col-span-4 space-y-6">
            <WhatsAppShareCard
              whatsappPost={loc.whatsappPost}
              articleSlug={article.slug}
              articleTitle={loc.title}
              readerView
              labels={{
                title: ui.shareThisReport,
                shareButton: ui.shareOnWhatsApp,
                sharePhotoButton: ui.shareWithPhoto,
                copyButton: ui.copySummary,
                copiedButton: ui.copied,
              }}
            />

            <div className="bg-white border border-[#D4CFC5] p-5">
              <h3 className="text-xs font-extrabold uppercase tracking-widest text-[#B91C1C] border-b-2 border-[#B91C1C] pb-1.5 mb-4">
                {isSameSection ? `${ui.moreFrom} ${localizedCategory}` : ui.topStories}
              </h3>
              {related.length === 0 ? (
                <p className="text-xs text-[#6B7280]">Check back soon for more stories.</p>
              ) : (
                <div className="divide-y divide-[#E5E0D5]">
                  {related.map((r) => {
                    const rLoc = resolveArticleLocale(r, lang);
                    return (
                      <Link
                        key={r.id}
                        href={`/news/${r.slug}`}
                        className="block py-3 first:pt-0 group"
                      >
                        <span className="text-[10px] font-bold uppercase text-[#133B5C]">
                          {rLoc.dateline}
                        </span>
                        <h4 className="font-display text-base font-bold text-[#111827] group-hover:text-[#B91C1C] leading-snug mt-0.5">
                          {rLoc.title}
                        </h4>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          </aside>
        </div>
      </main>

      <NewspaperFooter siteName={config.siteName} lang={lang} />
    </div>
  );
}
