"use client";

import { useRef } from "react";
import Image from "next/image";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowDown, Star } from "lucide-react";
import {
  AnimatedArrow,
  MagneticButton,
  StudioStatusPill,
  usePointerSpotlight,
} from "./MotionPrimitives";

interface DesktopHeroProps {
  badge: string;
  displayTitle: string;
  displayScript: string;
  offer: string;
  heroImage: string;
  timezone?: string;
  onBookClick: () => void;
}

export function DesktopHero({
  badge,
  displayTitle,
  displayScript,
  offer,
  heroImage,
  timezone = "Europe/Moscow",
  onBookClick,
}: DesktopHeroProps) {
  const heroRef = useRef<HTMLElement>(null);
  const shouldReduceMotion = useReducedMotion();
  const handleSpotlight = usePointerSpotlight();

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const portraitY = useTransform(
    scrollYProgress,
    [0, 1],
    shouldReduceMotion ? [0, 0] : [0, 40],
  );
  const haloScale = useTransform(
    scrollYProgress,
    [0, 1],
    shouldReduceMotion ? [1, 1] : [1, 1.07],
  );
  const badgeY = useTransform(
    scrollYProgress,
    [0, 1],
    shouldReduceMotion ? [0, 0] : [0, 18],
  );

  return (
    <section
      ref={heroRef}
      id="top"
      className="relative hidden min-h-[min(680px,calc(100vh-4.5rem))] items-center overflow-hidden border-b border-ink/8 bg-ivory lg:flex"
    >
      <div className="mx-auto grid w-full max-w-[1220px] grid-cols-12 items-center gap-8 px-9 py-10">
        {/* Left Column */}
        <div className="col-span-6 space-y-5 pr-6">
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-wrap items-center gap-2.5"
          >
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-rose-deep">
              {badge}
            </p>
            <StudioStatusPill timezone={timezone} />
          </motion.div>

          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
          >
            <h1 className="font-serif text-[78px] font-normal leading-[0.88] tracking-[0.06em] text-ink xl:text-[90px]">
              {displayTitle}
            </h1>
            <p className="font-script -mt-1 pl-1.5 text-[58px] leading-none text-rose xl:text-[66px]">
              {displayScript}
            </p>
          </motion.div>

          <motion.p
            initial={shouldReduceMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-md text-[16px] leading-[1.65] text-taupe"
          >
            {offer}
          </motion.p>

          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-wrap items-center gap-3.5 pt-2"
          >
            <MagneticButton strength={3.5}>
              <button
                type="button"
                onClick={onBookClick}
                onPointerMove={handleSpotlight}
                className="btn-luxury spotlight-btn group inline-flex h-13 items-center gap-2.5 rounded-full bg-rose-deep px-7 text-[14px] font-semibold text-white shadow-[0_14px_28px_-10px_rgba(166,101,117,0.6),inset_0_1px_0_rgba(255,255,255,0.3)] hover:bg-ink active:shadow-[0_6px_14px_-6px_rgba(31,26,24,0.45)]"
              >
                <span className="relative z-10">Записаться на визит</span>
                <AnimatedArrow className="relative z-10 h-4 w-4" />
              </button>
            </MagneticButton>

            <a
              href="#services"
              className="group inline-flex h-13 items-center gap-2 rounded-full border border-ink/15 bg-surface/85 px-6 text-[14px] font-medium text-ink shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] transition-all duration-200 hover:-translate-y-0.5 hover:border-rose-deep/60 hover:bg-surface active:translate-y-0 active:scale-[0.975]"
            >
              <span>Меню процедур</span>
              <ArrowDown className="h-4 w-4 text-taupe transition-transform duration-200 group-hover:translate-y-0.5 group-hover:text-rose-deep" />
            </a>
          </motion.div>
        </div>

        {/* Right Portrait with Crisp Editorial Blush Disk + Orbital Star + Depth Card */}
        <div className="relative col-span-6 flex h-[545px] items-end justify-center xl:h-[585px]">
          {/* Secondary drifting champagne aura */}
          <div
            aria-hidden="true"
            className="animate-halo-drift pointer-events-none absolute -right-4 top-6 h-[340px] w-[340px] rounded-full"
            style={{
              background:
                "radial-gradient(circle, rgba(243, 236, 226, 0.9) 0%, rgba(250, 248, 245, 0) 70%)",
            }}
          />

          {/* Crisp Editorial Pastel Disk (ref/33.jpg inspired) */}
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
            aria-hidden="true"
            className="animate-halo-breathe absolute bottom-5 h-[430px] w-[430px] rounded-full xl:h-[475px] xl:w-[475px]"
            style={{
              scale: haloScale,
              background:
                "radial-gradient(circle at 46% 38%, rgba(252, 233, 239, 0.96) 0%, rgba(245, 221, 228, 0.84) 64%, rgba(242, 212, 221, 0.56) 100%)",
              boxShadow:
                "0 26px 60px -36px rgba(166, 101, 117, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.85)",
            }}
          >
            {/* Inner 1px concentric architectural ring */}
            <div className="absolute inset-5 rounded-full border border-white/85" />

            {/* Subtle slow orbital ring with AFINA 4-point star */}
            <div className="animate-orbit-slow absolute -inset-3 rounded-full border border-rose/22">
              <svg
                width="14"
                height="14"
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

          {/* Portrait rising slightly above the disk top arc for editorial depth */}
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            style={{ y: portraitY }}
            className="relative z-10 h-full w-full max-w-[465px]"
          >
            <Image
              src={heroImage}
              alt="AFINA Beauty Studio"
              fill
              priority
              sizes="(min-width: 1024px) 465px, 100vw"
              className="object-contain object-bottom drop-shadow-[0_24px_34px_rgba(31,26,24,0.12)]"
              style={{
                WebkitMaskImage:
                  "linear-gradient(to bottom, black 78%, transparent 99%)",
                maskImage:
                  "linear-gradient(to bottom, black 78%, transparent 99%)",
              }}
            />
          </motion.div>

          {/* Refined Floating Glass Social-Proof Pill with secondary parallax */}
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.32, ease: [0.22, 1, 0.36, 1] }}
            style={{ y: badgeY }}
            className="absolute bottom-11 left-2 z-20 inline-flex items-center gap-2 rounded-full border border-white/85 bg-surface/84 px-3.5 py-2 text-[12px] text-ink shadow-[0_14px_30px_-16px_rgba(31,26,24,0.22)] backdrop-blur-md xl:left-6"
          >
            <Star className="h-3.5 w-3.5 fill-champagne text-champagne" />
            <span className="font-semibold tabular-nums">4.9</span>
            <span className="h-3 w-px bg-ink/15" />
            <span className="text-taupe">Патриаршие пруды</span>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
