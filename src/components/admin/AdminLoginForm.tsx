"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Loader2, Lock } from "lucide-react";
import { BrandLogo } from "@/components/client/BrandLogo";

export function AdminLoginForm() {
  const router = useRouter();
  const [login, setLogin] = useState("admin");
  const [password, setPassword] = useState("admin");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ login, password }),
      });
      const json = (await res.json()) as {
        success: boolean;
        error?: { message: string };
      };

      if (!res.ok || !json.success) {
        setError(json.error?.message ?? "Ошибка входа");
        return;
      }

      router.refresh();
    } catch {
      setError("Ошибка сети. Попробуйте ещё раз.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-dvh items-center justify-center bg-ivory px-4 py-12">
      <div className="w-full max-w-sm rounded-[30px] border border-ink/10 bg-surface p-7 shadow-[0_28px_60px_-28px_rgba(31,26,24,0.2)] sm:p-8">
        <div className="flex flex-col items-center text-center">
          <BrandLogo />
          <div className="mt-5 flex h-11 w-11 items-center justify-center rounded-full bg-linen text-rose-deep">
            <Lock className="h-4 w-4" />
          </div>
          <h1 className="mt-3 font-serif text-[28px] font-medium leading-tight text-ink">
            Панель управления
          </h1>
          <p className="mt-1 text-[13px] text-taupe">
            Служебный вход для администратора студии
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="admin-login"
              className="mb-1.5 block text-[12px] font-semibold text-ink"
            >
              Логин
            </label>
            <input
              id="admin-login"
              type="text"
              autoComplete="username"
              required
              value={login}
              onChange={(e) => setLogin(e.target.value)}
              placeholder="admin"
              className="h-12 w-full rounded-xl border border-ink/12 bg-ivory px-4 text-[14px] text-ink focus:border-rose-deep focus:bg-surface focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="mb-1.5 block text-[12px] font-semibold text-ink"
            >
              Пароль
            </label>
            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="h-12 w-full rounded-xl border border-ink/12 bg-ivory px-4 text-[14px] text-ink focus:border-rose-deep focus:bg-surface focus:outline-none"
            />
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-xl bg-danger-soft px-3.5 py-2.5 text-[13px] text-danger">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-luxury flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-ink px-6 text-[14px] font-semibold text-ivory hover:bg-rose-deep active:scale-[0.98] disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Входим...</span>
              </>
            ) : (
              <span>Войти</span>
            )}
          </button>
        </form>

        <div className="mt-5 rounded-2xl border border-rose/25 bg-linen/70 p-3.5 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-rose-deep">
            Демо-доступ для ознакомления
          </p>
          <p className="mt-1.5 text-[13px] font-medium text-ink">
            Логин:{" "}
            <code className="rounded bg-surface px-1.5 py-0.5 font-mono text-[12px]">
              admin
            </code>{" "}
            · Пароль:{" "}
            <code className="rounded bg-surface px-1.5 py-0.5 font-mono text-[12px]">
              admin
            </code>
          </p>
          <p className="mt-1 text-[11px] text-taupe">
            Поля уже заполнены — просто нажмите «Войти»
          </p>
        </div>
      </div>
    </div>
  );
}
