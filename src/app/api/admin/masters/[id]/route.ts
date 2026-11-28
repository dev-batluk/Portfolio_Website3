import { z } from "zod";
import { apiError, apiOk } from "@/lib/api-response";
import { getAdminSession } from "@/lib/auth";
import { dbRepo } from "@/lib/db/repository";
import {
  parseJsonBody,
  safeAvatarUrlSchema,
  safeIdSchema,
  sanitizeText,
} from "@/lib/security";

const breakRangeSchema = z
  .object({
    startMinutes: z.number().int().min(0).max(1439),
    endMinutes: z.number().int().min(1).max(1440),
  })
  .refine((b) => b.endMinutes > b.startMinutes, "Конец перерыва должен быть позже начала");

const weeklyDaySchema = z
  .object({
    dayOfWeek: z.number().int().min(0).max(6),
    isWorking: z.boolean(),
    startMinutes: z.number().int().min(0).max(1439),
    endMinutes: z.number().int().min(1).max(1440),
    breaks: z.array(breakRangeSchema).max(6),
  })
  .refine(
    (d) => !d.isWorking || d.endMinutes > d.startMinutes,
    "Конец рабочего дня должен быть позже начала",
  );

const masterServiceSchema = z.object({
  serviceId: safeIdSchema,
  price: z.number().int().min(0).max(500_000),
  durationMinutes: z.number().int().min(15).max(480).optional(),
});

const updateMasterSchema = z.object({
  name: z
    .string()
    .transform((v) => sanitizeText(v))
    .refine((v) => v.length >= 2 && v.length <= 80, "Укажите имя мастера")
    .optional(),
  role: z
    .string()
    .transform((v) => sanitizeText(v))
    .refine((v) => v.length >= 2 && v.length <= 100, "Укажите специализацию")
    .optional(),
  experienceYears: z.number().int().min(0).max(60).optional(),
  bio: z
    .string()
    .transform((v) => sanitizeText(v))
    .refine((v) => v.length >= 4 && v.length <= 500, "Укажите описание")
    .optional(),
  avatarUrl: safeAvatarUrlSchema.optional(),
  isActive: z.boolean().optional(),
  services: z.array(masterServiceSchema).max(100).optional(),
  schedules: z.array(weeklyDaySchema).max(7).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getAdminSession();
  if (!session) return apiError("UNAUTHORIZED", "Требуется авторизация", 401);

  const { id: rawId } = await context.params;
  const idParsed = safeIdSchema.safeParse(rawId);
  if (!idParsed.success) {
    return apiError("INVALID_ID", "Некорректный идентификатор мастера", 400);
  }
  const id = idParsed.data;

  const bodyResult = await parseJsonBody(request, 65_536);
  if (!bodyResult.ok) {
    return apiError(bodyResult.code, bodyResult.message, bodyResult.status);
  }

  const parsed = updateMasterSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return apiError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Проверьте данные мастера",
      400,
    );
  }

  const { services, schedules, ...masterFields } = parsed.data;
  const hasMasterPatch = Object.keys(masterFields).length > 0;

  const updated = await dbRepo.updateMaster(id, {
    master: hasMasterPatch ? masterFields : undefined,
    services,
    schedules,
  });

  if (!updated) return apiError("NOT_FOUND", "Мастер не найден", 404);
  return apiOk({ master: updated });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getAdminSession();
  if (!session) return apiError("UNAUTHORIZED", "Требуется авторизация", 401);

  const { id: rawId } = await context.params;
  const idParsed = safeIdSchema.safeParse(rawId);
  if (!idParsed.success) {
    return apiError("INVALID_ID", "Некорректный идентификатор мастера", 400);
  }

  const ok = await dbRepo.deleteMaster(idParsed.data);
  if (!ok) return apiError("NOT_FOUND", "Мастер не найден", 404);
  return apiOk({ deleted: true });
}
