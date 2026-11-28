"use client";

import { useEffect, useState } from "react";
import { motion, useScroll, useSpring } from "framer-motion";
import { Phone } from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import {
  AnimatedArrow,
  MagneticButton,
  usePointerSpotlight,
} from "./MotionPrimitives";

interface DesktopHeaderProps {
  phone: string;
  onBookClick: () => void;
}

const NAV_LINKS = [
  { id: "services", label: "Услуги" },
  { id: "about", label: "О студии" },
  { id: "gallery", label: "Галерея" },
  { id: "reviews", label: "Отзывы" },
  { id: "contacts", label: "Контакты" },
] as const;

export function DesktopHeader({ phone, onBookClick }: DesktopHeaderProps) {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 30,
    restDelta: 0.001,
  });

  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState<string>("services");
  const [hoveredNav, setHoveredNav] = useState<string | null>(null);
  const handleSpotlight = usePointerSpotlight();

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 28);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const elements = NAV_LINKS.map((link) =>
      document.getElementById(link.id),
    ).filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0 || typeof IntersectionObserver === "undefined") {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: "-25% 0px -55% 0px", threshold: [0.1, 0.35, 0.6] },
    );

    for (const el of elements) {
      observer.observe(el);
    }

    return () => observer.disconnect();
  }, []);

  return (
    <header
      className={`sticky top-0 z-40 hidden transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] lg:block ${
        scrolled ? "px-6 pt-2.5" : ""
      }`}
    >
      <div
        className={`relative mx-auto overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          scrolled
            ? "max-w-[1160px] rounded-full border border-ink/10 bg-surface/88 shadow-[0_18px_40px_-20px_rgba(31,26,24,0.22),inset_0_1px_0_rgba(255,255,255,0.85)] backdrop-blur-xl"
            : "max-w-full border-b border-ink/8 bg-ivory/82 backdrop-blur-xl"
        }`}
      >
        <motion.div
          style={{ scaleX }}
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] origin-left bg-gradient-to-r from-rose-deep via-rose to-champagne"
        />

        <div
          className={`mx-auto flex items-center justify-between transition-all duration-300 ${
            scrolled ? "h-[62px] px-6" : "h-[72px] max-w-[1220px] px-9"
          }`}
        >
          <a
            href="#top"
            className="rounded-full py-1 transition-opacity hover:opacity-85"
          >
            <BrandLogo />
          </a>

          <nav
            aria-label="Основная навигация"
            onMouseLeave={() => setHoveredNav(null)}
            className="flex items-center gap-1 text-[14px] font-medium text-taupe"
          >
            {NAV_LINKS.map((link) => {
              const isActive = activeSection === link.id;
              const isHovered = hoveredNav === link.id;
              return (
                <a
                  key={link.id}
                  href={`#${link.id}`}
                  onMouseEnter={() => setHoveredNav(link.id)}
                  className={`relative rounded-full px-3.5 py-2 transition-colors ${
                    isActive ? "text-ink" : "hover:text-ink"
                  }`}
                >
                  {isHovered && (
                    <motion.span
                      layoutId="header-nav-hover"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      className="pointer-events-none absolute inset-0 rounded-full bg-linen/80"
                    />
                  )}
                  <span className="relative z-10">{link.label}</span>
                  {isActive && (
                    <motion.span
                      layoutId="header-nav-underline"
                      transition={{ type: "spring", stiffness: 360, damping: 32 }}
                      className="absolute inset-x-3.5 bottom-0.5 z-10 h-[2px] rounded-full bg-rose-deep"
                    />
                  )}
                </a>
              );
            })}
          </nav>

          <div className="flex items-center gap-4">
            <a
              href={`tel:${phone.replace(/[^\d+]/g, "")}`}
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[14px] font-medium text-ink transition-colors hover:bg-linen/70 hover:text-rose-deep tabular-nums"
            >
              <Phone className="h-3.5 w-3.5 text-rose-deep" />
              <span>{phone}</span>
            </a>

            <MagneticButton strength={3}>
              <button
                type="button"
                onClick={onBookClick}
                onPointerMove={handleSpotlight}
                className="btn-luxury spotlight-btn group inline-flex h-10 items-center gap-2 rounded-full bg-rose-deep px-5 text-[13px] font-semibold text-white shadow-[0_10px_22px_-10px_rgba(166,101,117,0.55),inset_0_1px_0_rgba(255,255,255,0.3)] hover:bg-ink"
              >
                <span className="relative z-10">Записаться</span>
                <AnimatedArrow className="relative z-10 h-3.5 w-3.5" />
              </button>
            </MagneticButton>
          </div>
        </div>
      </div>
    </header>
  );
}
