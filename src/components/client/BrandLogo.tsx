import React from "react";

interface BrandLogoProps {
  compact?: boolean;
  className?: string;
}

export function BrandLogo({ compact = false, className = "" }: BrandLogoProps) {
  return (
    <span className={`group inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width="32"
        height="32"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <circle
          cx="18"
          cy="18"
          r="16.5"
          stroke="currentColor"
          strokeOpacity="0.22"
          strokeWidth="1"
        />
        <path
          d="M18 7.5C19.2 13.4 22.6 16.8 28.5 18C22.6 19.2 19.2 22.6 18 28.5C16.8 22.6 13.4 19.2 7.5 18C13.4 16.8 16.8 13.4 18 7.5Z"
          stroke="#A66575"
          strokeWidth="1.2"
          fill="#F6E6EA"
          fillOpacity="0.68"
          className="origin-center transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:rotate-45"
        />
      </svg>
      <span className="flex flex-col leading-none">
        <span className="font-serif text-[19px] font-semibold tracking-[0.16em] text-ink">
          AFINA
        </span>
        {!compact && (
          <span className="mt-0.5 text-[9px] font-medium uppercase tracking-[0.26em] text-taupe">
            Beauty Studio
          </span>
        )}
      </span>
    </span>
  );
}
