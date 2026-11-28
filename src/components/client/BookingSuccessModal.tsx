"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  BellRing,
  Check,
  Copy,
  Send,
  X,
} from "lucide-react";
import { formatPrice, formatRussianDate, minutesToTime } from "@/lib/time";
import type { CreatedBookingReceipt } from "./BookingFlow";

interface BookingSuccessModalProps {
  receipt: CreatedBookingReceipt | null;
  currency: string;
  onClose: () => void;
}

const SPARKS = [
  { x: -34, y: -18, delay: 0.12 },
  { x: 34, y: -18, delay: 0.16 },
  { x: -24, y: -34, delay: 0.2 },
  { x: 24, y: -34, delay: 0.24 },
  { x: -40, y: 8, delay: 0.18 },
  { x: 40, y: 8, delay: 0.22 },
] as const;

export function BookingSuccessModal({
  receipt,
  currency,
  onClose,
}: BookingSuccessModalProps) {
  const [copied, setCopied] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    if (!receipt) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [receipt, onClose]);

  const handleCopy = async () => {
    if (!receipt) return;
    const summary = [
      `Запись в AFINA Beauty Studio`,
      `Услуга: ${receipt.serviceName}`,
      `Мастер: ${receipt.masterName}`,
      `Дата и время: ${formatRussianDate(receipt.date)}, ${minutesToTime(receipt.startMinutes)}`,
      `Стоимость: ${formatPrice(receipt.price, currency)}`,
      `Адрес: ${receipt.studioAddress}`,
    ].join("\n");
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <AnimatePresence>
      {receipt && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Запись оформлена"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-ink/45 p-3 backdrop-blur-sm sm:items-center sm:p-5"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 28, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md overflow-hidden rounded-[30px] border border-ink/10 bg-ivory p-6 shadow-2xl sm:p-7"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Закрыть окно подтверждения"
              className="touch-hit-expand absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full border border-ink/10 bg-surface text-taupe transition-colors hover:text-ink active:scale-95"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex flex-col items-center text-center">
              <div className="relative flex h-14 w-14 items-center justify-center">
                {!shouldReduceMotion &&
                  SPARKS.map((sp, i) => (
                    <motion.span
                      key={i}
                      aria-hidden="true"
                      initial={{ opacity: 0, scale: 0.4, x: 0, y: 0 }}
                      animate={{
                        opacity: [0, 1, 0],
                        scale: [0.4, 1.15, 0.5],
                        x: sp.x,
                        y: sp.y,
                      }}
                      transition={{
                        duration: 0.85,
                        delay: sp.delay,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className="pointer-events-none absolute h-1.5 w-1.5 rounded-full bg-champagne"
                    />
                  ))}

                <motion.div
                  initial={shouldReduceMotion ? false : { scale: 0.72, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 380, damping: 22, delay: 0.06 }}
                  className="flex h-14 w-14 items-center justify-center rounded-full bg-success-soft text-success shadow-[inset_0_1px_0_rgba(255,255,255,0.7)]"
                >
                  <svg viewBox="0 0 28 28" fill="none" className="h-7 w-7">
                    <motion.circle
                      cx="14"
                      cy="14"
                      r="11.5"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      initial={shouldReduceMotion ? false : { pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                    />
                    <motion.path
                      d="M9 14.3L12.4 17.7L19.2 10.7"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      initial={shouldReduceMotion ? false : { pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 0.34, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
                    />
                  </svg>
                </motion.div>
              </div>

              <span className="mt-3 inline-flex items-center rounded-full bg-warning-soft px-3 py-1 text-[11px] font-semibold text-warning">
                Заявка отправлена · Ожидает подтверждения
              </span>

              <h3 className="mt-2.5 font-serif text-[30px] font-medium leading-tight text-ink">
                Благодарим, {receipt.clientName}!
              </h3>
              <p className="mt-1 text-[13px] text-taupe">
                Мы закрепили за вами выбранное время и скоро подтвердим визит.
              </p>
            </div>

            {/* Ticket Details Card with Perforation */}
            <div className="relative mt-5 overflow-hidden rounded-[22px] border border-ink/8 bg-surface p-4 shadow-[0_10px_28px_-20px_rgba(31,26,24,0.18)]">
              <div className="flex items-center gap-3 pb-3">
                <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full bg-linen">
                  <Image
                    src={receipt.masterAvatarUrl}
                    alt={receipt.masterName}
                    fill
                    sizes="44px"
                    className="object-cover object-top"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-serif text-[19px] font-medium leading-tight text-ink">
                    {receipt.serviceName}
                  </p>
                  <p className="truncate text-[12px] text-taupe">
                    Мастер: {receipt.masterName}
                  </p>
                </div>
              </div>

              <div
                aria-hidden="true"
                className="relative -mx-4 my-1 flex items-center"
              >
                <span className="h-4 w-2 rounded-r-full border-y border-r border-ink/8 bg-ivory" />
                <span className="mx-1.5 flex-1 border-t border-dashed border-ink/12" />
                <span className="h-4 w-2 rounded-l-full border-y border-l border-ink/8 bg-ivory" />
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2.5 text-[13px]">
                <div>
                  <p className="text-[11px] text-taupe">Дата и время</p>
                  <p className="font-semibold text-ink tabular-nums">
                    {formatRussianDate(receipt.date)},{" "}
                    {minutesToTime(receipt.startMinutes)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] text-taupe">Стоимость</p>
                  <p className="font-semibold text-ink tabular-nums">
                    {formatPrice(receipt.price, currency)}
                  </p>
                </div>
              </div>

              <p className="mt-3 border-t border-ink/6 pt-2.5 text-[12px] text-taupe">
                {receipt.studioAddress}
              </p>
            </div>

            {/* Prominent Telegram Bot Deep-Link CTA */}
            <div className="mt-5 space-y-2.5">
              <a
                href={receipt.telegramDeepLink}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-luxury flex min-h-[54px] w-full items-center justify-center gap-2.5 rounded-full bg-gradient-to-b from-[#29A8E5] to-[#1F93CB] px-5 text-[14px] font-semibold text-white shadow-[0_14px_28px_-10px_rgba(34,158,217,0.58),inset_0_1px_0_rgba(255,255,255,0.35)] hover:brightness-105"
              >
                <Send className="h-4 w-4" />
                <span>Получать уведомления в Telegram</span>
              </a>

              <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-taupe">
                <BellRing className="h-3.5 w-3.5 shrink-0 text-rose-deep" />
                <span>
                  Пришлём подтверждение и напомним за 24, 8 и 2 часа до визита
                </span>
              </p>
            </div>

            <div className="mt-4 flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-full border border-ink/12 bg-surface px-4 text-[12px] font-medium text-ink transition-colors hover:bg-linen active:scale-[0.97]"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-success" />
                    <span>Скопировано</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-taupe" />
                    <span>Скопировать детали</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="flex min-h-[42px] items-center justify-center rounded-full bg-linen px-5 text-[12px] font-semibold text-ink transition-colors hover:bg-ink hover:text-ivory active:scale-[0.97]"
              >
                Готово
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
