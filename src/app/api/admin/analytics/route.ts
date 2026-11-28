import { z } from "zod";
import { apiError, apiOk } from "@/lib/api-response";
import { getAdminSession } from "@/lib/auth";
import { dbRepo } from "@/lib/db/repository";
import { safeIdSchema, validIsoDateSchema } from "@/lib/security";
import { addDays, getStudioNow } from "@/lib/time";

export const dynamic = "force-dynamic";

const analyticsQuerySchema = z.object({
  mode: z.enum(["day", "month", "period"]).default("day"),
  dateFrom: validIsoDateSchema.optional(),
  dateTo: validIsoDateSchema.optional(),
  masterId: z.union([z.literal("all"), safeIdSchema]).optional(),
});

export async function GET(request: Request) {
  const session = await getAdminSession();
  if (!session) return apiError("UNAUTHORIZED", "Требуется авторизация", 401);

  const settings = await dbRepo.getSettings();
  const now = getStudioNow(settings.timezone);

  const { searchParams } = new URL(request.url);
  const parsed = analyticsQuerySchema.safeParse({
    mode: searchParams.get("mode") ?? "day",
    dateFrom: searchParams.get("dateFrom") ?? undefined,
    dateTo: searchParams.get("dateTo") ?? undefined,
    masterId: searchParams.get("masterId") ?? undefined,
  });

  if (!parsed.success) {
    return apiError("INVALID_PARAMS", "Некорректные параметры аналитики", 400);
  }

  const mode = parsed.data.mode;
  const defaultFrom =
    mode === "month"
      ? `${now.date.slice(0, 4)}-01-01`
      : mode === "day"
        ? addDays(now.date, -13)
        : addDays(now.date, -29);
  const dateFrom = parsed.data.dateFrom ?? defaultFrom;
  const dateTo = parsed.data.dateTo ?? now.date;

  const analytics = await dbRepo.getAnalytics({
    mode,
    dateFrom,
    dateTo,
    masterId: parsed.data.masterId,
  });

  return apiOk(analytics);
}
