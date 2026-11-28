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
  escapeHtml,
  notifyTelegramLinked,
  sendTelegramRawMessage,
} from "@/lib/telegram";

const clientTelegramUpdateSchema = z.object({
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
});

/** Client Bot (#1) webhook: handles /start deep-links for booking reminders and status updates. */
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

  const parsed = clientTelegramUpdateSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return apiError("INVALID_UPDATE", "Invalid Telegram update payload", 400);
  }

  const settings = await dbRepo.getSettings();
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

    if (!token) {
      await sendTelegramRawMessage(
        chatId,
        [
          `✨ <b>${escapeHtml(settings.studioName)}</b>`,
          "",
          "Этот бот отправляет напоминания о визите (за 24 ч, 8 ч и 2 ч) и статус вашей записи.",
          "Чтобы подключить уведомления, нажмите кнопку «Включить уведомления в Telegram» после оформления записи на сайте.",
        ].join("\n"),
        undefined,
        "client",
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
        undefined,
        "client",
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
