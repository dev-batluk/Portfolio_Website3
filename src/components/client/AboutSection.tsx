"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Maximize2, X } from "lucide-react";
import type { Master } from "@/lib/db/types";
import {
  CountUpMetric,
  ParallaxImageFrame,
  ScrollReveal,
  usePointerSpotlight,
} from "./MotionPrimitives";

interface AboutSectionProps {
  brand: {
    interiorImage: string;
    aboutEyebrow: string;
    aboutTitle: string;
    aboutLead: string;
    aboutChecks: ReadonlyArray<string>;
    aboutStats: ReadonlyArray<{ value: string; label: string }>;
  };
  masters: Master[];
  onBookWithMaster: (masterId: string) => void;
  onOverlayChange?: (open: boolean) => void;
  omitIds?: boolean;
}

export function AboutSection({
  brand,
  masters,
  onBookWithMaster,
  onOverlayChange,
  omitIds = false,
}: AboutSectionProps) {
  const [interiorZoom, setInteriorZoom] = useState(false);
  const [mounted, setMounted] = useState(false);
  const handleSpotlight = usePointerSpotlight();

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    onOverlayChange?.(interiorZoom);
  }, [interiorZoom, onOverlayChange]);

  useEffect(() => {
    return () => {
      onOverlayChange?.(false);
    };
  }, [onOverlayChange]);

  useEffect(() => {
    if (!interiorZoom) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setInteriorZoom(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [interiorZoom]);

  const formatYearsLabel = (years: number) => {
    if (years % 10 === 1 && years % 100 !== 11) return `${years} год`;
    if (years % 10 >= 2 && years % 10 <= 4 && (years % 100 < 10 || years % 100 >= 20)) {
      return `${years} года`;
    }
    return `${years} лет`;
  };

  return (
    <section id={omitIds ? undefined : "about"} className="scroll-mt-24">
      <div className="mx-auto max-w-[1220px] space-y-10 lg:space-y-14 lg:px-9">
        {/* Clean Elevated About Card */}
        <ScrollReveal>
          <div className="overflow-hidden rounded-[26px] border border-ink/10 bg-surface shadow-[0_18px_42px_-30px_rgba(31,26,24,0.16)]">
            <div className="grid grid-cols-1 items-center lg:grid-cols-12">
              <button
                type="button"
                onClick={() => setInteriorZoom(true)}
                aria-label="Увеличить фотографию интерьера студии"
                className="editorial-photo group relative aspect-[4/3] w-full overflow-hidden bg-linen lg:col-span-6 lg:aspect-auto lg:h-full lg:min-h-[360px]"
              >
                <ParallaxImageFrame shift={16} className="h-full w-full">
                  <Image
                    src={brand.interiorImage}
                    alt="Интерьер студии AFINA Beauty Studio"
                    fill
                    quality={90}
                    sizes="(max-width: 1024px) 100vw, 600px"
                    className="editorial-photo-img object-cover group-hover:scale-[1.03]"
                  />
                </ParallaxImageFrame>
                <span className="absolute bottom-3.5 right-3.5 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/80 bg-surface/90 text-ink shadow-sm backdrop-blur-sm transition-transform group-hover:scale-105">
                  <Maximize2 className="h-4 w-4" />
                </span>
              </button>

              <div className="space-y-5 p-6 sm:p-8 lg:col-span-6 lg:p-10">
                <div className="space-y-2.5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-rose-deep">
                    {brand.aboutEyebrow}
                  </p>
                  <h2 className="font-serif text-[28px] font-normal leading-[1.1] text-ink sm:text-[36px]">
                    {brand.aboutTitle}
                  </h2>
                  <p className="text-[14px] leading-relaxed text-taupe sm:text-[15px]">
                    {brand.aboutLead}
                  </p>
                </div>

                <ul className="space-y-2.5 text-[14px] text-ink">
                  {brand.aboutChecks.map((line) => (
                    <li key={line} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-rose-deep" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <dl className="grid grid-cols-3 divide-x divide-ink/8 border-t border-ink/8 bg-ivory/65">
              {brand.aboutStats.map((stat) => (
                <div key={stat.label} className="px-3 py-4 text-center sm:px-6 sm:py-5">
                  <dt className="font-serif text-[26px] font-medium leading-none text-ink sm:text-[34px] tabular-nums">
                    <CountUpMetric value={stat.value} />
                  </dt>
                  <dd className="mt-1 text-[11px] text-taupe sm:text-[13px]">
                    {stat.label}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </ScrollReveal>

        {/* 4 Masters — Vertical Editorial Portrait Cards */}
        <div
          id={omitIds ? undefined : "masters"}
          className="scroll-mt-24 space-y-5"
        >
          <ScrollReveal>
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-rose-deep">
                  КОМАНДА
                </p>
                <h2 className="mt-1 font-serif text-[28px] font-normal leading-tight text-ink sm:text-[36px]">
                  Четыре <em className="italic">мастера</em> студии
                </h2>
              </div>
              <p className="text-[13px] text-taupe">
                Опытные специалисты по каждому направлению
              </p>
            </div>
          </ScrollReveal>

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-5">
            {masters.slice(0, 4).map((master, idx) => (
              <ScrollReveal key={master.id} delay={idx * 0.06} yOffset={16}>
                <article
                  onPointerMove={handleSpotlight}
                  className="spotlight-card group flex h-full flex-col justify-between overflow-hidden rounded-[22px] border border-ink/10 bg-surface shadow-[0_12px_28px_-24px_rgba(31,26,24,0.2)] transition-all duration-300 hover:-translate-y-1 hover:border-rose/45 hover:shadow-[0_22px_42px_-22px_rgba(31,26,24,0.24)]"
                >
                  <div className="editorial-photo relative aspect-[4/4.5] w-full overflow-hidden rounded-t-[21px] bg-linen">
                    <Image
                      src={master.avatarUrl}
                      alt={master.name}
                      fill
                      quality={90}
                      sizes="(max-width: 1024px) 50vw, 280px"
                      className="editorial-photo-img object-cover object-top group-hover:scale-[1.05]"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-14 bg-gradient-to-t from-surface/92 via-surface/25 to-transparent"
                    />
                    <span className="absolute left-2.5 top-2.5 z-10 inline-flex items-center rounded-full border border-white/75 bg-surface/85 px-2.5 py-0.5 text-[10px] font-semibold text-ink shadow-sm backdrop-blur-md tabular-nums sm:left-3 sm:top-3 sm:py-1 sm:text-[11px]">
                      {formatYearsLabel(master.experienceYears)}
                      <span className="hidden sm:inline">&nbsp;опыта</span>
                    </span>
                  </div>

                  <div className="relative z-10 flex flex-1 flex-col justify-between p-3 sm:p-4">
                    <div>
                      <h3 className="font-serif text-[18px] font-medium leading-tight text-ink sm:text-[22px]">
                        {master.name}
                      </h3>
                      <p className="mt-0.5 text-[11px] font-medium text-rose-deep sm:text-[12px]">
                        {master.role}
                      </p>
                      <p className="mt-1.5 hidden text-[12px] leading-snug text-taupe sm:block">
                        {master.bio}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onBookWithMaster(master.id)}
                      className="mt-3 min-h-[38px] w-full rounded-full border border-ink/15 bg-ivory px-3 text-[12px] font-semibold text-ink transition-all duration-200 group-hover:border-rose/45 group-hover:bg-rose-soft/50 group-hover:text-rose-deep hover:!border-ink hover:!bg-ink hover:!text-ivory active:scale-[0.975]"
                    >
                      Записаться
                    </button>
                  </div>
                </article>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </div>

      {/* Interior Lightbox (portaled out of depth-scaled ancestor) */}
      {mounted &&
        createPortal(
          <AnimatePresence>
            {interiorZoom && (
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-label="Фотография интерьера студии"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setInteriorZoom(false)}
                className="fixed inset-0 z-50 flex items-center justify-center bg-ink/55 p-4 backdrop-blur-sm"
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.96, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: 10 }}
                  transition={{ type: "spring", stiffness: 320, damping: 28 }}
                  onClick={(e) => e.stopPropagation()}
                  className="relative w-full max-w-3xl overflow-hidden rounded-[26px] border border-ink/10 bg-surface shadow-2xl"
                >
                  <div className="editorial-photo relative aspect-[4/3] w-full">
                    <Image
                      src={brand.interiorImage}
                      alt="Интерьер студии AFINA"
                      fill
                      sizes="768px"
                      className="editorial-photo-img object-cover"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setInteriorZoom(false)}
                    aria-label="Закрыть фото"
                    className="touch-hit-expand absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-surface/90 text-ink shadow transition-transform hover:scale-105 active:scale-95"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </section>
  );
}
