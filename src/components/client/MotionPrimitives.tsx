"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { ArrowRight } from "lucide-react";
import { getStudioNow } from "@/lib/time";

interface ScrollRevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  yOffset?: number;
}

export function ScrollReveal({
  children,
  className = "",
  delay = 0,
  yOffset = 22,
}: ScrollRevealProps) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.div
      initial={shouldReduceMotion ? false : { opacity: 0, y: yOffset }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{
        duration: 0.6,
        delay,
        ease: [0.22, 1, 0.36, 1],
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface ParallaxImageFrameProps {
  children: ReactNode;
  className?: string;
  shift?: number;
}

export function ParallaxImageFrame({
  children,
  className = "",
  shift = 18,
}: ParallaxImageFrameProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const shouldReduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end start"],
  });
  const y = useTransform(
    scrollYProgress,
    [0, 1],
    shouldReduceMotion ? [0, 0] : [-shift, shift],
  );

  return (
    <div ref={containerRef} className={`relative overflow-hidden ${className}`}>
      <motion.div
        style={{ y }}
        className="relative h-full w-full scale-[1.09]"
      >
        {children}
      </motion.div>
    </div>
  );
}

export function AnimatedDivider({
  className = "mt-3 w-40",
}: {
  className?: string;
}) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.div
      aria-hidden="true"
      initial={shouldReduceMotion ? false : { opacity: 0, scaleX: 0.35 }}
      whileInView={{ opacity: 1, scaleX: 1 }}
      viewport={{ once: true, amount: 0.6 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      className={`flex origin-center items-center justify-center gap-3 ${className}`}
    >
      <span className="h-px flex-1 bg-ink/15" />
      <motion.svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        initial={shouldReduceMotion ? false : { rotate: -90, scale: 0.7 }}
        whileInView={{ rotate: 0, scale: 1 }}
        viewport={{ once: true, amount: 0.6 }}
        transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        className="shrink-0"
      >
        <path
          d="M12 2C13.1 7.6 16.4 10.9 22 12C16.4 13.1 13.1 16.4 12 22C10.9 16.4 7.6 13.1 2 12C7.6 10.9 10.9 7.6 12 2Z"
          stroke="#A66575"
          strokeWidth="1.4"
          fill="#F6E6EA"
          fillOpacity="0.85"
        />
      </motion.svg>
      <span className="h-px flex-1 bg-ink/15" />
    </motion.div>
  );
}

/**
 * Updates CSS custom properties --mx / --my directly on the DOM node
 * for zero-re-render pointer spotlight effects on mouse devices.
 */
export function usePointerSpotlight() {
  return useCallback((e: ReactPointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    e.currentTarget.style.setProperty("--mx", `${x.toFixed(1)}px`);
    e.currentTarget.style.setProperty("--my", `${y.toFixed(1)}px`);
  }, []);
}

interface MagneticButtonProps {
  children: ReactNode;
  className?: string;
  strength?: number;
}

/**
 * Subtle spring magnetic pull (<= 3.5px) strictly for primary desktop CTAs.
 */
export function MagneticButton({
  children,
  className = "",
  strength = 3.5,
}: MagneticButtonProps) {
  const shouldReduceMotion = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 260, damping: 20, mass: 0.5 });
  const springY = useSpring(y, { stiffness: 260, damping: 20, mass: 0.5 });

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (shouldReduceMotion || e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width - 0.5;
    const relY = (e.clientY - rect.top) / rect.height - 0.5;
    x.set(relX * strength * 2);
    y.set(relY * strength * 2);
  };

  const handlePointerLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div
      style={shouldReduceMotion ? undefined : { x: springX, y: springY }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`inline-flex ${className}`}
    >
      {children}
    </motion.div>
  );
}

/**
 * Dual-arrow slide micro-interaction when nested inside a `.group` button.
 */
export function AnimatedArrow({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`relative inline-flex items-center justify-center overflow-hidden ${className}`}
    >
      <ArrowRight className="h-full w-full transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-[135%]" />
      <ArrowRight className="absolute inset-0 h-full w-full -translate-x-[135%] transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0" />
    </span>
  );
}

/**
 * Animates a numeric stat string like "6+", "4.9", or "4" once on viewport entry.
 */
export function CountUpMetric({ value }: { value: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });
  const shouldReduceMotion = useReducedMotion();
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    if (!inView || shouldReduceMotion) {
      setDisplay(value);
      return;
    }

    const match = /^(\d+(?:[.,]\d+)?)(.*)$/.exec(value.trim());
    if (!match) {
      setDisplay(value);
      return;
    }

    const rawNum = match[1] ?? "0";
    const suffix = match[2] ?? "";
    const usesComma = rawNum.includes(",");
    const decimals = rawNum.includes(".") || rawNum.includes(",")
      ? (rawNum.split(/[.,]/)[1]?.length ?? 0)
      : 0;
    const target = Number(rawNum.replace(",", "."));
    if (!Number.isFinite(target)) {
      setDisplay(value);
      return;
    }

    const controls = animate(0, target, {
      duration: 0.75,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => {
        const formatted =
          decimals > 0
            ? latest.toFixed(decimals)
            : String(Math.round(latest));
        setDisplay(
          `${usesComma ? formatted.replace(".", ",") : formatted}${suffix}`,
        );
      },
      onComplete: () => setDisplay(value),
    });

    return () => controls.stop();
  }, [inView, shouldReduceMotion, value]);

  return <span ref={ref}>{display}</span>;
}

/**
 * Hydration-safe live studio open/closed status pill computed in studio timezone.
 */
export function StudioStatusPill({
  timezone = "Europe/Moscow",
  className = "",
}: {
  timezone?: string;
  className?: string;
}) {
  const [isOpen, setIsOpen] = useState<boolean | null>(null);

  useEffect(() => {
    const update = () => {
      const { minutes } = getStudioNow(timezone);
      setIsOpen(minutes >= 9 * 60 && minutes < 21 * 60);
    };
    update();
    const timer = window.setInterval(update, 60_000);
    return () => window.clearInterval(timer);
  }, [timezone]);

  if (isOpen === null) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border border-ink/10 bg-surface/85 px-3 py-1 text-[11px] font-medium text-taupe backdrop-blur-sm ${className}`}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-champagne" />
        <span>09:00 – 21:00</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border border-ink/10 bg-surface/90 px-3 py-1 text-[11px] font-medium text-ink shadow-[0_6px_18px_-12px_rgba(31,26,24,0.2)] backdrop-blur-sm ${className}`}
    >
      <span className="relative flex h-2 w-2 items-center justify-center">
        <span
          className={`animate-status-pulse absolute inset-0 rounded-full ${
            isOpen ? "bg-success" : "bg-champagne"
          }`}
        />
        <span
          className={`relative h-1.5 w-1.5 rounded-full ${
            isOpen ? "bg-success" : "bg-champagne"
          }`}
        />
      </span>
      <span>
        {isOpen ? "Открыто сейчас · до 21:00" : "Откроемся в 09:00 · Ежедневно"}
      </span>
    </span>
  );
}
