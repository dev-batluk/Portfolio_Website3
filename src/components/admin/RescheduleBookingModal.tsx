"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Loader2, X } from "lucide-react";
import type { EnrichedBooking, Master } from "@/lib/db/types";
import type { SlotOption } from "@/lib/slots";
import { addDays, formatRussianDate, getStudioNow } from "@/lib/time";

interface RescheduleBookingModalProps {
  booking: EnrichedBooking | null;
  masters: Master[];
  onClose: () => void;
  onSaved: () => void;
}

export function RescheduleBookingModal({
  booking,
  masters,
  onClose,
  onSaved,
}: RescheduleBookingModalProps) {
  const today = getStudioNow("Europe/Moscow").date;
  const [masterId, setMasterId] = useState("");
  const [date, setDate] = useState(today);
  const [slots, setSlots] = useState<SlotOption[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [startMinutes, setStartMinutes] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!booking) return;
    setMasterId(booking.masterId);
    setDate(booking.date >= today ? booking.date : addDays(today, 1));
    setStartMinutes(null);
    setError(null);
  }, [booking, today]);

  useEffect(() => {
    if (!booking || !masterId || !date) return;
    let cancelled = false;

    async function load() {
      if (!booking) return;
      setLoadingSlots(true);
      try {
        const params = new URLSearchParams({
          serviceId: booking.serviceId,
          masterId,
          date,
          ignoreBookingId: booking.id,
        });
        const res = await fetch(`/api/public/slots?${params.toString()}`);
        const json = (await res.json()) as {
          success: boolean;
          data?: { slots: SlotOption[] };
        };
        if (!cancelled) {
          setSlots(json.data?.slots ?? []);
        }
      } catch {
        if (!cancelled) setSlots([]);
      } finally {
        if (!cancelled) setLoadingSlots(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [booking, masterId, date]);

  const handleSave = async () => {
    if (!booking || startMinutes === null) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/bookings/${booking.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reschedule",
          date,
          startMinutes,
          masterId,
        }),
      });
      const json = (await res.json()) as {
        success: boolean;
        error?: { message: string };
      };
      if (!res.ok || !json.success) {
        setError(json.error?.message ?? "Не удалось перенести запись");
        return;
      }
      onSaved();
      onClose();
    } catch {
      setError("Ошибка сети");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {booking && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-end justify-center bg-ink/45 p-3 backdrop-blur-xs sm:items-center"
        >
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-[28px] border border-ink/10 bg-surface p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-rose-deep">
                  Перенос визита
                </span>
                <h3 className="mt-1 font-serif text-[24px] font-medium text-ink">
                  {booking.clientName}
                </h3>
                <p className="text-[12px] text-taupe">{booking.serviceName}</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-ink/10 text-taupe hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-taupe">
                    Мастер
                  </label>
                  <select
                    value={masterId}
                    onChange={(e) => {
                      setMasterId(e.target.value);
                      setStartMinutes(null);
                    }}
                    className="w-full rounded-xl border border-ink/12 bg-ivory px-3 py-3 text-[13px] leading-tight text-ink"
                  >
                    {masters.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-taupe">
                    Новая дата
                  </label>
                  <input
                    type="date"
                    min={today}
                    value={date}
                    onChange={(e) => {
                      setDate(e.target.value);
                      setStartMinutes(null);
                    }}
                    className="h-11 w-full rounded-xl border border-ink/12 bg-ivory px-3 text-[13px] text-ink tabular-nums"
                  />
                </div>
              </div>

              <div>
                <p className="mb-2 text-[12px] font-semibold text-ink">
                  Свободные окна на {formatRussianDate(date)}:
                </p>
                {loadingSlots ? (
                  <div className="flex items-center justify-center py-6 text-[12px] text-taupe">
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Загрузка слотов...
                  </div>
                ) : slots.length === 0 ? (
                  <p className="rounded-xl bg-linen p-3 text-center text-[12px] text-taupe">
                    Свободных окон на эту дату нет
                  </p>
                ) : (
                  <div className="grid max-h-48 grid-cols-4 gap-1.5 overflow-y-auto pr-1">
                    {slots.map((s) => (
                      <button
                        key={s.startMinutes}
                        type="button"
                        onClick={() => setStartMinutes(s.startMinutes)}
                        className={`min-h-[38px] rounded-xl border text-[13px] font-semibold tabular-nums transition-colors ${
                          startMinutes === s.startMinutes
                            ? "border-rose-deep bg-rose-deep text-white"
                            : "border-ink/10 bg-ivory text-ink hover:border-rose/40"
                        }`}
                      >
                        {s.time}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {error && (
                <p className="rounded-xl bg-danger-soft px-3 py-2 text-[12px] text-danger">
                  {error}
                </p>
              )}

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex min-h-[44px] flex-1 items-center justify-center rounded-full border border-ink/12 text-[13px] font-medium text-ink"
                >
                  Отмена
                </button>
                <button
                  type="button"
                  disabled={startMinutes === null || saving}
                  onClick={handleSave}
                  className="flex min-h-[44px] flex-[1.4] items-center justify-center gap-1.5 rounded-full bg-ink px-5 text-[13px] font-semibold text-ivory hover:bg-rose-deep disabled:opacity-50"
                >
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Check className="h-4 w-4" />
                  )}
                  <span>Перенести</span>
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
