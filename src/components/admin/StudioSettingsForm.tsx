"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BellRing, Check, ExternalLink, Loader2, Send } from "lucide-react";
import type { NotificationLog, StudioSettings } from "@/lib/db/types";

interface TelegramMeta {
  clientBotConfigured: boolean;
  clientBotUsername: string;
  adminBotConfigured: boolean;
  adminBotUsername: string;
  resolvedAdminChatIds: string[];
  adminBindDeepLink: string | null;
}

const LOG_TYPE_LABEL: Record<NotificationLog["type"], string> = {
  admin_new_booking: "Заявка администратору",
  linked: "Привязка бота клиентом",
  confirmed: "Подтверждение визита",
  rescheduled: "Перенос визита",
  cancelled: "Отмена визита",
  reminder_24h: "Напоминание за 24 ч",
  reminder_8h: "Напоминание за 8 ч",
  reminder_2h: "Напоминание за 2 ч",
};

export function StudioSettingsForm() {
  const [settings, setSettings] = useState<StudioSettings | null>(null);
  const [telegramMeta, setTelegramMeta] = useState<TelegramMeta | null>(null);
  const [logs, setLogs] = useState<NotificationLog[]>([]);
  const [saving, setSaving] = useState(false);
  const [testingTg, setTestingTg] = useState(false);
  const [cronResult, setCronResult] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(null), 2800);
  };

  const loadAll = async () => {
    const [sRes, lRes] = await Promise.all([
      fetch("/api/admin/settings"),
      fetch("/api/admin/notifications"),
    ]);
    const sJson = (await sRes.json()) as {
      success: boolean;
      data?: { settings: StudioSettings; telegramMeta?: TelegramMeta };
    };
    const lJson = (await lRes.json()) as {
      success: boolean;
      data?: { logs: NotificationLog[] };
    };
    if (sJson.success && sJson.data) {
      setSettings(sJson.data.settings);
      if (sJson.data.telegramMeta) setTelegramMeta(sJson.data.telegramMeta);
    }
    if (lJson.success && lJson.data) setLogs(lJson.data.logs);
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    setSaveError(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const json = (await res.json()) as {
        success?: boolean;
        data?: { settings: StudioSettings; telegramMeta?: TelegramMeta };
        error?: { message: string };
      };
      if (res.ok && json.success) {
        if (json.data?.settings) setSettings(json.data.settings);
        if (json.data?.telegramMeta) setTelegramMeta(json.data.telegramMeta);
        showToast("Реквизиты студии сохранены");
      } else {
        setSaveError(json.error?.message ?? "Не удалось сохранить настройки");
      }
    } catch {
      setSaveError("Ошибка сети при сохранении настроек");
    } finally {
      setSaving(false);
    }
  };

  const handleTestTelegram = async () => {
    setTestingTg(true);
    setSaveError(null);
    try {
      const res = await fetch("/api/admin/telegram/test", { method: "POST" });
      const json = (await res.json()) as {
        success: boolean;
        data?: { sentCount: number };
        error?: { message: string };
      };
      if (res.ok && json.success) {
        showToast(
          `Тест отправлен в Telegram (${json.data?.sentCount ?? 1} чат)`,
        );
      } else {
        setSaveError(json.error?.message ?? "Не удалось отправить тест");
      }
    } catch {
      setSaveError("Ошибка сети при проверке Telegram");
    } finally {
      setTestingTg(false);
    }
  };

  const runRemindersNow = async () => {
    const res = await fetch("/api/cron/reminders", { method: "POST" });
    const json = (await res.json()) as {
      success: boolean;
      data?: { checked: number; sent24h: number; sent8h: number; sent2h: number };
    };
    if (json.success && json.data) {
      setCronResult(
        `Проверено: ${json.data.checked} · Отправлено 24ч: ${json.data.sent24h}, 8ч: ${json.data.sent8h}, 2ч: ${json.data.sent2h}`,
      );
      await loadAll();
    }
  };

  if (!settings) {
    return (
      <div aria-busy="true" aria-label="Загружаем реквизиты" className="space-y-6">
        <div className="space-y-2">
          <div className="h-7 w-64 animate-pulse rounded-xl bg-linen" />
          <div className="h-4 w-80 animate-pulse rounded-lg bg-linen/75" />
        </div>
        <div className="grid grid-cols-1 gap-3 rounded-[24px] border border-ink/6 bg-surface p-5 sm:grid-cols-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-11 animate-pulse rounded-xl bg-linen/75" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-[26px] font-medium text-ink">
          Реквизиты и настройки студии
        </h2>
        <p className="text-[12px] text-taupe">
          Контакты, адрес, юридические данные и приём заявок в Telegram
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="grid grid-cols-1 gap-3 rounded-[24px] border border-ink/8 bg-surface p-5 sm:grid-cols-2"
      >
        <div>
          <label className="mb-1 block text-[11px] font-semibold text-taupe">
            Название студии
          </label>
          <input
            type="text"
            value={settings.studioName}
            onChange={(e) =>
              setSettings({ ...settings, studioName: e.target.value })
            }
            className="h-11 w-full rounded-xl border border-ink/12 bg-ivory px-3 text-[13px]"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold text-taupe">
            Телефон
          </label>
          <input
            type="text"
            value={settings.phone}
            onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
            className="h-11 w-full rounded-xl border border-ink/12 bg-ivory px-3 text-[13px]"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="mb-1 block text-[11px] font-semibold text-taupe">
            Адрес
          </label>
          <textarea
            rows={2}
            value={settings.address}
            onChange={(e) => setSettings({ ...settings, address: e.target.value })}
            className="w-full rounded-xl border border-ink/12 bg-ivory px-3 py-2 text-[13px] leading-snug"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold text-taupe">
            Режим работы
          </label>
          <input
            type="text"
            value={settings.workingHoursLabel}
            onChange={(e) =>
              setSettings({ ...settings, workingHoursLabel: e.target.value })
            }
            className="h-11 w-full rounded-xl border border-ink/12 bg-ivory px-3 text-[13px]"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold text-taupe">
            Email
          </label>
          <input
            type="email"
            value={settings.email}
            onChange={(e) => setSettings({ ...settings, email: e.target.value })}
            className="h-11 w-full rounded-xl border border-ink/12 bg-ivory px-3 text-[13px]"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold text-taupe">
            Юридическое лицо / ИП
          </label>
          <input
            type="text"
            value={settings.legalName}
            onChange={(e) =>
              setSettings({ ...settings, legalName: e.target.value })
            }
            className="h-11 w-full rounded-xl border border-ink/12 bg-ivory px-3 text-[13px]"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold text-taupe">
            ИНН
          </label>
          <input
            type="text"
            value={settings.inn}
            onChange={(e) => setSettings({ ...settings, inn: e.target.value })}
            className="h-11 w-full rounded-xl border border-ink/12 bg-ivory px-3 text-[13px] tabular-nums"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="mb-1 block text-[11px] font-semibold text-taupe">
            Банковские реквизиты
          </label>
          <input
            type="text"
            value={settings.bankDetails}
            onChange={(e) =>
              setSettings({ ...settings, bankDetails: e.target.value })
            }
            className="h-11 w-full rounded-xl border border-ink/12 bg-ivory px-3 text-[13px]"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="mb-1 block text-[11px] font-semibold text-taupe">
            Chat ID для получения заявок в Telegram (можно несколько через запятую)
          </label>
          <input
            type="text"
            placeholder="Например: 123456789 или -1001234567890"
            value={settings.telegramAdminChatId ?? ""}
            onChange={(e) =>
              setSettings({ ...settings, telegramAdminChatId: e.target.value })
            }
            className="h-11 w-full rounded-xl border border-ink/12 bg-ivory px-3 text-[13px] tabular-nums"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2 sm:col-span-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-ink px-6 text-[13px] font-semibold text-ivory transition-colors hover:bg-rose-deep active:scale-[0.98]"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Check className="h-4 w-4" />
            )}
            <span>Сохранить реквизиты</span>
          </button>

          {saveError && (
            <span className="text-[13px] font-medium text-danger">
              {saveError}
            </span>
          )}
        </div>
      </form>

      <AnimatePresence>
        {toastMsg && (
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="fixed bottom-20 right-4 z-50 flex items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-[13px] font-medium text-ivory shadow-xl lg:bottom-6 lg:right-6"
          >
            <Check className="h-4 w-4 text-success" />
            <span>{toastMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Telegram Bot Connection & Diagnostics */}
      <div className="space-y-4 rounded-[24px] border border-ink/8 bg-surface p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-serif text-[20px] font-medium text-ink">
                Telegram-боты студии
              </h3>
              {telegramMeta && (
                <>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      telegramMeta.adminBotConfigured
                        ? "bg-success-soft text-success"
                        : "bg-warning-soft text-warning"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        telegramMeta.adminBotConfigured ? "bg-success" : "bg-warning"
                      }`}
                    />
                    {telegramMeta.adminBotConfigured
                      ? `Заявки: @${telegramMeta.adminBotUsername}`
                      : "Бот заявок не задан"}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      telegramMeta.clientBotConfigured
                        ? "bg-success-soft text-success"
                        : "bg-warning-soft text-warning"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        telegramMeta.clientBotConfigured ? "bg-success" : "bg-warning"
                      }`}
                    />
                    {telegramMeta.clientBotConfigured
                      ? `Напоминания: @${telegramMeta.clientBotUsername}`
                      : "Бот напоминаний не задан"}
                  </span>
                </>
              )}
            </div>
            <p className="text-[12px] text-taupe">
              {telegramMeta && telegramMeta.resolvedAdminChatIds.length > 0
                ? `Заявки на подтверждение приходят в чаты: ${telegramMeta.resolvedAdminChatIds.join(", ")}`
                : "Подключите админ-бота в 1 клик или укажите Chat ID в поле выше."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {telegramMeta?.adminBindDeepLink && (
              <a
                href={telegramMeta.adminBindDeepLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#229ED9] px-4 text-[12px] font-semibold text-white transition-all hover:brightness-95 active:scale-[0.98]"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Подключить @{telegramMeta.adminBotUsername}</span>
                <ExternalLink className="h-3 w-3 opacity-80" />
              </a>
            )}

            <button
              type="button"
              disabled={testingTg}
              onClick={handleTestTelegram}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-ink/12 bg-ivory px-4 text-[12px] font-semibold text-ink transition-colors hover:bg-linen disabled:opacity-50"
            >
              {testingTg ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-rose-deep" />
              ) : (
                <Send className="h-3.5 w-3.5 text-rose-deep" />
              )}
              <span>Тест отправки</span>
            </button>

            <button
              type="button"
              onClick={runRemindersNow}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-ink/12 bg-ivory px-4 text-[12px] font-semibold text-ink transition-colors hover:bg-linen"
            >
              <BellRing className="h-3.5 w-3.5 text-rose-deep" />
              <span>Напоминания (24ч / 8ч / 2ч)</span>
            </button>
          </div>
        </div>

        {cronResult && (
          <p className="rounded-xl bg-linen px-3.5 py-2 text-[12px] font-medium text-ink">
            {cronResult}
          </p>
        )}

        {logs.length === 0 ? (
          <p className="text-[12px] text-taupe">
            Пока нет зафиксированных отправок.
          </p>
        ) : (
          <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
            {logs.slice(0, 12).map((log) => (
              <div
                key={log.id}
                className="rounded-xl bg-ivory px-3.5 py-2.5 text-[12px]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-ink">
                    {LOG_TYPE_LABEL[log.type] ?? log.type}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                      log.deliveryStatus === "sent"
                        ? "bg-success-soft text-success"
                        : log.deliveryStatus === "failed"
                          ? "bg-danger-soft text-danger"
                          : "bg-surface text-taupe"
                    }`}
                  >
                    {log.deliveryStatus}
                  </span>
                </div>
                <p className="mt-1 line-clamp-2 text-taupe">
                  {log.messagePreview}
                </p>
                {log.errorText && (
                  <p className="mt-1 text-[11px] text-danger">{log.errorText}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
