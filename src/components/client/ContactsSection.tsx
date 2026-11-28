"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, ChevronDown, Copy, ExternalLink } from "lucide-react";
import type { StudioSettings } from "@/lib/db/types";
import { safeExternalHref } from "@/lib/safe-href";
import type { LegalDocType } from "./LegalSuite";
import {
  AnimatedArrow,
  ScrollReveal,
  StudioStatusPill,
  usePointerSpotlight,
} from "./MotionPrimitives";

interface ContactsSectionProps {
  settings: StudioSettings;
  omitIds?: boolean;
  onOpenLegal?: (doc: LegalDocType) => void;
}

export function ContactsSection({
  settings,
  omitIds = false,
  onOpenLegal,
}: ContactsSectionProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showRequisites, setShowRequisites] = useState(false);
  const handleSpotlight = usePointerSpotlight();

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const safeMapUrl = safeExternalHref(settings.mapUrl, "https://yandex.ru/maps/");
  const safeTelegramUrl = safeExternalHref(
    settings.telegramChannelUrl,
    "https://t.me/",
  );

  return (
    <section id={omitIds ? undefined : "contacts"} className="scroll-mt-24">
      <div className="mx-auto max-w-[1220px] lg:px-9">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Left Info Column */}
          <ScrollReveal className="space-y-5 lg:col-span-5">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-rose-deep">
                  КОНТАКТЫ
                </p>
                <StudioStatusPill timezone={settings.timezone} />
              </div>
              <h2 className="font-serif text-[32px] font-normal leading-[1.08] text-ink sm:text-[40px]">
                Будем рады видеть вас в <em className="italic">{settings.shortName}</em>
              </h2>
              <p className="text-[14px] leading-relaxed text-taupe">
                Пять минут пешком от метро «Тверская» и «Маяковская», городская парковка у входа.
              </p>
            </div>

            <dl className="divide-y divide-ink/8 border-y border-ink/8 text-[14px]">
              <div className="flex items-start justify-between gap-3 py-3">
                <dt className="shrink-0 text-taupe">Адрес</dt>
                <dd className="flex items-center gap-2 text-right font-medium text-ink">
                  <span>{settings.address}</span>
                  <div className="relative flex items-center gap-1.5">
                    <AnimatePresence>
                      {copiedKey === "address" && (
                        <motion.span
                          initial={{ opacity: 0, scale: 0.9, x: 4 }}
                          animate={{ opacity: 1, scale: 1, x: 0 }}
                          exit={{ opacity: 0, scale: 0.9 }}
                          transition={{ duration: 0.16 }}
                          className="rounded-full bg-success-soft px-2 py-0.5 text-[10px] font-semibold text-success"
                        >
                          Скопировано
                        </motion.span>
                      )}
                    </AnimatePresence>
                    <button
                      type="button"
                      onClick={() => handleCopy("address", settings.address)}
                      aria-label="Скопировать адрес"
                      className="touch-hit-expand shrink-0 rounded-full p-1 text-taupe transition-colors hover:bg-linen hover:text-ink active:scale-95"
                    >
                      {copiedKey === "address" ? (
                        <Check className="h-3.5 w-3.5 text-success" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </dd>
              </div>

              <div className="flex items-center justify-between gap-3 py-3">
                <dt className="shrink-0 text-taupe">Телефон</dt>
                <dd className="flex items-center gap-2 font-medium text-ink tabular-nums">
                  <a
                    href={`tel:${settings.phone.replace(/[^\d+]/g, "")}`}
                    className="transition-colors hover:text-rose-deep"
                  >
                    {settings.phone}
                  </a>
                  <AnimatePresence>
                    {copiedKey === "phone" && (
                      <motion.span
                        initial={{ opacity: 0, scale: 0.9, x: 4 }}
                        animate={{ opacity: 1, scale: 1, x: 0 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        transition={{ duration: 0.16 }}
                        className="rounded-full bg-success-soft px-2 py-0.5 text-[10px] font-semibold text-success"
                      >
                        Скопировано
                      </motion.span>
                    )}
                  </AnimatePresence>
                  <button
                    type="button"
                    onClick={() => handleCopy("phone", settings.phone)}
                    aria-label="Скопировать телефон"
                    className="touch-hit-expand shrink-0 rounded-full p-1 text-taupe transition-colors hover:bg-linen hover:text-ink active:scale-95"
                  >
                    {copiedKey === "phone" ? (
                      <Check className="h-3.5 w-3.5 text-success" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                </dd>
              </div>

              <div className="flex items-center justify-between gap-3 py-3">
                <dt className="shrink-0 text-taupe">Режим работы</dt>
                <dd className="text-right font-medium text-ink">
                  {settings.workingHoursLabel}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-3 py-3">
                <dt className="shrink-0 text-taupe">Telegram</dt>
                <dd>
                  <a
                    href={safeTelegramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex items-center gap-1 font-medium text-rose-deep hover:underline"
                  >
                    <span>Написать нам</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </a>
                </dd>
              </div>
            </dl>

            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href={`tel:${settings.phone.replace(/[^\d+]/g, "")}`}
                onPointerMove={handleSpotlight}
                className="btn-luxury spotlight-btn inline-flex min-h-[40px] items-center rounded-full bg-ink px-5 text-[13px] font-semibold text-ivory hover:bg-rose-deep"
              >
                <span className="relative z-10">Позвонить</span>
              </a>
              <a
                href={safeMapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-ink/15 bg-surface px-4 text-[13px] font-medium text-ink transition-all hover:border-rose-deep active:scale-[0.975]"
              >
                <span>Яндекс Карты</span>
                <ExternalLink className="h-3.5 w-3.5 text-taupe" />
              </a>
              <button
                type="button"
                onClick={() => setShowRequisites((v) => !v)}
                aria-expanded={showRequisites}
                className="inline-flex min-h-[40px] items-center gap-1 rounded-full border border-ink/10 bg-ivory px-4 text-[12px] font-medium text-taupe transition-colors hover:text-ink active:scale-[0.975]"
              >
                <span>Реквизиты</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${
                    showRequisites ? "rotate-180" : ""
                  }`}
                />
              </button>
            </div>

            <AnimatePresence initial={false}>
              {showRequisites && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden"
                >
                  <div className="space-y-2 rounded-2xl border border-ink/8 bg-surface p-4 text-[12px] text-taupe">
                    <p className="font-semibold text-ink">{settings.legalName}</p>
                    <p className="tabular-nums">
                      ИНН {settings.inn} · ОГРНИП {settings.ogrnip}
                    </p>
                    <p>{settings.bankDetails}</p>
                    <p>Email: {settings.email}</p>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(
                          "req",
                          `${settings.legalName}\nИНН ${settings.inn}\nОГРНИП ${settings.ogrnip}\n${settings.bankDetails}`,
                        )
                      }
                      className="inline-flex items-center gap-1.5 pt-1 text-[12px] font-semibold text-rose-deep hover:underline"
                    >
                      {copiedKey === "req" ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-success" />
                          <span>Скопировано</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Скопировать реквизиты</span>
                        </>
                      )}
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </ScrollReveal>

          {/* Right Interactive Yandex Map Card */}
          <ScrollReveal
            delay={0.08}
            className="relative overflow-hidden rounded-[26px] border border-ink/10 bg-linen shadow-[0_18px_42px_-28px_rgba(31,26,24,0.18)] lg:col-span-7"
          >
            <iframe
              src="https://yandex.ru/map-widget/v1/?ll=37.594978%2C55.763473&z=16&pt=37.594978,55.763473,pm2rdm&l=map"
              title="Карта проезда — AFINA Beauty Studio"
              loading="lazy"
              sandbox="allow-scripts allow-same-origin allow-popups"
              referrerPolicy="no-referrer-when-downgrade"
              className="h-[290px] w-full border-0 bg-linen sm:h-[350px] lg:h-[410px]"
            />

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ink/8 bg-surface/95 px-5 py-3.5 backdrop-blur-md">
              <div>
                <p className="text-[13px] font-semibold text-ink">
                  {settings.studioName}
                </p>
                <p className="text-[12px] text-taupe">
                  {settings.address}
                </p>
              </div>
              <a
                href={safeMapUrl}
                target="_blank"
                rel="noopener noreferrer"
                onPointerMove={handleSpotlight}
                className="btn-luxury spotlight-btn group inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-rose-deep px-4 text-[12px] font-semibold text-white transition-colors hover:bg-ink"
              >
                <span className="relative z-10">Построить маршрут</span>
                <AnimatedArrow className="relative z-10 h-3.5 w-3.5" />
              </a>
            </div>
          </ScrollReveal>
        </div>

        {onOpenLegal && (
          <div className="mt-8 border-t border-ink/8 pt-5 lg:hidden">
            <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-taupe">
              Правовая информация
            </p>
            <div className="flex flex-wrap gap-x-4 gap-y-2 text-[12px] text-taupe">
              <button
                type="button"
                onClick={() => onOpenLegal("privacy")}
                className="underline-offset-4 hover:text-ink hover:underline"
              >
                Политика конфиденциальности
              </button>
              <button
                type="button"
                onClick={() => onOpenLegal("consent")}
                className="underline-offset-4 hover:text-ink hover:underline"
              >
                Согласие на обработку ПДн
              </button>
              <button
                type="button"
                onClick={() => onOpenLegal("cookies")}
                className="underline-offset-4 hover:text-ink hover:underline"
              >
                Файлы cookie
              </button>
              <button
                type="button"
                onClick={() => onOpenLegal("offer")}
                className="underline-offset-4 hover:text-ink hover:underline"
              >
                Правила и оферта
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
