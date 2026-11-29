"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Loader2, Plus, Trash2 } from "lucide-react";
import type {
  Master,
  MasterDateOverride,
  MasterService,
  MasterWeeklySchedule,
  Service,
} from "@/lib/db/types";
import { getWeekdayLabel, minutesToTime, timeToMinutes } from "@/lib/time";

interface MastersManagerProps {
  services: Service[];
  onChanged: () => void;
}

export function MastersManager({ services, onChanged }: MastersManagerProps) {
  const [masters, setMasters] = useState<Master[]>([]);
  const [masterServices, setMasterServices] = useState<MasterService[]>([]);
  const [schedules, setSchedules] = useState<MasterWeeklySchedule[]>([]);
  const [overrides, setOverrides] = useState<MasterDateOverride[]>([]);
  const [selectedMasterId, setSelectedMasterId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Editable draft for selected master
  const [draftMaster, setDraftMaster] = useState<Master | null>(null);
  const [draftServices, setDraftServices] = useState<
    Record<string, { enabled: boolean; price: number; durationMinutes: number }>
  >({});
  const [draftSchedules, setDraftSchedules] = useState<MasterWeeklySchedule[]>([]);

  // New date override form
  const [ovrDate, setOvrDate] = useState("");
  const [ovrDayOff, setOvrDayOff] = useState(true);
  const [ovrStart, setOvrStart] = useState("10:00");
  const [ovrEnd, setOvrEnd] = useState("19:00");
  const [ovrNote, setOvrNote] = useState("");

  // New master modal inline toggle
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [newRole, setNewRole] = useState("");
  const [newBio, setNewBio] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/masters");
      const json = (await res.json()) as {
        success: boolean;
        data?: {
          masters: Master[];
          masterServices: MasterService[];
          masterSchedules: MasterWeeklySchedule[];
          masterDateOverrides: MasterDateOverride[];
        };
      };
      if (json.success && json.data) {
        setMasters(json.data.masters);
        setMasterServices(json.data.masterServices);
        setSchedules(json.data.masterSchedules);
        setOverrides(json.data.masterDateOverrides);
        if (!selectedMasterId && json.data.masters[0]) {
          setSelectedMasterId(json.data.masters[0].id);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [selectedMasterId]);

  useEffect(() => {
    void load();
  }, [load]);

  // Sync draft when selectedMasterId or fetched data changes
  useEffect(() => {
    const m = masters.find((x) => x.id === selectedMasterId) ?? null;
    setDraftMaster(m ? { ...m } : null);

    const srvMap: Record<
      string,
      { enabled: boolean; price: number; durationMinutes: number }
    > = {};
    for (const s of services) {
      const assigned = masterServices.find(
        (ms) => ms.masterId === selectedMasterId && ms.serviceId === s.id,
      );
      srvMap[s.id] = {
        enabled: Boolean(assigned),
        price: assigned?.price ?? s.basePrice,
        durationMinutes: assigned?.durationMinutes ?? s.baseDurationMinutes,
      };
    }
    setDraftServices(srvMap);

    const days = [1, 2, 3, 4, 5, 6, 0].map((dow) => {
      const found = schedules.find(
        (s) => s.masterId === selectedMasterId && s.dayOfWeek === dow,
      );
      return (
        found ?? {
          masterId: selectedMasterId,
          dayOfWeek: dow,
          isWorking: dow !== 0,
          startMinutes: 10 * 60,
          endMinutes: 20 * 60,
          breaks: [{ startMinutes: 14 * 60, endMinutes: 15 * 60 }],
        }
      );
    });
    setDraftSchedules(days);
  }, [selectedMasterId, masters, masterServices, schedules, services]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2800);
  };

  const handleSaveMaster = async () => {
    if (!draftMaster) return;
    setSaving(true);
    try {
      const assignedServices = Object.entries(draftServices)
        .filter(([, v]) => v.enabled)
        .map(([serviceId, v]) => ({
          serviceId,
          price: v.price,
          durationMinutes: v.durationMinutes,
        }));

      const res = await fetch(`/api/admin/masters/${draftMaster.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: draftMaster.name,
          role: draftMaster.role,
          bio: draftMaster.bio,
          experienceYears: draftMaster.experienceYears,
          isActive: draftMaster.isActive,
          services: assignedServices,
          schedules: draftSchedules.map(({ dayOfWeek, isWorking, startMinutes, endMinutes, breaks }) => ({
            dayOfWeek,
            isWorking,
            startMinutes,
            endMinutes,
            breaks,
          })),
        }),
      });
      if (res.ok) {
        showToast("Профиль, услуги и график мастера сохранены");
        await load();
        onChanged();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleCreateMaster = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newRole.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/masters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName.trim(),
          role: newRole.trim(),
          bio: newBio.trim() || "Специалист студии AFINA Beauty Studio.",
          experienceYears: 4,
        }),
      });
      const json = (await res.json()) as {
        success: boolean;
        data?: { master: Master };
      };
      if (json.success && json.data) {
        setCreating(false);
        setNewName("");
        setNewRole("");
        setNewBio("");
        await load();
        setSelectedMasterId(json.data.master.id);
        onChanged();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleAddOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMasterId || !ovrDate) return;
    await fetch("/api/admin/overrides", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        masterId: selectedMasterId,
        date: ovrDate,
        isDayOff: ovrDayOff,
        startMinutes: ovrDayOff ? undefined : timeToMinutes(ovrStart),
        endMinutes: ovrDayOff ? undefined : timeToMinutes(ovrEnd),
        breaks: [],
        note: ovrNote.trim() || undefined,
      }),
    });
    setOvrDate("");
    setOvrNote("");
    showToast("Исключение добавлено");
    await load();
  };

  const handleDeleteOverride = async (id: string) => {
    await fetch(`/api/admin/overrides?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    await load();
  };

  if (loading && masters.length === 0) {
    return (
      <div className="flex items-center justify-center py-12 text-[13px] text-taupe">
        <Loader2 className="mr-2 h-4 w-4 animate-spin text-rose-deep" />
        Загружаем мастеров...
      </div>
    );
  }

  const masterOverrides = overrides.filter((o) => o.masterId === selectedMasterId);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-[26px] font-medium text-ink">
            Мастера, графики и перерывы
          </h2>
          <p className="text-[12px] text-taupe">
            Персональные цены, длительность услуг, рабочие дни и обеденные перерывы
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreating((v) => !v)}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-ink px-4 text-[12px] font-semibold text-ivory hover:bg-rose-deep"
        >
          <Plus className="h-4 w-4" />
          Добавить мастера
        </button>
      </div>

      {creating && (
        <form
          onSubmit={handleCreateMaster}
          className="grid grid-cols-1 gap-3 rounded-2xl border border-rose/30 bg-surface p-4 sm:grid-cols-3"
        >
          <input
            type="text"
            required
            placeholder="Имя и фамилия"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="h-11 rounded-xl border border-ink/12 bg-ivory px-3 text-[13px]"
          />
          <input
            type="text"
            required
            placeholder="Специализация (роль)"
            value={newRole}
            onChange={(e) => setNewRole(e.target.value)}
            className="h-11 rounded-xl border border-ink/12 bg-ivory px-3 text-[13px]"
          />
          <input
            type="text"
            placeholder="Кратко о мастере"
            value={newBio}
            onChange={(e) => setNewBio(e.target.value)}
            className="h-11 rounded-xl border border-ink/12 bg-ivory px-3 text-[13px]"
          />
          <div className="flex gap-2 sm:col-span-3">
            <button
              type="submit"
              disabled={saving}
              className="rounded-full bg-ink px-5 py-2 text-[12px] font-semibold text-ivory"
            >
              Создать
            </button>
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="rounded-full border border-ink/12 px-4 py-2 text-[12px] text-ink"
            >
              Отмена
            </button>
          </div>
        </form>
      )}

      {toast && (
        <div className="rounded-2xl bg-success-soft px-4 py-2.5 text-[13px] font-medium text-success">
          {toast}
        </div>
      )}

      {/* Master selector pills */}
      <div className="flex flex-wrap gap-2">
        {masters.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setSelectedMasterId(m.id)}
            className={`min-h-[40px] rounded-full px-3.5 text-[13px] font-medium transition-colors ${
              selectedMasterId === m.id
                ? "bg-ink text-ivory"
                : "border border-ink/10 bg-surface text-ink hover:border-rose/40"
            }`}
          >
            {m.name} {!m.isActive && "(скрыт)"}
          </button>
        ))}
      </div>

      {draftMaster && (
        <div className="space-y-6 rounded-[24px] border border-ink/8 bg-surface p-5">
          {/* Basic Profile */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-taupe">
                Имя
              </label>
              <input
                type="text"
                value={draftMaster.name}
                onChange={(e) =>
                  setDraftMaster({ ...draftMaster, name: e.target.value })
                }
                className="h-11 w-full rounded-xl border border-ink/12 bg-ivory px-3 text-[13px]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-taupe">
                Должность / роль
              </label>
              <input
                type="text"
                value={draftMaster.role}
                onChange={(e) =>
                  setDraftMaster({ ...draftMaster, role: e.target.value })
                }
                className="h-11 w-full rounded-xl border border-ink/12 bg-ivory px-3 text-[13px]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-[11px] font-semibold text-taupe">
                Описание
              </label>
              <textarea
                rows={2}
                value={draftMaster.bio}
                onChange={(e) =>
                  setDraftMaster({ ...draftMaster, bio: e.target.value })
                }
                className="w-full rounded-xl border border-ink/12 bg-ivory px-3 py-2 text-[13px] leading-snug"
              />
            </div>
            <label className="flex items-center gap-2 text-[13px] font-medium text-ink">
              <input
                type="checkbox"
                checked={draftMaster.isActive}
                onChange={(e) =>
                  setDraftMaster({ ...draftMaster, isActive: e.target.checked })
                }
                className="h-4 w-4 accent-rose-deep"
              />
              Отображать мастера в записи
            </label>
          </div>

          {/* Weekly Schedule & Breaks */}
          <div className="space-y-2.5 border-t border-ink/8 pt-4">
            <h3 className="font-serif text-[20px] font-medium text-ink">
              Еженедельный график и перерывы
            </h3>
            <div className="space-y-2">
              {draftSchedules.map((day, idx) => {
                const firstBreak = day.breaks[0];
                return (
                  <div
                    key={day.dayOfWeek}
                    className="flex flex-col gap-2 rounded-xl bg-ivory p-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <label className="flex min-w-[140px] items-center gap-2 text-[13px] font-semibold text-ink">
                      <input
                        type="checkbox"
                        checked={day.isWorking}
                        onChange={(e) => {
                          const next = [...draftSchedules];
                          next[idx] = { ...day, isWorking: e.target.checked };
                          setDraftSchedules(next);
                        }}
                        className="h-4 w-4 accent-rose-deep"
                      />
                      {getWeekdayLabel(day.dayOfWeek)}
                    </label>

                    {day.isWorking ? (
                      <div className="flex flex-col gap-2 text-[12px] tabular-nums sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-4">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-taupe">Смена:</span>
                          <input
                            type="time"
                            value={minutesToTime(day.startMinutes)}
                            onChange={(e) => {
                              const next = [...draftSchedules];
                              next[idx] = {
                                ...day,
                                startMinutes: timeToMinutes(e.target.value),
                              };
                              setDraftSchedules(next);
                            }}
                            className="h-9 rounded-lg border border-ink/12 bg-surface px-2"
                          />
                          <span>–</span>
                          <input
                            type="time"
                            value={minutesToTime(day.endMinutes)}
                            onChange={(e) => {
                              const next = [...draftSchedules];
                              next[idx] = {
                                ...day,
                                endMinutes: timeToMinutes(e.target.value),
                              };
                              setDraftSchedules(next);
                            }}
                            className="h-9 rounded-lg border border-ink/12 bg-surface px-2"
                          />
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-taupe">Перерыв:</span>
                          {firstBreak ? (
                            <>
                              <input
                                type="time"
                                value={minutesToTime(firstBreak.startMinutes)}
                                onChange={(e) => {
                                  const next = [...draftSchedules];
                                  next[idx] = {
                                    ...day,
                                    breaks: [
                                      {
                                        startMinutes: timeToMinutes(e.target.value),
                                        endMinutes: firstBreak.endMinutes,
                                      },
                                    ],
                                  };
                                  setDraftSchedules(next);
                                }}
                                className="h-9 rounded-lg border border-ink/12 bg-surface px-2"
                              />
                              <span>–</span>
                              <input
                                type="time"
                                value={minutesToTime(firstBreak.endMinutes)}
                                onChange={(e) => {
                                  const next = [...draftSchedules];
                                  next[idx] = {
                                    ...day,
                                    breaks: [
                                      {
                                        startMinutes: firstBreak.startMinutes,
                                        endMinutes: timeToMinutes(e.target.value),
                                      },
                                    ],
                                  };
                                  setDraftSchedules(next);
                                }}
                                className="h-9 rounded-lg border border-ink/12 bg-surface px-2"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const next = [...draftSchedules];
                                  next[idx] = { ...day, breaks: [] };
                                  setDraftSchedules(next);
                                }}
                                className="text-[11px] text-danger hover:underline"
                              >
                                убрать
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                const next = [...draftSchedules];
                                next[idx] = {
                                  ...day,
                                  breaks: [
                                    { startMinutes: 13 * 60 + 30, endMinutes: 14 * 60 + 30 },
                                  ],
                                };
                                setDraftSchedules(next);
                              }}
                              className="text-[11px] font-medium text-rose-deep hover:underline"
                            >
                              + перерыв
                            </button>
                          )}
                        </div>
                      </div>
                    ) : (
                      <span className="text-[12px] text-taupe">Выходной</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Assigned Services & Individual Pricing */}
          <div className="space-y-2.5 border-t border-ink/8 pt-4">
            <h3 className="font-serif text-[20px] font-medium text-ink">
              Услуги и персональный прайс
            </h3>
            <div className="grid grid-cols-1 gap-2 lg:grid-cols-2">
              {services.map((srv) => {
                const entry = draftServices[srv.id] ?? {
                  enabled: false,
                  price: srv.basePrice,
                  durationMinutes: srv.baseDurationMinutes,
                };
                return (
                  <div
                    key={srv.id}
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 ${
                      entry.enabled
                        ? "border-rose/30 bg-rose-soft/20"
                        : "border-ink/8 bg-ivory/60"
                    }`}
                  >
                    <label className="flex items-center gap-2 text-[13px] font-medium text-ink">
                      <input
                        type="checkbox"
                        checked={entry.enabled}
                        onChange={(e) =>
                          setDraftServices({
                            ...draftServices,
                            [srv.id]: { ...entry, enabled: e.target.checked },
                          })
                        }
                        className="h-4 w-4 accent-rose-deep"
                      />
                      <span>{srv.name}</span>
                    </label>
                    {entry.enabled && (
                      <div className="flex items-center gap-1.5 text-[12px] tabular-nums">
                        <input
                          type="number"
                          inputMode="numeric"
                          min={0}
                          step={1}
                          value={entry.price}
                          onChange={(e) =>
                            setDraftServices({
                              ...draftServices,
                              [srv.id]: {
                                ...entry,
                                price: Number(e.target.value) || 0,
                              },
                            })
                          }
                          className="h-8 w-20 rounded-lg border border-ink/12 bg-surface px-2 text-right"
                        />
                        <span className="text-taupe">₽</span>
                        <input
                          type="number"
                          inputMode="numeric"
                          min={15}
                          step={1}
                          value={entry.durationMinutes}
                          onChange={(e) =>
                            setDraftServices({
                              ...draftServices,
                              [srv.id]: {
                                ...entry,
                                durationMinutes: Number(e.target.value) || 60,
                              },
                            })
                          }
                          className="ml-1 h-8 w-16 rounded-lg border border-ink/12 bg-surface px-2 text-right"
                        />
                        <span className="text-taupe">мин</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={handleSaveMaster}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-ink px-6 text-[13px] font-semibold text-ivory hover:bg-rose-deep disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Check className="h-4 w-4" />
            )}
            <span>Сохранить изменения мастера</span>
          </button>

          {/* Date-specific Overrides */}
          <div className="space-y-3 border-t border-ink/8 pt-4">
            <h3 className="font-serif text-[20px] font-medium text-ink">
              Исключения на конкретные даты (отпуск / особая смена)
            </h3>

            <form
              onSubmit={handleAddOverride}
              className="flex flex-wrap items-center gap-2"
            >
              <input
                type="date"
                required
                value={ovrDate}
                onChange={(e) => setOvrDate(e.target.value)}
                className="h-10 rounded-xl border border-ink/12 bg-ivory px-3 text-[12px]"
              />
              <label className="flex items-center gap-1.5 text-[12px] text-ink">
                <input
                  type="checkbox"
                  checked={ovrDayOff}
                  onChange={(e) => setOvrDayOff(e.target.checked)}
                  className="h-4 w-4 accent-rose-deep"
                />
                Выходной
              </label>
              {!ovrDayOff && (
                <>
                  <input
                    type="time"
                    value={ovrStart}
                    onChange={(e) => setOvrStart(e.target.value)}
                    className="h-10 rounded-xl border border-ink/12 bg-ivory px-2 text-[12px]"
                  />
                  <span>–</span>
                  <input
                    type="time"
                    value={ovrEnd}
                    onChange={(e) => setOvrEnd(e.target.value)}
                    className="h-10 rounded-xl border border-ink/12 bg-ivory px-2 text-[12px]"
                  />
                </>
              )}
              <input
                type="text"
                placeholder="Причина / заметка"
                value={ovrNote}
                onChange={(e) => setOvrNote(e.target.value)}
                className="h-10 flex-1 rounded-xl border border-ink/12 bg-ivory px-3 text-[12px]"
              />
              <button
                type="submit"
                className="min-h-[40px] rounded-full bg-linen px-4 text-[12px] font-semibold text-ink hover:bg-ink hover:text-ivory"
              >
                Добавить дату
              </button>
            </form>

            {masterOverrides.length > 0 && (
              <div className="space-y-1.5">
                {masterOverrides.map((ovr) => (
                  <div
                    key={ovr.id}
                    className="flex items-center justify-between rounded-xl bg-ivory px-3.5 py-2 text-[12px]"
                  >
                    <span>
                      <strong className="tabular-nums">{ovr.date}</strong> ·{" "}
                      {ovr.isDayOff
                        ? "Выходной"
                        : `${minutesToTime(ovr.startMinutes ?? 600)} – ${minutesToTime(ovr.endMinutes ?? 1200)}`}
                      {ovr.note ? ` (${ovr.note})` : ""}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteOverride(ovr.id)}
                      className="text-danger hover:opacity-75"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
