"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Pencil } from "lucide-react";
import type { AnalyticsResult, EnrichedBooking, Master } from "@/lib/db/types";
import { addDays, formatPrice, formatRussianDate, getStudioNow, minutesToTime } from "@/lib/time";
import { CompleteBookingModal } from "./CompleteBookingModal";

interface AnalyticsTabProps {
  masters: Master[];
}

export function AnalyticsTab({ masters }: AnalyticsTabProps) {
  const today = getStudioNow("Europe/Moscow").date;
  const [mode, setMode] = useState<"day" | "month" | "period">("day");
  const [dateFrom, setDateFrom] = useState(addDays(today, -13));
  const [dateTo, setDateTo] = useState(today);
  const [masterId, setMasterId] = useState("all");
  const [data, setData] = useState<AnalyticsResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [editTarget, setEditTarget] = useState<EnrichedBooking | null>(null);

  const handleModeChange = (nextMode: "day" | "month" | "period") => {
    setMode(nextMode);
    if (nextMode === "day") {
      setDateFrom(addDays(today, -13));
      setDateTo(today);
    } else if (nextMode === "month") {
      setDateFrom(`${today.slice(0, 4)}-01-01`);
      setDateTo(today);
    } else {
      setDateFrom(addDays(today, -29));
      setDateTo(today);
    }
  };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        mode,
        dateFrom,
        dateTo,
        masterId,
      });
      const res = await fetch(`/api/admin/analytics?${params.toString()}`);
      const json = (await res.json()) as {
        success: boolean;
        data?: AnalyticsResult;
      };
      if (json.success && json.data) {
        setData(json.data);
      }
    } finally {
      setLoading(false);
    }
  }, [mode, dateFrom, dateTo, masterId]);

  useEffect(() => {
    void load();
  }, [load]);

  const maxRevenue = Math.max(
    1,
    ...(data?.series.map((s) => s.revenue) ?? [1]),
  );

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-rose-deep">
          Финансы · Только статус «Завершено»
        </p>
        <h1 className="mt-0.5 font-serif text-[30px] font-medium leading-tight text-ink">
          Аналитика дохода
        </h1>
      </div>

      {/* Mode Switcher + Date / Master Controls */}
      <div className="flex flex-col gap-3 rounded-2xl border border-ink/8 bg-surface p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="inline-flex w-fit shrink-0 rounded-full border border-ink/10 bg-ivory p-1">
          {[
            { id: "day" as const, label: "По дням" },
            { id: "month" as const, label: "По месяцам" },
            { id: "period" as const, label: "Выбранный период" },
          ].map((item) => {
            const active = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleModeChange(item.id)}
                className={`relative min-h-[36px] whitespace-nowrap rounded-full px-3.5 text-[12px] font-medium transition-colors ${
                  active ? "text-ivory" : "text-taupe hover:text-ink"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="analytics-mode-pill"
                    transition={{ type: "spring", stiffness: 360, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-ink"
                  />
                )}
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="h-10 rounded-xl border border-ink/12 bg-ivory px-3 text-[12px] text-ink tabular-nums"
          />
          <span className="text-[12px] text-taupe">—</span>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="h-10 rounded-xl border border-ink/12 bg-ivory px-3 text-[12px] text-ink tabular-nums"
          />
          <select
            value={masterId}
            onChange={(e) => setMasterId(e.target.value)}
            className="rounded-xl border border-ink/12 bg-ivory px-3 py-2.5 text-[12px] leading-tight text-ink"
          >
            <option value="all">Все мастера</option>
            {masters.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading && !data ? (
        <div aria-busy="true" aria-label="Считаем показатели" className="space-y-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-24 animate-pulse rounded-2xl border border-ink/6 bg-surface" />
            ))}
          </div>
          <div className="h-64 animate-pulse rounded-[24px] border border-ink/6 bg-surface" />
        </div>
      ) : data ? (
        <>
          {/* KPIs */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-2xl border border-ink/8 bg-surface p-4">
              <p className="text-[12px] text-taupe">Заработано</p>
              <p className="mt-1 text-[24px] font-semibold text-ink tabular-nums">
                {formatPrice(data.totalRevenue)}
              </p>
            </div>
            <div className="rounded-2xl border border-ink/8 bg-surface p-4">
              <p className="text-[12px] text-taupe">Завершено визитов</p>
              <p className="mt-1 text-[24px] font-semibold text-success tabular-nums">
                {data.completedCount}
              </p>
            </div>
            <div className="rounded-2xl border border-ink/8 bg-surface p-4">
              <p className="text-[12px] text-taupe">Средний чек</p>
              <p className="mt-1 text-[24px] font-semibold text-ink tabular-nums">
                {formatPrice(data.averageCheck)}
              </p>
            </div>
            <div className="rounded-2xl border border-ink/8 bg-surface p-4">
              <p className="text-[12px] text-taupe">Отмены / неявки</p>
              <p className="mt-1 text-[24px] font-semibold text-taupe tabular-nums">
                {data.cancelledOrNoShowCount}
              </p>
            </div>
          </div>

          {/* Interactive Revenue Bar Chart */}
          <div className="rounded-[24px] border border-ink/8 bg-surface p-5">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 className="font-serif text-[22px] font-medium text-ink">
                Динамика выручки
              </h2>
              {hoveredIdx !== null && data.series[hoveredIdx] && (
                <span className="rounded-full bg-linen px-3 py-1 text-[12px] font-semibold text-ink tabular-nums">
                  {data.series[hoveredIdx]!.label}:{" "}
                  {formatPrice(data.series[hoveredIdx]!.revenue)} (
                  {data.series[hoveredIdx]!.visits} виз.)
                </span>
              )}
            </div>

            {data.series.length === 0 ? (
              <p className="py-10 text-center text-[13px] text-taupe">
                Нет завершённых визитов за выбранный период
              </p>
            ) : (
              <div className="overflow-x-auto pb-2">
                <div className="flex h-48 min-w-[460px] items-stretch gap-2 border-b border-ink/8 pt-4">
                  {data.series.map((bucket, idx) => {
                    const pct = Math.max(
                      bucket.revenue > 0 ? 8 : 2,
                      Math.round((bucket.revenue / maxRevenue) * 100),
                    );
                    const isHovered = hoveredIdx === idx;
                    return (
                      <div
                        key={bucket.key}
                        onMouseEnter={() => setHoveredIdx(idx)}
                        onMouseLeave={() => setHoveredIdx(null)}
                        onClick={() => setHoveredIdx(idx)}
                        className="flex h-full flex-1 cursor-pointer flex-col items-center justify-end gap-1.5"
                      >
                        <div className="flex w-full flex-1 items-end justify-center">
                          <motion.div
                            initial={{ scaleY: 0 }}
                            animate={{ scaleY: 1 }}
                            transition={{
                              duration: 0.4,
                              delay: Math.min(idx * 0.02, 0.3),
                            }}
                            style={{
                              height: `${pct}%`,
                              transformOrigin: "bottom",
                            }}
                            className={`w-full max-w-[34px] rounded-t-lg transition-colors ${
                              bucket.revenue === 0
                                ? "bg-linen"
                                : isHovered
                                  ? "bg-rose-deep"
                                  : "bg-rose"
                            }`}
                          />
                        </div>
                        <span className="text-[10px] text-taupe tabular-nums">
                          {bucket.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Breakdown by Master */}
          {data.byMaster.length > 0 && (
            <div className="rounded-[24px] border border-ink/8 bg-surface p-5">
              <h2 className="mb-3 font-serif text-[22px] font-medium text-ink">
                Выручка по мастерам
              </h2>
              <div className="space-y-3">
                {data.byMaster.map((row) => {
                  const pct =
                    data.totalRevenue > 0
                      ? Math.round((row.revenue / data.totalRevenue) * 100)
                      : 0;
                  return (
                    <div key={row.masterId} className="space-y-1">
                      <div className="flex items-center justify-between text-[13px]">
                        <span className="font-semibold text-ink">
                          {row.masterName}{" "}
                          <span className="font-normal text-taupe">
                            ({row.visits} виз.)
                          </span>
                        </span>
                        <span className="font-semibold text-ink tabular-nums">
                          {formatPrice(row.revenue)} · {pct}%
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-linen">
                        <div
                          style={{ width: `${pct}%` }}
                          className="h-full rounded-full bg-rose-deep"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Completed Bookings List with Manual Revenue Adjustment Button */}
          <div className="space-y-3">
            <h2 className="font-serif text-[22px] font-medium text-ink">
              Завершённые визиты ({data.completedBookings.length})
            </h2>

            {data.completedBookings.length === 0 ? (
              <div className="rounded-2xl border border-ink/8 bg-surface p-6 text-center text-[13px] text-taupe">
                Завершённых записей в этом периоде нет.
              </div>
            ) : (
              <div className="space-y-2.5">
                {data.completedBookings.map((b) => (
                  <div
                    key={b.id}
                    className="flex flex-col justify-between gap-3 rounded-2xl border border-ink/8 bg-surface p-4 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-0.5">
                      <p className="text-[12px] font-medium text-taupe tabular-nums">
                        {formatRussianDate(b.date)} · {minutesToTime(b.startMinutes)}
                      </p>
                      <p className="text-[15px] font-semibold text-ink">
                        {b.clientName}{" "}
                        <span className="font-normal text-taupe">
                          · {b.serviceName}
                        </span>
                      </p>
                      <p className="text-[12px] text-taupe">
                        Мастер: {b.masterName}
                        {b.priceNote ? ` · ${b.priceNote}` : ""}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-3 sm:justify-end">
                      <div className="text-left sm:text-right">
                        <p className="text-[17px] font-semibold text-ink tabular-nums">
                          {formatPrice(b.effectivePrice)}
                        </p>
                        {b.finalPrice !== null && b.finalPrice !== b.basePrice && (
                          <p className="text-[11px] text-taupe line-through tabular-nums">
                            {formatPrice(b.basePrice)}
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => setEditTarget(b)}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-ink/12 bg-ivory px-3.5 text-[12px] font-semibold text-ink transition-colors hover:border-rose-deep hover:bg-rose-soft/40"
                      >
                        <Pencil className="h-3.5 w-3.5 text-rose-deep" />
                        <span>Изменить сумму</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      ) : null}

      <CompleteBookingModal
        booking={editTarget}
        mode="edit_price"
        onClose={() => setEditTarget(null)}
        onSaved={() => void load()}
      />
    </div>
  );
}
