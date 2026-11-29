"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { AnimatePresence, motion, type PanInfo } from "framer-motion";
import { ChevronLeft, ChevronRight, Maximize2, Star, X } from "lucide-react";
import type { PortfolioWork, StudioReview } from "@/config/studio.config";
import {
  AnimatedDivider,
  ScrollReveal,
  usePointerSpotlight,
} from "./MotionPrimitives";

interface GallerySectionProps {
  categories: string[];
  portfolio: PortfolioWork[];
  onBookService: (serviceId: string, masterId?: string) => void;
  onOverlayChange?: (open: boolean) => void;
  omitIds?: boolean;
}

export function GallerySection({
  categories,
  portfolio,
  onBookService,
  onOverlayChange,
  omitIds = false,
}: GallerySectionProps) {
  const [activeCategory, setActiveCategory] = useState<string>("Избранное");
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [swipeDir, setSwipeDir] = useState<1 | -1>(1);
  const [mounted, setMounted] = useState(false);
  const handleSpotlight = usePointerSpotlight();

  useEffect(() => {
    setMounted(true);
  }, []);

  const filterChips = ["Избранное", "Все", ...categories];
  const filteredWorks =
    activeCategory === "Избранное"
      ? portfolio.filter((w) => w.isFeatured).slice(0, 6)
      : activeCategory === "Все"
        ? portfolio
        : portfolio.filter((w) => w.category === activeCategory);

  const getChipCount = (chip: string) => {
    if (chip === "Избранное") return Math.min(6, portfolio.filter((w) => w.isFeatured).length);
    if (chip === "Все") return portfolio.length;
    return portfolio.filter((w) => w.category === chip).length;
  };

  const activeWork =
    lightboxIdx !== null ? (filteredWorks[lightboxIdx] ?? null) : null;

  const stepLightbox = (delta: number) => {
    if (lightboxIdx === null || filteredWorks.length === 0) return;
    setSwipeDir(delta >= 0 ? 1 : -1);
    setLightboxIdx(
      (lightboxIdx + delta + filteredWorks.length) % filteredWorks.length,
    );
  };

  const handleDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo,
  ) => {
    if (filteredWorks.length <= 1) return;
    if (info.offset.x < -55 || info.velocity.x < -300) {
      stepLightbox(1);
    } else if (info.offset.x > 55 || info.velocity.x > 300) {
      stepLightbox(-1);
    }
  };

  useEffect(() => {
    onOverlayChange?.(lightboxIdx !== null);
  }, [lightboxIdx, onOverlayChange]);

  useEffect(() => {
    return () => {
      onOverlayChange?.(false);
    };
  }, [onOverlayChange]);

  useEffect(() => {
    if (lightboxIdx === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const total = filteredWorks.length;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLightboxIdx(null);
      } else if (e.key === "ArrowLeft" && total > 1) {
        setSwipeDir(-1);
        setLightboxIdx((prev) =>
          prev === null ? null : (prev - 1 + total) % total,
        );
      } else if (e.key === "ArrowRight" && total > 1) {
        setSwipeDir(1);
        setLightboxIdx((prev) =>
          prev === null ? null : (prev + 1) % total,
        );
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [lightboxIdx, filteredWorks.length]);

  return (
    <section id={omitIds ? undefined : "gallery"} className="scroll-mt-24">
      <div className="mx-auto max-w-[1220px] space-y-6 lg:px-9">
        <ScrollReveal>
          <div className="flex flex-col items-center text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-rose-deep">
              ГАЛЕРЕЯ
            </p>
            <h2 className="mt-1.5 font-serif text-[32px] font-normal leading-[1.1] text-ink sm:text-[44px]">
              Работы и <em className="italic">результаты</em>
            </h2>
            <AnimatedDivider />
            <p className="mt-2.5 text-[14px] text-taupe">
              Нажмите на фото, чтобы рассмотреть детали или сразу записаться
            </p>
          </div>
        </ScrollReveal>

        {/* Wrapped zero-clipping category pills */}
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {filterChips.map((chip) => {
            const active = activeCategory === chip;
            const count = getChipCount(chip);
            return (
              <button
                key={chip}
                type="button"
                onClick={() => {
                  setActiveCategory(chip);
                  setLightboxIdx(null);
                }}
                className={`relative inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors active:scale-[0.97] ${
                  active
                    ? "text-ivory"
                    : "border border-ink/10 bg-surface text-taupe hover:border-rose/40 hover:text-ink"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId={omitIds ? "m-gal-tab" : "d-gal-tab"}
                    transition={{ type: "spring", stiffness: 360, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-ink"
                  />
                )}
                <span className="relative z-10">{chip}</span>
                <span
                  className={`relative z-10 rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                    active ? "bg-white/18 text-ivory" : "bg-linen text-taupe"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <motion.div
          layout
          className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3"
        >
          {filteredWorks.map((work, idx) => (
            <motion.button
              layout
              key={work.id}
              type="button"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: Math.min(idx * 0.03, 0.24) }}
              onClick={() => {
                setSwipeDir(1);
                setLightboxIdx(idx);
              }}
              onPointerMove={handleSpotlight}
              className="editorial-photo spotlight-card group relative aspect-[4/5] w-full overflow-hidden rounded-[22px] border border-ink/10 bg-linen text-left transition-shadow duration-300 hover:shadow-[0_24px_48px_-22px_rgba(31,26,24,0.28)] active:scale-[0.985]"
            >
              <Image
                src={work.imageUrl}
                alt={work.title}
                fill
                quality={90}
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 50vw, 420px"
                className="editorial-photo-img object-cover group-hover:scale-[1.05]"
              />
              <span
                aria-hidden="true"
                className="absolute right-3 top-3 z-10 hidden h-8 w-8 items-center justify-center rounded-full border border-white/75 bg-surface/90 text-ink opacity-0 shadow-sm backdrop-blur-sm transition-all duration-300 group-hover:opacity-100 lg:inline-flex"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </span>
              <span
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 z-[1] h-40 bg-gradient-to-t from-ink/88 via-ink/42 to-transparent"
              />
              <span className="absolute inset-x-0 bottom-0 z-10 flex flex-col p-3.5 text-ivory sm:p-5">
                <strong className="font-serif text-[18px] font-medium leading-tight sm:text-[22px]">
                  {work.title}
                </strong>
                <span className="mt-0.5 text-[11px] text-ivory/85 sm:text-[12px]">
                  {work.category} · {work.durationLabel}
                </span>
                <span className="mt-0 hidden h-0 overflow-hidden text-[11px] font-medium text-rose-soft opacity-0 transition-all duration-300 group-hover:mt-1.5 group-hover:h-4 group-hover:opacity-100 lg:block">
                  Смотреть и записаться →
                </span>
              </span>
            </motion.button>
          ))}
        </motion.div>
      </div>

      {/* Lightbox with Touch Drag/Swipe (portaled out of depth-scaled ancestor) */}
      {mounted &&
        createPortal(
          <AnimatePresence>
            {activeWork && (
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-label={activeWork.title}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setLightboxIdx(null)}
                className="fixed inset-0 z-50 flex items-center justify-center bg-ink/55 p-4 backdrop-blur-sm"
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.96, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: 10 }}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-md overflow-hidden rounded-[26px] border border-ink/10 bg-surface shadow-2xl"
                >
                  <div className="editorial-photo relative aspect-[4/5] w-full overflow-hidden bg-linen">
                    <AnimatePresence mode="wait" custom={swipeDir}>
                      <motion.div
                        key={activeWork.id}
                        custom={swipeDir}
                        initial={{ opacity: 0.45, x: swipeDir * 24 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0.45, x: swipeDir * -24 }}
                        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                        drag={filteredWorks.length > 1 ? "x" : false}
                        dragConstraints={{ left: 0, right: 0 }}
                        dragElastic={0.22}
                        onDragEnd={handleDragEnd}
                        className="relative h-full w-full cursor-grab active:cursor-grabbing"
                      >
                        <Image
                          src={activeWork.imageUrl}
                          alt={activeWork.title}
                          fill
                          quality={92}
                          sizes="(max-width: 640px) 95vw, 560px"
                          className="editorial-photo-img pointer-events-none object-cover"
                        />
                      </motion.div>
                    </AnimatePresence>

                    {filteredWorks.length > 1 && (
                      <span className="absolute left-3 top-3 z-10 rounded-full border border-white/75 bg-surface/90 px-2.5 py-1 text-[11px] font-semibold text-ink shadow tabular-nums backdrop-blur-sm">
                        {(lightboxIdx ?? 0) + 1} / {filteredWorks.length}
                      </span>
                    )}

                    {filteredWorks.length > 1 && (
                      <span className="pointer-events-none absolute bottom-3 left-1/2 z-10 -translate-x-1/2 rounded-full bg-ink/55 px-2.5 py-0.5 text-[10px] font-medium text-ivory/90 backdrop-blur-sm sm:hidden">
                        Свайпайте фото
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => setLightboxIdx(null)}
                      aria-label="Закрыть просмотр"
                      className="touch-hit-expand absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-surface/92 text-ink shadow transition-transform hover:scale-105 active:scale-95"
                    >
                      <X className="h-4 w-4" />
                    </button>
                    {filteredWorks.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={() => stepLightbox(-1)}
                          aria-label="Предыдущее фото"
                          className="touch-hit-expand absolute left-3 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-surface/92 text-ink shadow transition-transform hover:scale-105 active:scale-95"
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => stepLightbox(1)}
                          aria-label="Следующее фото"
                          className="touch-hit-expand absolute right-3 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-surface/92 text-ink shadow transition-transform hover:scale-105 active:scale-95"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      </>
                    )}
                  </div>

                  <div className="space-y-3.5 p-5">
                    <div>
                      <h3 className="font-serif text-[24px] font-medium leading-tight text-ink">
                        {activeWork.title}
                      </h3>
                      <p className="mt-0.5 text-[13px] text-taupe">
                        {activeWork.subtitle}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        const w = activeWork;
                        setLightboxIdx(null);
                        onBookService(w.serviceId, w.masterId);
                      }}
                      onPointerMove={handleSpotlight}
                      className="btn-luxury spotlight-btn flex min-h-[46px] w-full items-center justify-center rounded-full bg-rose-deep px-5 text-[13px] font-semibold text-white hover:bg-ink"
                    >
                      <span className="relative z-10">Записаться на эту услугу</span>
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </section>
  );
}

interface ReviewsSectionProps {
  reviews: StudioReview[];
  omitIds?: boolean;
}

export function ReviewsSection({
  reviews,
  omitIds = false,
}: ReviewsSectionProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const [maxIndex, setMaxIndex] = useState(() => Math.max(0, reviews.length - 1));
  const [isDragging, setIsDragging] = useState(false);
  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startScrollLeft: number;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startScrollLeft: 0,
  });
  const handleSpotlight = usePointerSpotlight();

  const getStopOffsets = useCallback((el: HTMLDivElement): number[] => {
    const cards = Array.from(el.querySelectorAll<HTMLElement>("[data-review-card]"));
    if (cards.length === 0) return [0];

    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    if (maxScroll <= 4) return [0];

    const baseLeft = cards[0]!.offsetLeft;
    const stops: number[] = [];
    for (const card of cards) {
      const offset = Math.max(0, card.offsetLeft - baseLeft);
      if (offset < maxScroll - 12) {
        stops.push(offset);
      } else {
        stops.push(maxScroll);
        break;
      }
    }
    return stops.length > 0 ? stops : [0];
  }, []);

  const syncScrollPosition = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;

    const stops = getStopOffsets(el);
    setMaxIndex(Math.max(0, stops.length - 1));

    let closestIdx = 0;
    let closestDist = Infinity;
    for (let i = 0; i < stops.length; i += 1) {
      const dist = Math.abs(stops[i]! - el.scrollLeft);
      if (dist < closestDist) {
        closestDist = dist;
        closestIdx = i;
      }
    }
    setActiveIdx(closestIdx);
  }, [getStopOffsets]);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    syncScrollPosition();

    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => syncScrollPosition());
    ro.observe(el);
    return () => ro.disconnect();
  }, [reviews.length, syncScrollPosition]);

  const scrollToIndex = useCallback(
    (nextIdx: number) => {
      const el = trackRef.current;
      if (!el) return;
      const stops = getStopOffsets(el);
      const targetIdx = Math.max(0, Math.min(stops.length - 1, nextIdx));
      el.scrollTo({ left: stops[targetIdx] ?? 0, behavior: "smooth" });
      setActiveIdx(targetIdx);
    },
    [getStopOffsets],
  );

  const stepBy = (delta: number) => {
    scrollToIndex(activeIdx + delta);
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    const el = trackRef.current;
    if (!el) return;

    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startScrollLeft: el.scrollLeft,
    };
    el.setPointerCapture(e.pointerId);
    setIsDragging(true);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.active) return;
    const el = trackRef.current;
    if (!el) return;
    const dx = e.clientX - dragStateRef.current.startX;
    el.scrollLeft = dragStateRef.current.startScrollLeft - dx;
  };

  const handlePointerEnd = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.active) return;
    const el = trackRef.current;
    const dx = e.clientX - dragStateRef.current.startX;
    if (el && el.hasPointerCapture(e.pointerId)) {
      el.releasePointerCapture(e.pointerId);
    }
    dragStateRef.current.active = false;
    dragStateRef.current.pointerId = null;
    setIsDragging(false);

    if (!el) return;
    if (Math.abs(dx) > 40) {
      scrollToIndex(activeIdx + (dx < 0 ? 1 : -1));
      return;
    }

    const stops = getStopOffsets(el);
    let closestIdx = 0;
    let closestDist = Infinity;
    for (let i = 0; i < stops.length; i += 1) {
      const dist = Math.abs(stops[i]! - el.scrollLeft);
      if (dist < closestDist) {
        closestDist = dist;
        closestIdx = i;
      }
    }
    scrollToIndex(closestIdx);
  };

  return (
    <section id={omitIds ? undefined : "reviews"} className="scroll-mt-24">
      <ScrollReveal>
        <div className="mx-auto max-w-[1220px] space-y-6 lg:px-9">
          <div className="flex flex-col items-center text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-rose-deep">
              ОТЗЫВЫ КЛИЕНТОВ
            </p>
            <h2 className="mt-1.5 font-serif text-[32px] font-normal leading-[1.1] text-ink sm:text-[44px]">
              Впечатления <em className="italic">гостей</em>
            </h2>
            <AnimatedDivider />

            <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-ink/10 bg-surface px-4 py-1.5 text-[13px] shadow-[0_8px_20px_-14px_rgba(31,26,24,0.16)]">
              <strong className="font-semibold text-ink tabular-nums">4.9</strong>
              <Star className="h-3.5 w-3.5 fill-champagne text-champagne" />
              <span className="text-taupe">Яндекс Карты и 2ГИС · 142 отзыва</span>
            </div>
          </div>

          <div className="relative flex items-center gap-3">
            <button
              type="button"
              onClick={() => stepBy(-1)}
              disabled={activeIdx <= 0}
              aria-label="Предыдущий отзыв"
              className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-full border border-ink/12 bg-surface text-ink shadow-xs transition-all hover:border-rose-deep hover:text-rose-deep active:scale-95 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-ink/12 disabled:hover:text-ink lg:inline-flex"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <div
              ref={trackRef}
              onScroll={syncScrollPosition}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerEnd}
              onPointerCancel={handlePointerEnd}
              className={`no-scrollbar relative flex w-full gap-4 overflow-x-auto overscroll-x-contain pb-2 ${
                isDragging
                  ? "cursor-grabbing select-none snap-none"
                  : "cursor-grab snap-x snap-mandatory"
              }`}
            >
              {reviews.map((review) => (
                <article
                  key={review.id}
                  data-review-card
                  onPointerMove={handleSpotlight}
                  className="card-luxury spotlight-card relative flex w-[86%] shrink-0 snap-start flex-col justify-between rounded-[22px] border border-ink/10 bg-surface p-5 sm:w-[48%] lg:w-[calc(33.333%-11px)]"
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute right-5 top-1 select-none font-serif text-[104px] leading-none text-rose/14"
                  >
                    «
                  </span>

                  <div className="relative z-10">
                    <div className="flex items-center gap-0.5 text-champagne">
                      {Array.from({ length: review.rating }).map((_, i) => (
                        <Star key={i} className="h-3.5 w-3.5 fill-current" />
                      ))}
                    </div>
                    <blockquote className="mt-3 text-[14px] leading-relaxed text-ink">
                      «{review.text}»
                    </blockquote>
                  </div>

                  <div className="relative z-10 mt-4 flex items-end justify-between gap-2 border-t border-ink/6 pt-3 text-[12px]">
                    <div>
                      <p className="font-semibold text-ink">{review.clientName}</p>
                      <p className="text-taupe">{review.serviceName}</p>
                    </div>
                    <span className="shrink-0 rounded-full bg-linen/80 px-2.5 py-0.5 text-[11px] font-medium text-taupe">
                      {review.source}
                    </span>
                  </div>
                </article>
              ))}
            </div>

            <button
              type="button"
              onClick={() => stepBy(1)}
              disabled={activeIdx >= maxIndex}
              aria-label="Следующий отзыв"
              className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-full border border-ink/12 bg-surface text-ink shadow-xs transition-all hover:border-rose-deep hover:text-rose-deep active:scale-95 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-ink/12 disabled:hover:text-ink lg:inline-flex"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => stepBy(-1)}
              disabled={activeIdx <= 0}
              aria-label="Предыдущий отзыв"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-ink/12 bg-surface text-ink transition-all active:scale-95 disabled:cursor-not-allowed disabled:opacity-35 lg:hidden"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>

            <div className="flex items-center justify-center gap-1.5">
              {Array.from({ length: maxIndex + 1 }).map((_, i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={`Показать отзыв ${i + 1}`}
                  onClick={() => scrollToIndex(i)}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    activeIdx === i ? "w-6 bg-rose-deep" : "w-1.5 bg-ink/18 hover:bg-ink/35"
                  }`}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={() => stepBy(1)}
              disabled={activeIdx >= maxIndex}
              aria-label="Следующий отзыв"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-ink/12 bg-surface text-ink transition-all active:scale-95 disabled:cursor-not-allowed disabled:opacity-35 lg:hidden"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </ScrollReveal>
    </section>
  );
}

interface PortfolioReviewsSectionProps {
  categories: string[];
  portfolio: PortfolioWork[];
  reviews: StudioReview[];
  onBookService: (serviceId: string, masterId?: string) => void;
  onOverlayChange?: (open: boolean) => void;
  omitIds?: boolean;
}

export function PortfolioReviewsSection({
  categories,
  portfolio,
  reviews,
  onBookService,
  onOverlayChange,
  omitIds = false,
}: PortfolioReviewsSectionProps) {
  return (
    <div className="space-y-12">
      <GallerySection
        categories={categories}
        portfolio={portfolio}
        onBookService={onBookService}
        onOverlayChange={onOverlayChange}
        omitIds={omitIds}
      />
      <ReviewsSection reviews={reviews} omitIds={omitIds} />
    </div>
  );
}
