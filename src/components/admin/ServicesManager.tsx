"use client";

import { useState } from "react";
import { Check, Loader2, Plus, Trash2 } from "lucide-react";
import { STUDIO_CONFIG } from "@/config/studio.config";
import type { Service } from "@/lib/db/types";
import { formatDuration, formatPrice } from "@/lib/time";

interface ServicesManagerProps {
  services: Service[];
  onChanged: () => void;
}

export function ServicesManager({ services, onChanged }: ServicesManagerProps) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState<string>(STUDIO_CONFIG.categories[0]);
  const [description, setDescription] = useState("");
  const [basePrice, setBasePrice] = useState("4500");
  const [baseDuration, setBaseDuration] = useState("60");
  const [saving, setSaving] = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          name: name.trim(),
          description: description.trim() || "Индивидуальный протокол ухода AFINA.",
          basePrice: Number(basePrice) || 3000,
          baseDurationMinutes: Number(baseDuration) || 60,
          isActive: true,
        }),
      });
      if (res.ok) {
        setName("");
        setDescription("");
        onChanged();
      }
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (srv: Service) => {
    await fetch(`/api/admin/services/${srv.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !srv.isActive }),
    });
    onChanged();
  };

  const updatePrice = async (srv: Service, nextPrice: number) => {
    await fetch(`/api/admin/services/${srv.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ basePrice: nextPrice }),
    });
    onChanged();
  };

  const deleteSrv = async (id: string) => {
    await fetch(`/api/admin/services/${id}`, { method: "DELETE" });
    onChanged();
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-serif text-[26px] font-medium text-ink">
          Услуги и прайс-лист
        </h2>
        <p className="text-[12px] text-taupe">
          Добавление новых позиций, изменение базовой цены и скрытие услуг
        </p>
      </div>

      <form
        onSubmit={handleCreate}
        className="grid grid-cols-1 gap-3 rounded-[24px] border border-ink/8 bg-surface p-5 sm:grid-cols-2 lg:grid-cols-6"
      >
        <div>
          <label className="mb-1 block text-[11px] font-semibold text-taupe">
            Категория
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full rounded-xl border border-ink/12 bg-ivory px-3 py-3 text-[13px] leading-tight"
          >
            {STUDIO_CONFIG.categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-2">
          <label className="mb-1 block text-[11px] font-semibold text-taupe">
            Название услуги
          </label>
          <input
            type="text"
            required
            placeholder="Например, Уход для сияния"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="h-11 w-full rounded-xl border border-ink/12 bg-ivory px-3 text-[13px]"
          />
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-semibold text-taupe">
            Цена (₽)
          </label>
          <input
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            required
            placeholder="4500"
            value={basePrice}
            onChange={(e) => setBasePrice(e.target.value)}
            className="h-11 w-full rounded-xl border border-ink/12 bg-ivory px-3 text-[13px] tabular-nums"
          />
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-semibold text-taupe">
            Длительность (мин)
          </label>
          <input
            type="number"
            inputMode="numeric"
            min={15}
            step={1}
            required
            placeholder="60"
            value={baseDuration}
            onChange={(e) => setBaseDuration(e.target.value)}
            className="h-11 w-full rounded-xl border border-ink/12 bg-ivory px-3 text-[13px] tabular-nums"
          />
        </div>

        <div className="sm:col-span-2 lg:col-span-5">
          <label className="mb-1 block text-[11px] font-semibold text-taupe">
            Описание для клиентов
          </label>
          <input
            type="text"
            placeholder="Короткое описание услуги для клиентов"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="h-11 w-full rounded-xl border border-ink/12 bg-ivory px-3 text-[13px]"
          />
        </div>

        <div className="flex items-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-full bg-ink px-4 text-[13px] font-semibold text-ivory hover:bg-rose-deep"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
            <span>Добавить</span>
          </button>
        </div>
      </form>

      <div className="space-y-2.5">
        {services.map((srv) => (
          <div
            key={srv.id}
            className="flex flex-col justify-between gap-3 rounded-2xl border border-ink/8 bg-surface p-4 sm:flex-row sm:items-center"
          >
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-linen px-2.5 py-0.5 text-[11px] font-medium text-taupe">
                  {srv.category}
                </span>
                <span className="text-[12px] text-taupe tabular-nums">
                  {formatDuration(srv.baseDurationMinutes)}
                </span>
                {!srv.isActive && (
                  <span className="rounded-full bg-danger-soft px-2 py-0.5 text-[11px] text-danger">
                    Скрыта
                  </span>
                )}
              </div>
              <p className="font-serif text-[20px] font-medium text-ink">
                {srv.name}
              </p>
              <p className="text-[12px] text-taupe">{srv.description}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const val = window.prompt(
                    "Новая базовая цена (₽):",
                    String(srv.basePrice),
                  );
                  if (val && Number.isFinite(Number(val))) {
                    void updatePrice(srv, Math.round(Number(val)));
                  }
                }}
                className="rounded-full bg-ivory px-3.5 py-2 text-[14px] font-semibold text-ink tabular-nums hover:bg-linen"
              >
                {formatPrice(srv.basePrice)}
              </button>

              <button
                type="button"
                onClick={() => toggleActive(srv)}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-ink/12 px-3 text-[12px] font-medium text-ink hover:bg-linen"
              >
                <Check className="h-3.5 w-3.5" />
                {srv.isActive ? "Активна" : "Включить"}
              </button>

              <button
                type="button"
                onClick={() => deleteSrv(srv.id)}
                aria-label="Удалить услугу"
                className="inline-flex min-h-[36px] items-center justify-center rounded-full border border-danger/20 px-3 text-danger hover:bg-danger-soft"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
