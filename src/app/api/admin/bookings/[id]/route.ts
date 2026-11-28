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
import {
  notifyBookingCancelled,
  notifyBookingConfirmed,
  notifyBookingRescheduled,
} from "@/lib/telegram";

const patchBookingSchema = z.object({
  action: z
    .enum([
      "confirm",
      "complete",
      "edit_price",
      "cancel",
      "no_show",
      "reschedule",
      "update_comment",
    ])
    .optional(),
  status: z
    .enum(["pending", "confirmed", "completed", "cancelled", "no_show"])
    .optional(),
  finalPrice: z.number().int().min(0).max(1_000_000).optional(),
  priceNote: z
    .string()
    .transform((v) => sanitizeText(v))
    .refine((v) => v.length <= 240)
    .nullable()
    .optional(),
  cancelReason: z
    .string()
    .transform((v) => sanitizeText(v))
    .refine((v) => v.length <= 240)
    .nullable()
    .optional(),
  adminComment: z
    .string()
    .transform((v) => sanitizeText(v))
    .refine((v) => v.length <= 400)
    .nullable()
    .optional(),
  date: validIsoDateSchema.optional(),
  startMinutes: z.number().int().min(0).max(1439).optional(),
  masterId: safeIdSchema.optional(),
  bypassSlotCheck: z.boolean().optional(),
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
    return apiError("INVALID_ID", "Некорректный идентификатор записи", 400);
  }
  const id = idParsed.data;

  const bodyResult = await parseJsonBody(request, 16_384);
  if (!bodyResult.ok) {
    return apiError(bodyResult.code, bodyResult.message, bodyResult.status);
  }

  const parsed = patchBookingSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return apiError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Некорректные параметры",
      400,
    );
  }

  const existing = await dbRepo.getBookingById(id);
  if (!existing) {
    return apiError("NOT_FOUND", "Запись не найдена", 404);
  }

  const settings = await dbRepo.getSettings();
  const data = parsed.data;
  const action =
    data.action ??
    (data.date !== undefined && data.startMinutes !== undefined
      ? "reschedule"
      : data.status === "confirmed"
        ? "confirm"
        : data.status === "completed"
          ? "complete"
          : data.status === "cancelled"
            ? "cancel"
            : data.status === "no_show"
              ? "no_show"
              : data.finalPrice !== undefined
                ? "edit_price"
                : "update_comment");

  let telegramNotice: string | null = null;

  if (action === "reschedule") {
    if (!data.date || data.startMinutes === undefined) {
      return apiError("VALIDATION_ERROR", "Укажите новую дату и время", 400);
    }
    const res = await dbRepo.rescheduleBookingAtomic({
      id,
      date: data.date,
      startMinutes: data.startMinutes,
      masterId: data.masterId,
      bypassSlotCheck: data.bypassSlotCheck,
    });
    if (!res.ok) {
      return apiError(res.code, res.message, res.code === "SLOT_TAKEN" ? 409 : 400);
    }
    if (res.booking.telegramChatId) {
      const tgRes = await notifyBookingRescheduled(
        res.booking,
        res.previousDate,
        res.previousStartMinutes,
        settings,
      );
      telegramNotice = tgRes.status;
    }
    return apiOk({ booking: res.booking, telegramNotice });
  }

  if (action === "confirm") {
    const updated = await dbRepo.updateBooking(id, {
      status: "confirmed",
      confirmedAt: existing.confirmedAt ?? new Date().toISOString(),
    });
    if (!updated) return apiError("NOT_FOUND", "Запись не найдена", 404);
    if (updated.telegramChatId) {
      const tgRes = await notifyBookingConfirmed(updated, settings);
      telegramNotice = tgRes.status;
    }
    return apiOk({ booking: updated, telegramNotice });
  }

  if (action === "complete") {
    const updated = await dbRepo.updateBooking(id, {
      status: "completed",
      completedAt: new Date().toISOString(),
      finalPrice: data.finalPrice ?? existing.finalPrice ?? existing.basePrice,
      priceNote:
        data.priceNote !== undefined ? data.priceNote : existing.priceNote,
    });
    return apiOk({ booking: updated, telegramNotice: null });
  }

  if (action === "edit_price") {
    if (existing.status !== "completed") {
      return apiError(
        "INVALID_STATE",
        "Сумму дохода можно редактировать только у завершённой записи",
        400,
      );
    }
    if (data.finalPrice === undefined) {
      return apiError("VALIDATION_ERROR", "Укажите фактическую сумму", 400);
    }
    const updated = await dbRepo.updateBooking(id, {
      finalPrice: data.finalPrice,
      priceNote:
        data.priceNote !== undefined ? data.priceNote : existing.priceNote,
    });
    return apiOk({ booking: updated, telegramNotice: null });
  }

  if (action === "cancel") {
    const reason = data.cancelReason ?? null;
    const updated = await dbRepo.updateBooking(id, {
      status: "cancelled",
      cancelledAt: new Date().toISOString(),
      cancelReason: reason,
    });
    if (!updated) return apiError("NOT_FOUND", "Запись не найдена", 404);
    if (updated.telegramChatId) {
      const tgRes = await notifyBookingCancelled(updated, reason, settings);
      telegramNotice = tgRes.status;
    }
    return apiOk({ booking: updated, telegramNotice });
  }

  if (action === "no_show") {
    const updated = await dbRepo.updateBooking(id, {
      status: "no_show",
    });
    return apiOk({ booking: updated, telegramNotice: null });
  }

  const updated = await dbRepo.updateBooking(id, {
    adminComment: data.adminComment ?? existing.adminComment,
  });
  return apiOk({ booking: updated, telegramNotice: null });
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
    return apiError("INVALID_ID", "Некорректный идентификатор записи", 400);
  }

  const deleted = await dbRepo.deleteBookingForTest(idParsed.data);
  if (!deleted) return apiError("NOT_FOUND", "Запись не найдена", 404);
  return apiOk({ deleted: true });
}
