import { z } from "zod";
import { apiError, apiOk } from "@/lib/api-response";
import { getAdminSession } from "@/lib/auth";
import { dbRepo } from "@/lib/db/repository";
import {
  parseJsonBody,
  safeIdSchema,
  sanitizeText,
  validIsoDateSchema,
} from "@/lib/security";

export const dynamic = "force-dynamic";

const listBookingsQuerySchema = z.object({
  status: z
    .enum(["all", "active", "pending", "confirmed", "completed", "cancelled", "no_show"])
    .default("all"),
  dateFrom: validIsoDateSchema.optional(),
  dateTo: validIsoDateSchema.optional(),
  masterId: z.union([z.literal("all"), safeIdSchema]).optional(),
  search: z.string().max(100).optional(),
});

const createManualBookingSchema = z.object({
  serviceId: safeIdSchema,
  masterId: safeIdSchema,
  date: validIsoDateSchema,
  startMinutes: z.number().int().min(0).max(1439),
  clientName: z
    .string()
    .transform((v) => sanitizeText(v))
    .refine((v) => v.length >= 2 && v.length <= 80, "Укажите имя клиента"),
  clientPhone: z
    .string()
    .transform((v) => sanitizeText(v))
    .refine((v) => v.length >= 6 && v.length <= 32, "Укажите корректный телефон"),
  status: z.enum(["pending", "confirmed"]).default("confirmed"),
  adminComment: z
    .string()
    .transform((v) => sanitizeText(v))
    .refine((v) => v.length <= 400)
    .optional(),
  bypassSlotCheck: z.boolean().optional(),
});

export async function GET(request: Request) {
  const session = await getAdminSession();
  if (!session) return apiError("UNAUTHORIZED", "Требуется авторизация", 401);

  const { searchParams } = new URL(request.url);
  const parsed = listBookingsQuerySchema.safeParse({
    status: searchParams.get("status") ?? "all",
    dateFrom: searchParams.get("dateFrom") || undefined,
    dateTo: searchParams.get("dateTo") || undefined,
    masterId: searchParams.get("masterId") || undefined,
    search: searchParams.get("search") || undefined,
  });

  if (!parsed.success) {
    return apiError("INVALID_PARAMS", "Некорректные параметры фильтра", 400);
  }

  const bookings = await dbRepo.listBookings(parsed.data);

  return apiOk({ bookings });
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) return apiError("UNAUTHORIZED", "Требуется авторизация", 401);

  const bodyResult = await parseJsonBody(request, 16_384);
  if (!bodyResult.ok) {
    return apiError(bodyResult.code, bodyResult.message, bodyResult.status);
  }

  const parsed = createManualBookingSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return apiError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Проверьте данные записи",
      400,
    );
  }

  const res = await dbRepo.createBookingAtomic({
    serviceId: parsed.data.serviceId,
    masterId: parsed.data.masterId,
    date: parsed.data.date,
    startMinutes: parsed.data.startMinutes,
    clientName: parsed.data.clientName,
    clientPhone: parsed.data.clientPhone,
    source: "admin",
    status: parsed.data.status,
    adminComment: parsed.data.adminComment ?? null,
    bypassSlotCheck: parsed.data.bypassSlotCheck ?? false,
  });

  if (!res.ok) {
    return apiError(res.code, res.message, res.code === "SLOT_TAKEN" ? 409 : 400);
  }

  return apiOk({ booking: res.booking }, 201);
}
