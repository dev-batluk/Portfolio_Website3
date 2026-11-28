"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CalendarClock,
  Check,
  Clock,
  Phone,
  Send,
  Sparkles,
  XCircle,
} from "lucide-react";
import type { EnrichedBooking, Master } from "@/lib/db/types";
import { formatPrice, formatRussianDate, minutesToTime } from "@/lib/time";
import { CompleteBookingModal } from "./CompleteBookingModal";
import { RescheduleBookingModal } from "./RescheduleBookingModal";

interface DashboardData {
  todayDate: string;
  nowMinutes: number;
  stats: {
    todayTotal: number;
    todayConfirmed: number;
    todayCompleted: number;
    todayRevenue: number;
    pendingTotal: number;
  };
  nextClient: EnrichedBooking | null;
  todayBookings: EnrichedBooking[];
}

interface DashboardTabProps {
  masters: Master[];
  onDataChanged: () => void;
}

const STATUS_META: Record<string, { label: string; cls: string }> = {
  pending: { label: "Ожидает", cls: "bg-warning-soft text-warning" },
  confirmed: { label: "Подтверждена", cls: "bg-rose-soft text-rose-deep" },
  completed: { label: "Завершено", cls: "bg-success-soft text-success" },
  cancelled: { label: "Отменено", cls: "bg-danger-soft text-danger" },
  no_show: { label: "Неявка", cls: "bg-linen text-taupe" },
};

export function DashboardTab({ masters, onDataChanged }: DashboardTabProps) {
  const [data, setData] = useState<DashboardData | null>(null);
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
      const res = await fetch("/api/admin/dashboard");
      const json = (await res.json()) as {
        success: boolean;
        data?: DashboardData;
      };
      if (json.success && json.data) {
        setData(json.data);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  };

  const quickAction = async (
    id: string,
    action: "confirm" | "cancel",
  ) => {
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
        if (action === "confirm") {
          showToast(
            json.data?.telegramNotice
              ? "Запись подтверждена · Уведомление отправлено в Telegram"
              : "Запись подтверждена",
          );
        } else {
          showToast("Запись отменена");
        }
        await load();
        onDataChanged();
      }
    } finally {
      setBusyId(null);
    }
  };

  if (loading && !data) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Загружаем расписание">
        <div className="space-y-2">
          <div className="h-3 w-32 animate-pulse rounded-full bg-linen" />
          <div className="h-8 w-52 animate-pulse rounded-xl bg-linen" />
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl border border-ink/6 bg-surface" />
          ))}
        </div>
        <div className="h-40 animate-pulse rounded-[26px] border border-ink/6 bg-surface" />
        <div className="space-y-2.5">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl border border-ink/6 bg-surface" />
          ))}
        </div>
      </div>
    );
  }

  if (!data) return null;

  const next = data.nextClient;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-rose-deep">
            Сегодня · {formatRussianDate(data.todayDate)}
          </p>
          <h1 className="mt-0.5 font-serif text-[30px] font-medium leading-tight text-ink">
            Дашборд студии
          </h1>
        </div>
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

      {/* KPI 2x2 Grid */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-ink/8 bg-surface p-4">
          <p className="text-[12px] text-taupe">Записей сегодня</p>
          <p className="mt-1 text-[26px] font-semibold text-ink tabular-nums">
            {data.stats.todayTotal}
          </p>
        </div>
        <div className="rounded-2xl border border-ink/8 bg-surface p-4">
          <p className="text-[12px] text-taupe">Ожидают ответа</p>
          <p className="mt-1 text-[26px] font-semibold text-warning tabular-nums">
            {data.stats.pendingTotal}
          </p>
        </div>
        <div className="rounded-2xl border border-ink/8 bg-surface p-4">
          <p className="text-[12px] text-taupe">Завершено сегодня</p>
          <p className="mt-1 text-[26px] font-semibold text-success tabular-nums">
            {data.stats.todayCompleted}
          </p>
        </div>
        <div className="rounded-2xl border border-ink/8 bg-surface p-4">
          <p className="text-[12px] text-taupe">Выручка за сегодня</p>
          <p className="mt-1 text-[24px] font-semibold text-ink tabular-nums">
            {formatPrice(data.stats.todayRevenue)}
          </p>
        </div>
      </div>

      {/* Next Client Spotlight */}
      <div className="rounded-[26px] border border-rose/30 bg-surface p-5 shadow-[0_18px_40px_-28px_rgba(166,101,117,0.35)] sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-soft px-3 py-1 text-[11px] font-semibold text-rose-deep">
            <Sparkles className="h-3 w-3" />
            Следующий клиент
          </span>
          {next && (
            <span className="text-[12px] font-medium text-taupe tabular-nums">
              {minutesToTime(next.startMinutes)} – {minutesToTime(next.endMinutes)}
            </span>
          )}
        </div>

        {next ? (
          <div className="mt-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-serif text-[26px] font-medium leading-tight text-ink">
                  {next.clientName}
                </h2>
                {next.telegramChatId && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#229ED9]/12 px-2.5 py-0.5 text-[11px] font-medium text-[#1b7fb0]">
                    <Send className="h-3 w-3" />
                    ТГ подключён
                  </span>
                )}
              </div>
              <p className="text-[14px] font-medium text-ink">
                {next.serviceName} ·{" "}
                <span className="text-taupe">{next.masterName}</span>
              </p>
              <a
                href={`tel:${next.clientPhoneNormalized}`}
                className="inline-flex items-center gap-1.5 text-[13px] font-medium text-rose-deep tabular-nums hover:underline"
              >
                <Phone className="h-3.5 w-3.5" />
                {next.clientPhone}
              </a>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {next.status === "pending" && (
                <button
                  type="button"
                  disabled={busyId === next.id}
                  onClick={() => quickAction(next.id, "confirm")}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-ink px-4 text-[13px] font-semibold text-ivory hover:bg-rose-deep"
                >
                  <Check className="h-4 w-4" />
                  Подтвердить
                </button>
              )}
              <button
                type="button"
                onClick={() => setCompleteTarget(next)}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-success px-4 text-[13px] font-semibold text-white hover:brightness-95"
              >
                <Check className="h-4 w-4" />
                Завершить
              </button>
            </div>
          </div>
        ) : (
          <p className="mt-3 text-[14px] text-taupe">
            На сегодня активных предстоящих записей больше нет.
          </p>
        )}
      </div>

      {/* Today's Full Timeline */}
      <div className="space-y-3">
        <h2 className="font-serif text-[24px] font-medium text-ink">
          Расписание на сегодня
        </h2>

        {data.todayBookings.length === 0 ? (
          <div className="rounded-2xl border border-ink/8 bg-surface p-6 text-center text-[14px] text-taupe">
            На сегодня записей пока нет.
          </div>
        ) : (
          <div className="space-y-2.5">
            {data.todayBookings.map((b) => {
              const st = STATUS_META[b.status] ?? STATUS_META.pending!;
              const isActionable =
                b.status === "pending" || b.status === "confirmed";
              return (
                <div
                  key={b.id}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-ink/8 bg-surface p-4 sm:flex-row sm:items-center"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="flex min-w-[64px] flex-col items-center rounded-xl bg-linen px-2.5 py-2 text-center">
                      <span className="text-[14px] font-semibold text-ink tabular-nums">
                        {minutesToTime(b.startMinutes)}
                      </span>
                      <span className="text-[10px] text-taupe tabular-nums">
                        {minutesToTime(b.endMinutes)}
                      </span>
                    </div>

                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-[15px] font-semibold text-ink">
                          {b.clientName}
                        </p>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${st.cls}`}
                        >
                          {st.label}
                        </span>
                      </div>
                      <p className="text-[13px] text-taupe">
                        {b.serviceName} · {b.masterName}
                      </p>
                      <div className="flex flex-wrap items-center gap-3 text-[12px] text-taupe tabular-nums">
                        <a
                          href={`tel:${b.clientPhoneNormalized}`}
                          className="hover:text-ink"
                        >
                          {b.clientPhone}
                        </a>
                        <span className="font-semibold text-ink">
                          {formatPrice(b.effectivePrice)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {isActionable && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {b.status === "pending" && (
                        <button
                          type="button"
                          disabled={busyId === b.id}
                          onClick={() => quickAction(b.id, "confirm")}
                          className="inline-flex min-h-[38px] items-center gap-1 rounded-full bg-ink px-3.5 text-[12px] font-semibold text-ivory hover:bg-rose-deep"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Подтвердить
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setCompleteTarget(b)}
                        className="inline-flex min-h-[38px] items-center gap-1 rounded-full bg-success-soft px-3.5 text-[12px] font-semibold text-success hover:bg-success hover:text-white"
                      >
                        <Clock className="h-3.5 w-3.5" />
                        Завершить
                      </button>
                      <button
                        type="button"
                        onClick={() => setRescheduleTarget(b)}
                        className="inline-flex min-h-[38px] items-center gap-1 rounded-full border border-ink/12 px-3 text-[12px] font-medium text-ink hover:bg-linen"
                      >
                        <CalendarClock className="h-3.5 w-3.5" />
                        Перенести
                      </button>
                      <button
                        type="button"
                        disabled={busyId === b.id}
                        onClick={() => quickAction(b.id, "cancel")}
                        aria-label="Отменить запись"
                        className="inline-flex min-h-[38px] items-center gap-1 rounded-full border border-danger/20 px-3 text-[12px] font-medium text-danger hover:bg-danger-soft"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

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
