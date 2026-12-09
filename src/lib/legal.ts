export interface LegalEntityInfo {
  legalEntityName: string;
  brandName: string;
  udyamNumber: string;
  nicClassification: string;
  enterpriseType: string;
  cityStateCountry: string;
  grievanceOfficerName: string;
  grievanceOfficerTitle: string;
  grievanceEmail: string;
  editorialEmail: string;
  jurisdiction: string;
}

/**
 * Publisher and IT Rules (2021) compliance details derived from configuration.
 * Intentionally excludes sensitive personal identifiers (PAN, bank account, mobile, flat no.).
 */
export function getLegalEntityInfo(siteName?: string): LegalEntityInfo {
  return {
    legalEntityName: (process.env.LEGAL_ENTITY_NAME || "AVS VISTA LIVE").trim(),
    brandName: (siteName || process.env.NEXT_PUBLIC_SITE_NAME || "AVS VISTA").trim(),
    udyamNumber: (process.env.UDYAM_REGISTRATION_NUMBER || "UDYAM-MH-26-1230250").trim(),
    nicClassification: "NIC 63910 – News agency activities (Services)",
    enterpriseType: "Micro Enterprise (Proprietary)",
    cityStateCountry: (
      process.env.LEGAL_OFFICE_LOCATION || "Baramati, Dist. Pune – 413102, Maharashtra, India"
    ).trim(),
    grievanceOfficerName: (
      process.env.GRIEVANCE_OFFICER_NAME || "Editorial Grievance Officer, AVS VISTA LIVE"
    ).trim(),
    grievanceOfficerTitle: "Grievance Redressal Officer (IT Rules, 2021 – Part III)",
    grievanceEmail: (process.env.GRIEVANCE_EMAIL || "grievance@avsvista.in").trim(),
    editorialEmail: (process.env.EDITORIAL_EMAIL || "editorial@avsvista.in").trim(),
    jurisdiction: "Baramati / Pune, Maharashtra, India",
  };
}
