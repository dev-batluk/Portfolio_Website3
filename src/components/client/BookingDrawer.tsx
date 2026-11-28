"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import type { Master, MasterService, Service, StudioSettings } from "@/lib/db/types";
import { BookingFlow, type CreatedBookingReceipt } from "./BookingFlow";
import type { LegalDocType } from "./LegalSuite";

interface BookingDrawerProps {
  open: boolean;
  onClose: () => void;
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
}

export function BookingDrawer({
  open,
  onClose,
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
}: BookingDrawerProps) {
  useEffect(() => {
    if (!open) return;

    const mq = window.matchMedia("(min-width: 1024px)");
    const prevOverflow = document.body.style.overflow;

    const syncLock = () => {
      document.body.style.overflow = mq.matches ? "hidden" : prevOverflow;
    };

    syncLock();

    const onMediaChange = () => {
      syncLock();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };

    mq.addEventListener("change", onMediaChange);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      mq.removeEventListener("change", onMediaChange);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Онлайн-запись"
          className="fixed inset-0 z-50 hidden lg:block"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24 }}
            onClick={onClose}
            className="absolute inset-0 bg-ink/38 backdrop-blur-[4px]"
          />

          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 330, damping: 35 }}
            className="absolute right-0 top-0 flex h-full w-full max-w-[860px] flex-col border-l border-ink/10 bg-ivory shadow-[-24px_0_64px_-24px_rgba(31,26,24,0.28)]"
          >
            <div className="flex items-center justify-between border-b border-ink/8 bg-surface/85 px-7 py-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] backdrop-blur-md">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-rose-deep">
                  {settings.studioName}
                </p>
                <h2 className="font-serif text-[28px] font-medium leading-tight text-ink">
                  Онлайн-запись
                </h2>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Закрыть окно записи"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-ink/10 bg-surface text-ink transition-all hover:border-rose/40 hover:bg-linen active:scale-95"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-7">
              <BookingFlow
                categories={categories}
                services={services}
                masters={masters}
                masterServices={masterServices}
                settings={settings}
                preselectedServiceId={preselectedServiceId}
                preselectedMasterId={preselectedMasterId}
                initialPromo={initialPromo}
                onSuccess={onSuccess}
                onOpenLegal={onOpenLegal}
                showInlineTicket
              />
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
