import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  isAdminAuthRequired,
  verifyAdminSessionToken,
} from "./lib/security";

export function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;

  // Always allow login page, auth endpoints, health check, language switcher, and public share images
  if (
    pathname === "/admin/login" ||
    pathname.startsWith("/api/auth/") ||
    pathname === "/api/health" ||
    pathname === "/api/language" ||
    (request.method === "GET" && pathname.startsWith("/api/share-image/"))
  ) {
    return NextResponse.next();
  }

  // Cron route enforces its own Bearer CRON_SECRET or admin session
  if (pathname === "/api/cron/run") {
    return NextResponse.next();
  }

  const isAdminPage = pathname === "/admin" || pathname.startsWith("/admin/");
  const isPrivilegedApi =
    pathname.startsWith("/api/settings") ||
    pathname.startsWith("/api/commands") ||
    pathname.startsWith("/api/parameters") ||
    pathname.startsWith("/api/runs") ||
    pathname.startsWith("/api/telegram") ||
    pathname.startsWith("/api/gemini");

  const isArticlesApi = pathname === "/api/articles" || pathname.startsWith("/api/articles/");
  const isPublicArticlesGet =
    isArticlesApi &&
    request.method === "GET" &&
    searchParams.get("status") === "PUBLISHED" &&
    pathname === "/api/articles";

  const needsAdmin = isAdminPage || isPrivilegedApi || (isArticlesApi && !isPublicArticlesGet);

  if (!needsAdmin || !isAdminAuthRequired()) {
    return NextResponse.next();
  }

  // Production safety: fail closed if ADMIN_PASSCODE was not configured
  const passcode = (process.env.ADMIN_PASSCODE || "").trim();
  if (!passcode) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json(
        { error: "Server misconfiguration: ADMIN_PASSCODE must be set in production." },
        { status: 503 }
      );
    }
    return NextResponse.redirect(new URL("/admin/login?missing=1", request.url));
  }

  const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  if (!verifyAdminSessionToken(token)) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const loginUrl = new URL("/admin/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/api/:path*"],
};
