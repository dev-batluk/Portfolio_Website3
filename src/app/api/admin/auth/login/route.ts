import { z } from "zod";
import { apiError, apiOk } from "@/lib/api-response";
import {
  ADMIN_COOKIE_NAME,
  checkLoginRateLimit,
  isAdminAuthConfigured,
  resetLoginRateLimit,
  signAdminSessionToken,
  verifyAdminCredentials,
} from "@/lib/auth";
import { getClientIp, parseJsonBody } from "@/lib/security";
import { isHttpsRequest } from "@/lib/security-edge";

const loginSchema = z.object({
  login: z.string().trim().min(1, "Введите логин").max(64),
  password: z.string().min(1, "Введите пароль").max(128),
});

export async function POST(request: Request) {
  if (!isAdminAuthConfigured()) {
    return apiError(
      "AUTH_NOT_CONFIGURED",
      "Доступ администратора не настроен (задайте ADMIN_PASSWORD_HASH и SESSION_SECRET в переменных окружения)",
      503,
    );
  }

  const ip = getClientIp(request);

  if (!checkLoginRateLimit(ip)) {
    return apiError(
      "RATE_LIMITED",
      "Слишком много попыток входа. Попробуйте через 15 минут.",
      429,
    );
  }

  const bodyResult = await parseJsonBody(request, 8_192);
  if (!bodyResult.ok) {
    return apiError(bodyResult.code, bodyResult.message, bodyResult.status);
  }

  const parsed = loginSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return apiError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Введите логин и пароль",
      400,
    );
  }

  const valid = verifyAdminCredentials(parsed.data.login, parsed.data.password);
  if (!valid) {
    return apiError("INVALID_CREDENTIALS", "Неверный логин или пароль", 401);
  }

  let token: string;
  try {
    token = await signAdminSessionToken({
      login: parsed.data.login.trim(),
      role: "admin",
    });
  } catch {
    return apiError(
      "AUTH_NOT_CONFIGURED",
      "Ошибка конфигурации сессии (проверьте SESSION_SECRET)",
      503,
    );
  }

  resetLoginRateLimit(ip);

  const response = apiOk({ authenticated: true, login: parsed.data.login.trim() });
  response.cookies.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttpsRequest(request),
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  return response;
}
