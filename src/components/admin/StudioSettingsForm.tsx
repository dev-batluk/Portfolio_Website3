"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Loader2 } from "lucide-react";
import type { StudioSettings } from "@/lib/db/types";

export function StudioSettingsForm() {
  const [settings, setSettings] = useState<StudioSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(null), 2800);
  };

  useEffect(() => {
    async function loadSettings() {
      const res = await fetch("/api/admin/settings");
      const json = (await res.json()) as {
        success: boolean;
        data?: { settings: StudioSettings };
      };
      if (json.success && json.data) {
        setSettings(json.data.settings);
      }
    }
    void loadSettings();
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
        data?: { settings: StudioSettings };
        error?: { message: string };
      };
      if (res.ok && json.success) {
        if (json.data?.settings) setSettings(json.data.settings);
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
          Контакты, адрес и юридические данные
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
    </div>
  );
}
