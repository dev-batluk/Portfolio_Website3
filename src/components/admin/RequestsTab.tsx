"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CalendarClock,
  Check,
  Phone,
  Send,
  XCircle,
} from "lucide-react";
import type { EnrichedBooking, Master } from "@/lib/db/types";
import { formatPrice, formatRussianDate, minutesToTime } from "@/lib/time";
import { CompleteBookingModal } from "./CompleteBookingModal";
import { RescheduleBookingModal } from "./RescheduleBookingModal";

interface RequestsTabProps {
  masters: Master[];
  onDataChanged: () => void;
}

export function RequestsTab({ masters, onDataChanged }: RequestsTabProps) {
  const [filter, setFilter] = useState<"pending" | "confirmed" | "active">(
    "active",
  );
  const [bookings, setBookings] = useState<EnrichedBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [completeTarget, setCompleteTarget] = useState<EnrichedBooking | null>(
    null,
  );
  const [rescheduleTarget, setRescheduleTarget] =
    useState<EnrichedBooking | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/bookings?status=${filter}`);
      const json = (await res.json()) as {
        success: boolean;
        data?: { bookings: EnrichedBooking[] };
      };
      if (json.success && json.data) {
        setBookings(json.data.bookings);
      }
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    void load();
  }, [load]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  };

  const handleAction = async (id: string, action: "confirm" | "cancel") => {
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/bookings/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const json = (await res.json()) as {
        success: boolean;
        data?: { telegramNotice?: string | null };
      };
      if (json.success) {
        showToast(
          action === "confirm"
            ? json.data?.telegramNotice
              ? "Заявка подтверждена · Клиенту отправлено сообщение в Telegram"
              : "Заявка подтверждена"
            : "Запись отменена",
        );
        await load();
        onDataChanged();
      }
    } finally {
      setBusyId(null);
    }
  };

  const tabs = [
    { id: "active" as const, label: "Все активные" },
    { id: "pending" as const, label: "Новые" },
    { id: "confirmed" as const, label: "Подтверждены" },
  ];

  return (
    <div className="space-y-5">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-rose-deep">
          Входящий поток
        </p>
        <h1 className="mt-0.5 font-serif text-[30px] font-medium leading-tight text-ink">
          Заявки и записи
        </h1>
      </div>

      <div className="grid w-full grid-cols-3 rounded-full border border-ink/10 bg-surface p-1 sm:inline-flex sm:w-fit">
        {tabs.map((t) => {
          const active = filter === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setFilter(t.id)}
              className={`relative min-h-[38px] whitespace-nowrap rounded-full px-2 text-[11px] font-medium transition-colors sm:px-4 sm:text-[12px] ${
                active ? "text-ivory" : "text-taupe hover:text-ink"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="requests-filter-pill"
                  transition={{ type: "spring", stiffness: 360, damping: 32 }}
                  className="absolute inset-0 rounded-full bg-ink"
                />
              )}
              <span className="relative z-10">{t.label}</span>
            </button>
          );
        })}
      </div>

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="fixed bottom-20 right-4 z-50 flex items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-[13px] font-medium text-ivory shadow-xl lg:bottom-6 lg:right-6"
          >
            <Check className="h-4 w-4 text-success" />
            <span>{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {loading ? (
        <div
          aria-busy="true"
          aria-label="Загружаем заявки"
          className="grid grid-cols-1 gap-3.5 lg:grid-cols-2"
        >
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-56 animate-pulse rounded-[24px] border border-ink/6 bg-surface"
            />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-2xl border border-ink/8 bg-surface p-8 text-center text-[14px] text-taupe">
          В этом разделе сейчас нет записей.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
          {bookings.map((b) => (
            <article
              key={b.id}
              className="flex flex-col justify-between gap-4 rounded-[24px] border border-ink/8 bg-surface p-5"
            >
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      b.status === "pending"
                        ? "bg-warning-soft text-warning"
                        : "bg-rose-soft text-rose-deep"
                    }`}
                  >
                    {b.status === "pending" ? "Ожидает подтверждения" : "Подтверждена"}
                  </span>
                  {b.telegramChatId ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#229ED9]/12 px-2.5 py-0.5 text-[11px] font-medium text-[#1b7fb0]">
                      <Send className="h-3 w-3" />
                      ТГ подключён
                    </span>
                  ) : (
                    <span className="text-[11px] text-taupe/80">ТГ не привязан</span>
                  )}
                </div>

                <div>
                  <h3 className="font-serif text-[24px] font-medium leading-tight text-ink">
                    {b.clientName}
                  </h3>
                  <a
                    href={`tel:${b.clientPhoneNormalized}`}
                    className="mt-0.5 inline-flex items-center gap-1.5 text-[13px] font-medium text-rose-deep tabular-nums hover:underline"
                  >
                    <Phone className="h-3.5 w-3.5" />
                    {b.clientPhone}
                  </a>
                </div>

                <div className="rounded-2xl bg-ivory p-3.5 text-[13px]">
                  <p className="font-semibold text-ink">{b.serviceName}</p>
                  <p className="mt-0.5 text-taupe">Мастер: {b.masterName}</p>
                  <div className="mt-2 flex items-center justify-between border-t border-ink/6 pt-2 font-semibold text-ink tabular-nums">
                    <span>
                      {formatRussianDate(b.date)}, {minutesToTime(b.startMinutes)}
                    </span>
                    <span>{formatPrice(b.effectivePrice)}</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {b.status === "pending" && (
                  <button
                    type="button"
                    disabled={busyId === b.id}
                    onClick={() => handleAction(b.id, "confirm")}
                    className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-full bg-ink px-4 text-[12px] font-semibold text-ivory hover:bg-rose-deep"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Подтвердить
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setCompleteTarget(b)}
                  className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-full bg-success-soft px-4 text-[12px] font-semibold text-success hover:bg-success hover:text-white"
                >
                  <Check className="h-3.5 w-3.5" />
                  Завершить
                </button>

                <button
                  type="button"
                  onClick={() => setRescheduleTarget(b)}
                  className="inline-flex min-h-[40px] items-center justify-center gap-1 rounded-full border border-ink/12 px-3.5 text-[12px] font-medium text-ink hover:bg-linen"
                >
                  <CalendarClock className="h-3.5 w-3.5" />
                  Перенести
                </button>

                <button
                  type="button"
                  disabled={busyId === b.id}
                  onClick={() => handleAction(b.id, "cancel")}
                  aria-label="Отменить запись"
                  className="inline-flex min-h-[40px] items-center justify-center rounded-full border border-danger/20 px-3 text-danger hover:bg-danger-soft"
                >
                  <XCircle className="h-4 w-4" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <CompleteBookingModal
        booking={completeTarget}
        mode="complete"
        onClose={() => setCompleteTarget(null)}
        onSaved={() => {
          void load();
          onDataChanged();
        }}
      />

      <RescheduleBookingModal
        booking={rescheduleTarget}
        masters={masters}
        onClose={() => setRescheduleTarget(null)}
        onSaved={() => {
          void load();
          onDataChanged();
        }}
      />
    </div>
  );
}
