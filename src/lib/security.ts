import crypto from "node:crypto";
import { z } from "zod";

const EPHEMERAL_HMAC_KEY = crypto.randomBytes(32);

export function timingSafeEqualStrings(a: string, b: string): boolean {
  const digestA = crypto
    .createHmac("sha256", EPHEMERAL_HMAC_KEY)
    .update(a, "utf8")
    .digest();
  const digestB = crypto
    .createHmac("sha256", EPHEMERAL_HMAC_KEY)
    .update(b, "utf8")
    .digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

export function getClientIp(request: Request): string {
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 64);

  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }

  return "local";
}

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const rateLimitStore = new Map<string, RateLimitEntry>();
const MAX_RATE_LIMIT_KEYS = 5000;

function pruneRateLimitStore(now: number): void {
  for (const [k, entry] of rateLimitStore.entries()) {
    if (entry.resetAt <= now) {
      rateLimitStore.delete(k);
    }
  }
  while (rateLimitStore.size > MAX_RATE_LIMIT_KEYS) {
    const oldestKey = rateLimitStore.keys().next().value;
    if (!oldestKey) break;
    rateLimitStore.delete(oldestKey);
  }
}

export function checkRateLimit(
  bucket: string,
  key: string,
  limit: number,
  windowMs: number,
): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  if (rateLimitStore.size > 500) {
    pruneRateLimitStore(now);
  }

  const fullKey = `${bucket}:${key}`;
  const entry = rateLimitStore.get(fullKey);

  if (!entry || entry.resetAt <= now) {
    rateLimitStore.set(fullKey, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSeconds: Math.ceil(windowMs / 1000) };
  }

  if (entry.count >= limit) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
    };
  }

  entry.count += 1;
  return {
    allowed: true,
    retryAfterSeconds: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
  };
}

export function resetRateLimit(bucket: string, key: string): void {
  rateLimitStore.delete(`${bucket}:${key}`);
}

export async function parseJsonBody(
  request: Request,
  maxBytes = 65_536,
): Promise<
  | { ok: true; data: unknown }
  | { ok: false; code: string; message: string; status: number }
> {
  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader) {
    const declaredLength = Number(contentLengthHeader);
    if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
      return {
        ok: false,
        code: "PAYLOAD_TOO_LARGE",
        message: "Размер запроса превышает допустимый лимит",
        status: 413,
      };
    }
  }

  let rawText: string;
  try {
    rawText = await request.text();
  } catch {
    return {
      ok: false,
      code: "INVALID_BODY",
      message: "Не удалось прочитать тело запроса",
      status: 400,
    };
  }

  if (Buffer.byteLength(rawText, "utf8") > maxBytes) {
    return {
      ok: false,
      code: "PAYLOAD_TOO_LARGE",
      message: "Размер запроса превышает допустимый лимит",
      status: 413,
    };
  }

  try {
    return { ok: true, data: JSON.parse(rawText) as unknown };
  } catch {
    return {
      ok: false,
      code: "INVALID_JSON",
      message: "Некорректный JSON",
      status: 400,
    };
  }
}

export function sanitizeText(input: string): string {
  return input.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
}

export const safeIdSchema = z
  .string()
  .trim()
  .min(1)
  .max(64)
  .regex(/^[a-zA-Z0-9_-]+$/, "Некорректный идентификатор")
  .refine(
    (val) => val !== "__proto__" && val !== "constructor" && val !== "prototype",
    "Недопустимый идентификатор",
  );

export const validIsoDateSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Некорректный формат даты")
  .refine((val) => {
    const [y, m, d] = val.split("-").map(Number);
    if (!y || !m || !d) return false;
    const utc = new Date(Date.UTC(y, m - 1, d));
    return (
      utc.getUTCFullYear() === y &&
      utc.getUTCMonth() === m - 1 &&
      utc.getUTCDate() === d
    );
  }, "Несуществующая календарная дата");

export const safeHttpUrlSchema = z
  .string()
  .trim()
  .min(1)
  .max(300)
  .refine((val) => {
    try {
      const parsed = new URL(val);
      return parsed.protocol === "https:" || parsed.protocol === "http:";
    } catch {
      return false;
    }
  }, "Допустимы только ссылки http:// или https://");

export const safeOptionalHttpUrlSchema = z
  .string()
  .trim()
  .max(300)
  .refine((val) => {
    if (val === "") return true;
    try {
      const parsed = new URL(val);
      return parsed.protocol === "https:" || parsed.protocol === "http:";
    } catch {
      return false;
    }
  }, "Допустимы только ссылки http:// или https://");

export const safeAvatarUrlSchema = z
  .string()
  .trim()
  .min(1)
  .max(300)
  .refine((val) => {
    if (/^\/images\/[a-zA-Z0-9._-]+$/.test(val) && !val.includes("..")) {
      return true;
    }
    try {
      const parsed = new URL(val);
      return parsed.protocol === "https:";
    } catch {
      return false;
    }
  }, "Укажите корректный путь к изображению или https:// ссылку");

export const validIanaTimezoneSchema = z
  .string()
  .trim()
  .min(3)
  .max(60)
  .refine((val) => {
    try {
      new Intl.DateTimeFormat("en-CA", { timeZone: val });
      return true;
    } catch {
      return false;
    }
  }, "Укажите корректный часовой пояс IANA");
