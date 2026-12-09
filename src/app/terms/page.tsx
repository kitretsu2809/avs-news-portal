import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell } from "@/components/LegalPageShell";
import { getLegalEntityInfo } from "@/lib/legal";
import { getRuntimeConfig } from "@/lib/settings";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Terms of Use & Copyright Takedown Policy | AVS VISTA",
  description:
    "Terms of access, intellectual property, third-party news attribution, takedown procedure, and governing law for AVS VISTA.",
};

export default async function TermsPage() {
  const config = await getRuntimeConfig();
  const entity = getLegalEntityInfo(config.siteName);

  return (
    <LegalPageShell
      kicker="Terms, Copyright & Disclaimers"
      title="Terms of Use & Takedown Policy"
      subtitle={`Rules governing access to ${entity.brandName}, intellectual property, and content takedown requests.`}
    >
      <section className="space-y-2">
        <h2 className="font-display text-xl font-bold text-[#111827]">
          1. Editorial Information Disclaimer
        </h2>
        <p>
          News summaries, analytical briefs, and translations published on {entity.brandName} (operated
          by {entity.legalEntityName}, Udyam: {entity.udyamNumber}) are provided for informational and
          journalistic purposes only and do not constitute legal, financial, medical, or investment advice.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-display text-xl font-bold text-[#111827]">
          2. Intellectual Property & Rapid Copyright Takedown
        </h2>
        <p>
          The {entity.brandName} name, emblem/logo, broadsheet design, and original Marathi, Hindi, and
          English editorial copy belong to {entity.legalEntityName}. Third-party headlines, source
          references, and preview media linked or cited in reports remain the property of their
          respective publishers. If you are a copyright owner and wish any image or reference removed,
          please submit a request on our{" "}
          <Link href="/grievance" className="text-[#B91C1C] font-semibold underline">
            Grievance & Takedown page
          </Link>{" "}
          or email{" "}
          <a href={`mailto:${entity.grievanceEmail}`} className="text-[#133B5C] underline">
            {entity.grievanceEmail}
          </a>{" "}
          for prompt removal.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-display text-xl font-bold text-[#111827]">
          3. Acceptable Use & Governing Law
        </h2>
        <p>
          Automated bulk scraping, unauthorized commercial redistribution, or tampering with portal
          infrastructure is prohibited. These terms are governed by the laws of India, with exclusive
          jurisdiction vested in the competent courts of <strong>{entity.jurisdiction}</strong>.
        </p>
      </section>
    </LegalPageShell>
  );
}
