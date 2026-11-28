import { z } from "zod";
import { apiError, apiOk } from "@/lib/api-response";
import { getAdminSession } from "@/lib/auth";
import { dbRepo } from "@/lib/db/repository";
import {
  parseJsonBody,
  safeHttpUrlSchema,
  safeOptionalHttpUrlSchema,
  sanitizeText,
  validIanaTimezoneSchema,
} from "@/lib/security";
import {
  getAdminBindDeepLink,
  getAdminTelegramBotUsername,
  getTelegramBotUsername,
  isAdminTelegramConfigured,
  isTelegramConfigured,
  resolveAdminChatIds,
} from "@/lib/telegram";

export const dynamic = "force-dynamic";

const sanitizedString = (min: number, max: number) =>
  z
    .string()
    .transform((v) => sanitizeText(v))
    .refine((v) => v.length >= min && v.length <= max);

const telegramChatIdListSchema = z
  .string()
  .trim()
  .max(200)
  .refine(
    (val) =>
      val === "" || /^-?\d{5,20}(\s*,\s*-?\d{5,20})*$/.test(val),
    "Укажите числовой Chat ID (или несколько через запятую, например: 123456789, -1001234567890)",
  );

const updateSettingsSchema = z.object({
  studioName: sanitizedString(2, 100).optional(),
  shortName: sanitizedString(2, 40).optional(),
  tagline: sanitizedString(2, 120).optional(),
  phone: sanitizedString(5, 40).optional(),
  email: z.string().trim().email().max(120).optional(),
  address: sanitizedString(5, 200).optional(),
  mapUrl: safeHttpUrlSchema.optional(),
  workingHoursLabel: sanitizedString(3, 80).optional(),
  telegramChannelUrl: safeOptionalHttpUrlSchema.optional(),
  whatsappUrl: safeOptionalHttpUrlSchema.optional(),
  instagramHandle: sanitizedString(0, 80).optional(),
  legalName: sanitizedString(2, 120).optional(),
  inn: sanitizedString(8, 20).optional(),
  ogrnip: sanitizedString(10, 25).optional(),
  bankDetails: sanitizedString(5, 240).optional(),
  timezone: validIanaTimezoneSchema.optional(),
  slotStepMinutes: z.number().int().min(15).max(60).optional(),
  minLeadTimeMinutes: z.number().int().min(0).max(1440).optional(),
  bufferMinutes: z.number().int().min(0).max(60).optional(),
  telegramAdminChatId: telegramChatIdListSchema.optional(),
});

export async function GET() {
  const session = await getAdminSession();
  if (!session) return apiError("UNAUTHORIZED", "Требуется авторизация", 401);

  const settings = await dbRepo.getSettings();
  return apiOk({
    settings,
    telegramMeta: {
      clientBotConfigured: isTelegramConfigured(),
      clientBotUsername: getTelegramBotUsername(),
      adminBotConfigured: isAdminTelegramConfigured(),
      adminBotUsername: getAdminTelegramBotUsername(),
      resolvedAdminChatIds: resolveAdminChatIds(settings),
      adminBindDeepLink: getAdminBindDeepLink(),
    },
  });
}

export async function PATCH(request: Request) {
  const session = await getAdminSession();
  if (!session) return apiError("UNAUTHORIZED", "Требуется авторизация", 401);

  const bodyResult = await parseJsonBody(request, 32_768);
  if (!bodyResult.ok) {
    return apiError(bodyResult.code, bodyResult.message, bodyResult.status);
  }

  const parsed = updateSettingsSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return apiError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Проверьте реквизиты студии",
      400,
    );
  }

  const settings = await dbRepo.updateSettings(parsed.data);
  return apiOk({
    settings,
    telegramMeta: {
      clientBotConfigured: isTelegramConfigured(),
      clientBotUsername: getTelegramBotUsername(),
      adminBotConfigured: isAdminTelegramConfigured(),
      adminBotUsername: getAdminTelegramBotUsername(),
      resolvedAdminChatIds: resolveAdminChatIds(settings),
      adminBindDeepLink: getAdminBindDeepLink(),
    },
  });
}
