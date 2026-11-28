import { z } from "zod";
import { apiError, apiOk } from "@/lib/api-response";
import { dbRepo } from "@/lib/db/repository";
import {
  checkRateLimit,
  getClientIp,
  parseJsonBody,
  timingSafeEqualStrings,
} from "@/lib/security";
import {
  answerTelegramCallbackQuery,
  editTelegramMessageText,
  escapeHtml,
  formatAdminBookingSummaryHtml,
  getAdminBindToken,
  notifyBookingCancelled,
  notifyBookingConfirmed,
  notifyTelegramLinked,
  parseChatIdList,
  resolveAdminChatIds,
  sendTelegramRawMessage,
} from "@/lib/telegram";

const telegramUpdateSchema = z.object({
  update_id: z.number().optional(),
  message: z
    .object({
      chat: z.object({
        id: z.union([z.number(), z.string()]),
      }),
      from: z
        .object({
          username: z.string().max(64).optional(),
        })
        .optional(),
      text: z.string().max(512).optional(),
    })
    .optional(),
  callback_query: z
    .object({
      id: z.string().min(1).max(128),
      from: z
        .object({
          id: z.union([z.number(), z.string()]),
          username: z.string().max(64).optional(),
        })
        .optional(),
      message: z
        .object({
          message_id: z.number().int(),
          chat: z.object({ id: z.union([z.number(), z.string()]) }),
          text: z.string().max(4096).optional(),
        })
        .optional(),
      data: z.string().max(128).optional(),
    })
    .optional(),
});

export async function POST(request: Request) {
  const expectedSecret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (process.env.TELEGRAM_BOT_TOKEN && !expectedSecret) {
    return apiError(
      "WEBHOOK_NOT_CONFIGURED",
      "Webhook secret must be configured when bot token is enabled",
      503,
    );
  }
  if (expectedSecret) {
    const provided = request.headers.get("x-telegram-bot-api-secret-token") ?? "";
    if (!timingSafeEqualStrings(provided, expectedSecret)) {
      return apiError("FORBIDDEN", "Invalid webhook secret", 403);
    }
  }

  const ip = getClientIp(request);
  const rl = checkRateLimit("tg-webhook", ip, 60, 60_000);
  if (!rl.allowed) {
    return apiError("RATE_LIMITED", "Too many requests", 429);
  }

  const bodyResult = await parseJsonBody(request, 32_768);
  if (!bodyResult.ok) {
    return apiError(bodyResult.code, bodyResult.message, bodyResult.status);
  }

  const parsed = telegramUpdateSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return apiError("INVALID_UPDATE", "Invalid Telegram update payload", 400);
  }

  const settings = await dbRepo.getSettings();

  // 1. Handle inline Confirm / Cancel buttons from admin booking alerts
  const cb = parsed.data.callback_query;
  if (cb) {
    const cbData = cb.data ?? "";
    const match = /^bk:(confirm|cancel):([a-zA-Z0-9_-]{1,64})$/.exec(cbData);
    if (!match || !cb.message) {
      await answerTelegramCallbackQuery(cb.id);
      return apiOk({ handled: false });
    }

    const chatId = String(cb.message.chat.id);
    const allowedChats = resolveAdminChatIds(settings);
    if (!allowedChats.includes(chatId)) {
      await answerTelegramCallbackQuery(
        cb.id,
        "Недостаточно прав для управления заявками",
        true,
      );
      return apiOk({ handled: false, reason: "FORBIDDEN_CHAT" });
    }

    const action = match[1] as "confirm" | "cancel";
    const bookingId = match[2]!;
    const existing = await dbRepo.getBookingById(bookingId);
    if (!existing) {
      await answerTelegramCallbackQuery(cb.id, "Запись не найдена", true);
      return apiOk({ handled: true, reason: "BOOKING_NOT_FOUND" });
    }

    if (action === "confirm") {
      const updated = await dbRepo.updateBooking(bookingId, {
        status: "confirmed",
        confirmedAt: existing.confirmedAt ?? new Date().toISOString(),
      });
      if (updated) {
        if (updated.telegramChatId) {
          await notifyBookingConfirmed(updated, settings);
        }
        const summaryHtml = `${formatAdminBookingSummaryHtml(updated, settings)}\n\n✅ <b>Статус: Подтверждена</b>`;
        await editTelegramMessageText(chatId, cb.message.message_id, summaryHtml, {
          inline_keyboard: [],
        });
      }
      await answerTelegramCallbackQuery(cb.id, "Запись подтверждена ✅");
      return apiOk({ handled: true, action: "confirm", bookingId });
    }

    const cancelReason = "Отменено администратором в Telegram";
    const updated = await dbRepo.updateBooking(bookingId, {
      status: "cancelled",
      cancelledAt: new Date().toISOString(),
      cancelReason,
    });
    if (updated) {
      if (updated.telegramChatId) {
        await notifyBookingCancelled(updated, "Отменено администратором", settings);
      }
      const summaryHtml = `${formatAdminBookingSummaryHtml(updated, settings)}\n\n❌ <b>Статус: Отменена</b>`;
      await editTelegramMessageText(chatId, cb.message.message_id, summaryHtml, {
        inline_keyboard: [],
      });
    }
    await answerTelegramCallbackQuery(cb.id, "Запись отменена ❌");
    return apiOk({ handled: true, action: "cancel", bookingId });
  }

  // 2. Handle text messages & /start deep-links
  const message = parsed.data.message;
  if (!message || !message.text) {
    return apiOk({ handled: false });
  }

  const chatId = String(message.chat.id);
  const username = message.from?.username ?? null;
  const text = message.text.trim();

  if (text.startsWith("/start")) {
    const parts = text.split(/\s+/);
    const token = parts[1]?.trim();

    if (token && token.startsWith("admin_")) {
      const providedToken = token.slice("admin_".length);
      const expectedBindToken = getAdminBindToken();
      if (
        expectedBindToken !== null &&
        timingSafeEqualStrings(providedToken, expectedBindToken)
      ) {
        const existingIds = parseChatIdList(settings.telegramAdminChatId);
        const merged = Array.from(new Set([...existingIds, chatId])).join(", ");
        await dbRepo.updateSettings({ telegramAdminChatId: merged });

        await sendTelegramRawMessage(
          chatId,
          [
            `✅ <b>Чат администратора подключён — ${escapeHtml(settings.studioName)}</b>`,
            "",
            `Ваш Chat ID: <code>${escapeHtml(chatId)}</code>`,
            "Теперь все новые заявки с сайта будут приходить сюда в реальном времени с кнопками «Подтвердить» и «Отменить».",
          ].join("\n"),
        );
        return apiOk({ handled: true, adminBound: true, chatId });
      }

      await sendTelegramRawMessage(
        chatId,
        "Ссылка подключения администратора устарела или недействительна. Откройте актуальную ссылку в разделе «Реквизиты студии» админ-панели.",
      );
      return apiOk({ handled: true, adminBound: false });
    }

    if (!token) {
      await sendTelegramRawMessage(
        chatId,
        [
          `✨ <b>${escapeHtml(settings.studioName)}</b>`,
          "",
          "Чтобы получать уведомления о вашей записи, перейдите в бота по кнопке после оформления заявки на сайте.",
          "",
          `Ваш Chat ID: <code>${escapeHtml(chatId)}</code>`,
        ].join("\n"),
      );
      return apiOk({ handled: true, linked: false });
    }

    const linked = await dbRepo.linkTelegramByToken({
      publicToken: token,
      chatId,
      username,
    });

    if (!linked) {
      await sendTelegramRawMessage(
        chatId,
        `К сожалению, запись по этой ссылке не найдена или недоступна. Проверьте заявку или свяжитесь с нами: ${escapeHtml(settings.phone)}`,
      );
      return apiOk({ handled: true, linked: false, reason: "TOKEN_NOT_FOUND" });
    }

    const delivery = await notifyTelegramLinked(linked, settings);
    return apiOk({
      handled: true,
      linked: true,
      bookingId: linked.id,
      deliveryStatus: delivery.status,
    });
  }

  return apiOk({ handled: false });
}
