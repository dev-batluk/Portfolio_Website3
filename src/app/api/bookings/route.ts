import { z } from "zod";
import { apiError, apiOk } from "@/lib/api-response";
import { dbRepo } from "@/lib/db/repository";
import {
  checkRateLimit,
  getClientIp,
  parseJsonBody,
  safeIdSchema,
  sanitizeText,
  validIsoDateSchema,
} from "@/lib/security";
import { getTelegramDeepLink, notifyAdminNewBooking } from "@/lib/telegram";
import { addDays, getStudioNow } from "@/lib/time";

const createBookingSchema = z.object({
  serviceId: safeIdSchema,
  masterId: safeIdSchema,
  date: validIsoDateSchema,
  startMinutes: z.number().int().min(0).max(1439),
  clientName: z
    .string()
    .transform((v) => sanitizeText(v))
    .refine((v) => v.length >= 2, "Введите ваше имя")
    .refine((v) => v.length <= 80, "Имя слишком длинное"),
  clientPhone: z
    .string()
    .transform((v) => sanitizeText(v))
    .refine((v) => v.length <= 32, "Некорректный номер телефона")
    .refine((val) => {
      const digits = val.replace(/\D/g, "");
      return digits.length >= 10 && digits.length <= 15;
    }, {
      message: "Введите корректный номер телефона",
    }),
  promoFirstVisit: z.boolean().optional(),
  consentAccepted: z.boolean().refine((val) => val === true, {
    message: "Подтвердите согласие на обработку персональных данных",
  }),
  website: z.string().max(200).optional(),
});

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit("public-booking", ip, 15, 10 * 60_000);
  if (!rl.allowed) {
    return apiError(
      "RATE_LIMITED",
      "Слишком много заявок с вашего адреса. Попробуйте чуть позже.",
      429,
    );
  }

  const bodyResult = await parseJsonBody(request, 16_384);
  if (!bodyResult.ok) {
    return apiError(bodyResult.code, bodyResult.message, bodyResult.status);
  }

  const parsed = createBookingSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? "Проверьте заполнение полей";
    return apiError("VALIDATION_ERROR", firstIssue, 400);
  }

  if (parsed.data.website?.trim()) {
    return apiError("VALIDATION_ERROR", "Не удалось обработать заявку", 400);
  }

  const settings = await dbRepo.getSettings();
  const studioNow = getStudioNow(settings.timezone);
  const maxBookingDate = addDays(studioNow.date, 90);
  if (parsed.data.date < studioNow.date || parsed.data.date > maxBookingDate) {
    return apiError(
      "DATE_OUT_OF_RANGE",
      "Онлайн-запись доступна на ближайшие 90 дней",
      400,
    );
  }

  const result = await dbRepo.createBookingAtomic({
    serviceId: parsed.data.serviceId,
    masterId: parsed.data.masterId,
    date: parsed.data.date,
    startMinutes: parsed.data.startMinutes,
    clientName: parsed.data.clientName,
    clientPhone: parsed.data.clientPhone,
    source: "web",
    status: "pending",
    discountPercent: parsed.data.promoFirstVisit ? 15 : 0,
    adminComment: parsed.data.promoFirstVisit
      ? "Скидка −15% на первый визит"
      : null,
  });

  if (!result.ok) {
    const status = result.code === "SLOT_TAKEN" ? 409 : 400;
    return apiError(result.code, result.message, status);
  }

  let adminTelegramNotified = false;
  try {
    const adminNotify = await notifyAdminNewBooking(result.booking, settings);
    adminTelegramNotified = adminNotify.deliveredCount > 0;
  } catch (err) {
    console.error("Failed to dispatch admin Telegram booking alert:", err);
  }

  return apiOk(
    {
      booking: {
        id: result.booking.id,
        publicToken: result.booking.publicToken,
        serviceId: result.booking.serviceId,
        serviceName: result.booking.serviceName,
        masterId: result.booking.masterId,
        masterName: result.booking.masterName,
        masterRole: result.booking.masterRole,
        masterAvatarUrl: result.booking.masterAvatarUrl,
        clientName: result.booking.clientName,
        clientPhone: result.booking.clientPhone,
        date: result.booking.date,
        startMinutes: result.booking.startMinutes,
        endMinutes: result.booking.endMinutes,
        status: result.booking.status,
        price: result.booking.effectivePrice,
        studioAddress: settings.address,
        studioPhone: settings.phone,
      },
      telegramDeepLink: getTelegramDeepLink(result.booking.publicToken),
      adminTelegramNotified,
    },
    201,
  );
}
