import crypto from "crypto";
import dns from "dns/promises";
import net from "net";
import { cookies } from "next/headers";

export const ADMIN_COOKIE_NAME = "avs_admin_session";

function getSigningSecret(): string {
  const passcode = (process.env.ADMIN_PASSCODE || "").trim();
  const extra = (process.env.CRON_SECRET || process.env.DATABASE_URL || "avs-local-salt").trim();
  return crypto.createHash("sha256").update(`${passcode}:${extra}`).digest("hex");
}

export function isAdminAuthRequired(): boolean {
  const passcode = (process.env.ADMIN_PASSCODE || "").trim();
  if (passcode.length > 0) return true;
  // Fail closed in production even if ADMIN_PASSCODE was forgotten
  return process.env.NODE_ENV === "production";
}

export function verifyPasscodeInput(input: string): boolean {
  const expected = (process.env.ADMIN_PASSCODE || "").trim();
  if (!expected) return false;
  const a = Buffer.from(input.trim(), "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function createAdminSessionToken(): string {
  const exp = Date.now() + 1000 * 60 * 60 * 24 * 7; // 7 days
  const payload = String(exp);
  const sig = crypto.createHmac("sha256", getSigningSecret()).update(payload).digest("hex");
  return `${payload}.${sig}`;
}

export function verifyAdminSessionToken(token?: string | null): boolean {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const exp = Number(payload);
  if (!Number.isFinite(exp) || Date.now() > exp) return false;

  const expectedSig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("hex");

  const a = Buffer.from(sig, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function isAdminAuthenticated(): Promise<boolean> {
  if (!isAdminAuthRequired()) return true;
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminSessionToken(token);
}

// --- URL & SSRF Security Guards ---

export function sanitizeHttpUrl(raw?: string | null): string | null {
  if (!raw) return null;
  try {
    const u = new URL(raw.trim());
    if (u.protocol === "http:" || u.protocol === "https:") {
      return u.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function isPrivateIpv4(ip: string): boolean {
  const parts = ip.split(".").map((n) => parseInt(n, 10));
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) return true;
  const [a, b] = parts;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 127) return true; // 127.0.0.0/8 loopback
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local & cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
  if (a >= 224) return true; // multicast / reserved
  return false;
}

function isPrivateIp(ip: string): boolean {
  const clean = ip.toLowerCase().replace(/^\[|\]$/g, "");
  if (net.isIPv4(clean)) return isPrivateIpv4(clean);
  if (net.isIPv6(clean)) {
    if (clean === "::" || clean === "::1") return true;
    if (clean.startsWith("fe80:") || clean.startsWith("fc") || clean.startsWith("fd")) return true;
    const v4Mapped = clean.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i);
    if (v4Mapped) return isPrivateIpv4(v4Mapped[1]);
    return false;
  }
  return true;
}

export async function assertSafePublicUrl(rawUrl: string): Promise<URL> {
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error(`Blocked unsafe protocol: ${parsed.protocol}`);
  }
  const host = parsed.hostname.toLowerCase();
  if (
    host === "localhost" ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host.endsWith(".localhost")
  ) {
    throw new Error(`Blocked internal hostname: ${host}`);
  }

  if (net.isIP(host)) {
    if (isPrivateIp(host)) {
      throw new Error(`Blocked private/reserved IP: ${host}`);
    }
    return parsed;
  }

  const records = await dns.lookup(host, { all: true });
  if (!records || records.length === 0) {
    throw new Error(`DNS resolution failed for ${host}`);
  }
  for (const rec of records) {
    if (isPrivateIp(rec.address)) {
      throw new Error(`Blocked private DNS target ${rec.address} for ${host}`);
    }
  }
  return parsed;
}

export async function safeExternalFetch(
  rawUrl: string,
  options: {
    headers?: Record<string, string>;
    timeoutMs?: number;
    maxBytes?: number;
    maxRedirects?: number;
  } = {}
): Promise<{ response: Response; finalUrl: string; buffer: Buffer }> {
  const timeoutMs = options.timeoutMs ?? 6000;
  const maxBytes = options.maxBytes ?? 2 * 1024 * 1024; // 2 MB cap
  const maxRedirects = options.maxRedirects ?? 3;

  let currentUrl = rawUrl;
  for (let hop = 0; hop <= maxRedirects; hop++) {
    await assertSafePublicUrl(currentUrl);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const res = await fetch(currentUrl, {
        signal: controller.signal,
        redirect: "manual",
        headers: options.headers,
      });

      if (res.status >= 300 && res.status < 400) {
        const loc = res.headers.get("location");
        if (!loc) throw new Error("Redirect without Location header");
        currentUrl = new URL(loc, currentUrl).toString();
        continue;
      }

      const contentLen = Number(res.headers.get("content-length") || "0");
      if (contentLen > maxBytes) {
        throw new Error(`Response exceeded max size (${contentLen} > ${maxBytes})`);
      }

      const reader = res.body?.getReader();
      if (!reader) {
        return { response: res, finalUrl: currentUrl, buffer: Buffer.alloc(0) };
      }

      const chunks: Uint8Array[] = [];
      let total = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          total += value.byteLength;
          if (total > maxBytes) {
            await reader.cancel();
            throw new Error(`Stream exceeded max size (${maxBytes} bytes)`);
          }
          chunks.push(value);
        }
      }

      return {
        response: res,
        finalUrl: currentUrl,
        buffer: Buffer.concat(chunks),
      };
    } finally {
      clearTimeout(timer);
    }
  }

  throw new Error("Too many redirects");
}
