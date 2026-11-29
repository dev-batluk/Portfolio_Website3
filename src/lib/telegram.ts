import crypto from "node:crypto";
import { dbRepo } from "@/lib/db/repository";
import type { EnrichedBooking, NotificationLog, StudioSettings } from "@/lib/db/types";
import {
  formatDuration,
  formatPrice,
  formatRussianDate,
  minutesToTime,
} from "@/lib/time";

export type TelegramBotRole = "client" | "admin";

export interface TelegramInlineKeyboardMarkup {
  inline_keyboard: Array<
    Array<{ text: string; callback_data?: string; url?: string }>
  >;
}

export function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function resolveBotToken(role: TelegramBotRole): string | undefined {
  if (role === "admin") {
    return process.env.TELEGRAM_ADMIN_BOT_TOKEN || process.env.TELEGRAM_BOT_TOKEN;
  }
  return process.env.TELEGRAM_BOT_TOKEN;
}

export function getTelegramBotUsername(): string {
  return process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME || "afina_beauty_bot";
}

export function getAdminTelegramBotUsername(): string {
  return process.env.TELEGRAM_ADMIN_BOT_USERNAME || "afina_beauty_admin_bot";
}

const FALLBACK_PUBLIC_ORIGIN = "https://afina-portfolio.vercel.app";

export function getAdminPanelUrl(): string {
  const candidates = [
    process.env.NEXT_PUBLIC_SITE_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : undefined,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined,
  ];
  for (const raw of candidates) {
    const trimmed = raw?.trim().replace(/\/+$/, "");
    if (trimmed && /^https:\/\/[^/\s]+/i.test(trimmed)) {
      return `${trimmed}/admin`;
    }
  }
  return `${FALLBACK_PUBLIC_ORIGIN}/admin`;
}

export function getAdminPanelKeyboard(): TelegramInlineKeyboardMarkup {
  return {
    inline_keyboard: [
      [{ text: "⚙️ Открыть админ-панель", url: getAdminPanelUrl() }],
    ],
  };
}

export function isTelegramConfigured(): boolean {
  return Boolean(process.env.TELEGRAM_BOT_TOKEN);
}

export function isAdminTelegramConfigured(): boolean {
  return Boolean(process.env.TELEGRAM_ADMIN_BOT_TOKEN);
}

export function getTelegramDeepLink(publicToken: string): string {
  const username = getTelegramBotUsername().replace(/^@/, "");
  return `https://t.me/${username}?start=${encodeURIComponent(publicToken)}`;
}

export function getAdminBindToken(): string | null {
  const isProd = process.env.NODE_ENV === "production" || Boolean(process.env.VERCEL);
  const key =
    process.env.SESSION_SECRET ||
    process.env.TELEGRAM_ADMIN_WEBHOOK_SECRET ||
    process.env.TELEGRAM_WEBHOOK_SECRET ||
    (!isProd ? "afina-local-bind" : "");
  if (!key) return null;
  return crypto
    .createHmac("sha256", key)
    .update("afina-tg-admin-bind")
    .digest("base64url")
    .slice(0, 20);
}

export function getAdminBindDeepLink(): string | null {
  const token = getAdminBindToken();
  if (!token) return null;
  const username = getAdminTelegramBotUsername().replace(/^@/, "");
  return `https://t.me/${username}?start=admin_${encodeURIComponent(token)}`;
}

export function parseChatIdList(raw?: string | null): string[] {
  if (!raw) return [];
  const items = raw
    .split(/[\s,;]+/)
    .map((s) => s.trim())
    .filter((s) => /^-?\d{5,20}$/.test(s));
  return Array.from(new Set(items));
}

export function resolveAdminChatIds(settings: StudioSettings): string[] {
  const envIds = parseChatIdList(process.env.TELEGRAM_ADMIN_CHAT_ID);
  const dbIds = parseChatIdList(settings.telegramAdminChatId);
  return Array.from(new Set([...envIds, ...dbIds]));
}

export async function sendTelegramRawMessage(
  chatId: string,
  htmlText: string,
  replyMarkup?: TelegramInlineKeyboardMarkup,
  role: TelegramBotRole = "client",
): Promise<{ ok: boolean; status: "sent" | "simulated_local" | "failed"; error?: string }> {
  const token = resolveBotToken(role);
  if (!token) {
    return { ok: true, status: "simulated_local" };
  }

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text: htmlText,
        parse_mode: "HTML",
        disable_web_page_preview: true,
        ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
      }),
    });

    if (!res.ok) {
      const errBody = await res.text();
      return { ok: false, status: "failed", error: `HTTP ${res.status}: ${errBody}` };
    }
    return { ok: true, status: "sent" };
  } catch (error) {
    return {
      ok: false,
      status: "failed",
      error: error instanceof Error ? error.message : "Unknown network error",
    };
  }
}

export async function editTelegramMessageText(
  chatId: string,
  messageId: number,
  htmlText: string,
  replyMarkup?: TelegramInlineKeyboardMarkup,
  role: TelegramBotRole = "admin",
): Promise<{ ok: boolean; error?: string }> {
  const token = resolveBotToken(role);
  if (!token) return { ok: true };

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/editMessageText`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        message_id: messageId,
        text: htmlText,
        parse_mode: "HTML",
        disable_web_page_preview: true,
        ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
      }),
    });
    if (!res.ok) {
      const errBody = await res.text();
      return { ok: false, error: `HTTP ${res.status}: ${errBody}` };
    }
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Unknown network error",
    };
  }
}

export async function answerTelegramCallbackQuery(
  callbackQueryId: string,
  text?: string,
  showAlert = false,
  role: TelegramBotRole = "admin",
): Promise<void> {
  const token = resolveBotToken(role);
  if (!token) return;

  try {
    await fetch(`https://api.telegram.org/bot${token}/answerCallbackQuery`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        callback_query_id: callbackQueryId,
        ...(text ? { text } : {}),
        show_alert: showAlert,
      }),
    });
  } catch {
    // Non-fatal callback ack error
  }
}

export function formatAdminBookingSummaryHtml(
  booking: EnrichedBooking,
  settings: StudioSettings,
): string {
  const durationLabel = formatDuration(booking.endMinutes - booking.startMinutes);
  return [
    `✨ <b>Новая заявка — ${escapeHtml(settings.studioName)}</b>`,
    "",
    `👤 <b>Клиент:</b> ${escapeHtml(booking.clientName)}`,
    `📞 <b>Телефон:</b> <a href="tel:${escapeHtml(booking.clientPhoneNormalized)}">${escapeHtml(booking.clientPhone)}</a>`,
    `💅 <b>Услуга:</b> ${escapeHtml(booking.serviceName)} (${escapeHtml(durationLabel)})`,
    `👩‍🎨 <b>Мастер:</b> ${escapeHtml(booking.masterName)}`,
    `🗓 <b>Дата и время:</b> ${escapeHtml(formatRussianDate(booking.date))}, ${minutesToTime(booking.startMinutes)}`,
    `💳 <b>Стоимость:</b> ${escapeHtml(formatPrice(booking.effectivePrice, settings.currency))}`,
    booking.adminComment
      ? `🎁 <b>Примечание:</b> ${escapeHtml(booking.adminComment)}`
      : "",
  ]
    .filter(Boolean)
    .join("\n");
}

export async function notifyAdminNewBooking(
  booking: EnrichedBooking,
  settings: StudioSettings,
): Promise<{
  deliveredCount: number;
  totalTargets: number;
  status: "sent" | "simulated_local" | "failed" | "not_configured";
}> {
  const chatIds = resolveAdminChatIds(settings);
  if (chatIds.length === 0) {
    await dbRepo.addNotificationLog({
      bookingId: booking.id,
      chatId: null,
      type: "admin_new_booking",
      messagePreview: `Новая заявка: ${booking.clientName} · ${booking.serviceName}`,
      deliveryStatus: "failed",
      errorText:
        "Не указан Chat ID администратора (подключите в /admin или задайте TELEGRAM_ADMIN_CHAT_ID)",
    });
    return { deliveredCount: 0, totalTargets: 0, status: "not_configured" };
  }

  const html = formatAdminBookingSummaryHtml(booking, settings);
  const keyboard: TelegramInlineKeyboardMarkup = {
    inline_keyboard: [
      [
        { text: "✅ Подтвердить", callback_data: `bk:confirm:${booking.id}` },
        { text: "❌ Отменить", callback_data: `bk:cancel:${booking.id}` },
      ],
      [{ text: "⚙️ Открыть админ-панель", url: getAdminPanelUrl() }],
    ],
  };

  const results = await Promise.all(
    chatIds.map(async (chatId) => {
      const res = await sendTelegramRawMessage(chatId, html, keyboard, "admin");
      await dbRepo.addNotificationLog({
        bookingId: booking.id,
        chatId,
        type: "admin_new_booking",
        messagePreview: html.replace(/<[^>]+>/g, "").slice(0, 260),
        deliveryStatus: res.status,
        errorText: res.error,
      });
      return res;
    }),
  );

  const deliveredCount = results.filter((r) => r.ok).length;
  const anySimulated = results.some((r) => r.status === "simulated_local");
  const status =
    deliveredCount > 0
      ? anySimulated
        ? "simulated_local"
        : "sent"
      : "failed";

  return {
    deliveredCount,
    totalTargets: chatIds.length,
    status,
  };
}

export async function sendAdminTestMessage(settings: StudioSettings): Promise<{
  ok: boolean;
  sentCount: number;
  chatIds: string[];
  error?: string;
}> {
  if (!resolveBotToken("admin")) {
    return {
      ok: false,
      sentCount: 0,
      chatIds: [],
      error: "TELEGRAM_ADMIN_BOT_TOKEN не задан в переменных окружения",
    };
  }

  const chatIds = resolveAdminChatIds(settings);
  if (chatIds.length === 0) {
    return {
      ok: false,
      sentCount: 0,
      chatIds: [],
      error: `Сначала укажите Chat ID администратора или нажмите «Подключить @${getAdminTelegramBotUsername()}»`,
    };
  }

  const html = [
    `🔔 <b>Тестовое уведомление — ${escapeHtml(settings.studioName)}</b>`,
    "",
    "Связь с ботом подтверждения работает исправно. Новые заявки с сайта будут приходить сюда с кнопками «Подтвердить» и «Отменить».",
  ].join("\n");

  const results = await Promise.all(
    chatIds.map((chatId) =>
      sendTelegramRawMessage(chatId, html, getAdminPanelKeyboard(), "admin"),
    ),
  );
  const sentCount = results.filter((r) => r.ok && r.status === "sent").length;
  const rawError = results.find((r) => !r.ok)?.error;
  const firstError =
    rawError && rawError.includes("403")
      ? `${rawError} — откройте @${getAdminTelegramBotUsername()} и нажмите Start`
      : rawError;

  return {
    ok: sentCount > 0,
    sentCount,
    chatIds,
    ...(firstError ? { error: firstError } : {}),
  };
}

async function dispatchAndLog(params: {
  booking: EnrichedBooking;
  type: NotificationLog["type"];
  messageHtml: string;
}): Promise<{ delivered: boolean; status: NotificationLog["deliveryStatus"] }> {
  if (!params.booking.telegramChatId) {
    return { delivered: false, status: "failed" };
  }

  const res = await sendTelegramRawMessage(
    params.booking.telegramChatId,
    params.messageHtml,
    undefined,
    "client",
  );

  await dbRepo.addNotificationLog({
    bookingId: params.booking.id,
    chatId: params.booking.telegramChatId,
    type: params.type,
    messagePreview: params.messageHtml.replace(/<[^>]+>/g, "").slice(0, 260),
    deliveryStatus: res.status,
    errorText: res.error,
  });

  return { delivered: res.ok, status: res.status };
}

function formatBookingCardLines(
  booking: EnrichedBooking,
  settings: StudioSettings,
): string {
  return [
    `<b>Услуга:</b> ${escapeHtml(booking.serviceName)}`,
    `<b>Мастер:</b> ${escapeHtml(booking.masterName)}`,
    `<b>Дата и время:</b> ${escapeHtml(formatRussianDate(booking.date))}, ${minutesToTime(booking.startMinutes)}`,
    `<b>Стоимость:</b> ${escapeHtml(formatPrice(booking.effectivePrice, settings.currency))}`,
    `<b>Адрес:</b> ${escapeHtml(settings.address)}`,
  ].join("\n");
}

export async function notifyTelegramLinked(
  booking: EnrichedBooking,
  settings: StudioSettings,
) {
  const statusLine =
    booking.status === "confirmed"
      ? "Ваша запись уже <b>подтверждена</b>."
      : "Заявка <b>ожидает подтверждения администратора</b> — мы пришлём уведомление сразу после проверки.";

  const html = [
    `✨ <b>${escapeHtml(settings.studioName)}</b>`,
    "",
    `Здравствуйте, ${escapeHtml(booking.clientName)}! Уведомления успешно подключены.`,
    statusLine,
    "",
    formatBookingCardLines(booking, settings),
    "",
    "Мы бережно напомним о визите за <b>24 часа</b>, <b>8 часов</b> и <b>2 часа</b>.",
  ].join("\n");

  return dispatchAndLog({ booking, type: "linked", messageHtml: html });
}

export async function notifyBookingConfirmed(
  booking: EnrichedBooking,
  settings: StudioSettings,
) {
  const html = [
    `✅ <b>Запись подтверждена — ${escapeHtml(settings.shortName)}</b>`,
    "",
    `${escapeHtml(booking.clientName)}, ждём вас в студии!`,
    "",
    formatBookingCardLines(booking, settings),
    "",
    `Если планы изменятся, позвоните нам: ${escapeHtml(settings.phone)}`,
  ].join("\n");

  return dispatchAndLog({ booking, type: "confirmed", messageHtml: html });
}

export async function notifyBookingRescheduled(
  booking: EnrichedBooking,
  previousDate: string,
  previousStartMinutes: number,
  settings: StudioSettings,
) {
  const html = [
    `🗓 <b>Время визита изменено — ${escapeHtml(settings.shortName)}</b>`,
    "",
    `${escapeHtml(booking.clientName)}, ваша запись перенесена.`,
    `<i>Было:</i> ${escapeHtml(formatRussianDate(previousDate))}, ${minutesToTime(previousStartMinutes)}`,
    "",
    formatBookingCardLines(booking, settings),
  ].join("\n");

  return dispatchAndLog({ booking, type: "rescheduled", messageHtml: html });
}

export async function notifyBookingCancelled(
  booking: EnrichedBooking,
  reason: string | null,
  settings: StudioSettings,
) {
  const html = [
    `🤍 <b>Запись отменена — ${escapeHtml(settings.shortName)}</b>`,
    "",
    `${escapeHtml(booking.clientName)}, ваша запись на ${escapeHtml(formatRussianDate(booking.date))} в ${minutesToTime(booking.startMinutes)} (${escapeHtml(booking.serviceName)}) отменена.`,
    reason ? `<b>Комментарий:</b> ${escapeHtml(reason)}` : "",
    "",
    `Будем рады подобрать новое удобное время: ${escapeHtml(settings.phone)}`,
  ]
    .filter(Boolean)
    .join("\n");

  return dispatchAndLog({ booking, type: "cancelled", messageHtml: html });
}

export async function notifyBookingReminder(
  booking: EnrichedBooking,
  hoursBefore: 24 | 8 | 2,
  settings: StudioSettings,
) {
  const leadText =
    hoursBefore === 24
      ? "Напоминаем, что ждём вас <b>завтра</b>"
      : hoursBefore === 8
        ? "Напоминаем о вашем визите <b>через 8 часов</b>"
        : "До вашего визита осталось <b>около 2 часов</b>";

  const type: NotificationLog["type"] =
    hoursBefore === 24
      ? "reminder_24h"
      : hoursBefore === 8
        ? "reminder_8h"
        : "reminder_2h";

  const html = [
    `🕰 <b>${escapeHtml(settings.studioName)}</b>`,
    "",
    `${escapeHtml(booking.clientName)}, ${leadText}:`,
    "",
    formatBookingCardLines(booking, settings),
    "",
    `Телефон студии: ${escapeHtml(settings.phone)}`,
  ].join("\n");

  return dispatchAndLog({ booking, type, messageHtml: html });
}
