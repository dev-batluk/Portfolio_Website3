"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUp } from "lucide-react";
import type {
  DirectionCardItem,
  PortfolioWork,
  StudioReview,
} from "@/config/studio.config";
import type { Master, MasterService, Service, StudioSettings } from "@/lib/db/types";
import { AboutSection } from "./AboutSection";
import { BookingDrawer } from "./BookingDrawer";
import { BookingFlow, type CreatedBookingReceipt } from "./BookingFlow";
import { BookingSuccessModal } from "./BookingSuccessModal";
import { BottomDock, type MobileAppTab } from "./BottomDock";
import { BrandLogo } from "./BrandLogo";
import { ContactsSection } from "./ContactsSection";
import { DesktopHeader } from "./DesktopHeader";
import { DesktopHero } from "./DesktopHero";
import { CookieBanner, LegalModal, type LegalDocType } from "./LegalSuite";
import { MobileHero } from "./MobileHero";
import {
  GallerySection,
  PortfolioReviewsSection,
  ReviewsSection,
} from "./PortfolioReviewsSection";
import { PromoOfferBanner } from "./PromoOfferBanner";
import { ServicesSection } from "./ServicesSection";

interface ClientExperienceProps {
  initialData: {
    settings: StudioSettings;
    brand: {
      name: string;
      shortName: string;
      displayTitle: string;
      displayScript: string;
      heroBadge: string;
      heroOffer: string;
      heroImage: string;
      interiorImage: string;
      aboutEyebrow: string;
      aboutTitle: string;
      aboutLead: string;
      aboutChecks: ReadonlyArray<string>;
      aboutStats: ReadonlyArray<{ value: string; label: string }>;
      promoOffer: {
        eyebrow: string;
        title: string;
        text: string;
        ctaLabel: string;
        imageUrl: string;
      };
    };
    categories: string[];
    directions: DirectionCardItem[];
    services: Service[];
    masters: Master[];
    masterServices: MasterService[];
    portfolio: PortfolioWork[];
    reviews: StudioReview[];
  };
}

export function ClientExperience({ initialData }: ClientExperienceProps) {
  const {
    settings,
    brand,
    categories,
    directions,
    services,
    masters,
    masterServices,
    portfolio,
    reviews,
  } = initialData;

  const [mobileEntered, setMobileEntered] = useState(false);
  const [mobileTab, setMobileTab] = useState<MobileAppTab>("about");
  const [desktopDrawerOpen, setDesktopDrawerOpen] = useState(false);
  const [childOverlayOpen, setChildOverlayOpen] = useState(false);

  const [preselectServiceId, setPreselectServiceId] = useState<string | null>(
    null,
  );
  const [preselectMasterId, setPreselectMasterId] = useState<string | null>(
    null,
  );
  const [initialPromo, setInitialPromo] = useState(false);
  const [bookingReceipt, setBookingReceipt] =
    useState<CreatedBookingReceipt | null>(null);
  const [activeLegalDoc, setActiveLegalDoc] = useState<LegalDocType | null>(null);

  const desktopDepthActive =
    desktopDrawerOpen ||
    Boolean(bookingReceipt) ||
    Boolean(activeLegalDoc) ||
    childOverlayOpen;

  const openBookingFlow = (opts?: {
    serviceId?: string;
    masterId?: string;
    promo?: boolean;
  }) => {
    setPreselectServiceId(opts?.serviceId ?? null);
    setPreselectMasterId(opts?.masterId ?? null);
    setInitialPromo(Boolean(opts?.promo));

    const isDesktop =
      typeof window !== "undefined" &&
      window.matchMedia("(min-width: 1024px)").matches;

    if (isDesktop) {
      setDesktopDrawerOpen(true);
    } else {
      setDesktopDrawerOpen(false);
      setMobileEntered(true);
      setMobileTab("booking");
    }
  };

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const onChange = (e: MediaQueryListEvent) => {
      if (!e.matches) {
        setDesktopDrawerOpen(false);
      }
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const handleBookingSuccess = (receipt: CreatedBookingReceipt) => {
    setDesktopDrawerOpen(false);
    setBookingReceipt(receipt);
  };

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [mobileTab, mobileEntered]);

  return (
    <div className="min-h-dvh bg-ivory text-ink">
      {/* Matte Editorial Paper Grain Overlay */}
      <div
        aria-hidden="true"
        className="editorial-grain pointer-events-none fixed inset-0 z-[60]"
      />

      {/* ==================== MOBILE EXPERIENCE (< lg) ==================== */}
      <div className="lg:hidden">
        <AnimatePresence mode="wait">
          {!mobileEntered ? (
            <motion.div
              key="mobile-hero"
              initial={{ opacity: 1 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
            >
              <MobileHero
                badge={brand.heroBadge}
                displayTitle={brand.displayTitle}
                displayScript={brand.displayScript}
                offer={brand.heroOffer}
                heroImage={brand.heroImage}
                onBook={() => openBookingFlow()}
                onExplore={() => {
                  setMobileTab("about");
                  setMobileEntered(true);
                }}
              />
            </motion.div>
          ) : (
            <motion.div
              key="mobile-app"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="min-h-dvh pb-safe-dock"
            >
              <header className="sticky top-0 z-30 flex items-center justify-between border-b border-ink/8 bg-ivory/90 px-4 py-3 backdrop-blur-xl">
                <button
                  type="button"
                  onClick={() => setMobileEntered(false)}
                  aria-label="Вернуться на главный экран"
                >
                  <motion.div layoutId="mobile-brand-logo">
                    <BrandLogo compact />
                  </motion.div>
                </button>
                <a
                  href={`tel:${settings.phone.replace(/[^\d+]/g, "")}`}
                  className="rounded-full border border-ink/10 bg-surface px-3.5 py-1.5 text-[12px] font-medium text-ink shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] tabular-nums active:scale-[0.97]"
                >
                  {settings.phone}
                </a>
              </header>

              <div className="px-4 pt-5">
                <AnimatePresence mode="wait">
                  {mobileTab === "about" && (
                    <motion.div
                      key="tab-about"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.2 }}
                      className="space-y-10"
                    >
                      <AboutSection
                        brand={brand}
                        masters={masters}
                        onBookWithMaster={(masterId) =>
                          openBookingFlow({ masterId })
                        }
                        omitIds
                      />
                      <PromoOfferBanner
                        eyebrow={brand.promoOffer.eyebrow}
                        title={brand.promoOffer.title}
                        text={brand.promoOffer.text}
                        ctaLabel={brand.promoOffer.ctaLabel}
                        imageUrl={brand.promoOffer.imageUrl}
                        onBookWithPromo={() => openBookingFlow({ promo: true })}
                        omitIds
                      />
                      <ContactsSection
                        settings={settings}
                        omitIds
                        onOpenLegal={setActiveLegalDoc}
                      />
                    </motion.div>
                  )}

                  {mobileTab === "portfolio" && (
                    <motion.div
                      key="tab-portfolio"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.2 }}
                    >
                      <PortfolioReviewsSection
                        categories={categories}
                        portfolio={portfolio}
                        reviews={reviews}
                        onBookService={(serviceId, masterId) =>
                          openBookingFlow({ serviceId, masterId })
                        }
                        omitIds
                      />
                    </motion.div>
                  )}

                  {mobileTab === "services" && (
                    <motion.div
                      key="tab-services"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.2 }}
                      className="space-y-10"
                    >
                      <ServicesSection
                        categories={categories}
                        directions={directions}
                        services={services}
                        masters={masters}
                        masterServices={masterServices}
                        currency={settings.currency}
                        onSelectService={(serviceId) =>
                          openBookingFlow({ serviceId })
                        }
                        omitIds
                      />
                      <PromoOfferBanner
                        eyebrow={brand.promoOffer.eyebrow}
                        title={brand.promoOffer.title}
                        text={brand.promoOffer.text}
                        ctaLabel={brand.promoOffer.ctaLabel}
                        imageUrl={brand.promoOffer.imageUrl}
                        onBookWithPromo={() => openBookingFlow({ promo: true })}
                        omitIds
                      />
                    </motion.div>
                  )}

                  {mobileTab === "booking" && (
                    <motion.div
                      key="tab-booking"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.2 }}
                      className="space-y-3"
                    >
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-rose-deep">
                          Онлайн-запись
                        </p>
                        <h2 className="mt-0.5 font-serif text-[28px] font-medium leading-tight text-ink">
                          Выберите удобный визит
                        </h2>
                      </div>
                      <BookingFlow
                        categories={categories}
                        services={services}
                        masters={masters}
                        masterServices={masterServices}
                        settings={settings}
                        preselectedServiceId={preselectServiceId}
                        preselectedMasterId={preselectMasterId}
                        initialPromo={initialPromo}
                        onSuccess={handleBookingSuccess}
                        onOpenLegal={setActiveLegalDoc}
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <BottomDock activeTab={mobileTab} onChangeTab={setMobileTab} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ==================== DESKTOP EXPERIENCE (>= lg) ==================== */}
      <div className="hidden lg:block">
        <DesktopHeader
          phone={settings.phone}
          onBookClick={() => openBookingFlow()}
        />

        <div
          className={`origin-top transition-[transform,filter] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            desktopDepthActive
              ? "scale-[0.988] rounded-t-[24px] brightness-[0.97]"
              : ""
          }`}
        >
          <DesktopHero
            badge={brand.heroBadge}
            displayTitle={brand.displayTitle}
            displayScript={brand.displayScript}
            offer={brand.heroOffer}
            heroImage={brand.heroImage}
            timezone={settings.timezone}
            onBookClick={() => openBookingFlow()}
          />

          <main>
            {/* 1. Services & Pricing */}
            <div className="py-20">
              <ServicesSection
                categories={categories}
                directions={directions}
                services={services}
                masters={masters}
                masterServices={masterServices}
                currency={settings.currency}
                onSelectService={(serviceId) => openBookingFlow({ serviceId })}
              />
            </div>

            {/* 2. First-Visit Promo Offer Banner (-15%) */}
            <div className="bg-linen/60 py-14">
              <PromoOfferBanner
                eyebrow={brand.promoOffer.eyebrow}
                title={brand.promoOffer.title}
                text={brand.promoOffer.text}
                ctaLabel={brand.promoOffer.ctaLabel}
                imageUrl={brand.promoOffer.imageUrl}
                onBookWithPromo={() => openBookingFlow({ promo: true })}
              />
            </div>

            {/* 3. About Studio + 4 Masters */}
            <div className="py-20">
              <AboutSection
                brand={brand}
                masters={masters}
                onBookWithMaster={(masterId) => openBookingFlow({ masterId })}
                onOverlayChange={setChildOverlayOpen}
              />
            </div>

            {/* 4. Gallery of Works + Lightbox */}
            <div className="bg-linen/60 py-20">
              <GallerySection
                categories={categories}
                portfolio={portfolio}
                onBookService={(serviceId, masterId) =>
                  openBookingFlow({ serviceId, masterId })
                }
                onOverlayChange={setChildOverlayOpen}
              />
            </div>

            {/* 5. Client Reviews Carousel (Strictly Manual) */}
            <div className="py-20">
              <ReviewsSection reviews={reviews} />
            </div>

            {/* 6. Contacts & Map — STRICTLY AT THE END */}
            <div className="bg-linen/60 py-20">
              <ContactsSection settings={settings} />
            </div>
          </main>

          <footer className="border-t border-ink/8 bg-linen">
            <div className="mx-auto max-w-[1220px] space-y-5 px-9 py-10">
              <div className="flex items-center justify-between gap-6">
                <BrandLogo compact />

                <nav
                  aria-label="Навигация в подвале"
                  className="flex items-center gap-7 text-[13px] font-medium text-taupe"
                >
                  <a href="#services" className="transition-colors hover:text-ink">
                    Услуги
                  </a>
                  <a href="#about" className="transition-colors hover:text-ink">
                    О студии
                  </a>
                  <a href="#gallery" className="transition-colors hover:text-ink">
                    Галерея
                  </a>
                  <a href="#reviews" className="transition-colors hover:text-ink">
                    Отзывы
                  </a>
                  <a href="#contacts" className="transition-colors hover:text-ink">
                    Контакты
                  </a>
                </nav>

                <a
                  href="#top"
                  className="group inline-flex items-center gap-1.5 text-[13px] font-medium text-taupe transition-colors hover:text-ink"
                >
                  <span>Наверх</span>
                  <ArrowUp className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5" />
                </a>
              </div>

              <div className="h-px w-full bg-ink/10" />

              <div className="flex flex-wrap items-center justify-between gap-4 text-[12px] text-taupe">
                <p>© {new Date().getFullYear()} {settings.studioName} · Москва</p>
                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => setActiveLegalDoc("privacy")}
                    className="hover:text-ink hover:underline underline-offset-4"
                  >
                    Политика конфиденциальности
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveLegalDoc("consent")}
                    className="hover:text-ink hover:underline underline-offset-4"
                  >
                    Согласие на ПДн
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveLegalDoc("cookies")}
                    className="hover:text-ink hover:underline underline-offset-4"
                  >
                    Файлы cookie
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveLegalDoc("offer")}
                    className="hover:text-ink hover:underline underline-offset-4"
                  >
                    Правила и оферта
                  </button>
                </div>
                <p>
                  {settings.legalName} · ИНН {settings.inn} · Информация на сайте не является публичной офертой.
                </p>
              </div>
            </div>
          </footer>
        </div>

        <BookingDrawer
          open={desktopDrawerOpen}
          onClose={() => setDesktopDrawerOpen(false)}
          categories={categories}
          services={services}
          masters={masters}
          masterServices={masterServices}
          settings={settings}
          preselectedServiceId={preselectServiceId}
          preselectedMasterId={preselectMasterId}
          initialPromo={initialPromo}
          onSuccess={handleBookingSuccess}
          onOpenLegal={setActiveLegalDoc}
        />
      </div>

      <BookingSuccessModal
        receipt={bookingReceipt}
        currency={settings.currency}
        onClose={() => setBookingReceipt(null)}
      />

      <CookieBanner
        onOpenPolicy={setActiveLegalDoc}
        hasBottomDock={mobileEntered}
      />

      <LegalModal
        doc={activeLegalDoc}
        settings={settings}
        onClose={() => setActiveLegalDoc(null)}
        onChangeDoc={setActiveLegalDoc}
      />
    </div>
  );
}
