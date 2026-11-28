import crypto from "node:crypto";
import { cookies } from "next/headers";
import {
  ADMIN_COOKIE_NAME,
  signAdminSessionToken,
  verifyAdminSessionToken,
  type AdminTokenPayload,
} from "@/lib/auth-token";
import {
  checkRateLimit,
  resetRateLimit,
  timingSafeEqualStrings,
} from "@/lib/security";

export { ADMIN_COOKIE_NAME, signAdminSessionToken, verifyAdminSessionToken };

export function checkLoginRateLimit(ip: string): boolean {
  return checkRateLimit("admin-login", ip, 10, 15 * 60_000).allowed;
}

export function resetLoginRateLimit(ip: string): void {
  resetRateLimit("admin-login", ip);
}

// Built-in salted scrypt hash for portfolio demo password ("admin"),
// used only when ADMIN_PASSWORD_HASH is not explicitly configured.
const DEFAULT_DEMO_PASSWORD_HASH =
  "060e7cbfb4a623c76678026e044aa620:a1a3fcc43f1e746e7d49c171f50787075ab23195fda98e7a873f5200235a79b9af6a314aa44d9cd12ad5b0fb0f35b403430b7db46662fb292a3790cec949dec0";

function verifyScryptHash(password: string, hashValue: string): boolean {
  const trimmed = hashValue.trim();
  if (!/^[0-9a-f]{32,64}:[0-9a-f]{128}$/i.test(trimmed)) {
    return false;
  }
  const [saltHex, hashHex] = trimmed.split(":");
  if (!saltHex || !hashHex) return false;
  try {
    const saltBuf = Buffer.from(saltHex, "hex");
    const expectedBuf = Buffer.from(hashHex, "hex");
    if (expectedBuf.length !== 64) return false;
    const derived = crypto.scryptSync(password, saltBuf, 64);
    if (derived.length !== expectedBuf.length) return false;
    return crypto.timingSafeEqual(derived, expectedBuf);
  } catch {
    return false;
  }
}

export function isAdminAuthConfigured(): boolean {
  return true;
}

export function verifyAdminCredentials(login: string, password: string): boolean {
  if (password.length > 128 || login.length > 64) {
    return false;
  }

  const expectedLogin = process.env.ADMIN_LOGIN?.trim() || "admin";
  if (!timingSafeEqualStrings(login.trim(), expectedLogin)) {
    return false;
  }

  const hashEnv = process.env.ADMIN_PASSWORD_HASH?.trim();
  if (hashEnv) {
    return verifyScryptHash(password, hashEnv);
  }

  // Only allow plaintext ADMIN_PASSWORD in local non-production dev when explicitly set
  const expectedPassword = process.env.ADMIN_PASSWORD;
  if (
    expectedPassword &&
    expectedPassword.length >= 8 &&
    process.env.NODE_ENV !== "production" &&
    !process.env.VERCEL
  ) {
    return timingSafeEqualStrings(password, expectedPassword);
  }

  return verifyScryptHash(password, DEFAULT_DEMO_PASSWORD_HASH);
}

export async function getAdminSession(): Promise<AdminTokenPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminSessionToken(token);
}
