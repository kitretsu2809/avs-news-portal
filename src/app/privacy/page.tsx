import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell } from "@/components/LegalPageShell";
import { getLegalEntityInfo } from "@/lib/legal";
import { getRuntimeConfig } from "@/lib/settings";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Privacy Policy & DPDP Notice | AVS VISTA",
  description:
    "Privacy policy, essential cookie usage, server logs, and Digital Personal Data Protection (DPDP) Act 2023 rights for AVS VISTA.",
};

export default async function PrivacyPage() {
  const config = await getRuntimeConfig();
  const entity = getLegalEntityInfo(config.siteName);

  return (
    <LegalPageShell
      kicker="Data Protection & Cookies"
      title="Privacy Policy"
      subtitle={`How ${entity.brandName} (${entity.legalEntityName}) handles essential cookies, logs, and reader privacy under Indian law.`}
    >
      <section className="space-y-2">
        <h2 className="font-display text-xl font-bold text-[#111827]">
          1. Information We Collect & Essential Cookies
        </h2>
        <p>
          Public readers can browse {entity.brandName} without creating an account. We store only a
          strictly functional language preference cookie (<code>avs_lang</code>) to remember your
          Marathi, Hindi, or English reading choice. An authenticated session cookie (
          <code>avs_admin_session</code>) is used exclusively by authorized editorial staff signing
          into the Admin Desk.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-display text-xl font-bold text-[#111827]">
          2. Server Logs & External Links
        </h2>
        <p>
          Our cloud hosting infrastructure records standard technical request logs (such as IP address,
          user agent, and request timestamps) solely for security, rate-limiting, and service stability.
          Articles also include reference links to third-party news websites and embedded videos (such
          as YouTube); those external services operate under their own privacy policies.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-display text-xl font-bold text-[#111827]">
          3. Your Rights Under India&apos;s DPDP Act, 2023
        </h2>
        <p>
          If you submit personal data to us via email or a grievance complaint, you have the right to
          request access, correction, updating, or erasure of your personal contact details once the
          statutory grievance record period concludes. To exercise these rights, contact our{" "}
          <Link href="/grievance" className="text-[#133B5C] font-semibold underline">
            Grievance Redressal Officer
          </Link>{" "}
          at{" "}
          <a href={`mailto:${entity.grievanceEmail}`} className="text-[#133B5C] underline">
            {entity.grievanceEmail}
          </a>
          .
        </p>
      </section>
    </LegalPageShell>
  );
}
