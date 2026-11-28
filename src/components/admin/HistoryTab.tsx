"use client";

import { useCallback, useEffect, useState } from "react";
import { Phone, Search, Send } from "lucide-react";
import type { ClientSummary, EnrichedBooking, Master } from "@/lib/db/types";
import { addDays, formatPrice, formatRussianDate, getStudioNow, minutesToTime } from "@/lib/time";
import { ClientHistoryDrawer } from "./ClientHistoryDrawer";

interface HistoryTabProps {
  masters: Master[];
}

const STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  pending: { label: "Ожидает", cls: "bg-warning-soft text-warning" },
  confirmed: { label: "Подтверждена", cls: "bg-rose-soft text-rose-deep" },
  completed: { label: "Завершено", cls: "bg-success-soft text-success" },
  cancelled: { label: "Отменено", cls: "bg-danger-soft text-danger" },
  no_show: { label: "Неявка", cls: "bg-linen text-taupe" },
};

export function HistoryTab({ masters }: HistoryTabProps) {
  const today = getStudioNow("Europe/Moscow").date;
  const [dateFrom, setDateFrom] = useState(addDays(today, -35));
  const [dateTo, setDateTo] = useState(addDays(today, 14));
  const [status, setStatus] = useState("all");
  const [masterId, setMasterId] = useState("all");
  const [search, setSearch] = useState("");
  const [bookings, setBookings] = useState<EnrichedBooking[]>([]);
  const [clients, setClients] = useState<ClientSummary[]>([]);
  const [selectedClient, setSelectedClient] = useState<ClientSummary | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        status,
        dateFrom,
        dateTo,
        masterId,
        search,
      });
      const [bRes, cRes] = await Promise.all([
        fetch(`/api/admin/bookings?${params.toString()}`),
        fetch("/api/admin/clients"),
      ]);
      const bJson = (await bRes.json()) as {
        success: boolean;
        data?: { bookings: EnrichedBooking[] };
      };
      const cJson = (await cRes.json()) as {
        success: boolean;
        data?: { clients: ClientSummary[] };
      };
      if (bJson.success && bJson.data) setBookings(bJson.data.bookings);
      if (cJson.success && cJson.data) setClients(cJson.data.clients);
    } finally {
      setLoading(false);
    }
  }, [status, dateFrom, dateTo, masterId, search]);

  useEffect(() => {
    void load();
  }, [load]);

  const openClientByPhone = (phoneNormalized: string) => {
    const found = clients.find((c) => c.phoneNormalized === phoneNormalized);
    if (found) setSelectedClient(found);
  };

  return (
    <div className="space-y-5">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-rose-deep">
          Архив и клиенты
        </p>
        <h1 className="mt-0.5 font-serif text-[30px] font-medium leading-tight text-ink">
          История записей
        </h1>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-2.5 rounded-2xl border border-ink/8 bg-surface p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-taupe" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Имя или телефон клиента..."
            className="h-10 w-full rounded-xl border border-ink/12 bg-ivory pl-9 pr-3 text-[13px] text-ink focus:border-rose-deep focus:bg-surface focus:outline-none"
          />
        </div>

        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-xl border border-ink/12 bg-ivory px-3 py-2.5 text-[13px] leading-tight text-ink"
        >
          <option value="all">Все статусы</option>
          <option value="completed">Завершено</option>
          <option value="confirmed">Подтверждена</option>
          <option value="pending">Ожидает</option>
          <option value="cancelled">Отменено</option>
          <option value="no_show">Неявка</option>
        </select>

        <select
          value={masterId}
          onChange={(e) => setMasterId(e.target.value)}
          className="rounded-xl border border-ink/12 bg-ivory px-3 py-2.5 text-[13px] leading-tight text-ink"
        >
          <option value="all">Все мастера</option>
          {masters.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>

        <div className="grid grid-cols-2 gap-1.5">
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="h-10 rounded-xl border border-ink/12 bg-ivory px-2 text-[12px] text-ink tabular-nums"
          />
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="h-10 rounded-xl border border-ink/12 bg-ivory px-2 text-[12px] text-ink tabular-nums"
          />
        </div>
      </div>

      {loading ? (
        <div aria-busy="true" aria-label="Загружаем историю" className="space-y-2.5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-2xl border border-ink/6 bg-surface"
            />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-2xl border border-ink/8 bg-surface p-8 text-center text-[14px] text-taupe">
          По выбранным фильтрам записей не найдено.
        </div>
      ) : (
        <div className="space-y-2.5">
          {bookings.map((b) => {
            const st = STATUS_BADGE[b.status] ?? STATUS_BADGE.pending!;
            return (
              <div
                key={b.id}
                onClick={() => openClientByPhone(b.clientPhoneNormalized)}
                className="flex cursor-pointer flex-col justify-between gap-2.5 rounded-2xl border border-ink/8 bg-surface p-4 transition-colors hover:border-rose/35 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[12px] font-semibold text-taupe tabular-nums">
                      {formatRussianDate(b.date)} · {minutesToTime(b.startMinutes)}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${st.cls}`}
                    >
                      {st.label}
                    </span>
                    {b.telegramChatId && (
                      <Send className="h-3.5 w-3.5 text-[#229ED9]" />
                    )}
                  </div>
                  <p className="text-[15px] font-semibold text-ink">
                    {b.clientName}{" "}
                    <span className="font-normal text-taupe">· {b.serviceName}</span>
                  </p>
                  <p className="text-[12px] text-taupe">
                    Мастер: {b.masterName} ·{" "}
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Phone className="h-3 w-3" />
                      {b.clientPhone}
                    </span>
                  </p>
                </div>

                <div className="text-left sm:text-right">
                  <p className="text-[16px] font-semibold text-ink tabular-nums">
                    {formatPrice(b.effectivePrice)}
                  </p>
                  {b.finalPrice !== null && b.finalPrice !== b.basePrice && (
                    <p className="text-[11px] text-rose-deep tabular-nums">
                      Изм. вручную (прайс: {formatPrice(b.basePrice)})
                    </p>
                  )}
                  <p className="mt-0.5 text-[11px] text-taupe underline">
                    История клиента →
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ClientHistoryDrawer
        client={selectedClient}
        onClose={() => setSelectedClient(null)}
      />
    </div>
  );
}
