import { z } from "zod";
import { apiError, apiOk } from "@/lib/api-response";
import { getAdminSession } from "@/lib/auth";
import { dbRepo } from "@/lib/db/repository";
import { parseJsonBody, sanitizeText } from "@/lib/security";

export const dynamic = "force-dynamic";

const createServiceSchema = z.object({
  category: z
    .string()
    .transform((v) => sanitizeText(v))
    .refine((v) => v.length >= 2 && v.length <= 60, "Укажите категорию (2–60 символов)"),
  name: z
    .string()
    .transform((v) => sanitizeText(v))
    .refine((v) => v.length >= 2 && v.length <= 100, "Укажите название услуги"),
  description: z
    .string()
    .transform((v) => sanitizeText(v))
    .refine((v) => v.length >= 4 && v.length <= 400, "Укажите описание (4–400 символов)"),
  basePrice: z.number().int().min(0).max(500_000),
  baseDurationMinutes: z.number().int().min(15).max(480),
  isActive: z.boolean().default(true),
});

export async function GET() {
  const session = await getAdminSession();
  if (!session) return apiError("UNAUTHORIZED", "Требуется авторизация", 401);

  const services = await dbRepo.listServices(true);
  return apiOk({ services });
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) return apiError("UNAUTHORIZED", "Требуется авторизация", 401);

  const bodyResult = await parseJsonBody(request, 32_768);
  if (!bodyResult.ok) {
    return apiError(bodyResult.code, bodyResult.message, bodyResult.status);
  }

  const parsed = createServiceSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return apiError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Проверьте поля услуги",
      400,
    );
  }

  const service = await dbRepo.createService(parsed.data);
  return apiOk({ service }, 201);
}
