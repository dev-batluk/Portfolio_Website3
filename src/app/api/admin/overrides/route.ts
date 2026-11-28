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

const overrideSchema = z
  .object({
    masterId: safeIdSchema,
    date: validIsoDateSchema,
    isDayOff: z.boolean(),
    startMinutes: z.number().int().min(0).max(1439).optional(),
    endMinutes: z.number().int().min(1).max(1440).optional(),
    breaks: z
      .array(
        z
          .object({
            startMinutes: z.number().int().min(0).max(1439),
            endMinutes: z.number().int().min(1).max(1440),
          })
          .refine((b) => b.endMinutes > b.startMinutes),
      )
      .max(6)
      .default([]),
    note: z
      .string()
      .transform((v) => sanitizeText(v))
      .refine((v) => v.length <= 160)
      .optional(),
  })
  .refine(
    (d) =>
      d.isDayOff ||
      d.startMinutes === undefined ||
      d.endMinutes === undefined ||
      d.endMinutes > d.startMinutes,
    "Конец рабочего дня должен быть позже начала",
  );

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) return apiError("UNAUTHORIZED", "Требуется авторизация", 401);

  const bodyResult = await parseJsonBody(request, 16_384);
  if (!bodyResult.ok) {
    return apiError(bodyResult.code, bodyResult.message, bodyResult.status);
  }

  const parsed = overrideSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return apiError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Проверьте дату и график исключения",
      400,
    );
  }

  const override = await dbRepo.upsertDateOverride(parsed.data);
  return apiOk({ override });
}

export async function DELETE(request: Request) {
  const session = await getAdminSession();
  if (!session) return apiError("UNAUTHORIZED", "Требуется авторизация", 401);

  const { searchParams } = new URL(request.url);
  const idParsed = safeIdSchema.safeParse(searchParams.get("id") ?? "");
  if (!idParsed.success) {
    return apiError("INVALID_PARAMS", "Некорректный идентификатор", 400);
  }

  const deleted = await dbRepo.deleteDateOverride(idParsed.data);
  if (!deleted) return apiError("NOT_FOUND", "Исключение не найдено", 404);
  return apiOk({ deleted: true });
}
