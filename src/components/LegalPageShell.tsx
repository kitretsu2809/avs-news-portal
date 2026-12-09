import Link from "next/link";
import { cookies } from "next/headers";
import { ArrowLeft } from "lucide-react";
import { getRuntimeConfig } from "@/lib/settings";
import { normalizeLang, UI_LABELS } from "@/lib/i18n";
import { NewspaperHeader } from "./NewspaperHeader";
import { NewspaperFooter } from "./NewspaperFooter";

export async function LegalPageShell({
  kicker,
  title,
  subtitle,
  children,
}: {
  kicker: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  const [cookieStore, config] = await Promise.all([cookies(), getRuntimeConfig()]);
  const lang = normalizeLang(cookieStore.get("avs_lang")?.value);
  const ui = UI_LABELS[lang];

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F4]">
      <NewspaperHeader
        siteName={config.siteName}
        tagline={config.tagline}
        edition={config.edition}
        lang={lang}
      />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-8">
        <div className="mb-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#133B5C] hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {ui.backToFrontPage}
          </Link>
        </div>

        <article className="bg-white border border-[#D4CFC5] p-6 sm:p-10">
          <div className="text-xs font-extrabold uppercase tracking-widest text-[#B91C1C]">
            {kicker}
          </div>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-extrabold text-[#111827]">
            {title}
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#4B5563] border-b border-[#E5E0D5] pb-5">
            {subtitle}
          </p>

          <div className="mt-6 space-y-6 text-sm leading-relaxed text-[#1F2937]">
            {children}
          </div>
        </article>
      </main>

      <NewspaperFooter siteName={config.siteName} lang={lang} />
    </div>
  );
}
