import Image from "next/image";
import Link from "next/link";
import { NEWS_CATEGORIES, categoryToSlug } from "@/lib/constants";
import { CATEGORY_LABELS, DEFAULT_LANG, SupportedLang, UI_LABELS } from "@/lib/i18n";
import { getLegalEntityInfo } from "@/lib/legal";

export function NewspaperFooter({
  siteName,
  lang = DEFAULT_LANG,
}: {
  siteName: string;
  lang?: SupportedLang;
}) {
  const ui = UI_LABELS[lang];
  const catLabels = CATEGORY_LABELS[lang];
  const entity = getLegalEntityInfo(siteName);

  return (
    <footer className="mt-16 bg-[#141A23] text-[#E5E7EB] border-t-4 border-[#B91C1C]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <div>
          <Link href="/" className="inline-block bg-white px-3 py-1.5 rounded-sm">
            <Image
              src="/logo.jpeg"
              alt={siteName}
              width={1600}
              height={533}
              className="h-12 w-auto object-contain"
            />
          </Link>
          <p className="mt-3 text-xs text-[#9CA3AF] leading-relaxed">{ui.tagline}</p>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-widest text-[#9CA3AF] mb-3">
            {ui.sectionsHeading}
          </h4>
          <div className="grid grid-cols-2 gap-2 text-xs">
            {NEWS_CATEGORIES.map((cat) => (
              <Link
                key={cat}
                href={`/category/${categoryToSlug(cat)}`}
                className="hover:text-white transition-colors"
              >
                {catLabels[cat] || cat}
              </Link>
            ))}
          </div>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-widest text-[#9CA3AF] mb-3">
            {ui.publicationHeading}
          </h4>
          <ul className="space-y-2 text-xs text-[#D1D5DB]">
            <li>
              <Link href="/" className="hover:text-white transition-colors">
                {ui.frontPage}
              </Link>
            </li>
            <li>
              <Link href="/search" className="hover:text-white transition-colors">
                {ui.archiveSearch}
              </Link>
            </li>
            <li>
              <Link href="/category/opinion" className="hover:text-white transition-colors">
                {catLabels.Opinion || "Opinion"}
              </Link>
            </li>
            <li>
              <Link href="/category/business" className="hover:text-white transition-colors">
                {catLabels.Business || "Business"}
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-widest text-[#9CA3AF] mb-3">
            {ui.legalHeading}
          </h4>
          <ul className="space-y-2 text-xs text-[#D1D5DB]">
            <li>
              <Link href="/about" className="hover:text-white transition-colors">
                {ui.aboutEditorialLink}
              </Link>
            </li>
            <li>
              <Link href="/grievance" className="hover:text-white transition-colors">
                {ui.grievanceLink}
              </Link>
            </li>
            <li>
              <Link href="/privacy" className="hover:text-white transition-colors">
                {ui.privacyPolicyLink}
              </Link>
            </li>
            <li>
              <Link href="/terms" className="hover:text-white transition-colors">
                {ui.termsTakedownLink}
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[#263040] py-4 px-4 text-center text-[11px] text-[#9CA3AF]">
        © {new Date().getFullYear()} {siteName} ({entity.legalEntityName} • Udyam: {entity.udyamNumber}). All rights reserved.
      </div>
    </footer>
  );
}
