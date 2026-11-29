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
  getAdminPanelKeyboard,
  notifyBookingCancelled,
  notifyBookingConfirmed,
  parseChatIdList,
  resolveAdminChatIds,
  sendTelegramRawMessage,
} from "@/lib/telegram";

const adminTelegramUpdateSchema = z.object({
  update_id: z.number().optional(),
  message: z
    .object({
      chat: z.object({
        id: z.union([z.number(), z.string()]),
      }),
      text: z.string().max(512).optional(),
    })
    .optional(),
  callback_query: z
    .object({
      id: z.string().min(1).max(128),
      message: z
        .object({
          message_id: z.number().int(),
          chat: z.object({ id: z.union([z.number(), z.string()]) }),
        })
        .optional(),
      data: z.string().max(128).optional(),
    })
    .optional(),
});

/** Admin Bot (#2) webhook: handles admin binding (/start admin_*) and Confirm / Cancel inline actions. */
export async function POST(request: Request) {
  const expectedSecret =
    process.env.TELEGRAM_ADMIN_WEBHOOK_SECRET || process.env.TELEGRAM_WEBHOOK_SECRET;
  if (process.env.TELEGRAM_ADMIN_BOT_TOKEN && !expectedSecret) {
    return apiError(
      "WEBHOOK_NOT_CONFIGURED",
      "Admin webhook secret must be configured when admin bot token is enabled",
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
  const rl = checkRateLimit("tg-admin-webhook", ip, 60, 60_000);
  if (!rl.allowed) {
    return apiError("RATE_LIMITED", "Too many requests", 429);
  }

  const bodyResult = await parseJsonBody(request, 32_768);
  if (!bodyResult.ok) {
    return apiError(bodyResult.code, bodyResult.message, bodyResult.status);
  }

  const parsed = adminTelegramUpdateSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return apiError("INVALID_UPDATE", "Invalid Telegram update payload", 400);
  }

  const settings = await dbRepo.getSettings();

  const cb = parsed.data.callback_query;
  if (cb) {
    const cbData = cb.data ?? "";
    const match = /^bk:(confirm|cancel):([a-zA-Z0-9_-]{1,64})$/.exec(cbData);
    if (!match || !cb.message) {
      await answerTelegramCallbackQuery(cb.id, undefined, false, "admin");
      return apiOk({ handled: false });
    }

    const chatId = String(cb.message.chat.id);
    const allowedChats = resolveAdminChatIds(settings);
    if (!allowedChats.includes(chatId)) {
      await answerTelegramCallbackQuery(
        cb.id,
        "Недостаточно прав для управления заявками",
        true,
        "admin",
      );
      return apiOk({ handled: false, reason: "FORBIDDEN_CHAT" });
    }

    const action = match[1] as "confirm" | "cancel";
    const bookingId = match[2]!;
    const existing = await dbRepo.getBookingById(bookingId);
    if (!existing) {
      await answerTelegramCallbackQuery(cb.id, "Запись не найдена", true, "admin");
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
        await editTelegramMessageText(
          chatId,
          cb.message.message_id,
          summaryHtml,
          getAdminPanelKeyboard(),
          "admin",
        );
      }
      await answerTelegramCallbackQuery(cb.id, "Запись подтверждена ✅", false, "admin");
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
      await editTelegramMessageText(
        chatId,
        cb.message.message_id,
        summaryHtml,
        getAdminPanelKeyboard(),
        "admin",
      );
    }
    await answerTelegramCallbackQuery(cb.id, "Запись отменена ❌", false, "admin");
    return apiOk({ handled: true, action: "cancel", bookingId });
  }

  const message = parsed.data.message;
  if (!message || !message.text) {
    return apiOk({ handled: false });
  }

  const chatId = String(message.chat.id);
  const text = message.text.trim();

  if (/^\/(?:admin|panel)(?:@\w+)?(?:\s|$)/i.test(text)) {
    await sendTelegramRawMessage(
      chatId,
      [
        `⚙️ <b>Админ-панель — ${escapeHtml(settings.studioName)}</b>`,
        "",
        "Нажмите кнопку ниже, чтобы открыть панель управления записями, мастерами и аналитикой.",
      ].join("\n"),
      getAdminPanelKeyboard(),
      "admin",
    );
    return apiOk({ handled: true, command: "admin" });
  }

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
            `✅ <b>Бот подтверждения подключён — ${escapeHtml(settings.studioName)}</b>`,
            "",
            `Ваш Chat ID: <code>${escapeHtml(chatId)}</code>`,
            "Новые заявки с сайта будут приходить в этот чат с кнопками «Подтвердить» и «Отменить».",
          ].join("\n"),
          getAdminPanelKeyboard(),
          "admin",
        );
        return apiOk({ handled: true, adminBound: true, chatId });
      }

      await sendTelegramRawMessage(
        chatId,
        "Ссылка подключения администратора устарела или недействительна. Откройте актуальную ссылку в разделе «Реквизиты студии» админ-панели.",
        undefined,
        "admin",
      );
      return apiOk({ handled: true, adminBound: false });
    }

    await sendTelegramRawMessage(
      chatId,
      [
        `🛡️ <b>Бот администратора — ${escapeHtml(settings.studioName)}</b>`,
        "",
        "Этот бот предназначен только для получения новых заявок и их подтверждения/отмены.",
        `Ваш Chat ID: <code>${escapeHtml(chatId)}</code>`,
        "Для привязки откройте ссылку «Подключить» в админ-панели или укажите этот ID в разделе «Реквизиты студии».",
      ].join("\n"),
      getAdminPanelKeyboard(),
      "admin",
    );
    return apiOk({ handled: true, adminBound: false });
  }

  return apiOk({ handled: false });
}
