import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  createAdminSessionToken,
  isAdminAuthRequired,
  verifyPasscodeInput,
} from "@/lib/security";

export async function POST(req: NextRequest) {
  if (!isAdminAuthRequired()) {
    return NextResponse.json({ ok: true, authRequired: false });
  }

  const configuredPasscode = (process.env.ADMIN_PASSCODE || "").trim();
  if (!configuredPasscode) {
    return NextResponse.json(
      { error: "ADMIN_PASSCODE is not configured on the server." },
      { status: 503 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const passcode = String(body.passcode || "");
  if (!verifyPasscodeInput(passcode)) {
    return NextResponse.json({ error: "Invalid passcode." }, { status: 401 });
  }

  const token = createAdminSessionToken();
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}
