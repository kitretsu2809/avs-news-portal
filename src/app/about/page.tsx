import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell } from "@/components/LegalPageShell";
import { getLegalEntityInfo } from "@/lib/legal";
import { getRuntimeConfig } from "@/lib/settings";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "About, Editorial Standards & Corrections | AVS VISTA",
  description:
    "Publisher details, editorial ethics, AI transparency disclosure, and corrections policy for AVS VISTA (AVS VISTA LIVE).",
};

export default async function AboutPage() {
  const config = await getRuntimeConfig();
  const entity = getLegalEntityInfo(config.siteName);

  return (
    <LegalPageShell
      kicker="Publication & Editorial Policy"
      title={`About ${entity.brandName}`}
      subtitle="Multilingual digital news & analysis published by AVS VISTA LIVE in Marathi, Hindi, and English."
    >
      <section className="space-y-2">
        <h2 className="font-display text-xl font-bold text-[#111827]">
          1. Publisher & Enterprise Details
        </h2>
        <div className="bg-[#FAF8F4] border border-[#E5E0D5] p-4 rounded-sm space-y-1 text-xs sm:text-sm">
          <p>
            <strong>Brand / Portal Name:</strong> {entity.brandName}
          </p>
          <p>
            <strong>Registered Legal Entity:</strong> {entity.legalEntityName} ({entity.enterpriseType})
          </p>
          <p>
            <strong>MSME Udyam Registration No.:</strong> {entity.udyamNumber}
          </p>
          <p>
            <strong>Classification:</strong> {entity.nicClassification}
          </p>
          <p>
            <strong>Principal Office:</strong> {entity.cityStateCountry}
          </p>
          <p>
            <strong>Editorial Desk:</strong>{" "}
            <a href={`mailto:${entity.editorialEmail}`} className="text-[#133B5C] underline">
              {entity.editorialEmail}
            </a>
          </p>
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="font-display text-xl font-bold text-[#111827]">
          2. Editorial Standards & Code of Ethics
        </h2>
        <p>
          {entity.brandName} operates as a digital news and current-affairs publisher adhering to the{" "}
          <strong>Press Council of India (PCI) Norms of Journalistic Conduct</strong>, the{" "}
          <strong>Programme Code</strong> under the Cable Television Networks (Regulation) Act,
          and Part III of India&apos;s{" "}
          <strong>
            Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021
          </strong>
          .
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-display text-xl font-bold text-[#111827]">
          3. AI-Assisted Newsroom & Multilingual Translation Disclosure
        </h2>
        <p>
          Our desk uses automated research aggregation, structured AI drafting, and Marathi/Hindi/English
          translation tools to summarize verified public reporting and primary sources. All source links
          are cited alongside every article. Illustrative AI-generated visuals are labeled as editorial
          graphics, and stories covering courts, crime, elections, or sensitive allegations are routed
          for human editorial review prior to publication.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-display text-xl font-bold text-[#111827]">
          4. Corrections & Sponsored Content Policy
        </h2>
        <p>
          If a report contains a factual or translation inaccuracy, write to our editorial desk or file
          a request through our{" "}
          <Link href="/grievance" className="text-[#B91C1C] font-semibold underline">
            Grievance Redressal page
          </Link>
          . Paid features, partner announcements, or advertisements—whenever carried—are clearly
          labeled as <strong>Advertisement</strong> or <strong>Sponsored</strong> in compliance with
          ASCI guidelines and the Consumer Protection Act, 2019.
        </p>
      </section>
    </LegalPageShell>
  );
}
