import { z } from "zod";
import { apiError, apiOk } from "@/lib/api-response";
import { getAdminSession } from "@/lib/auth";
import { dbRepo } from "@/lib/db/repository";
import {
  checkRateLimit,
  getClientIp,
  safeIdSchema,
  validIsoDateSchema,
} from "@/lib/security";
import { computeAvailableSlots } from "@/lib/slots";
import { addDays, getStudioNow } from "@/lib/time";

export const dynamic = "force-dynamic";

const slotsQuerySchema = z.object({
  serviceId: safeIdSchema,
  masterId: z.union([z.literal("any"), safeIdSchema]).default("any"),
  date: validIsoDateSchema,
  ignoreBookingId: safeIdSchema.optional(),
});

export async function GET(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit("public-slots", ip, 90, 60_000);
  if (!rl.allowed) {
    return apiError(
      "RATE_LIMITED",
      "Слишком много запросов. Повторите через минуту.",
      429,
    );
  }

  const { searchParams } = new URL(request.url);
  const parsed = slotsQuerySchema.safeParse({
    serviceId: searchParams.get("serviceId") ?? "",
    masterId: searchParams.get("masterId") ?? "any",
    date: searchParams.get("date") ?? "",
    ignoreBookingId: searchParams.get("ignoreBookingId") ?? undefined,
  });

  if (!parsed.success) {
    return apiError("INVALID_PARAMS", "Некорректные параметры запроса слотов", 400);
  }

  const state = await dbRepo.getState();
  const studioNow = getStudioNow(state.settings.timezone);
  const minDate = addDays(studioNow.date, -1);
  const maxDate = addDays(studioNow.date, 90);
  if (parsed.data.date < minDate || parsed.data.date > maxDate) {
    return apiError("DATE_OUT_OF_RANGE", "Дата выходит за пределы окна записи", 400);
  }

  const adminSession = parsed.data.ignoreBookingId
    ? await getAdminSession()
    : null;

  const result = computeAvailableSlots({
    state,
    serviceId: parsed.data.serviceId,
    masterId: parsed.data.masterId,
    date: parsed.data.date,
    ignoreBookingId: adminSession ? parsed.data.ignoreBookingId : undefined,
  });

  if (!result.service) {
    return apiError("SERVICE_NOT_FOUND", "Услуга не найдена", 404);
  }

  const publicSlots = result.slots.map((slot) => ({
    startMinutes: slot.startMinutes,
    endMinutes: slot.endMinutes,
    time: slot.time,
    availableMasters: slot.availableMasters.map((candidate) => ({
      masterId: candidate.masterId,
      masterName: candidate.masterName,
      masterRole: candidate.masterRole,
      masterAvatarUrl: candidate.masterAvatarUrl,
      price: candidate.price,
      durationMinutes: candidate.durationMinutes,
    })),
  }));

  return apiOk({
    date: result.date,
    serviceId: result.service.id,
    slots: publicSlots,
  });
}
