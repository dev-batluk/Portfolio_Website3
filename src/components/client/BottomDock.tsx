"use client";

import { motion, useReducedMotion } from "framer-motion";
import { CalendarHeart, Home, ListChecks, Sparkles } from "lucide-react";

export type MobileAppTab = "about" | "portfolio" | "services" | "booking";

interface BottomDockProps {
  activeTab: MobileAppTab;
  onChangeTab: (tab: MobileAppTab) => void;
}

const NAV_ITEMS: Array<{
  id: Exclude<MobileAppTab, "booking">;
  label: string;
  icon: typeof Home;
}> = [
  { id: "about", label: "О студии", icon: Home },
  { id: "portfolio", label: "Работы", icon: Sparkles },
  { id: "services", label: "Прайс", icon: ListChecks },
];

export function BottomDock({ activeTab, onChangeTab }: BottomDockProps) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.div
      initial={shouldReduceMotion ? false : { y: 24, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ type: "spring", stiffness: 320, damping: 28 }}
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pb-[calc(env(safe-area-inset-bottom,0px)+12px)] lg:hidden"
    >
      <nav
        aria-label="Навигация по студии"
        className="pointer-events-auto flex w-full max-w-[420px] items-center justify-between gap-1.5 rounded-full border border-ink/10 bg-surface/92 p-1.5 shadow-[0_20px_44px_-14px_rgba(31,26,24,0.26),inset_0_1px_0_rgba(255,255,255,0.88)] backdrop-blur-2xl"
      >
        <div className="flex flex-1 items-center justify-around">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeTab(item.id)}
                className={`relative flex min-h-[44px] flex-col items-center justify-center rounded-full px-3 py-1 text-[10px] font-medium transition-colors active:scale-[0.95] ${
                  isActive ? "text-ink" : "text-taupe hover:text-ink"
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="mobile-dock-pill"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-linen shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]"
                  />
                )}
                <motion.span
                  animate={
                    shouldReduceMotion
                      ? undefined
                      : { scale: isActive ? 1.08 : 1, y: isActive ? -1 : 0 }
                  }
                  transition={{ type: "spring", stiffness: 420, damping: 24 }}
                  className="relative z-10"
                >
                  <Icon
                    className={`h-4 w-4 ${
                      isActive ? "stroke-[2] text-rose-deep" : "stroke-[1.7]"
                    }`}
                  />
                </motion.span>
                <span className="relative z-10 mt-0.5 leading-none">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => onChangeTab("booking")}
          className={`btn-luxury flex min-h-[46px] shrink-0 items-center gap-1.5 rounded-full px-4.5 py-2.5 text-[13px] font-semibold transition-all active:scale-[0.965] ${
            activeTab === "booking"
              ? "bg-rose-deep text-ivory shadow-[0_10px_24px_-6px_rgba(166,101,117,0.68),inset_0_1px_0_rgba(255,255,255,0.28)]"
              : "bg-ink text-ivory shadow-[0_8px_18px_-8px_rgba(31,26,24,0.45),inset_0_1px_0_rgba(255,255,255,0.18)]"
          }`}
        >
          <CalendarHeart className="h-4 w-4" />
          <span>Записаться</span>
        </button>
      </nav>
    </motion.div>
  );
}
