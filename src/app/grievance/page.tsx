import type { Metadata } from "next";
import { LegalPageShell } from "@/components/LegalPageShell";
import { getLegalEntityInfo } from "@/lib/legal";
import { getRuntimeConfig } from "@/lib/settings";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Grievance Redressal & Takedown Officer | AVS VISTA",
  description:
    "Grievance Redressal Officer contact, IT Rules 2021 Part III compliance timelines, and copyright/content takedown procedure.",
};

export default async function GrievancePage() {
  const config = await getRuntimeConfig();
  const entity = getLegalEntityInfo(config.siteName);

  return (
    <LegalPageShell
      kicker="IT Rules, 2021 & Copyright Takedown"
      title="Grievance Redressal Mechanism"
      subtitle="Contact our designated Grievance Officer for factual corrections, defamation/privacy concerns, or copyright takedowns."
    >
      <section className="space-y-2">
        <h2 className="font-display text-xl font-bold text-[#111827]">
          1. Designated Grievance Redressal Officer (Level I)
        </h2>
        <div className="bg-[#FAF8F4] border border-[#E5E0D5] p-4 rounded-sm space-y-1.5 text-xs sm:text-sm">
          <p>
            <strong>Officer:</strong> {entity.grievanceOfficerName}
          </p>
          <p>
            <strong>Designation:</strong> {entity.grievanceOfficerTitle}
          </p>
          <p>
            <strong>Publisher Entity:</strong> {entity.legalEntityName} (Udyam: {entity.udyamNumber})
          </p>
          <p>
            <strong>Email:</strong>{" "}
            <a href={`mailto:${entity.grievanceEmail}`} className="text-[#133B5C] underline">
              {entity.grievanceEmail}
            </a>
          </p>
          <p>
            <strong>Office Location:</strong> {entity.cityStateCountry}
          </p>
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="font-display text-xl font-bold text-[#111827]">
          2. Resolution Timelines
        </h2>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            <strong>Acknowledgement:</strong> Within <strong>24 hours</strong> of receiving a complete written complaint.
          </li>
          <li>
            <strong>Final Disposal / Action:</strong> Within <strong>15 days</strong> from the date of receipt under the Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021.
          </li>
          <li>
            <strong>Expedited Legal / Deepfake / Court Orders:</strong> Verified court orders, authorized government directives, or unlawful synthetic media/impersonation complaints are prioritized for urgent removal within <strong>2–3 hours</strong> as applicable under the IT Rules (including 2026 SGI amendments).
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="font-display text-xl font-bold text-[#111827]">
          3. How to Submit a Complaint or Copyright Takedown Notice
        </h2>
        <p>
          Please email{" "}
          <a href={`mailto:${entity.grievanceEmail}`} className="text-[#133B5C] underline">
            {entity.grievanceEmail}
          </a>{" "}
          with the following details so our desk can act promptly:
        </p>
        <ol className="list-decimal pl-5 space-y-1.5">
          <li>Exact article URL(s) or image URL(s) on {entity.brandName}.</li>
          <li>Your full name, organization (if applicable), and contact email/phone number.</li>
          <li>
            Specific reason for the request (factual error, defamation/reputation concern, privacy issue,
            synthetically altered media concern, or copyright ownership claim with link to the original work).
          </li>
        </ol>
      </section>
    </LegalPageShell>
  );
}
