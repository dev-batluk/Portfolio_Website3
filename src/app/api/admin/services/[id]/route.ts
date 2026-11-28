import { z } from "zod";
import { apiError, apiOk } from "@/lib/api-response";
import { getAdminSession } from "@/lib/auth";
import { dbRepo } from "@/lib/db/repository";
import { parseJsonBody, safeIdSchema, sanitizeText } from "@/lib/security";

const updateServiceSchema = z.object({
  category: z
    .string()
    .transform((v) => sanitizeText(v))
    .refine((v) => v.length >= 2 && v.length <= 60, "Некорректная категория")
    .optional(),
  name: z
    .string()
    .transform((v) => sanitizeText(v))
    .refine((v) => v.length >= 2 && v.length <= 100, "Некорректное название")
    .optional(),
  description: z
    .string()
    .transform((v) => sanitizeText(v))
    .refine((v) => v.length >= 4 && v.length <= 400, "Некорректное описание")
    .optional(),
  basePrice: z.number().int().min(0).max(500_000).optional(),
  baseDurationMinutes: z.number().int().min(15).max(480).optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.number().int().min(0).max(10_000).optional(),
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
    return apiError("INVALID_ID", "Некорректный идентификатор услуги", 400);
  }

  const bodyResult = await parseJsonBody(request, 32_768);
  if (!bodyResult.ok) {
    return apiError(bodyResult.code, bodyResult.message, bodyResult.status);
  }

  const parsed = updateServiceSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return apiError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Проверьте поля услуги",
      400,
    );
  }

  const updated = await dbRepo.updateService(idParsed.data, parsed.data);
  if (!updated) return apiError("NOT_FOUND", "Услуга не найдена", 404);
  return apiOk({ service: updated });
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
    return apiError("INVALID_ID", "Некорректный идентификатор услуги", 400);
  }

  const ok = await dbRepo.deleteService(idParsed.data);
  if (!ok) return apiError("NOT_FOUND", "Услуга не найдена", 404);
  return apiOk({ deleted: true });
}
