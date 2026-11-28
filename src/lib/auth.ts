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

export function isAdminAuthConfigured(): boolean {
  const hashEnv = process.env.ADMIN_PASSWORD_HASH?.trim();
  if (hashEnv && /^[0-9a-f]{32,64}:[0-9a-f]{128}$/i.test(hashEnv)) {
    return true;
  }
  const plainEnv = process.env.ADMIN_PASSWORD;
  return Boolean(
    plainEnv &&
      plainEnv.length >= 8 &&
      process.env.NODE_ENV !== "production" &&
      !process.env.VERCEL,
  );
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
  if (hashEnv && /^[0-9a-f]{32,64}:[0-9a-f]{128}$/i.test(hashEnv)) {
    const [saltHex, hashHex] = hashEnv.split(":");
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

  return false;
}

export async function getAdminSession(): Promise<AdminTokenPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminSessionToken(token);
}
