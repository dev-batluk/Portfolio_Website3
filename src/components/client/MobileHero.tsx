"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { BrandLogo } from "./BrandLogo";

interface MobileHeroProps {
  badge: string;
  displayTitle: string;
  displayScript: string;
  offer: string;
  heroImage: string;
  onBook: () => void;
  onExplore: () => void;
}

export function MobileHero({
  badge,
  displayTitle,
  displayScript,
  offer,
  heroImage,
  onBook,
  onExplore,
}: MobileHeroProps) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <section className="relative flex min-h-dvh w-full flex-col justify-between overflow-hidden bg-ivory px-5 pb-7 pt-5">
      {/* Crisp editorial pastel disk + 1px inner ring + slow orbital star */}
      <motion.div
        initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
        aria-hidden="true"
        className="animate-halo-breathe pointer-events-none absolute -right-12 top-14 h-[365px] w-[365px] rounded-full"
        style={{
          background:
            "radial-gradient(circle at 46% 38%, rgba(252, 233, 239, 0.96) 0%, rgba(245, 221, 228, 0.82) 64%, rgba(242, 212, 221, 0.45) 100%)",
          boxShadow: "inset 0 1px 0 rgba(255, 255, 255, 0.85)",
        }}
      >
        <div className="absolute inset-4 rounded-full border border-white/80" />
        <div className="animate-orbit-slow absolute -inset-2.5 rounded-full border border-rose/20">
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2"
          >
            <path
              d="M12 2C13.1 7.6 16.4 10.9 22 12C16.4 13.1 13.1 16.4 12 22C10.9 16.4 7.6 13.1 2 12C7.6 10.9 10.9 7.6 12 2Z"
              fill="#F6E6EA"
              stroke="#A66575"
              strokeWidth="1.5"
            />
          </svg>
        </div>
      </motion.div>

      {/* Top Brand Bar */}
      <motion.header
        initial={shouldReduceMotion ? false : { opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="relative z-20 flex items-center justify-between"
      >
        <motion.div layoutId="mobile-brand-logo">
          <BrandLogo />
        </motion.div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-ink/10 bg-surface/85 px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-ink shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] backdrop-blur-md">
          <span className="relative flex h-1.5 w-1.5">
            <span className="animate-status-pulse absolute inset-0 rounded-full bg-rose-deep" />
            <span className="relative h-1.5 w-1.5 rounded-full bg-rose-deep" />
          </span>
          Москва
        </span>
      </motion.header>

      {/* Portrait Composition (face & gaze unobstructed in upper/mid plane) */}
      <motion.div
        initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none absolute inset-x-0 top-14 bottom-[26%] z-10 flex items-end justify-end sm:justify-center"
      >
        <div className="relative h-full w-full max-w-[440px]">
          <Image
            src={heroImage}
            alt="AFINA Beauty Studio"
            fill
            priority
            sizes="(max-width: 768px) 100vw, 440px"
            className="object-contain object-bottom scale-[1.06] translate-x-4"
            style={{
              WebkitMaskImage:
                "linear-gradient(to bottom, black 64%, transparent 98%)",
              maskImage:
                "linear-gradient(to bottom, black 64%, transparent 98%)",
            }}
          />
        </div>
      </motion.div>

      {/* Silky bottom ivory veil guaranteeing crisp contrast for typography and thumb-zone CTA */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[56%]"
        style={{
          background:
            "linear-gradient(to top, #FAF8F5 54%, rgba(250, 248, 245, 0.92) 74%, rgba(250, 248, 245, 0) 100%)",
        }}
      />

      {/* Bottom Content + Thumb-Zone Actions (strictly preserving sketch flow) */}
      <motion.div
        initial={shouldReduceMotion ? false : { opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-20 mt-auto flex flex-col gap-5 pt-16"
      >
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-rose/25 bg-surface/88 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-rose-deep shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] backdrop-blur-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-rose-deep" />
            {badge}
          </div>

          <div className="pt-1">
            <h1 className="font-serif text-[54px] font-normal leading-[0.9] tracking-[0.06em] text-ink">
              {displayTitle}
            </h1>
            <p className="font-script -mt-0.5 pl-1 text-[40px] leading-none text-rose-deep">
              {displayScript}
            </p>
          </div>

          <p className="max-w-[330px] pt-1 text-[14px] leading-relaxed text-taupe">
            {offer}
          </p>
        </div>

        {/* Bottom CTA pair: Pill "Записаться" + Circular "→" */}
        <div className="flex items-center gap-3 pt-1">
          <button
            type="button"
            onClick={onBook}
            className="btn-luxury flex h-14 flex-1 items-center justify-center gap-2.5 rounded-full bg-ink px-6 text-[15px] font-medium tracking-[0.02em] text-ivory shadow-[0_16px_32px_-12px_rgba(31,26,24,0.48),inset_0_1px_0_rgba(255,255,255,0.18)] active:scale-[0.975]"
          >
            <span>Записаться</span>
          </button>

          <button
            type="button"
            onClick={onExplore}
            aria-label="Перейти к работам, услугам и информации о студии"
            className="group relative flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-ink/15 bg-surface/95 text-ink shadow-[0_10px_24px_-12px_rgba(31,26,24,0.24),inset_0_1px_0_rgba(255,255,255,0.92)] backdrop-blur-md transition-all hover:border-rose/55 hover:bg-rose-soft/45 active:scale-[0.95]"
          >
            <span
              aria-hidden="true"
              className="animate-ring-invite pointer-events-none absolute inset-0 rounded-full border border-rose-deep/45"
            />
            <ArrowRight className="relative z-10 h-5 w-5 transition-transform duration-200 group-hover:translate-x-0.5" />
          </button>
        </div>

        <p className="text-center text-[11px] tracking-[0.04em] text-taupe/80">
          Нажмите <span className="font-medium text-ink">→</span> чтобы посмотреть работы, цены и мастеров
        </p>
      </motion.div>
    </section>
  );
}
