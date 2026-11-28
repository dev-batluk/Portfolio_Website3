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

export const dynamic = "force-dynamic";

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

const createMasterSchema = z.object({
  name: z
    .string()
    .transform((v) => sanitizeText(v))
    .refine((v) => v.length >= 2 && v.length <= 80, "Укажите имя мастера (2–80 символов)"),
  role: z
    .string()
    .transform((v) => sanitizeText(v))
    .refine((v) => v.length >= 2 && v.length <= 100, "Укажите специализацию мастера"),
  experienceYears: z.number().int().min(0).max(60).default(3),
  bio: z
    .string()
    .transform((v) => sanitizeText(v))
    .refine((v) => v.length >= 4 && v.length <= 500, "Укажите описание (4–500 символов)"),
  avatarUrl: safeAvatarUrlSchema.default("/images/master-anna.webp"),
  isActive: z.boolean().default(true),
  services: z.array(masterServiceSchema).max(100).optional(),
  schedules: z.array(weeklyDaySchema).max(7).optional(),
});

export async function GET() {
  const session = await getAdminSession();
  if (!session) return apiError("UNAUTHORIZED", "Требуется авторизация", 401);

  const state = await dbRepo.getState();
  return apiOk({
    masters: state.masters,
    masterServices: state.masterServices,
    masterSchedules: state.masterSchedules,
    masterDateOverrides: state.masterDateOverrides,
  });
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) return apiError("UNAUTHORIZED", "Требуется авторизация", 401);

  const bodyResult = await parseJsonBody(request, 65_536);
  if (!bodyResult.ok) {
    return apiError(bodyResult.code, bodyResult.message, bodyResult.status);
  }

  const parsed = createMasterSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return apiError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Проверьте данные мастера",
      400,
    );
  }

  const master = await dbRepo.createMaster({
    master: {
      name: parsed.data.name,
      role: parsed.data.role,
      experienceYears: parsed.data.experienceYears,
      bio: parsed.data.bio,
      avatarUrl: parsed.data.avatarUrl,
      isActive: parsed.data.isActive,
    },
    services: parsed.data.services,
    schedules: parsed.data.schedules,
  });

  return apiOk({ master }, 201);
}
