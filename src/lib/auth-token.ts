import { SignJWT, jwtVerify } from "jose";

export const ADMIN_COOKIE_NAME = "afina_admin_session";

function getSessionSecretBytes(): Uint8Array {
  const isProd = process.env.NODE_ENV === "production" || Boolean(process.env.VERCEL);
  const secret =
    process.env.SESSION_SECRET ||
    (!isProd ? "afina-local-dev-session-secret-change-in-prod-2026" : "");

  if (!secret || (isProd && secret.length < 32) || secret.length < 16) {
    throw new Error("SESSION_SECRET (min 32 chars) must be configured in production");
  }
  return new TextEncoder().encode(secret);
}

export interface AdminTokenPayload {
  login: string;
  role: "admin";
}

export async function signAdminSessionToken(
  payload: AdminTokenPayload,
): Promise<string> {
  return new SignJWT({ login: payload.login, role: payload.role })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer("afina-studio")
    .setAudience("afina-admin")
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSessionSecretBytes());
}

export async function verifyAdminSessionToken(
  token: string | undefined,
): Promise<AdminTokenPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSessionSecretBytes(), {
      algorithms: ["HS256"],
      issuer: "afina-studio",
      audience: "afina-admin",
    });
    if (typeof payload.login === "string" && payload.role === "admin") {
      return { login: payload.login, role: "admin" };
    }
    return null;
  } catch {
    return null;
  }
}
