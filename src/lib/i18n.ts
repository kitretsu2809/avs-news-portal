export type SupportedLang = "mr" | "hi" | "en";

export const DEFAULT_LANG: SupportedLang = "mr";

export const LANGUAGE_OPTIONS: Array<{ code: SupportedLang; label: string; native: string }> = [
  { code: "mr", label: "Marathi", native: "मराठी" },
  { code: "hi", label: "Hindi", native: "हिंदी" },
  { code: "en", label: "English", native: "English" },
];

export function normalizeLang(raw?: string | null): SupportedLang {
  if (raw === "hi" || raw === "en" || raw === "mr") return raw;
  return DEFAULT_LANG;
}

export interface LocalizedArticleFields {
  title: string;
  subtitle: string | null;
  summary: string;
  content: string;
  dateline: string;
  whatsappPost: string;
}

export type TranslationsMap = Partial<Record<SupportedLang, LocalizedArticleFields>>;

export function parseTranslations(raw?: string | null): TranslationsMap {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return typeof parsed === "object" && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}

export function resolveArticleLocale(
  article: {
    title: string;
    subtitle: string | null;
    summary: string;
    content: string;
    dateline: string;
    whatsappPost: string;
    translations?: string | null;
  },
  lang: SupportedLang
): LocalizedArticleFields {
  const map = parseTranslations(article.translations);
  const localized = map[lang];
  if (localized && localized.title && localized.content) {
    return {
      title: localized.title,
      subtitle: localized.subtitle ?? article.subtitle,
      summary: localized.summary || article.summary,
      content: localized.content,
      dateline: localized.dateline || article.dateline,
      whatsappPost: localized.whatsappPost || article.whatsappPost,
    };
  }
  return {
    title: article.title,
    subtitle: article.subtitle,
    summary: article.summary,
    content: article.content,
    dateline: article.dateline,
    whatsappPost: article.whatsappPost,
  };
}

export const CATEGORY_LABELS: Record<SupportedLang, Record<string, string>> = {
  mr: {
    National: "राष्ट्रीय",
    World: "जागतिक",
    States: "राज्ये",
    Business: "अर्थ व उद्योग",
    "Sci-Tech": "विज्ञान-तंत्रज्ञान",
    Opinion: "संपादकीय",
    Sport: "क्रीडा",
    Culture: "संस्कृती",
  },
  hi: {
    National: "राष्ट्रीय",
    World: "विश्व",
    States: "राज्य",
    Business: "व्यापार",
    "Sci-Tech": "तकनीक-विज्ञान",
    Opinion: "संपादकीय",
    Sport: "खेल",
    Culture: "संस्कृति",
  },
  en: {
    National: "National",
    World: "World",
    States: "States",
    Business: "Business",
    "Sci-Tech": "Sci-Tech",
    Opinion: "Opinion",
    Sport: "Sport",
    Culture: "Culture",
  },
};

export const UI_LABELS: Record<
  SupportedLang,
  {
    frontPage: string;
    latestNews: string;
    today: string;
    readFullReport: string;
    editorialAnalysis: string;
    browseSections: string;
    acrossTheDesks: string;
    backToFrontPage: string;
    deskSuffix: string;
    minRead: string;
    shareThisReport: string;
    shareOnWhatsApp: string;
    shareWithPhoto: string;
    copySummary: string;
    copied: string;
    sourcesAndReferences: string;
    readOriginal: string;
    reportIssueTakedown: string;
    moreFrom: string;
    topStories: string;
    searchPlaceholder: string;
    breaking: string;
    sectionsHeading: string;
    publicationHeading: string;
    legalHeading: string;
    aboutEditorialLink: string;
    grievanceLink: string;
    privacyPolicyLink: string;
    termsTakedownLink: string;
    archiveSearch: string;
    markets: string;
    india: string;
    world: string;
    tagline: string;
    edition: string;
    localeCode: string;
  }
> = {
  mr: {
    frontPage: "मुखपृष्ठ",
    latestNews: "ताज्या बातम्या",
    today: "आजचे अंक",
    readFullReport: "संपूर्ण बातमी वाचा →",
    editorialAnalysis: "संपादकीय व विश्लेषण",
    browseSections: "विभाग निवडा",
    acrossTheDesks: "इतर प्रमुख बातम्या",
    backToFrontPage: "मुखपृष्ठावर परत जा",
    deskSuffix: "विभाग",
    minRead: "मि. वाचन",
    shareThisReport: "बातमी शेअर करा",
    shareOnWhatsApp: "WhatsApp वर शेअर करा",
    shareWithPhoto: "फोटो + लिंक शेअर करा",
    copySummary: "सारांश कॉपी करा",
    copied: "कॉपी झाले",
    sourcesAndReferences: "संदर्भ व स्रोत",
    readOriginal: "मूळ बातमी पहा",
    reportIssueTakedown: "दुरुस्ती / कॉपीराइट तक्रार नोंदवा →",
    moreFrom: "या विभागातील अधिक बातम्या:",
    topStories: "प्रमुख बातम्या",
    searchPlaceholder: "बातम्या, विषय शोधा...",
    breaking: "ताजी बातमी",
    sectionsHeading: "विभाग",
    publicationHeading: "प्रकाशनाबद्दल",
    legalHeading: "धोरणे व तक्रार निवारण",
    aboutEditorialLink: "आमच्याबद्दल व संपादकीय धोरण",
    grievanceLink: "तक्रार निवारण अधिकारी (IT Rules)",
    privacyPolicyLink: "गोपनीयता धोरण",
    termsTakedownLink: "अटी व कॉपीराइट धोरण",
    archiveSearch: "बातम्या संग्रह व शोध",
    markets: "अर्थजगत",
    india: "भारत",
    world: "जग",
    tagline: "विश्वासार्ह पत्रकारिता. सखोल विश्लेषण. राष्ट्रीय व जागतिक दृष्टिकोन.",
    edition: "महाराष्ट्र, भारत आणि जागतिक आवृत्ती",
    localeCode: "mr-IN",
  },
  hi: {
    frontPage: "मुख्य पृष्ठ",
    latestNews: "ताज़ा ख़बरें",
    today: "आज",
    readFullReport: "पूरी रिपोर्ट पढ़ें →",
    editorialAnalysis: "संपादकीय एवं विश्लेषण",
    browseSections: "श्रेणियाँ देखें",
    acrossTheDesks: "अन्य प्रमुख समाचार",
    backToFrontPage: "मुख्य पृष्ठ पर लौटें",
    deskSuffix: "डेस्क",
    minRead: "मिनट पठन",
    shareThisReport: "रिपोर्ट साझा करें",
    shareOnWhatsApp: "WhatsApp पर साझा करें",
    shareWithPhoto: "फोटो + लिंक साझा करें",
    copySummary: "सारांश कॉपी करें",
    copied: "कॉपी हो गया",
    sourcesAndReferences: "स्रोत एवं संदर्भ",
    readOriginal: "मूल रिपोर्ट पढ़ें",
    reportIssueTakedown: "त्रुटि सुधार / कॉपीराइट शिकायत दर्ज करें →",
    moreFrom: "इस श्रेणी की अन्य ख़बरें:",
    topStories: "प्रमुख ख़बरें",
    searchPlaceholder: "ख़बरें, विषय खोजें...",
    breaking: "ब्रेकिंग न्यूज़",
    sectionsHeading: "श्रेणियाँ",
    publicationHeading: "प्रकाशन",
    legalHeading: "नीतियाँ एवं शिकायत निवारण",
    aboutEditorialLink: "हमारे बारे में व संपादकीय नीति",
    grievanceLink: "शिकायत निवारण अधिकारी (IT Rules)",
    privacyPolicyLink: "गोपनीयता नीति",
    termsTakedownLink: "नियम एवं कॉपीराइट नीति",
    archiveSearch: "समाचार संग्रह एवं खोज",
    markets: "बाज़ार",
    india: "भारत",
    world: "विश्व",
    tagline: "विश्वसनीय पत्रकारिता. सटीक विश्लेषण. राष्ट्रीय एवं वैश्विक दृष्टिकोण.",
    edition: "भारत एवं विश्व संस्करण",
    localeCode: "hi-IN",
  },
  en: {
    frontPage: "Front Page",
    latestNews: "Latest News",
    today: "Today",
    readFullReport: "Read Full Report →",
    editorialAnalysis: "Editorial & Analysis",
    browseSections: "Browse Sections",
    acrossTheDesks: "Across the Desks",
    backToFrontPage: "Back to Front Page",
    deskSuffix: "Desk",
    minRead: "min read",
    shareThisReport: "Share This Report",
    shareOnWhatsApp: "Share on WhatsApp",
    shareWithPhoto: "Share Photo + Link",
    copySummary: "Copy Summary",
    copied: "Copied",
    sourcesAndReferences: "Sources & References",
    readOriginal: "Read Original",
    reportIssueTakedown: "Corrections / Copyright Takedown →",
    moreFrom: "More from",
    topStories: "Top Stories",
    searchPlaceholder: "Search news, topics...",
    breaking: "Breaking",
    sectionsHeading: "Sections",
    publicationHeading: "The Publication",
    legalHeading: "Compliance & Policies",
    aboutEditorialLink: "About & Editorial Policy",
    grievanceLink: "Grievance Officer (IT Rules)",
    privacyPolicyLink: "Privacy Policy",
    termsTakedownLink: "Terms & Takedown Policy",
    archiveSearch: "News Archive & Search",
    markets: "Markets",
    india: "India",
    world: "World",
    tagline: "Trusted Reporting. Sharp Analysis. National & Global Perspectives.",
    edition: "INDIA & WORLD EDITION",
    localeCode: "en-IN",
  },
};
