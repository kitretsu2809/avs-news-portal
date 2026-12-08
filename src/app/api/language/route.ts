import { NextRequest, NextResponse } from "next/server";
import { normalizeLang } from "@/lib/i18n";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const lang = normalizeLang(body.lang);
  const res = NextResponse.json({ ok: true, lang });
  res.cookies.set("avs_lang", lang, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });
  return res;
}
