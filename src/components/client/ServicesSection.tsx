"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import { Search, X } from "lucide-react";
import type { DirectionCardItem } from "@/config/studio.config";
import type { Master, MasterService, Service } from "@/lib/db/types";
import { formatDuration, formatPrice } from "@/lib/time";
import {
  AnimatedArrow,
  AnimatedDivider,
  ScrollReveal,
  usePointerSpotlight,
} from "./MotionPrimitives";

interface ServicesSectionProps {
  categories: string[];
  directions: DirectionCardItem[];
  services: Service[];
  masters: Master[];
  masterServices: MasterService[];
  currency: string;
  onSelectService: (serviceId: string) => void;
  omitIds?: boolean;
}

export function ServicesSection({
  categories,
  directions,
  services,
  masters,
  masterServices,
  currency,
  onSelectService,
  omitIds = false,
}: ServicesSectionProps) {
  const [selectedTab, setSelectedTab] = useState<string>("Популярное");
  const [searchQuery, setSearchQuery] = useState("");
  const [hoveredServiceId, setHoveredServiceId] = useState<string | null>(null);
  const shouldReduceMotion = useReducedMotion();
  const handleSpotlight = usePointerSpotlight();

  const tabs = ["Популярное", "Все", ...categories];

  const masterById = useMemo(() => {
    const map = new Map<string, Master>();
    for (const m of masters) {
      map.set(m.id, m);
    }
    return map;
  }, [masters]);

  const getMinEntry = (service: Service) => {
    const entries = masterServices.filter((ms) => ms.serviceId === service.id);
    if (entries.length === 0) {
      return { price: service.basePrice, leadMaster: null as Master | null };
    }
    let best = entries[0]!;
    for (const entry of entries) {
      if (entry.price < best.price) {
        best = entry;
      }
    }
    return {
      price: best.price,
      leadMaster: masterById.get(best.masterId) ?? null,
    };
  };

  const getCategoryMinPrice = (category: string) => {
    const catServices = services.filter((s) => s.category === category);
    if (catServices.length === 0) return 0;
    return Math.min(...catServices.map((s) => getMinEntry(s).price));
  };

  const filteredServices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      return services.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.description.toLowerCase().includes(q) ||
          s.category.toLowerCase().includes(q),
      );
    }
    if (selectedTab === "Все") {
      return services;
    }
    if (selectedTab === "Популярное") {
      const popular = services.filter((s) => s.isPopular);
      return popular.length > 0 ? popular : services.slice(0, 8);
    }
    return services.filter((s) => s.category === selectedTab);
  }, [services, selectedTab, searchQuery]);

  const handleDirectionClick = (category: string) => {
    setSearchQuery("");
    setSelectedTab(category);
    const el = document.getElementById("catalog");
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const splitPriceParts = (amount: number) => {
    const formatted = formatPrice(amount, currency);
    const idx = formatted.lastIndexOf(" ");
    if (idx === -1) return { num: formatted, cur: "" };
    return {
      num: formatted.slice(0, idx),
      cur: formatted.slice(idx + 1),
    };
  };

  return (
    <section id={omitIds ? undefined : "services"} className="scroll-mt-24">
      <div className="mx-auto max-w-[1220px] space-y-10 lg:px-9">
        {/* Heading */}
        <ScrollReveal>
          <div className="flex flex-col items-center text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-rose-deep">
              МЕНЮ ПРОЦЕДУР
            </p>
            <h2 className="mt-1.5 font-serif text-[32px] font-normal leading-[1.1] text-ink sm:text-[44px]">
              Услуги и <em className="italic">прайс</em>
            </h2>
            <AnimatedDivider />
            <p className="mt-2.5 text-[14px] text-taupe">
              Консультация мастера перед первым визитом — бесплатно.
            </p>
          </div>
        </ScrollReveal>

        {/* Part A (Desktop): 4 Visual Direction Cards */}
        <div className="hidden gap-5 lg:grid lg:grid-cols-4">
          {directions.map((dir, idx) => {
            const minPrice = getCategoryMinPrice(dir.category);
            return (
              <ScrollReveal key={dir.category} delay={idx * 0.06} yOffset={18}>
                <button
                  type="button"
                  onClick={() => handleDirectionClick(dir.category)}
                  onPointerMove={handleSpotlight}
                  className="spotlight-card group flex h-full w-full flex-col overflow-hidden rounded-[22px] border border-ink/10 bg-surface text-left shadow-[0_12px_30px_-24px_rgba(31,26,24,0.2)] transition-all duration-300 hover:-translate-y-1.5 hover:border-rose/45 hover:shadow-[0_24px_48px_-22px_rgba(31,26,24,0.24)] active:scale-[0.985]"
                >
                  <div className="editorial-photo relative aspect-[4/3] w-full overflow-hidden bg-linen">
                    <Image
                      src={dir.imageUrl}
                      alt={dir.title}
                      fill
                      quality={90}
                      sizes="300px"
                      className="editorial-photo-img object-cover group-hover:scale-[1.06]"
                    />
                  </div>
                  <div className="relative z-10 flex flex-1 flex-col justify-between p-4.5">
                    <div>
                      <h3 className="font-serif text-[23px] font-medium leading-tight text-ink">
                        {dir.title}
                      </h3>
                      <p className="mt-1.5 text-[13px] leading-snug text-taupe">
                        {dir.description}
                      </p>
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-ink/8 pt-3">
                      <span className="text-[14px] font-semibold text-rose-deep tabular-nums">
                        от {formatPrice(minPrice, currency)}
                      </span>
                      <AnimatedArrow className="h-4 w-4 text-taupe transition-colors group-hover:text-rose-deep" />
                    </div>
                  </div>
                </button>
              </ScrollReveal>
            );
          })}
        </div>

        {/* Part B: Hybrid Editorial 2-Column Spa Menu */}
        <div id={omitIds ? undefined : "catalog"} className="scroll-mt-24 space-y-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            {/* Wrapped pills — 100% visible on mobile without clipping */}
            <div
              role="tablist"
              aria-label="Категории услуг"
              className="flex flex-wrap items-center gap-1.5"
            >
              {tabs.map((tab) => {
                const active = !searchQuery.trim() && selectedTab === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setSearchQuery("");
                      setSelectedTab(tab);
                    }}
                    className={`relative min-h-[38px] rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors active:scale-[0.97] ${
                      active
                        ? "text-ivory"
                        : "border border-ink/10 bg-surface text-taupe hover:border-rose/40 hover:text-ink"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId={omitIds ? "m-srv-tab" : "d-srv-tab"}
                        transition={{ type: "spring", stiffness: 360, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-ink"
                      />
                    )}
                    <span className="relative z-10">{tab}</span>
                  </button>
                );
              })}
            </div>

            <div className="relative w-full lg:w-64">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-taupe" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Поиск процедуры..."
                aria-label="Поиск процедуры"
                className="h-10 w-full rounded-full border border-ink/10 bg-surface pl-9 pr-9 text-[13px] text-ink placeholder:text-taupe/70 transition-colors focus:border-rose-deep focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Очистить поиск"
                  className="touch-hit-expand absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-taupe hover:text-ink"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {filteredServices.length === 0 ? (
            <div className="rounded-[26px] border border-ink/8 bg-surface p-8 text-center">
              <p className="text-[14px] text-taupe">
                По запросу «{searchQuery}» ничего не найдено.
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="mt-3 rounded-full border border-ink/15 px-4 py-1.5 text-[12px] font-medium text-ink transition-colors hover:bg-linen active:scale-[0.97]"
              >
                Сбросить поиск
              </button>
            </div>
          ) : (
            <motion.div
              key={`${selectedTab}:${searchQuery.trim().toLowerCase()}`}
              initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              onMouseLeave={() => setHoveredServiceId(null)}
              className="rounded-[26px] border border-ink/10 bg-surface/95 p-2 shadow-[0_18px_42px_-30px_rgba(31,26,24,0.16),inset_0_1px_0_rgba(255,255,255,0.85)] sm:p-4"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 md:gap-x-6">
                {filteredServices.map((service, idx) => {
                  const { price, leadMaster } = getMinEntry(service);
                  const { num, cur } = splitPriceParts(price);
                  const isHovered = hoveredServiceId === service.id;

                  return (
                    <motion.article
                      key={service.id}
                      initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.24,
                        delay: shouldReduceMotion ? 0 : Math.min(idx * 0.025, 0.18),
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      onMouseEnter={() => setHoveredServiceId(service.id)}
                      className="group relative border-b border-ink/8 last:border-b-0 md:[&:nth-last-child(2)]:border-b-0"
                    >
                      {isHovered && (
                        <motion.span
                          layoutId={omitIds ? "m-srv-row-hover" : "d-srv-row-hover"}
                          transition={{ type: "spring", stiffness: 380, damping: 34 }}
                          className="pointer-events-none absolute inset-x-0 inset-y-1 hidden rounded-[16px] bg-linen/75 md:block"
                        />
                      )}

                      <div className="relative z-10 flex h-full flex-col justify-between gap-3 px-3.5 py-4 sm:px-4">
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="font-serif text-[21px] font-medium leading-tight text-ink">
                                {service.name}
                              </h3>
                              {service.isPopular && (
                                <span className="inline-flex items-center rounded-full border border-champagne/40 bg-champagne-soft px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-ink">
                                  Хит
                                </span>
                              )}
                            </div>
                            <span className="shrink-0 pt-1 text-[12px] text-taupe tabular-nums">
                              {formatDuration(service.baseDurationMinutes)}
                            </span>
                          </div>

                          <p className="text-[13px] leading-relaxed text-taupe">
                            {service.description}
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-3 pt-1">
                          <div className="flex min-w-0 items-center gap-2">
                            {leadMaster && (
                              <>
                                <div className="relative h-6 w-6 shrink-0 overflow-hidden rounded-full border border-ink/10 bg-linen">
                                  <Image
                                    src={leadMaster.avatarUrl}
                                    alt={leadMaster.name}
                                    fill
                                    sizes="24px"
                                    className="object-cover object-top"
                                  />
                                </div>
                                <span className="truncate text-[12px] text-taupe">
                                  {leadMaster.name.split(" ")[0]}
                                </span>
                              </>
                            )}
                          </div>

                          <div className="flex shrink-0 items-center gap-3">
                            <span className="text-[16px] font-semibold text-ink tabular-nums">
                              {num}
                              {cur && (
                                <span className="ml-0.5 text-[0.82em] font-normal text-taupe">
                                  {cur}
                                </span>
                              )}
                            </span>

                            <button
                              type="button"
                              onClick={() => onSelectService(service.id)}
                              className="group/btn inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-ink/15 bg-ivory/75 px-3.5 py-1.5 text-[12px] font-semibold text-rose-deep transition-all duration-200 group-hover:border-rose/45 group-hover:bg-rose-soft/65 hover:!border-rose-deep hover:!bg-rose-deep hover:!text-white active:scale-[0.96]"
                            >
                              <span>Записаться</span>
                              <AnimatedArrow className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </motion.article>
                  );
                })}
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </section>
  );
}
