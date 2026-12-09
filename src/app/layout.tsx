import type { Metadata } from "next";
import {
  Inter,
  Noto_Sans_Devanagari,
  Noto_Serif_Devanagari,
  Playfair_Display,
  Source_Serif_4,
} from "next/font/google";
import { resolveSiteOrigin } from "@/lib/share";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
});

const sourceSerif = Source_Serif_4({
  variable: "--font-serif-body",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const notoSansDev = Noto_Sans_Devanagari({
  variable: "--font-dev-sans",
  subsets: ["devanagari"],
  weight: ["400", "500", "600", "700"],
});

const notoSerifDev = Noto_Serif_Devanagari({
  variable: "--font-dev-serif",
  subsets: ["devanagari"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  metadataBase: new URL(resolveSiteOrigin()),
  title: "AVS VISTA | मराठी • हिंदी • English",
  description:
    "विश्वासार्ह पत्रकारिता आणि सखोल विश्लेषण — मराठी, हिंदी व इंग्रजीमध्ये ताज्या बातम्या.",
  openGraph: {
    type: "website",
    siteName: "AVS VISTA",
    title: "AVS VISTA | मराठी • हिंदी • English",
    description:
      "विश्वासार्ह पत्रकारिता आणि सखोल विश्लेषण — मराठी, हिंदी व इंग्रजीमध्ये ताज्या बातम्या.",
    locale: "mr_IN",
    images: [
      {
        url: "/logo.jpeg",
        width: 1600,
        height: 533,
        alt: "AVS VISTA",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "AVS VISTA | मराठी • हिंदी • English",
    description:
      "विश्वासार्ह पत्रकारिता आणि सखोल विश्लेषण — मराठी, हिंदी व इंग्रजीमध्ये ताज्या बातम्या.",
    images: ["/logo.jpeg"],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="mr"
      className={`${inter.variable} ${playfair.variable} ${sourceSerif.variable} ${notoSansDev.variable} ${notoSerifDev.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#FAF8F4] text-[#141414] font-sans">
        {children}
      </body>
    </html>
  );
}
