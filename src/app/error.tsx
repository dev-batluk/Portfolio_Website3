"use client";

import Link from "next/link";
import { RefreshCw } from "lucide-react";
import { BrandLogo } from "@/components/client/BrandLogo";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-ivory px-5 py-12 text-center">
      <BrandLogo />
      <p className="mt-8 text-[11px] font-semibold uppercase tracking-[0.22em] text-rose-deep">
        Временный сбой
      </p>
      <h1 className="mt-2 font-serif text-[34px] font-normal leading-tight text-ink sm:text-[44px]">
        Не удалось загрузить страницу
      </h1>
      <p className="mt-3 max-w-md text-[14px] leading-relaxed text-taupe">
        Попробуйте обновить экран. Ваши данные в безопасности — если ошибка
        повторится, свяжитесь с администратором студии.
      </p>
      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="btn-luxury inline-flex min-h-[46px] items-center gap-2 rounded-full bg-rose-deep px-6 text-[13px] font-semibold text-white hover:bg-ink"
        >
          <RefreshCw className="h-4 w-4" />
          <span>Повторить попытку</span>
        </button>
        <Link
          href="/"
          className="inline-flex min-h-[46px] items-center rounded-full border border-ink/15 bg-surface px-6 text-[13px] font-medium text-ink hover:border-rose-deep"
        >
          На главную
        </Link>
      </div>
    </div>
  );
}
