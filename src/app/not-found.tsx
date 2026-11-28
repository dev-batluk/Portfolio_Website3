import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BrandLogo } from "@/components/client/BrandLogo";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-ivory px-5 py-12 text-center">
      <BrandLogo />
      <p className="mt-8 text-[11px] font-semibold uppercase tracking-[0.22em] text-rose-deep">
        404 · Страница не найдена
      </p>
      <h1 className="mt-2 font-serif text-[36px] font-normal leading-tight text-ink sm:text-[48px]">
        Эта страница не обнаружена
      </h1>
      <p className="mt-3 max-w-md text-[14px] leading-relaxed text-taupe">
        Возможно, ссылка устарела или адрес набран с опечаткой. Вернитесь на
        главную страницу AFINA Beauty Studio, чтобы выбрать процедуру или записаться на визит.
      </p>
      <Link
        href="/"
        className="btn-luxury mt-7 inline-flex min-h-[46px] items-center gap-2 rounded-full bg-ink px-6 text-[13px] font-semibold text-ivory hover:bg-rose-deep"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>На главную страницу</span>
      </Link>
    </div>
  );
}
