"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { LANGUAGE_OPTIONS, SupportedLang } from "@/lib/i18n";
import { Languages } from "lucide-react";

export function LanguageSwitcher({ currentLang }: { currentLang: SupportedLang }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const switchLang = async (code: SupportedLang) => {
    if (code === currentLang || isPending) return;
    await fetch("/api/language", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lang: code }),
    });
    startTransition(() => {
      router.refresh();
    });
  };

  return (
    <div
      className="inline-flex items-center gap-1 bg-white border border-[#D4CFC5] rounded-sm p-0.5"
      aria-label="Language selector"
    >
      <span className="px-1.5 text-[#57534E] hidden sm:inline-flex items-center">
        <Languages className="w-3.5 h-3.5" />
      </span>
      {LANGUAGE_OPTIONS.map((opt) => {
        const active = opt.code === currentLang;
        return (
          <button
            key={opt.code}
            type="button"
            disabled={isPending}
            onClick={() => void switchLang(opt.code)}
            className={`px-2.5 py-0.5 text-[11px] font-bold rounded-xs transition-colors cursor-pointer ${
              active
                ? "bg-[#B91C1C] text-white"
                : "text-[#374151] hover:bg-[#F5F2EB]"
            }`}
          >
            {opt.native}
          </button>
        );
      })}
    </div>
  );
}
