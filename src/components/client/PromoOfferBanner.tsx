"use client";

import Image from "next/image";
import {
  AnimatedArrow,
  ParallaxImageFrame,
  ScrollReveal,
  usePointerSpotlight,
} from "./MotionPrimitives";

interface PromoOfferBannerProps {
  eyebrow: string;
  title: string;
  text: string;
  ctaLabel: string;
  imageUrl: string;
  onBookWithPromo: () => void;
  omitIds?: boolean;
}

export function PromoOfferBanner({
  eyebrow,
  title,
  text,
  ctaLabel,
  imageUrl,
  onBookWithPromo,
  omitIds = false,
}: PromoOfferBannerProps) {
  const handleSpotlight = usePointerSpotlight();

  return (
    <section id={omitIds ? undefined : "offer"} className="scroll-mt-24">
      <div className="mx-auto max-w-[1220px] lg:px-9">
        <ScrollReveal>
          <div
            onPointerMove={handleSpotlight}
            className="spotlight-card group relative grid grid-cols-1 overflow-hidden rounded-[26px] border border-ink/10 bg-surface shadow-[0_20px_44px_-28px_rgba(31,26,24,0.18),inset_0_1px_0_rgba(255,255,255,0.85)] lg:grid-cols-12"
          >
            {/* Periodic champagne/rose border sheen */}
            <span
              aria-hidden="true"
              className="animate-promo-sheen pointer-events-none absolute inset-y-0 left-0 z-20 w-40 bg-gradient-to-r from-transparent via-champagne/20 to-transparent"
            />

            <div className="relative z-10 flex flex-col justify-center gap-3.5 p-6 sm:p-8 lg:col-span-7 lg:p-11">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-rose-deep">
                {eyebrow}
              </p>
              <h2 className="font-serif text-[28px] font-medium leading-[1.1] text-ink sm:text-[36px]">
                {title}
              </h2>
              <p className="max-w-md text-[14px] leading-relaxed text-taupe sm:text-[15px]">
                {text}
              </p>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={onBookWithPromo}
                  onPointerMove={handleSpotlight}
                  className="btn-luxury spotlight-btn group/cta inline-flex min-h-[46px] items-center gap-2 rounded-full bg-rose-deep px-6 text-[13px] font-semibold text-white shadow-[0_12px_24px_-10px_rgba(166,101,117,0.55),inset_0_1px_0_rgba(255,255,255,0.3)] hover:bg-ink"
                >
                  <span className="relative z-10">{ctaLabel}</span>
                  <AnimatedArrow className="relative z-10 h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="editorial-photo relative lg:col-span-5">
              <ParallaxImageFrame
                shift={16}
                className="aspect-[16/9] w-full bg-linen lg:aspect-auto lg:h-full lg:min-h-[270px]"
              >
                <Image
                  src={imageUrl}
                  alt={title}
                  fill
                  quality={90}
                  sizes="(max-width: 1024px) 100vw, 520px"
                  className="editorial-photo-img object-cover"
                />
              </ParallaxImageFrame>

              <span className="absolute left-3.5 top-3.5 z-10 inline-flex items-center gap-1.5 rounded-full border border-white/75 bg-surface/86 px-3 py-1 text-[11px] font-semibold text-rose-deep shadow-[0_8px_20px_-12px_rgba(31,26,24,0.28)] backdrop-blur-md">
                <span className="h-1.5 w-1.5 rounded-full bg-rose-deep" />
                −15% · Первый визит
              </span>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
