"use client";

import { useEffect, useState } from "react";
import { Check, Loader2 } from "lucide-react";
import type { Master, Service } from "@/lib/db/types";
import type { SlotOption } from "@/lib/slots";
import { getStudioNow, minutesToTime } from "@/lib/time";

interface ManualBookingFormProps {
  services: Service[];
  masters: Master[];
  onCreated: () => void;
}

export function ManualBookingForm({
  services,
  masters,
  onCreated,
}: ManualBookingFormProps) {
  const today = getStudioNow("Europe/Moscow").date;
  const [serviceId, setServiceId] = useState(services[0]?.id ?? "");
  const [masterId, setMasterId] = useState(masters[0]?.id ?? "");
  const [date, setDate] = useState(today);
  const [slots, setSlots] = useState<SlotOption[]>([]);
  const [startMinutes, setStartMinutes] = useState<number>(11 * 60);
  const [bypassSlotCheck, setBypassSlotCheck] = useState(false);
  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [adminComment, setAdminComment] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!serviceId || !masterId || !date) return;
    let cancelled = false;
    async function loadSlots() {
      const res = await fetch(
        `/api/public/slots?serviceId=${encodeURIComponent(serviceId)}&masterId=${encodeURIComponent(masterId)}&date=${encodeURIComponent(date)}`,
      );
      const json = (await res.json()) as {
        success: boolean;
        data?: { slots: SlotOption[] };
      };
      if (!cancelled) {
        const loaded = json.data?.slots ?? [];
        setSlots(loaded);
        if (loaded[0]) setStartMinutes(loaded[0].startMinutes);
      }
    }
    void loadSlots();
    return () => {
      cancelled = true;
    };
  }, [serviceId, masterId, date]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setSaving(true);

    try {
      const res = await fetch("/api/admin/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceId,
          masterId,
          date,
          startMinutes,
          clientName,
          clientPhone,
          status: "confirmed",
          adminComment: adminComment || undefined,
          bypassSlotCheck,
        }),
      });
      const json = (await res.json()) as {
        success: boolean;
        error?: { message: string };
      };
      if (!res.ok || !json.success) {
        setError(json.error?.message ?? "Не удалось создать запись");
        return;
      }

      setClientName("");
      setClientPhone("");
      setAdminComment("");
      setSuccessMsg("Запись добавлена и сразу подтверждена!");
      onCreated();
    } catch {
      setError("Ошибка сети");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-serif text-[26px] font-medium text-ink">
          Ручное добавление записи
        </h2>
        <p className="text-[12px] text-taupe">
          Для записей по телефону, в мессенджерах или при визите в студию
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-[24px] border border-ink/8 bg-surface p-5"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[12px] font-semibold text-ink">
              Услуга
            </label>
            <select
              value={serviceId}
              onChange={(e) => setServiceId(e.target.value)}
              className="w-full rounded-xl border border-ink/12 bg-ivory px-3 py-3 text-[13px] leading-tight"
            >
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[12px] font-semibold text-ink">
              Мастер
            </label>
            <select
              value={masterId}
              onChange={(e) => setMasterId(e.target.value)}
              className="w-full rounded-xl border border-ink/12 bg-ivory px-3 py-3 text-[13px] leading-tight"
            >
              {masters.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[12px] font-semibold text-ink">
              Дата
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="h-11 w-full rounded-xl border border-ink/12 bg-ivory px-3 text-[13px] tabular-nums"
            />
          </div>

          <div>
            <label className="mb-1 block text-[12px] font-semibold text-ink">
              Время
            </label>
            {!bypassSlotCheck && slots.length > 0 ? (
              <select
                value={startMinutes}
                onChange={(e) => setStartMinutes(Number(e.target.value))}
                className="w-full rounded-xl border border-ink/12 bg-ivory px-3 py-3 text-[13px] leading-tight tabular-nums"
              >
                {slots.map((s) => (
                  <option key={s.startMinutes} value={s.startMinutes}>
                    {s.time}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="time"
                value={minutesToTime(startMinutes)}
                onChange={(e) => {
                  const [h, m] = e.target.value.split(":").map(Number);
                  setStartMinutes((h || 0) * 60 + (m || 0));
                }}
                className="h-11 w-full rounded-xl border border-ink/12 bg-ivory px-3 text-[13px] tabular-nums"
              />
            )}
          </div>

          <div>
            <label className="mb-1 block text-[12px] font-semibold text-ink">
              Имя клиента
            </label>
            <input
              type="text"
              required
              placeholder="Елена"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              className="h-11 w-full rounded-xl border border-ink/12 bg-ivory px-3 text-[13px]"
            />
          </div>

          <div>
            <label className="mb-1 block text-[12px] font-semibold text-ink">
              Телефон
            </label>
            <input
              type="tel"
              required
              placeholder="+7 (999) 123-45-67"
              value={clientPhone}
              onChange={(e) => setClientPhone(e.target.value)}
              className="h-11 w-full rounded-xl border border-ink/12 bg-ivory px-3 text-[13px] tabular-nums"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-[12px] font-semibold text-ink">
            Комментарий
          </label>
          <input
            type="text"
            placeholder="Комментарий (необязательно)"
            value={adminComment}
            onChange={(e) => setAdminComment(e.target.value)}
            className="h-11 w-full rounded-xl border border-ink/12 bg-ivory px-3 text-[13px]"
          />
        </div>

        <label className="flex items-center gap-2 text-[12px] text-taupe">
          <input
            type="checkbox"
            checked={bypassSlotCheck}
            onChange={(e) => setBypassSlotCheck(e.target.checked)}
            className="h-4 w-4 accent-rose-deep"
          />
          Записать вне стандартного графика / без проверки слотов
        </label>

        {error && (
          <p className="rounded-xl bg-danger-soft px-3 py-2 text-[12px] text-danger">
            {error}
          </p>
        )}
        {successMsg && (
          <p className="rounded-xl bg-success-soft px-3 py-2 text-[12px] text-success">
            {successMsg}
          </p>
        )}

        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-ink px-6 text-[13px] font-semibold text-ivory hover:bg-rose-deep disabled:opacity-60"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Check className="h-4 w-4" />
          )}
          <span>Создать подтверждённую запись</span>
        </button>
      </form>
    </div>
  );
}
