"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Phone, Send, X } from "lucide-react";
import type { ClientSummary } from "@/lib/db/types";
import { formatPrice, formatRussianDate, minutesToTime } from "@/lib/time";

interface ClientHistoryDrawerProps {
  client: ClientSummary | null;
  onClose: () => void;
}

const STATUS_LABELS: Record<string, { label: string; cls: string }> = {
  pending: { label: "Ожидает", cls: "bg-warning-soft text-warning" },
  confirmed: { label: "Подтверждена", cls: "bg-rose-soft text-rose-deep" },
  completed: { label: "Завершено", cls: "bg-success-soft text-success" },
  cancelled: { label: "Отменено", cls: "bg-danger-soft text-danger" },
  no_show: { label: "Неявка", cls: "bg-linen text-taupe" },
};

export function ClientHistoryDrawer({
  client,
  onClose,
}: ClientHistoryDrawerProps) {
  return (
    <AnimatePresence>
      {client && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-ink/35 backdrop-blur-xs"
          />
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 34 }}
            className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-ink/10 bg-ivory shadow-2xl"
          >
            <div className="flex items-start justify-between border-b border-ink/8 bg-surface p-5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-rose-deep">
                  Карточка клиента
                </p>
                <h3 className="mt-1 font-serif text-[26px] font-medium text-ink">
                  {client.clientName}
                </h3>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <a
                    href={`tel:${client.phoneNormalized}`}
                    className="inline-flex items-center gap-1 text-[13px] font-medium text-ink tabular-nums hover:text-rose-deep"
                  >
                    <Phone className="h-3.5 w-3.5 text-rose-deep" />
                    {client.clientPhone}
                  </a>
                  {client.hasTelegram && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#229ED9]/12 px-2 py-0.5 text-[11px] font-medium text-[#1b7fb0]">
                      <Send className="h-3 w-3" />
                      Telegram
                    </span>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-ink/10 bg-ivory text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2.5 border-b border-ink/8 bg-surface/60 p-4">
              <div className="rounded-2xl bg-ivory p-3">
                <p className="text-[11px] text-taupe">Визитов</p>
                <p className="mt-0.5 text-[18px] font-semibold text-ink tabular-nums">
                  {client.completedVisits}
                </p>
              </div>
              <div className="rounded-2xl bg-ivory p-3">
                <p className="text-[11px] text-taupe">Отмен</p>
                <p className="mt-0.5 text-[18px] font-semibold text-ink tabular-nums">
                  {client.cancelledVisits}
                </p>
              </div>
              <div className="rounded-2xl bg-ivory p-3">
                <p className="text-[11px] text-taupe">Сумма</p>
                <p className="mt-0.5 text-[16px] font-semibold text-ink tabular-nums">
                  {formatPrice(client.totalSpent)}
                </p>
              </div>
            </div>

            <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
              {client.bookings.map((b) => {
                const st = STATUS_LABELS[b.status] ?? STATUS_LABELS.pending!;
                return (
                  <div
                    key={b.id}
                    className="rounded-2xl border border-ink/8 bg-surface p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12px] font-semibold text-ink tabular-nums">
                        {formatRussianDate(b.date)} · {minutesToTime(b.startMinutes)}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${st.cls}`}
                      >
                        {st.label}
                      </span>
                    </div>
                    <p className="mt-1.5 font-serif text-[19px] font-medium text-ink">
                      {b.serviceName}
                    </p>
                    <div className="mt-1 flex items-center justify-between text-[12px] text-taupe">
                      <span>Мастер: {b.masterName}</span>
                      <span className="font-semibold text-ink tabular-nums">
                        {formatPrice(b.effectivePrice)}
                      </span>
                    </div>
                    {b.priceNote && (
                      <p className="mt-1 text-[11px] text-taupe">
                        Примечание: {b.priceNote}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
