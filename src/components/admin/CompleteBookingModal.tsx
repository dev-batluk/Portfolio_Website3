"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Loader2, X } from "lucide-react";
import type { EnrichedBooking } from "@/lib/db/types";
import { formatPrice, formatRussianDate, minutesToTime } from "@/lib/time";

interface CompleteBookingModalProps {
  booking: EnrichedBooking | null;
  mode: "complete" | "edit_price";
  onClose: () => void;
  onSaved: () => void;
}

export function CompleteBookingModal({
  booking,
  mode,
  onClose,
  onSaved,
}: CompleteBookingModalProps) {
  const [priceStr, setPriceStr] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!booking) return;
    setPriceStr(String(booking.finalPrice ?? booking.basePrice));
    setNote(booking.priceNote ?? "");
    setError(null);
  }, [booking]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!booking) return;
    const numeric = Number(priceStr.replace(/[^\d]/g, ""));
    if (!Number.isFinite(numeric) || numeric < 0) {
      setError("Введите корректную сумму");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/bookings/${booking.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: mode === "complete" ? "complete" : "edit_price",
          finalPrice: Math.round(numeric),
          priceNote: note.trim() || null,
        }),
      });
      const json = (await res.json()) as {
        success: boolean;
        error?: { message: string };
      };
      if (!res.ok || !json.success) {
        setError(json.error?.message ?? "Ошибка сохранения");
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
                  {mode === "complete" ? "Завершение визита" : "Корректировка суммы"}
                </span>
                <h3 className="mt-1 font-serif text-[26px] font-medium leading-tight text-ink">
                  {booking.clientName}
                </h3>
                <p className="mt-0.5 text-[12px] text-taupe">
                  {booking.serviceName} · {formatRussianDate(booking.date)},{" "}
                  {minutesToTime(booking.startMinutes)}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-ink/10 text-taupe hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <div className="mb-1.5 flex items-center justify-between text-[12px]">
                  <label htmlFor="final-price-input" className="font-semibold text-ink">
                    Фактическая сумма дохода (₽)
                  </label>
                  <span className="text-taupe tabular-nums">
                    По прайсу: {formatPrice(booking.basePrice)}
                  </span>
                </div>
                <input
                  id="final-price-input"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1}
                  required
                  value={priceStr}
                  onChange={(e) => setPriceStr(e.target.value)}
                  className="h-12 w-full rounded-xl border border-ink/12 bg-ivory px-4 text-[17px] font-semibold text-ink tabular-nums focus:border-rose-deep focus:bg-surface focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="price-note-input"
                  className="mb-1.5 block text-[12px] font-semibold text-ink"
                >
                  Комментарий (необязательно)
                </label>
                <input
                  id="price-note-input"
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Например: доплата за дизайн / скидка 10%"
                  className="h-11 w-full rounded-xl border border-ink/12 bg-ivory px-4 text-[13px] text-ink focus:border-rose-deep focus:bg-surface focus:outline-none"
                />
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
                  className="flex min-h-[46px] flex-1 items-center justify-center rounded-full border border-ink/12 text-[13px] font-medium text-ink hover:bg-linen"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex min-h-[46px] flex-[1.4] items-center justify-center gap-2 rounded-full bg-ink px-5 text-[13px] font-semibold text-ivory hover:bg-rose-deep disabled:opacity-60"
                >
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Check className="h-4 w-4" />
                  )}
                  <span>
                    {mode === "complete" ? "Завершить и учесть" : "Сохранить сумму"}
                  </span>
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
