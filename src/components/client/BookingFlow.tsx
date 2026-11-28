"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Loader2,
  Sparkles,
  User,
} from "lucide-react";
import type { Master, MasterService, Service, StudioSettings } from "@/lib/db/types";
import type { SlotOption } from "@/lib/slots";
import type { LegalDocType } from "./LegalSuite";
import {
  addDays,
  formatDuration,
  formatPrice,
  formatRussianDate,
  getStudioNow,
  getWeekdayShort,
} from "@/lib/time";

export interface CreatedBookingReceipt {
  id: string;
  publicToken: string;
  serviceId: string;
  serviceName: string;
  masterId: string;
  masterName: string;
  masterRole: string;
  masterAvatarUrl: string;
  clientName: string;
  clientPhone: string;
  date: string;
  startMinutes: number;
  endMinutes: number;
  status: string;
  price: number;
  studioAddress: string;
  studioPhone: string;
  telegramDeepLink: string;
}

interface BookingFlowProps {
  categories: string[];
  services: Service[];
  masters: Master[];
  masterServices: MasterService[];
  settings: StudioSettings;
  preselectedServiceId?: string | null;
  preselectedMasterId?: string | null;
  initialPromo?: boolean;
  onSuccess: (receipt: CreatedBookingReceipt) => void;
  onOpenLegal?: (doc: LegalDocType) => void;
  showInlineTicket?: boolean;
}

function formatRussianPhoneInput(raw: string): string {
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("8")) digits = "7" + digits.slice(1);
  if (digits.length > 0 && !digits.startsWith("7")) {
    digits = "7" + digits;
  }
  digits = digits.slice(0, 11);
  if (digits.length === 0) return "";
  let out = "+7";
  if (digits.length > 1) out += ` (${digits.slice(1, 4)}`;
  if (digits.length >= 4) out += `) ${digits.slice(4, 7)}`;
  if (digits.length >= 7) out += `-${digits.slice(7, 9)}`;
  if (digits.length >= 9) out += `-${digits.slice(9, 11)}`;
  return out;
}

function LuxuryCheckbox({
  checked,
  onChange,
  alignTop = false,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  alignTop?: boolean;
}) {
  return (
    <span className={`relative inline-flex shrink-0 ${alignTop ? "mt-0.5" : ""}`}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="peer sr-only"
      />
      <span
        aria-hidden="true"
        className={`flex h-5 w-5 items-center justify-center rounded-[6px] border transition-colors duration-150 peer-focus-visible:ring-2 peer-focus-visible:ring-rose-deep peer-focus-visible:ring-offset-2 ${
          checked
            ? "border-rose-deep bg-rose-deep text-white"
            : "border-ink/25 bg-ivory text-transparent hover:border-rose/60"
        }`}
      >
        <svg viewBox="0 0 14 14" fill="none" className="h-3.5 w-3.5">
          <motion.path
            d="M3 7.2L5.8 10L11 4.2"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={false}
            animate={{ pathLength: checked ? 1 : 0, opacity: checked ? 1 : 0 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          />
        </svg>
      </span>
    </span>
  );
}

export function BookingFlow({
  categories,
  services,
  masters,
  masterServices,
  settings,
  preselectedServiceId,
  preselectedMasterId,
  initialPromo = false,
  onSuccess,
  onOpenLegal,
  showInlineTicket = false,
}: BookingFlowProps) {
  const studioToday = useMemo(
    () => getStudioNow(settings.timezone).date,
    [settings.timezone],
  );

  const dateChoices = useMemo(
    () => Array.from({ length: 14 }, (_, idx) => addDays(studioToday, idx)),
    [studioToday],
  );

  const initialServiceId =
    preselectedServiceId && services.some((s) => s.id === preselectedServiceId)
      ? preselectedServiceId
      : "";

  const [step, setStep] = useState<1 | 2 | 3 | 4>(
    initialServiceId ? 2 : 1,
  );
  const [serviceFilter, setServiceFilter] = useState<string>("Популярное");
  const [selectedServiceId, setSelectedServiceId] =
    useState<string>(initialServiceId);
  const [selectedMasterMode, setSelectedMasterMode] = useState<string | "any">(
    preselectedMasterId && masters.some((m) => m.id === preselectedMasterId)
      ? preselectedMasterId
      : "any",
  );
  const [selectedDate, setSelectedDate] = useState<string>(studioToday);
  const [slots, setSlots] = useState<SlotOption[]>([]);
  const [slotsLoading, setSlotsLoading] = useState<boolean>(false);
  const [slotsError, setSlotsError] = useState<string | null>(null);
  const [selectedSlotMinutes, setSelectedSlotMinutes] = useState<number | null>(
    null,
  );
  const [resolvedMasterId, setResolvedMasterId] = useState<string>("");

  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [promoFirstVisit, setPromoFirstVisit] = useState(initialPromo);
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const dateTrackRef = useRef<HTMLDivElement>(null);

  const scrollDates = (dir: number) => {
    dateTrackRef.current?.scrollBy({ left: dir * 210, behavior: "smooth" });
  };

  useEffect(() => {
    setPromoFirstVisit(initialPromo);
  }, [initialPromo]);

  useEffect(() => {
    if (preselectedServiceId && services.some((s) => s.id === preselectedServiceId)) {
      setSelectedServiceId(preselectedServiceId);
      setSelectedSlotMinutes(null);
      if (preselectedMasterId && masters.some((m) => m.id === preselectedMasterId)) {
        setSelectedMasterMode(preselectedMasterId);
        setStep(3);
      } else {
        setSelectedMasterMode("any");
        setStep(2);
      }
    } else if (
      preselectedMasterId &&
      masters.some((m) => m.id === preselectedMasterId)
    ) {
      setSelectedMasterMode(preselectedMasterId);
      setStep(1);
    }
  }, [preselectedServiceId, preselectedMasterId, services, masters]);

  const selectedService = useMemo(
    () => services.find((s) => s.id === selectedServiceId) ?? null,
    [services, selectedServiceId],
  );

  const eligibleMasters = useMemo(() => {
    if (!selectedServiceId) return [];
    return masterServices
      .filter((ms) => ms.serviceId === selectedServiceId)
      .map((ms) => {
        const master = masters.find((m) => m.id === ms.masterId);
        if (!master) return null;
        return {
          master,
          price: ms.price,
          durationMinutes:
            ms.durationMinutes ?? selectedService?.baseDurationMinutes ?? 60,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
  }, [selectedServiceId, masterServices, masters, selectedService]);

  const minMasterPrice = useMemo(() => {
    if (eligibleMasters.length === 0) return selectedService?.basePrice ?? 0;
    return Math.min(...eligibleMasters.map((e) => e.price));
  }, [eligibleMasters, selectedService]);

  useEffect(() => {
    if (!selectedServiceId || step < 3) return;
    const controller = new AbortController();

    async function loadSlots() {
      setSlotsLoading(true);
      setSlotsError(null);
      try {
        const params = new URLSearchParams({
          serviceId: selectedServiceId,
          masterId: selectedMasterMode,
          date: selectedDate,
        });
        const res = await fetch(`/api/public/slots?${params.toString()}`, {
          signal: controller.signal,
        });
        const json = (await res.json()) as {
          success: boolean;
          data?: { slots: SlotOption[] };
          error?: { message: string };
        };
        if (controller.signal.aborted) return;
        if (!res.ok || !json.success || !json.data) {
          setSlots([]);
          setSlotsError(json.error?.message ?? "Не удалось загрузить свободные окна");
        } else {
          setSlots(json.data.slots);
        }
      } catch (err) {
        if (!controller.signal.aborted && !(err instanceof DOMException && err.name === "AbortError")) {
          setSlots([]);
          setSlotsError("Ошибка сети при загрузке расписания");
        }
      } finally {
        if (!controller.signal.aborted) setSlotsLoading(false);
      }
    }

    void loadSlots();
    return () => {
      controller.abort();
    };
  }, [selectedServiceId, selectedMasterMode, selectedDate, step]);

  const activeSlotObj = useMemo(
    () => slots.find((s) => s.startMinutes === selectedSlotMinutes) ?? null,
    [slots, selectedSlotMinutes],
  );

  const chosenCandidate = useMemo(() => {
    if (!activeSlotObj) return null;
    if (resolvedMasterId) {
      return (
        activeSlotObj.availableMasters.find(
          (m) => m.masterId === resolvedMasterId,
        ) ?? activeSlotObj.availableMasters[0] ?? null
      );
    }
    return activeSlotObj.availableMasters[0] ?? null;
  }, [activeSlotObj, resolvedMasterId]);

  const previewMaster = useMemo(() => {
    if (chosenCandidate) {
      return masters.find((m) => m.id === chosenCandidate.masterId) ?? null;
    }
    if (selectedMasterMode !== "any") {
      return masters.find((m) => m.id === selectedMasterMode) ?? null;
    }
    return null;
  }, [chosenCandidate, selectedMasterMode, masters]);

  const previewPrice = useMemo(() => {
    if (chosenCandidate) return chosenCandidate.price;
    if (selectedMasterMode !== "any") {
      const found = eligibleMasters.find(
        (e) => e.master.id === selectedMasterMode,
      );
      if (found) return found.price;
    }
    return minMasterPrice;
  }, [chosenCandidate, selectedMasterMode, eligibleMasters, minMasterPrice]);

  const effectivePreviewPrice = promoFirstVisit
    ? Math.round(previewPrice * 0.85)
    : previewPrice;

  const effectiveSlotPrice = chosenCandidate
    ? promoFirstVisit
      ? Math.round(chosenCandidate.price * 0.85)
      : chosenCandidate.price
    : 0;

  const filteredServices = useMemo(() => {
    if (serviceFilter === "Все") {
      return services;
    }
    if (serviceFilter === "Популярное") {
      const pop = services.filter((s) => s.isPopular);
      return pop.length > 0 ? pop : services.slice(0, 8);
    }
    return services.filter((s) => s.category === serviceFilter);
  }, [services, serviceFilter]);

  const handleSelectSlot = (slot: SlotOption) => {
    setSelectedSlotMinutes(slot.startMinutes);
    const defaultCandidate = slot.availableMasters[0];
    if (defaultCandidate) {
      setResolvedMasterId(defaultCandidate.masterId);
    }
    setFormError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (clientName.trim().length < 2) {
      setFormError("Пожалуйста, укажите ваше имя");
      return;
    }
    if (clientPhone.replace(/\D/g, "").length < 10) {
      setFormError("Введите корректный номер телефона");
      return;
    }
    if (!selectedServiceId || selectedSlotMinutes === null || !chosenCandidate) {
      setFormError("Пожалуйста, выберите услугу, мастера и время визита");
      return;
    }
    if (!consentAccepted) {
      setFormError("Подтвердите согласие на обработку персональных данных");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceId: selectedServiceId,
          masterId: chosenCandidate.masterId,
          date: selectedDate,
          startMinutes: selectedSlotMinutes,
          clientName: clientName.trim(),
          clientPhone: clientPhone.trim(),
          promoFirstVisit,
          consentAccepted: true,
          website: honeypot,
        }),
      });
      const json = (await res.json()) as {
        success: boolean;
        data?: {
          booking: Omit<CreatedBookingReceipt, "telegramDeepLink">;
          telegramDeepLink: string;
        };
        error?: { code: string; message: string };
      };

      if (!res.ok || !json.success || !json.data) {
        if (res.status === 409) {
          setSelectedSlotMinutes(null);
          setStep(3);
        }
        setFormError(
          json.error?.message ?? "Не удалось оформить запись. Попробуйте снова.",
        );
        return;
      }

      setConsentAccepted(false);
      onSuccess({
        ...json.data.booking,
        telegramDeepLink: json.data.telegramDeepLink,
      });
    } catch {
      setFormError("Ошибка соединения. Пожалуйста, попробуйте ещё раз.");
    } finally {
      setSubmitting(false);
    }
  };

  const stepLabels = [
    { num: 1, title: "Услуга" },
    { num: 2, title: "Мастер" },
    { num: 3, title: "Время" },
    { num: 4, title: "Данные" },
  ] as const;

  return (
    <div
      className={
        showInlineTicket
          ? "grid grid-cols-1 gap-6 lg:grid-cols-12"
          : "space-y-4"
      }
    >
      <div
        className={
          showInlineTicket
            ? "min-w-0 space-y-4 lg:col-span-7"
            : "min-w-0 space-y-4"
        }
      >
        {/* Compact Stepper Header */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => {
                  setFormError(null);
                  setStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3 | 4) : 1));
                }}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-ink/10 bg-surface px-3 text-[12px] font-medium text-ink transition-colors hover:bg-linen active:scale-95"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Назад</span>
              </button>
            ) : (
              <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-rose-deep">
                Быстрая запись
              </span>
            )}
            <span className="text-[12px] font-medium text-taupe tabular-nums">
              Шаг {step} / 4
            </span>
          </div>

          <div className="grid grid-cols-4 gap-1.5">
            {stepLabels.map((item) => {
              const isCurrent = step === item.num;
              const isDone = step > item.num;
              const canJump =
                item.num === 1 ||
                (item.num === 2 && Boolean(selectedServiceId)) ||
                (item.num === 3 && Boolean(selectedServiceId)) ||
                (item.num === 4 && selectedSlotMinutes !== null);

              return (
                <button
                  key={item.num}
                  type="button"
                  disabled={!canJump}
                  onClick={() => canJump && setStep(item.num)}
                  className="flex flex-col gap-1 text-left disabled:cursor-default"
                >
                  <span className="relative h-1.5 w-full overflow-hidden rounded-full bg-ink/10">
                    <motion.span
                      initial={false}
                      animate={{
                        scaleX: isCurrent || isDone ? 1 : 0,
                      }}
                      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                      className={`absolute inset-0 origin-left rounded-full ${
                        isCurrent ? "bg-rose-deep" : "bg-ink"
                      }`}
                    />
                  </span>
                  <span
                    className={`text-[11px] font-medium ${
                      isCurrent
                        ? "text-ink"
                        : isDone
                          ? "text-taupe"
                          : "text-taupe/55"
                    }`}
                  >
                    {item.title}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <AnimatePresence mode="wait">
          {/* STEP 1: Service */}
          {step === 1 && (
            <motion.div
              key="step-1"
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }}
              transition={{ duration: 0.2 }}
              className="space-y-3"
            >
              <div className="flex flex-wrap gap-1.5">
                {["Популярное", "Все", ...categories].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setServiceFilter(cat)}
                    className={`min-h-[34px] rounded-full px-2.5 py-1 text-[12px] font-medium transition-colors active:scale-[0.97] sm:px-3 ${
                      serviceFilter === cat
                        ? "bg-ink text-ivory"
                        : "border border-ink/10 bg-surface text-taupe hover:text-ink"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="space-y-2">
                {filteredServices.map((srv) => {
                  const isSelected = selectedServiceId === srv.id;
                  const prices = masterServices
                    .filter((ms) => ms.serviceId === srv.id)
                    .map((ms) => ms.price);
                  const minPrice = prices.length > 0 ? Math.min(...prices) : srv.basePrice;
                  const varies =
                    prices.length > 1 && Math.min(...prices) !== Math.max(...prices);

                  return (
                    <button
                      key={srv.id}
                      type="button"
                      onClick={() => {
                        setSelectedServiceId(srv.id);
                        setSelectedSlotMinutes(null);
                        setResolvedMasterId("");
                        if (
                          selectedMasterMode !== "any" &&
                          !masterServices.some(
                            (ms) =>
                              ms.masterId === selectedMasterMode &&
                              ms.serviceId === srv.id,
                          )
                        ) {
                          setSelectedMasterMode("any");
                        }
                        setStep(2);
                      }}
                      className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition-all active:scale-[0.985] ${
                        isSelected
                          ? "border-rose-deep bg-rose-soft/35"
                          : "border-ink/8 bg-surface hover:border-rose/40"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="font-serif text-[18px] font-medium leading-snug text-ink sm:text-[19px]">
                          {srv.name}
                        </p>
                        <span className="text-[11px] text-taupe">
                          {srv.category} · {formatDuration(srv.baseDurationMinutes)}
                        </span>
                      </div>
                      <span className="shrink-0 text-[14px] font-semibold text-ink tabular-nums">
                        {varies ? "от " : ""}
                        {formatPrice(minPrice, settings.currency)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* STEP 2: Master */}
          {step === 2 && (
            <motion.div
              key="step-2"
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }}
              transition={{ duration: 0.2 }}
              className="space-y-2.5"
            >
              <button
                type="button"
                onClick={() => {
                  setSelectedMasterMode("any");
                  setSelectedSlotMinutes(null);
                  setResolvedMasterId("");
                  setStep(3);
                }}
                className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-3.5 text-left transition-all active:scale-[0.985] ${
                  selectedMasterMode === "any"
                    ? "border-rose-deep bg-rose-soft/40"
                    : "border-ink/10 bg-surface hover:border-rose/40"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ink text-ivory">
                    <Sparkles className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-[14px] font-semibold text-ink">
                      Любой свободный мастер
                    </p>
                    <p className="text-[11px] text-taupe">
                      Максимум свободных окон
                    </p>
                  </div>
                </div>
                <span className="shrink-0 text-[13px] font-semibold text-ink tabular-nums">
                  от {formatPrice(minMasterPrice, settings.currency)}
                </span>
              </button>

              {eligibleMasters.map(({ master, price, durationMinutes }) => {
                const isSelected = selectedMasterMode === master.id;
                return (
                  <button
                    key={master.id}
                    type="button"
                    onClick={() => {
                      setSelectedMasterMode(master.id);
                      setSelectedSlotMinutes(null);
                      setResolvedMasterId(master.id);
                      setStep(3);
                    }}
                    className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-3 text-left transition-all active:scale-[0.985] ${
                      isSelected
                        ? "border-rose-deep bg-rose-soft/35"
                        : "border-ink/8 bg-surface hover:border-rose/40"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full bg-linen">
                        <Image
                          src={master.avatarUrl}
                          alt={master.name}
                          fill
                          sizes="44px"
                          className="object-cover object-top"
                        />
                      </div>
                      <div>
                        <p className="font-serif text-[19px] font-medium leading-tight text-ink">
                          {master.name}
                        </p>
                        <p className="text-[11px] text-taupe">
                          {master.role} · {formatDuration(durationMinutes)}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 text-[14px] font-semibold text-ink tabular-nums">
                      {formatPrice(price, settings.currency)}
                    </span>
                  </button>
                );
              })}
            </motion.div>
          )}

          {/* STEP 3: Date & Slot (Zero-CLS 12-pill Skeleton Grid) */}
          {step === 3 && (
            <motion.div
              key="step-3"
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }}
              transition={{ duration: 0.2 }}
              className="min-w-0 space-y-3.5"
            >
              <div className="relative flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => scrollDates(-1)}
                  aria-label="Предыдущие даты"
                  className="hidden h-9 w-8 shrink-0 items-center justify-center rounded-full border border-ink/10 bg-surface text-taupe transition-colors hover:border-rose-deep hover:text-ink active:scale-95 sm:inline-flex"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>

                <div className="relative min-w-0 flex-1">
                  <div
                    ref={dateTrackRef}
                    className="no-scrollbar flex w-full min-w-0 gap-1.5 overflow-x-auto pb-1 pr-5 touch-pan-x"
                  >
                    {dateChoices.map((dateStr, idx) => {
                      const active = selectedDate === dateStr;
                      const dayNum = dateStr.slice(8, 10);
                      const dow = idx === 0 ? "сег" : getWeekdayShort(dateStr);
                      return (
                        <button
                          key={dateStr}
                          type="button"
                          onClick={() => {
                            setSelectedDate(dateStr);
                            setSelectedSlotMinutes(null);
                            setResolvedMasterId("");
                          }}
                          className={`flex min-h-[58px] min-w-[50px] shrink-0 flex-col items-center justify-center rounded-2xl border px-2.5 py-1.5 transition-all active:scale-[0.96] ${
                            active
                              ? "border-ink bg-ink text-ivory shadow-xs"
                              : "border-ink/10 bg-surface text-ink hover:border-rose/40"
                          }`}
                        >
                          <span
                            className={`text-[10px] font-semibold uppercase ${
                              active ? "text-ivory/75" : "text-taupe"
                            }`}
                          >
                            {dow}
                          </span>
                          <span className="mt-0.5 text-[16px] font-semibold tabular-nums">
                            {dayNum}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 right-0 w-7 bg-gradient-to-l from-ivory via-ivory/75 to-transparent"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => scrollDates(1)}
                  aria-label="Следующие даты"
                  className="hidden h-9 w-8 shrink-0 items-center justify-center rounded-full border border-ink/10 bg-surface text-taupe transition-colors hover:border-rose-deep hover:text-ink active:scale-95 sm:inline-flex"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              {slotsLoading ? (
                <div
                  aria-busy="true"
                  aria-label="Загрузка свободных окон"
                  className="grid grid-cols-3 gap-2 sm:grid-cols-4"
                >
                  {Array.from({ length: 12 }).map((_, i) => (
                    <div
                      key={i}
                      className="h-[46px] animate-pulse rounded-2xl border border-ink/6 bg-linen/80"
                      style={{ animationDelay: `${(i % 4) * 75}ms` }}
                    />
                  ))}
                </div>
              ) : slotsError ? (
                <div className="flex items-center gap-2 rounded-2xl border border-danger/20 bg-danger-soft p-4 text-[13px] text-danger">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{slotsError}</span>
                </div>
              ) : slots.length === 0 ? (
                <div className="rounded-2xl border border-ink/8 bg-surface p-5 text-center">
                  <p className="text-[14px] font-medium text-ink">
                    На {formatRussianDate(selectedDate)} окон нет
                  </p>
                  <p className="mt-1 text-[12px] text-taupe">
                    Выберите другой день или режим «Любой свободный мастер».
                  </p>
                </div>
              ) : (
                <div className="space-y-3.5">
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                    {slots.map((slot) => {
                      const active = selectedSlotMinutes === slot.startMinutes;
                      return (
                        <button
                          key={slot.startMinutes}
                          type="button"
                          onClick={() => handleSelectSlot(slot)}
                          className={`flex min-h-[46px] flex-col items-center justify-center rounded-2xl border px-2 py-1.5 transition-all active:scale-[0.96] ${
                            active
                              ? "border-rose-deep bg-rose-deep text-white shadow-[0_8px_18px_-8px_rgba(166,101,117,0.65)]"
                              : "border-ink/10 bg-surface text-ink hover:border-rose/50"
                          }`}
                        >
                          <span className="text-[14px] font-semibold tabular-nums">
                            {slot.time}
                          </span>
                          {selectedMasterMode === "any" && (
                            <span
                              className={`text-[10px] ${
                                active ? "text-white/85" : "text-taupe"
                              }`}
                            >
                              {slot.availableMasters.length === 1
                                ? slot.availableMasters[0]?.masterName.split(" ")[0]
                                : `${slot.availableMasters.length} маст.`}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {activeSlotObj && selectedMasterMode === "any" && (
                    <div className="space-y-2 rounded-2xl border border-ink/8 bg-surface p-3.5">
                      <p className="text-[12px] font-semibold text-ink">
                        Мастер на {activeSlotObj.time}:
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {activeSlotObj.availableMasters.map((cand) => {
                          const picked = chosenCandidate?.masterId === cand.masterId;
                          return (
                            <button
                              key={cand.masterId}
                              type="button"
                              onClick={() => setResolvedMasterId(cand.masterId)}
                              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] font-medium transition-colors active:scale-[0.97] ${
                                picked
                                  ? "border-ink bg-ink text-ivory"
                                  : "border-ink/12 bg-ivory text-ink hover:border-rose/40"
                              }`}
                            >
                              <span>{cand.masterName}</span>
                              <span className="opacity-75 tabular-nums">
                                {formatPrice(cand.price, settings.currency)}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {activeSlotObj && chosenCandidate && (
                    <button
                      type="button"
                      onClick={() => setStep(4)}
                      className="btn-luxury flex min-h-[48px] w-full items-center justify-center rounded-full bg-ink px-6 text-[14px] font-semibold text-ivory transition-colors hover:bg-rose-deep"
                    >
                      Продолжить · {activeSlotObj.time}
                    </button>
                  )}
                </div>
              )}
            </motion.div>
          )}

          {/* STEP 4: Client Details */}
          {step === 4 && (
            <motion.form
              key="step-4"
              onSubmit={handleSubmit}
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }}
              transition={{ duration: 0.2 }}
              className="space-y-3.5"
            >
              {!showInlineTicket && selectedService && activeSlotObj && chosenCandidate && (
                <div className="relative overflow-hidden rounded-[22px] border border-ink/10 bg-linen/70 p-4">
                  <div className="flex items-center justify-between gap-2 text-[12px] text-taupe">
                    <span>
                      {formatRussianDate(selectedDate)} · {activeSlotObj.time}
                    </span>
                    <span className="flex items-center gap-1.5 font-semibold text-ink tabular-nums">
                      {promoFirstVisit && (
                        <span className="text-[11px] font-normal text-taupe line-through">
                          {formatPrice(chosenCandidate.price, settings.currency)}
                        </span>
                      )}
                      <AnimatePresence mode="popLayout" initial={false}>
                        <motion.span
                          key={effectiveSlotPrice}
                          initial={{ y: 8, opacity: 0 }}
                          animate={{ y: 0, opacity: 1 }}
                          exit={{ y: -8, opacity: 0 }}
                          transition={{ duration: 0.16 }}
                          className={promoFirstVisit ? "text-rose-deep" : undefined}
                        >
                          {formatPrice(effectiveSlotPrice, settings.currency)}
                        </motion.span>
                      </AnimatePresence>
                    </span>
                  </div>
                  <p className="mt-1 font-serif text-[19px] font-medium text-ink">
                    {selectedService.name}
                  </p>
                  <p className="text-[12px] text-taupe">
                    Мастер: {chosenCandidate.masterName}
                  </p>
                </div>
              )}

              <div className="space-y-3.5 rounded-[22px] border border-ink/8 bg-surface p-4.5">
                <div className="sr-only" aria-hidden="true">
                  <label htmlFor="booking-website">Website</label>
                  <input
                    id="booking-website"
                    name="website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={honeypot}
                    onChange={(e) => setHoneypot(e.target.value)}
                  />
                </div>
                <div>
                  <label
                    htmlFor="booking-client-name"
                    className="mb-1 block text-[12px] font-semibold text-ink"
                  >
                    Ваше имя
                  </label>
                  <input
                    id="booking-client-name"
                    type="text"
                    autoComplete="name"
                    required
                    placeholder="Например, Анастасия"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    className="h-11 w-full rounded-[12px] border border-ink/12 bg-ivory px-3.5 text-[14px] text-ink placeholder:text-taupe/60 transition-colors focus:border-rose-deep focus:bg-surface focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="booking-client-phone"
                    className="mb-1 block text-[12px] font-semibold text-ink"
                  >
                    Номер телефона
                  </label>
                  <input
                    id="booking-client-phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    required
                    placeholder="+7 (___) ___-__-__"
                    value={clientPhone}
                    onChange={(e) =>
                      setClientPhone(formatRussianPhoneInput(e.target.value))
                    }
                    className="h-11 w-full rounded-[12px] border border-ink/12 bg-ivory px-3.5 text-[14px] text-ink placeholder:text-taupe/60 transition-colors focus:border-rose-deep focus:bg-surface focus:outline-none tabular-nums"
                  />
                </div>

                <label className="flex cursor-pointer items-center gap-2.5 text-[13px] text-ink">
                  <LuxuryCheckbox
                    checked={promoFirstVisit}
                    onChange={setPromoFirstVisit}
                  />
                  <span>Применить скидку −15% на первый визит</span>
                </label>

                <div className="rounded-[12px] border border-ink/8 bg-linen/50 px-3.5 py-2.5">
                  <label className="flex cursor-pointer items-start gap-2.5 text-[12px] leading-snug text-taupe">
                    <LuxuryCheckbox
                      checked={consentAccepted}
                      onChange={(next) => {
                        setConsentAccepted(next);
                        if (next) setFormError(null);
                      }}
                      alignTop
                    />
                    <span>
                      Я даю{" "}
                      <button
                        type="button"
                        onClick={() => onOpenLegal?.("consent")}
                        className="font-medium text-ink underline decoration-ink/30 underline-offset-2 hover:text-rose-deep"
                      >
                        согласие на обработку персональных данных
                      </button>{" "}
                      и принимаю условия{" "}
                      <button
                        type="button"
                        onClick={() => onOpenLegal?.("privacy")}
                        className="font-medium text-ink underline decoration-ink/30 underline-offset-2 hover:text-rose-deep"
                      >
                        политики конфиденциальности
                      </button>
                      .
                    </span>
                  </label>
                </div>

                {formError && (
                  <div className="flex items-center gap-2 rounded-[12px] bg-danger-soft px-3.5 py-2.5 text-[13px] text-danger">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-luxury flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full bg-rose-deep px-6 text-[14px] font-semibold text-white transition-all hover:bg-ink disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Оформляем...</span>
                    </>
                  ) : (
                    <>
                      <Check className="h-4 w-4" />
                      <span>Отправить заявку</span>
                    </>
                  )}
                </button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </div>

      {/* Desktop Perforated Boutique Invitation Ticket */}
      {showInlineTicket && (
        <aside className="hidden lg:col-span-5 lg:block">
          <div className="sticky top-4 overflow-hidden rounded-[24px] border border-ink/10 bg-linen/75 p-5 shadow-[0_14px_34px_-24px_rgba(31,26,24,0.22),inset_0_1px_0_rgba(255,255,255,0.85)]">
            <div className="flex items-center justify-between border-b border-ink/8 pb-3">
              <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-taupe">
                Ваш визит
              </span>
              {promoFirstVisit ? (
                <span className="rounded-full bg-rose-soft px-2.5 py-0.5 text-[11px] font-semibold text-rose-deep">
                  Первый визит −15%
                </span>
              ) : (
                <span className="rounded-full bg-surface px-2.5 py-0.5 text-[11px] font-medium text-taupe">
                  Без регистрации
                </span>
              )}
            </div>

            <div className="mt-4 space-y-3.5">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-taupe">
                  Услуга
                </p>
                <p className="mt-0.5 font-serif text-[21px] font-medium leading-snug text-ink">
                  {selectedService?.name ?? "Выберите услугу"}
                </p>
                {selectedService && (
                  <p className="mt-0.5 inline-flex items-center gap-1 text-[12px] text-taupe">
                    <Clock className="h-3 w-3" />
                    {formatDuration(
                      chosenCandidate?.durationMinutes ??
                        selectedService.baseDurationMinutes,
                    )}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-3 rounded-[14px] border border-ink/6 bg-surface p-3">
                {previewMaster ? (
                  <>
                    <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full bg-linen">
                      <Image
                        src={previewMaster.avatarUrl}
                        alt={previewMaster.name}
                        fill
                        sizes="44px"
                        className="object-cover object-top"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-semibold text-ink">
                        {previewMaster.name}
                      </p>
                      <p className="truncate text-[11px] text-taupe">
                        {previewMaster.role}
                      </p>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-linen text-taupe">
                      <User className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-[13px] font-medium text-ink">
                        {selectedMasterMode === "any"
                          ? "Любой свободный мастер"
                          : "Мастер не выбран"}
                      </p>
                      <p className="text-[11px] text-taupe">
                        Уточнится при выборе слота
                      </p>
                    </div>
                  </>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-[14px] border border-ink/6 bg-surface p-3">
                  <p className="flex items-center gap-1 text-[11px] text-taupe">
                    <Calendar className="h-3 w-3" />
                    Дата
                  </p>
                  <p className="mt-1 text-[13px] font-semibold text-ink">
                    {formatRussianDate(selectedDate)}
                  </p>
                </div>
                <div className="rounded-[14px] border border-ink/6 bg-surface p-3">
                  <p className="flex items-center gap-1 text-[11px] text-taupe">
                    <Clock className="h-3 w-3" />
                    Время
                  </p>
                  <p className="mt-1 text-[13px] font-semibold text-ink tabular-nums">
                    {activeSlotObj ? activeSlotObj.time : "—"}
                  </p>
                </div>
              </div>

              {/* Boutique Ticket Perforation Divider */}
              <div
                aria-hidden="true"
                className="relative -mx-5 my-1 flex items-center"
              >
                <span className="h-5 w-2.5 rounded-r-full border-y border-r border-ink/10 bg-ivory" />
                <span className="mx-2 flex-1 border-t border-dashed border-ink/15" />
                <span className="h-5 w-2.5 rounded-l-full border-y border-l border-ink/10 bg-ivory" />
              </div>

              <div className="flex items-center justify-between pt-0.5">
                <span className="text-[13px] text-taupe">
                  {promoFirstVisit ? "Со скидкой −15%" : "Стоимость"}
                </span>
                <span className="flex items-baseline gap-2 text-[21px] font-semibold text-ink tabular-nums">
                  {selectedService ? (
                    <>
                      {promoFirstVisit && (
                        <span className="text-[13px] font-normal text-taupe line-through">
                          {formatPrice(previewPrice, settings.currency)}
                        </span>
                      )}
                      <AnimatePresence mode="popLayout" initial={false}>
                        <motion.span
                          key={effectivePreviewPrice}
                          initial={{ y: 8, opacity: 0 }}
                          animate={{ y: 0, opacity: 1 }}
                          exit={{ y: -8, opacity: 0 }}
                          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                          className={promoFirstVisit ? "text-rose-deep" : undefined}
                        >
                          {`${chosenCandidate || selectedMasterMode !== "any" ? "" : "от "}${formatPrice(effectivePreviewPrice, settings.currency)}`}
                        </motion.span>
                      </AnimatePresence>
                    </>
                  ) : (
                    "—"
                  )}
                </span>
              </div>
            </div>
          </div>
        </aside>
      )}
    </div>
  );
}
