"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  BarChart3,
  Building2,
  CalendarPlus,
  History,
  Inbox,
  LayoutDashboard,
  LogOut,
  MoreHorizontal,
  Scissors,
  UserCheck,
  Users,
} from "lucide-react";
import { BrandLogo } from "@/components/client/BrandLogo";
import type { Master, Service } from "@/lib/db/types";
import { AnalyticsTab } from "./AnalyticsTab";
import { ClientsDirectory } from "./ClientsDirectory";
import { DashboardTab } from "./DashboardTab";
import { HistoryTab } from "./HistoryTab";
import { ManualBookingForm } from "./ManualBookingForm";
import { MastersManager } from "./MastersManager";
import { MoreTab, type MoreSectionId } from "./MoreTab";
import { RequestsTab } from "./RequestsTab";
import { ServicesManager } from "./ServicesManager";
import { StudioSettingsForm } from "./StudioSettingsForm";

type AdminRoute =
  | "dashboard"
  | "requests"
  | "history"
  | "analytics"
  | "more"
  | "masters"
  | "services"
  | "manual_booking"
  | "clients"
  | "settings";

interface AdminWorkspaceProps {
  adminLogin: string;
}

export function AdminWorkspace({ adminLogin }: AdminWorkspaceProps) {
  const router = useRouter();
  const [route, setRoute] = useState<AdminRoute>("dashboard");
  const [mobileMoreSection, setMobileMoreSection] =
    useState<MoreSectionId>("menu");
  const [masters, setMasters] = useState<Master[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [refreshKey, setRefreshKey] = useState(0);

  const loadRefs = useCallback(async () => {
    try {
      const [mRes, sRes, dRes] = await Promise.all([
        fetch("/api/admin/masters"),
        fetch("/api/admin/services"),
        fetch("/api/admin/dashboard"),
      ]);
      if (mRes.status === 401 || sRes.status === 401 || dRes.status === 401) {
        router.refresh();
        return;
      }
      const mJson = (await mRes.json()) as {
        success: boolean;
        data?: { masters: Master[] };
      };
      const sJson = (await sRes.json()) as {
        success: boolean;
        data?: { services: Service[] };
      };
      const dJson = (await dRes.json()) as {
        success: boolean;
        data?: { stats: { pendingTotal: number } };
      };

      if (mJson.success && mJson.data) setMasters(mJson.data.masters);
      if (sJson.success && sJson.data) setServices(sJson.data.services);
      if (dJson.success && dJson.data) {
        setPendingCount(dJson.data.stats.pendingTotal);
      }
    } catch {
      // Ignore transient errors
    }
  }, [router]);

  useEffect(() => {
    void loadRefs();
  }, [loadRefs, refreshKey]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [route, mobileMoreSection]);

  const handleDataChanged = () => {
    setRefreshKey((k) => k + 1);
  };

  const handleLogout = async () => {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    router.refresh();
  };

  const desktopPrimaryNav: Array<{
    id: AdminRoute;
    label: string;
    icon: typeof LayoutDashboard;
    badge?: number;
  }> = [
    { id: "dashboard", label: "Дашборд", icon: LayoutDashboard },
    {
      id: "requests",
      label: "Заявки",
      icon: Inbox,
      badge: pendingCount > 0 ? pendingCount : undefined,
    },
    { id: "history", label: "История", icon: History },
    { id: "analytics", label: "Аналитика", icon: BarChart3 },
  ];

  const desktopManageNav: Array<{
    id: AdminRoute;
    label: string;
    icon: typeof UserCheck;
  }> = [
    { id: "masters", label: "Мастера и графики", icon: UserCheck },
    { id: "services", label: "Услуги и прайс", icon: Scissors },
    { id: "manual_booking", label: "Ручная запись", icon: CalendarPlus },
    { id: "clients", label: "Клиенты", icon: Users },
    { id: "settings", label: "Реквизиты студии", icon: Building2 },
  ];

  const mobileNav: Array<{
    id: "dashboard" | "requests" | "history" | "analytics" | "more";
    label: string;
    icon: typeof LayoutDashboard;
    badge?: number;
  }> = [
    { id: "dashboard", label: "Дашборд", icon: LayoutDashboard },
    {
      id: "requests",
      label: "Заявки",
      icon: Inbox,
      badge: pendingCount > 0 ? pendingCount : undefined,
    },
    { id: "history", label: "История", icon: History },
    { id: "analytics", label: "Аналитика", icon: BarChart3 },
    { id: "more", label: "Ещё", icon: MoreHorizontal },
  ];

  const activeMobileTab =
    route === "dashboard" ||
    route === "requests" ||
    route === "history" ||
    route === "analytics"
      ? route
      : "more";

  return (
    <div className="min-h-dvh bg-ivory text-ink lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden w-72 shrink-0 flex-col justify-between border-r border-ink/8 bg-surface p-6 lg:flex">
        <div className="space-y-8">
          <div className="flex items-center justify-between">
            <BrandLogo />
          </div>

          <div className="space-y-6">
            <div className="space-y-1">
              <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-taupe">
                Операции
              </p>
              {desktopPrimaryNav.map((item) => {
                const Icon = item.icon;
                const active = route === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setRoute(item.id)}
                    className={`relative flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-[14px] font-medium transition-colors active:scale-[0.985] ${
                      active
                        ? "text-ivory"
                        : "text-taupe hover:bg-ivory hover:text-ink"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="admin-sidebar-active"
                        transition={{ type: "spring", stiffness: 380, damping: 34 }}
                        className="absolute inset-0 rounded-xl bg-ink"
                      />
                    )}
                    <span className="relative z-10 flex items-center gap-3">
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </span>
                    {item.badge !== undefined && (
                      <span
                        className={`relative z-10 rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                          active
                            ? "bg-rose text-white"
                            : "bg-warning-soft text-warning"
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="space-y-1">
              <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-taupe">
                Студия
              </p>
              {desktopManageNav.map((item) => {
                const Icon = item.icon;
                const active = route === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setRoute(item.id)}
                    className={`relative flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-[14px] font-medium transition-colors active:scale-[0.985] ${
                      active
                        ? "text-ivory"
                        : "text-taupe hover:bg-ivory hover:text-ink"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="admin-sidebar-active"
                        transition={{ type: "spring", stiffness: 380, damping: 34 }}
                        className="absolute inset-0 rounded-xl bg-ink"
                      />
                    )}
                    <span className="relative z-10 flex items-center gap-3">
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="space-y-3 border-t border-ink/8 pt-4">
          <p className="px-2 text-[12px] text-taupe">
            Администратор: <strong className="text-ink">{adminLogin}</strong>
          </p>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-[13px] font-medium text-danger transition-colors hover:bg-danger-soft active:scale-[0.985]"
          >
            <LogOut className="h-4 w-4" />
            Выйти
          </button>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-ink/8 bg-ivory/90 px-4 py-3 backdrop-blur-xl lg:hidden">
        <BrandLogo compact />
        <span className="rounded-full bg-surface px-3 py-1 text-[11px] font-medium text-taupe">
          Админ · {adminLogin}
        </span>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 px-4 pb-28 pt-5 sm:px-6 lg:px-10 lg:py-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={route}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto max-w-5xl"
          >
            {route === "dashboard" && (
              <DashboardTab masters={masters} onDataChanged={handleDataChanged} />
            )}
            {route === "requests" && (
              <RequestsTab masters={masters} onDataChanged={handleDataChanged} />
            )}
            {route === "history" && <HistoryTab masters={masters} />}
            {route === "analytics" && <AnalyticsTab masters={masters} />}
            {route === "more" && (
              <MoreTab
                section={mobileMoreSection}
                onChangeSection={setMobileMoreSection}
                masters={masters}
                services={services}
                onDataChanged={handleDataChanged}
                onLogout={handleLogout}
              />
            )}
            {route === "masters" && (
              <MastersManager services={services} onChanged={handleDataChanged} />
            )}
            {route === "services" && (
              <ServicesManager services={services} onChanged={handleDataChanged} />
            )}
            {route === "manual_booking" && (
              <ManualBookingForm
                services={services.filter((s) => s.isActive)}
                masters={masters.filter((m) => m.isActive)}
                onCreated={handleDataChanged}
              />
            )}
            {route === "clients" && <ClientsDirectory />}
            {route === "settings" && <StudioSettingsForm />}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Mobile Fixed 5-Tab Bottom Navigation Bar */}
      <nav
        aria-label="Навигация админ-панели"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-ink/10 bg-surface/95 px-1 pb-[calc(env(safe-area-inset-bottom,0px)+6px)] pt-1.5 backdrop-blur-xl lg:hidden"
      >
        {mobileNav.map((item) => {
          const Icon = item.icon;
          const active = activeMobileTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (item.id === "more") {
                  setMobileMoreSection("menu");
                }
                setRoute(item.id);
              }}
              className={`relative flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[10px] font-medium transition-colors active:scale-[0.95] ${
                active ? "text-rose-deep" : "text-taupe"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="admin-mobile-active"
                  transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  className="absolute top-0 h-[2.5px] w-7 rounded-full bg-rose-deep"
                />
              )}
              <span className="relative">
                <Icon className="h-5 w-5 stroke-[1.8]" />
                {item.badge !== undefined && (
                  <span className="absolute -right-2 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-deep px-1 text-[9px] font-bold text-white tabular-nums">
                    {item.badge}
                  </span>
                )}
              </span>
              <span className="leading-none">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
