"use client";

import {
  Building2,
  CalendarPlus,
  ChevronLeft,
  LogOut,
  Scissors,
  UserCheck,
  Users,
} from "lucide-react";
import type { Master, Service } from "@/lib/db/types";
import { ClientsDirectory } from "./ClientsDirectory";
import { ManualBookingForm } from "./ManualBookingForm";
import { MastersManager } from "./MastersManager";
import { ServicesManager } from "./ServicesManager";
import { StudioSettingsForm } from "./StudioSettingsForm";

export type MoreSectionId =
  | "menu"
  | "masters"
  | "services"
  | "manual_booking"
  | "clients"
  | "settings";

interface MoreTabProps {
  section: MoreSectionId;
  onChangeSection: (section: MoreSectionId) => void;
  masters: Master[];
  services: Service[];
  onDataChanged: () => void;
  onLogout: () => void;
}

export function MoreTab({
  section,
  onChangeSection,
  masters,
  services,
  onDataChanged,
  onLogout,
}: MoreTabProps) {
  const current = section;
  const openSub = (id: MoreSectionId) => onChangeSection(id);

  const items = [
    {
      id: "masters" as const,
      title: "Мастера и графики",
      desc: "Расписание, перерывы, индивидуальный прайс",
      icon: UserCheck,
    },
    {
      id: "services" as const,
      title: "Услуги и прайс",
      desc: "Категории, стоимость, длительность",
      icon: Scissors,
    },
    {
      id: "manual_booking" as const,
      title: "Ручное добавление записи",
      desc: "Создать визит по телефону или в зале",
      icon: CalendarPlus,
    },
    {
      id: "clients" as const,
      title: "Клиенты",
      desc: "База гостей и история посещений",
      icon: Users,
    },
    {
      id: "settings" as const,
      title: "Реквизиты студии",
      desc: "Контакты, адрес и юридические данные",
      icon: Building2,
    },
  ];

  return (
    <div className="space-y-5">
      {current !== "menu" && (
        <button
          type="button"
          onClick={() => openSub("menu")}
          className="inline-flex min-h-[38px] items-center gap-1 rounded-full border border-ink/12 bg-surface px-3.5 text-[12px] font-medium text-ink lg:hidden"
        >
          <ChevronLeft className="h-4 w-4" />
          <span>Назад в «Ещё»</span>
        </button>
      )}

      {current === "menu" && (
        <div className="space-y-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-rose-deep">
              Управление
            </p>
            <h1 className="mt-0.5 font-serif text-[30px] font-medium text-ink">
              Ещё
            </h1>
          </div>

          <div className="space-y-2.5">
            {items.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => openSub(item.id)}
                  className="flex w-full items-center gap-3.5 rounded-2xl border border-ink/8 bg-surface p-4 text-left transition-colors hover:border-rose/40"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-linen text-rose-deep">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-[15px] font-semibold text-ink">
                      {item.title}
                    </p>
                    <p className="text-[12px] text-taupe">{item.desc}</p>
                  </div>
                </button>
              );
            })}

            <button
              type="button"
              onClick={onLogout}
              className="flex w-full items-center gap-3.5 rounded-2xl border border-danger/20 bg-surface p-4 text-left text-danger transition-colors hover:bg-danger-soft"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-danger-soft">
                <LogOut className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[15px] font-semibold">Выйти из панели</p>
                <p className="text-[12px] opacity-80">Завершить текущую сессию</p>
              </div>
            </button>
          </div>
        </div>
      )}

      {current === "masters" && (
        <MastersManager services={services} onChanged={onDataChanged} />
      )}
      {current === "services" && (
        <ServicesManager services={services} onChanged={onDataChanged} />
      )}
      {current === "manual_booking" && (
        <ManualBookingForm
          services={services.filter((s) => s.isActive)}
          masters={masters.filter((m) => m.isActive)}
          onCreated={onDataChanged}
        />
      )}
      {current === "clients" && <ClientsDirectory />}
      {current === "settings" && <StudioSettingsForm />}
    </div>
  );
}
