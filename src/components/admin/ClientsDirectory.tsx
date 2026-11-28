"use client";

import { useEffect, useState } from "react";
import { Phone, Search, Send } from "lucide-react";
import type { ClientSummary } from "@/lib/db/types";
import { formatPrice, formatRussianDate } from "@/lib/time";
import { ClientHistoryDrawer } from "./ClientHistoryDrawer";

export function ClientsDirectory() {
  const [clients, setClients] = useState<ClientSummary[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<ClientSummary | null>(null);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const res = await fetch("/api/admin/clients");
        const json = (await res.json()) as {
          success: boolean;
          data?: { clients: ClientSummary[] };
        };
        if (json.success && json.data) setClients(json.data.clients);
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, []);

  const q = search.trim().toLowerCase();
  const filtered = q
    ? clients.filter(
        (c) =>
          c.clientName.toLowerCase().includes(q) ||
          c.clientPhone.toLowerCase().includes(q) ||
          c.phoneNormalized.includes(q.replace(/\D/g, "")),
      )
    : clients;

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-serif text-[26px] font-medium text-ink">
          База клиентов
        </h2>
        <p className="text-[12px] text-taupe">
          История посещений, сумма завершённых визитов и статус Telegram
        </p>
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-taupe" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Поиск по имени или телефону..."
          className="h-11 w-full rounded-2xl border border-ink/10 bg-surface pl-10 pr-4 text-[13px] text-ink focus:border-rose-deep focus:outline-none"
        />
      </div>

      {loading ? (
        <div
          aria-busy="true"
          aria-label="Загружаем клиентов"
          className="grid grid-cols-1 gap-3 md:grid-cols-2"
        >
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-2xl border border-ink/6 bg-surface"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {filtered.map((client) => (
            <button
              key={client.phoneNormalized}
              type="button"
              onClick={() => setSelected(client)}
              className="flex flex-col justify-between gap-2 rounded-2xl border border-ink/8 bg-surface p-4 text-left transition-colors hover:border-rose/40"
            >
              <div className="flex w-full items-start justify-between gap-2">
                <div>
                  <p className="font-serif text-[21px] font-medium text-ink">
                    {client.clientName}
                  </p>
                  <p className="mt-0.5 inline-flex items-center gap-1 text-[12px] text-taupe tabular-nums">
                    <Phone className="h-3 w-3 text-rose-deep" />
                    {client.clientPhone}
                  </p>
                </div>
                {client.hasTelegram && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#229ED9]/12 px-2 py-0.5 text-[11px] font-medium text-[#1b7fb0]">
                    <Send className="h-3 w-3" />
                    ТГ
                  </span>
                )}
              </div>

              <div className="flex w-full items-center justify-between border-t border-ink/6 pt-2.5 text-[12px] tabular-nums">
                <span className="text-taupe">
                  Визитов: <strong className="text-ink">{client.completedVisits}</strong>
                  {client.lastVisitDate
                    ? ` · посл. ${formatRussianDate(client.lastVisitDate)}`
                    : ""}
                </span>
                <span className="font-semibold text-ink">
                  {formatPrice(client.totalSpent)}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}

      <ClientHistoryDrawer
        client={selected}
        onClose={() => setSelected(null)}
      />
    </div>
  );
}
