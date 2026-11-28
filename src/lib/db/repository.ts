import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { STUDIO_CONFIG } from "@/config/studio.config";
import type {
  AnalyticsBucket,
  AnalyticsMasterRow,
  AnalyticsResult,
  Booking,
  BookingStatus,
  ClientSummary,
  EnrichedBooking,
  LocalDbState,
  Master,
  MasterDateOverride,
  MasterWeeklySchedule,
  NotificationLog,
  Service,
  StudioSettings,
} from "@/lib/db/types";
import { sanitizeText } from "@/lib/security";
import { isSlotAvailableForMaster } from "@/lib/slots";
import {
  addDays,
  formatMonthLabel,
  formatRussianDateShort,
  getStudioNow,
  normalizePhone,
} from "@/lib/time";

const IS_SERVERLESS = Boolean(
  process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME,
);
const DB_DIR = IS_SERVERLESS
  ? path.join(os.tmpdir(), "afina-beauty-data")
  : path.join(process.cwd(), ".local-data");
const DB_PATH = path.join(DB_DIR, "afina-db.json");

let memoryState: LocalDbState | null = null;

let writeQueue: Promise<unknown> = Promise.resolve();

function withWriteLock<T>(fn: () => Promise<T>): Promise<T> {
  const next = writeQueue.then(fn, fn);
  writeQueue = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

export function generateToken(bytes = 12): string {
  return crypto.randomBytes(bytes).toString("base64url");
}

function buildSeedBookings(settings: StudioSettings): Booking[] {
  const now = getStudioNow(settings.timezone);
  const today = now.date;
  const isoNow = new Date().toISOString();

  const pastClients = [
    { name: "Виктория Морозова", phone: "+7 (926) 412-88-10" },
    { name: "Екатерина Смирнова", phone: "+7 (916) 731-45-22" },
    { name: "Алина Романова", phone: "+7 (903) 519-04-71" },
    { name: "Дарья Кузнецова", phone: "+7 (985) 210-63-19" },
    { name: "Полина Волкова", phone: "+7 (925) 890-14-35" },
    { name: "Ольга Титова", phone: "+7 (915) 332-91-48" },
    { name: "Анастасия Лебедева", phone: "+7 (965) 114-56-09" },
    { name: "Ксения Фёдорова", phone: "+7 (905) 748-29-11" },
  ];

  const samplePairs: Array<{
    serviceId: string;
    masterId: string;
    basePrice: number;
    duration: number;
    finalPrice?: number;
    priceNote?: string;
  }> = [
    { serviceId: "srv-face-glow", masterId: "mst-anna", basePrice: 6200, duration: 60 },
    {
      serviceId: "srv-hair-airtouch",
      masterId: "mst-elena",
      basePrice: 14500,
      duration: 180,
      finalPrice: 15800,
      priceNote: "Доп. уход за длинными волосами",
    },
    {
      serviceId: "srv-nails-gel",
      masterId: "mst-sofia",
      basePrice: 3400,
      duration: 90,
      finalPrice: 3900,
      priceNote: "Дизайн френч на 10 ногтях",
    },
    { serviceId: "srv-brows-lam", masterId: "mst-maria", basePrice: 3200, duration: 60 },
    { serviceId: "srv-face-sculpt", masterId: "mst-anna", basePrice: 5100, duration: 60 },
    { serviceId: "srv-hair-tokio", masterId: "mst-elena", basePrice: 7200, duration: 90 },
    { serviceId: "srv-pedicure-spa", masterId: "mst-sofia", basePrice: 4600, duration: 90 },
    {
      serviceId: "srv-makeup-evening",
      masterId: "mst-maria",
      basePrice: 5500,
      duration: 60,
      finalPrice: 5000,
      priceNote: "Комплимент постоянного гостя",
    },
  ];

  const bookings: Booking[] = [];

  const dayOffsets = [
    -34, -31, -28, -25, -22, -19, -17, -14, -12, -10, -8, -6, -5, -4, -3, -2, -1, -1,
  ];
  dayOffsets.forEach((offset, idx) => {
    const client = pastClients[idx % pastClients.length]!;
    const pair = samplePairs[idx % samplePairs.length]!;
    const date = addDays(today, offset);
    const startMinutes = 10 * 60 + (idx % 5) * 90;
    const isCancelled = idx === 4 || idx === 11;

    bookings.push({
      id: `bk-seed-hist-${idx + 1}`,
      publicToken: generateToken(18),
      serviceId: pair.serviceId,
      masterId: pair.masterId,
      clientName: client.name,
      clientPhone: client.phone,
      clientPhoneNormalized: normalizePhone(client.phone),
      date,
      startMinutes,
      endMinutes: startMinutes + pair.duration,
      status: isCancelled ? "cancelled" : "completed",
      basePrice: pair.basePrice,
      finalPrice: isCancelled ? null : (pair.finalPrice ?? pair.basePrice),
      priceNote: isCancelled ? null : (pair.priceNote ?? null),
      cancelReason: isCancelled ? "Перенос планов клиента" : null,
      adminComment: null,
      telegramChatId: idx % 2 === 0 ? `demo_chat_${idx + 1}` : null,
      telegramUsername: idx % 2 === 0 ? `client_${idx + 1}` : null,
      telegramLinkedAt: idx % 2 === 0 ? isoNow : null,
      confirmedAt: isoNow,
      completedAt: isCancelled ? null : isoNow,
      cancelledAt: isCancelled ? isoNow : null,
      reminder24hSentAt: isoNow,
      reminder8hSentAt: isoNow,
      reminder2hSentAt: isoNow,
      source: "web",
      createdAt: isoNow,
      updatedAt: isoNow,
    });
  });

  const nextSlotStart = Math.min(
    19 * 60,
    Math.max(11 * 60, Math.ceil((now.minutes + 60) / 30) * 30),
  );
  const laterSlotStart = Math.min(20 * 60, nextSlotStart + 90);

  bookings.push(
    {
      id: "bk-seed-today-1",
      publicToken: generateToken(18),
      serviceId: "srv-nails-japan",
      masterId: "mst-sofia",
      clientName: "Елизавета Громова",
      clientPhone: "+7 (916) 540-18-92",
      clientPhoneNormalized: "+79165401892",
      date: today,
      startMinutes: 10 * 60,
      endMinutes: 11 * 60,
      status: "completed",
      basePrice: 2800,
      finalPrice: 2800,
      priceNote: null,
      cancelReason: null,
      adminComment: null,
      telegramChatId: "demo_chat_today_1",
      telegramUsername: "liza_g",
      telegramLinkedAt: isoNow,
      confirmedAt: isoNow,
      completedAt: isoNow,
      cancelledAt: null,
      reminder24hSentAt: isoNow,
      reminder8hSentAt: isoNow,
      reminder2hSentAt: isoNow,
      source: "web",
      createdAt: isoNow,
      updatedAt: isoNow,
    },
    {
      id: "bk-seed-today-2",
      publicToken: generateToken(18),
      serviceId: "srv-face-glow",
      masterId: "mst-anna",
      clientName: "Валерия Новикова",
      clientPhone: "+7 (926) 804-31-77",
      clientPhoneNormalized: "+79268043177",
      date: today,
      startMinutes: nextSlotStart,
      endMinutes: nextSlotStart + 60,
      status: "confirmed",
      basePrice: 6200,
      finalPrice: null,
      priceNote: null,
      cancelReason: null,
      adminComment: "Предпочитает зелёный чай с жасмином",
      telegramChatId: "demo_chat_today_2",
      telegramUsername: "valeria_n",
      telegramLinkedAt: isoNow,
      confirmedAt: isoNow,
      completedAt: null,
      cancelledAt: null,
      reminder24hSentAt: isoNow,
      reminder8hSentAt: null,
      reminder2hSentAt: null,
      source: "web",
      createdAt: isoNow,
      updatedAt: isoNow,
    },
    {
      id: "bk-seed-today-3",
      publicToken: generateToken(18),
      serviceId: "srv-brows-lam",
      masterId: "mst-maria",
      clientName: "Софья Мельник",
      clientPhone: "+7 (903) 612-79-40",
      clientPhoneNormalized: "+79036127940",
      date: today,
      startMinutes: laterSlotStart,
      endMinutes: laterSlotStart + 60,
      status: "pending",
      basePrice: 3200,
      finalPrice: null,
      priceNote: null,
      cancelReason: null,
      adminComment: null,
      telegramChatId: null,
      telegramUsername: null,
      telegramLinkedAt: null,
      confirmedAt: null,
      completedAt: null,
      cancelledAt: null,
      reminder24hSentAt: null,
      reminder8hSentAt: null,
      reminder2hSentAt: null,
      source: "web",
      createdAt: isoNow,
      updatedAt: isoNow,
    },
  );

  bookings.push(
    {
      id: "bk-seed-tomorrow-1",
      publicToken: generateToken(18),
      serviceId: "srv-hair-tokio",
      masterId: "mst-elena",
      clientName: "Маргарита Захарова",
      clientPhone: "+7 (985) 391-02-84",
      clientPhoneNormalized: "+79853910284",
      date: addDays(today, 1),
      startMinutes: 11 * 60,
      endMinutes: 12 * 60 + 30,
      status: "pending",
      basePrice: 7200,
      finalPrice: null,
      priceNote: null,
      cancelReason: null,
      adminComment: null,
      telegramChatId: "demo_chat_tmrw_1",
      telegramUsername: "margo_z",
      telegramLinkedAt: isoNow,
      confirmedAt: null,
      completedAt: null,
      cancelledAt: null,
      reminder24hSentAt: null,
      reminder8hSentAt: null,
      reminder2hSentAt: null,
      source: "web",
      createdAt: isoNow,
      updatedAt: isoNow,
    },
    {
      id: "bk-seed-tomorrow-2",
      publicToken: generateToken(18),
      serviceId: "srv-nails-gel",
      masterId: "mst-sofia",
      clientName: "Татьяна Киселёва",
      clientPhone: "+7 (925) 774-15-63",
      clientPhoneNormalized: "+79257741563",
      date: addDays(today, 2),
      startMinutes: 15 * 60,
      endMinutes: 16 * 60 + 30,
      status: "confirmed",
      basePrice: 3400,
      finalPrice: null,
      priceNote: null,
      cancelReason: null,
      adminComment: null,
      telegramChatId: null,
      telegramUsername: null,
      telegramLinkedAt: null,
      confirmedAt: isoNow,
      completedAt: null,
      cancelledAt: null,
      reminder24hSentAt: null,
      reminder8hSentAt: null,
      reminder2hSentAt: null,
      source: "admin",
      createdAt: isoNow,
      updatedAt: isoNow,
    },
  );

  return bookings;
}

function createInitialDbState(): LocalDbState {
  const settings: StudioSettings = { ...STUDIO_CONFIG.defaultSettings };
  return {
    version: 1,
    settings,
    services: STUDIO_CONFIG.services.map((s) => ({ ...s })),
    masters: STUDIO_CONFIG.masters.map((m) => ({ ...m })),
    masterServices: STUDIO_CONFIG.masterServices.map((ms) => ({ ...ms })),
    masterSchedules: STUDIO_CONFIG.masterSchedules.map((sch) => ({
      ...sch,
      breaks: sch.breaks.map((b) => ({ ...b })),
    })),
    masterDateOverrides: [],
    bookings: buildSeedBookings(settings),
    notificationLogs: [],
  };
}

async function ensureDbLoaded(): Promise<LocalDbState> {
  try {
    const raw = await fs.readFile(DB_PATH, "utf8");
    const parsed = JSON.parse(raw) as LocalDbState;
    if (parsed && typeof parsed === "object" && Array.isArray(parsed.services)) {
      memoryState = parsed;
      return parsed;
    }
  } catch {
    // Missing or unreadable -> fall back to in-memory or initialize seed
  }

  if (memoryState) {
    return memoryState;
  }

  const initial = createInitialDbState();
  memoryState = initial;
  await persistDbState(initial);
  return initial;
}

async function persistDbState(state: LocalDbState): Promise<void> {
  memoryState = state;
  try {
    await fs.mkdir(DB_DIR, { recursive: true });
    const tmpPath = `${DB_PATH}.${process.pid}.${Date.now()}.tmp`;
    await fs.writeFile(tmpPath, JSON.stringify(state, null, 2), {
      encoding: "utf8",
      mode: 0o600,
    });
    await fs.rename(tmpPath, DB_PATH);
  } catch (err) {
    if (IS_SERVERLESS) {
      console.warn("Serverless filesystem write fallback active:", err);
      return;
    }
    throw err;
  }
}

export async function readDbState(): Promise<LocalDbState> {
  return withWriteLock(async () => ensureDbLoaded());
}

export function enrichBooking(booking: Booking, state: LocalDbState): EnrichedBooking {
  const service = state.services.find((s) => s.id === booking.serviceId);
  const master = state.masters.find((m) => m.id === booking.masterId);
  return {
    ...booking,
    serviceName: service?.name ?? "Услуга",
    serviceCategory: service?.category ?? "",
    masterName: master?.name ?? "Мастер",
    masterRole: master?.role ?? "",
    masterAvatarUrl: master?.avatarUrl ?? "/images/master-anna.webp",
    effectivePrice: booking.finalPrice ?? booking.basePrice,
  };
}

export const dbRepo = {
  async getState(): Promise<LocalDbState> {
    return readDbState();
  },

  async getSettings(): Promise<StudioSettings> {
    const state = await readDbState();
    return state.settings;
  },

  async updateSettings(patch: Partial<StudioSettings>): Promise<StudioSettings> {
    return withWriteLock(async () => {
      const state = await ensureDbLoaded();
      state.settings = { ...state.settings, ...patch };
      await persistDbState(state);
      return state.settings;
    });
  },

  async listServices(includeInactive = false): Promise<Service[]> {
    const state = await readDbState();
    return state.services
      .filter((s) => includeInactive || s.isActive)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  },

  async createService(input: Omit<Service, "id" | "sortOrder">): Promise<Service> {
    return withWriteLock(async () => {
      const state = await ensureDbLoaded();
      const maxOrder = state.services.reduce(
        (acc, s) => Math.max(acc, s.sortOrder),
        0,
      );
      const service: Service = {
        ...input,
        id: `srv-${generateToken(6)}`,
        sortOrder: maxOrder + 1,
      };
      state.services.push(service);
      await persistDbState(state);
      return service;
    });
  },

  async updateService(id: string, patch: Partial<Service>): Promise<Service | null> {
    return withWriteLock(async () => {
      const state = await ensureDbLoaded();
      const idx = state.services.findIndex((s) => s.id === id);
      if (idx === -1) return null;
      const updated = { ...state.services[idx]!, ...patch, id };
      state.services[idx] = updated;
      await persistDbState(state);
      return updated;
    });
  },

  async deleteService(id: string): Promise<boolean> {
    return withWriteLock(async () => {
      const state = await ensureDbLoaded();
      const prevLen = state.services.length;
      state.services = state.services.filter((s) => s.id !== id);
      state.masterServices = state.masterServices.filter((ms) => ms.serviceId !== id);
      if (state.services.length === prevLen) return false;
      await persistDbState(state);
      return true;
    });
  },

  async listMasters(includeInactive = false): Promise<Master[]> {
    const state = await readDbState();
    return state.masters.filter((m) => includeInactive || m.isActive);
  },

  async createMaster(input: {
    master: Omit<Master, "id">;
    services?: Array<{ serviceId: string; price: number; durationMinutes?: number }>;
    schedules?: Array<Omit<MasterWeeklySchedule, "masterId">>;
  }): Promise<Master> {
    return withWriteLock(async () => {
      const state = await ensureDbLoaded();
      const masterId = `mst-${generateToken(6)}`;
      const master: Master = { ...input.master, id: masterId };
      state.masters.push(master);

      if (input.services) {
        for (const srv of input.services) {
          state.masterServices.push({
            masterId,
            serviceId: srv.serviceId,
            price: srv.price,
            durationMinutes: srv.durationMinutes,
          });
        }
      }

      const defaultSchedules =
        input.schedules && input.schedules.length > 0
          ? input.schedules.map((s) => ({ ...s, masterId }))
          : [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({
              masterId,
              dayOfWeek,
              isWorking: dayOfWeek !== 0,
              startMinutes: 10 * 60,
              endMinutes: 20 * 60,
              breaks: [{ startMinutes: 14 * 60, endMinutes: 15 * 60 }],
            }));
      state.masterSchedules.push(...defaultSchedules);

      await persistDbState(state);
      return master;
    });
  },

  async updateMaster(
    id: string,
    patch: {
      master?: Partial<Master>;
      services?: Array<{ serviceId: string; price: number; durationMinutes?: number }>;
      schedules?: Array<Omit<MasterWeeklySchedule, "masterId">>;
    },
  ): Promise<Master | null> {
    return withWriteLock(async () => {
      const state = await ensureDbLoaded();
      const idx = state.masters.findIndex((m) => m.id === id);
      if (idx === -1) return null;

      if (patch.master) {
        state.masters[idx] = { ...state.masters[idx]!, ...patch.master, id };
      }
      if (patch.services) {
        state.masterServices = state.masterServices.filter((ms) => ms.masterId !== id);
        for (const srv of patch.services) {
          state.masterServices.push({
            masterId: id,
            serviceId: srv.serviceId,
            price: srv.price,
            durationMinutes: srv.durationMinutes,
          });
        }
      }
      if (patch.schedules) {
        state.masterSchedules = state.masterSchedules.filter(
          (sch) => sch.masterId !== id,
        );
        for (const sch of patch.schedules) {
          state.masterSchedules.push({
            ...sch,
            masterId: id,
          });
        }
      }

      await persistDbState(state);
      return state.masters[idx]!;
    });
  },

  async deleteMaster(id: string): Promise<boolean> {
    return withWriteLock(async () => {
      const state = await ensureDbLoaded();
      const prev = state.masters.length;
      state.masters = state.masters.filter((m) => m.id !== id);
      state.masterServices = state.masterServices.filter((ms) => ms.masterId !== id);
      state.masterSchedules = state.masterSchedules.filter((s) => s.masterId !== id);
      state.masterDateOverrides = state.masterDateOverrides.filter(
        (o) => o.masterId !== id,
      );
      if (state.masters.length === prev) return false;
      await persistDbState(state);
      return true;
    });
  },

  async upsertDateOverride(
    input: Omit<MasterDateOverride, "id">,
  ): Promise<MasterDateOverride> {
    return withWriteLock(async () => {
      const state = await ensureDbLoaded();
      const existingIdx = state.masterDateOverrides.findIndex(
        (o) => o.masterId === input.masterId && o.date === input.date,
      );
      if (existingIdx >= 0) {
        const updated: MasterDateOverride = {
          ...input,
          id: state.masterDateOverrides[existingIdx]!.id,
        };
        state.masterDateOverrides[existingIdx] = updated;
        await persistDbState(state);
        return updated;
      }

      const created: MasterDateOverride = {
        ...input,
        id: `ovr-${generateToken(6)}`,
      };
      state.masterDateOverrides.push(created);
      await persistDbState(state);
      return created;
    });
  },

  async deleteDateOverride(id: string): Promise<boolean> {
    return withWriteLock(async () => {
      const state = await ensureDbLoaded();
      const prev = state.masterDateOverrides.length;
      state.masterDateOverrides = state.masterDateOverrides.filter((o) => o.id !== id);
      if (state.masterDateOverrides.length === prev) return false;
      await persistDbState(state);
      return true;
    });
  },

  async getBookingById(id: string): Promise<EnrichedBooking | null> {
    const state = await readDbState();
    const booking = state.bookings.find((b) => b.id === id);
    return booking ? enrichBooking(booking, state) : null;
  },

  async getBookingByPublicToken(token: string): Promise<EnrichedBooking | null> {
    const state = await readDbState();
    const booking = state.bookings.find((b) => b.publicToken === token);
    return booking ? enrichBooking(booking, state) : null;
  },

  async listBookings(filters?: {
    status?: BookingStatus | "active" | "all";
    dateFrom?: string;
    dateTo?: string;
    masterId?: string;
    search?: string;
  }): Promise<EnrichedBooking[]> {
    const state = await readDbState();
    const q = filters?.search?.trim().toLowerCase() ?? "";
    const qDigits = q.replace(/\D/g, "");

    return state.bookings
      .filter((b) => {
        if (filters?.status && filters.status !== "all") {
          if (filters.status === "active") {
            if (b.status !== "pending" && b.status !== "confirmed") return false;
          } else if (b.status !== filters.status) {
            return false;
          }
        }
        if (filters?.dateFrom && b.date < filters.dateFrom) return false;
        if (filters?.dateTo && b.date > filters.dateTo) return false;
        if (filters?.masterId && filters.masterId !== "all" && b.masterId !== filters.masterId) {
          return false;
        }
        if (q) {
          const nameMatch = b.clientName.toLowerCase().includes(q);
          const phoneMatch =
            b.clientPhone.toLowerCase().includes(q) ||
            (qDigits.length > 0 && b.clientPhoneNormalized.includes(qDigits));
          if (!nameMatch && !phoneMatch) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return b.startMinutes - a.startMinutes;
      })
      .map((b) => enrichBooking(b, state));
  },

  async createBookingAtomic(input: {
    serviceId: string;
    masterId: string;
    date: string;
    startMinutes: number;
    clientName: string;
    clientPhone: string;
    source: "web" | "admin";
    status?: BookingStatus;
    adminComment?: string | null;
    discountPercent?: number;
    bypassSlotCheck?: boolean;
  }): Promise<{ ok: true; booking: EnrichedBooking } | { ok: false; code: string; message: string }> {
    return withWriteLock(async () => {
      const state = await ensureDbLoaded();
      const service = state.services.find((s) => s.id === input.serviceId && s.isActive);
      if (!service) {
        return { ok: false, code: "SERVICE_NOT_FOUND", message: "Выбранная услуга не найдена." };
      }

      const master = state.masters.find((m) => m.id === input.masterId && m.isActive);
      if (!master) {
        return { ok: false, code: "MASTER_NOT_FOUND", message: "Выбранный мастер не найден." };
      }

      const ms = state.masterServices.find(
        (x) => x.masterId === input.masterId && x.serviceId === input.serviceId,
      );
      const price = ms?.price ?? service.basePrice;
      const clampedDiscount = Math.max(
        0,
        Math.min(50, Math.round(input.discountPercent ?? 0)),
      );
      const effectiveBasePrice =
        clampedDiscount > 0
          ? Math.round((price * (100 - clampedDiscount)) / 100)
          : price;
      const duration = ms?.durationMinutes ?? service.baseDurationMinutes;

      if (!input.bypassSlotCheck) {
        const check = isSlotAvailableForMaster({
          state,
          masterId: input.masterId,
          serviceId: input.serviceId,
          date: input.date,
          startMinutes: input.startMinutes,
        });
        if (!check.available) {
          return {
            ok: false,
            code: "SLOT_TAKEN",
            message: "К сожалению, это время уже занято. Пожалуйста, выберите другой слот.",
          };
        }
      }

      const nowIso = new Date().toISOString();
      const initialStatus: BookingStatus = input.status ?? "pending";
      const safeName = sanitizeText(input.clientName);
      const safePhone = sanitizeText(input.clientPhone);
      const safeComment = input.adminComment ? sanitizeText(input.adminComment) : null;

      const booking: Booking = {
        id: `bk-${generateToken(8)}`,
        publicToken: generateToken(18),
        serviceId: input.serviceId,
        masterId: input.masterId,
        clientName: safeName,
        clientPhone: safePhone,
        clientPhoneNormalized: normalizePhone(safePhone),
        date: input.date,
        startMinutes: input.startMinutes,
        endMinutes: input.startMinutes + duration,
        status: initialStatus,
        basePrice: effectiveBasePrice,
        finalPrice: initialStatus === "completed" ? effectiveBasePrice : null,
        priceNote: null,
        cancelReason: null,
        adminComment: safeComment,
        telegramChatId: null,
        telegramUsername: null,
        telegramLinkedAt: null,
        confirmedAt: initialStatus === "confirmed" ? nowIso : null,
        completedAt: initialStatus === "completed" ? nowIso : null,
        cancelledAt: null,
        reminder24hSentAt: null,
        reminder8hSentAt: null,
        reminder2hSentAt: null,
        source: input.source,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      state.bookings.push(booking);
      await persistDbState(state);
      return { ok: true, booking: enrichBooking(booking, state) };
    });
  },

  async updateBooking(
    id: string,
    patch: Partial<Booking>,
  ): Promise<EnrichedBooking | null> {
    return withWriteLock(async () => {
      const state = await ensureDbLoaded();
      const idx = state.bookings.findIndex((b) => b.id === id);
      if (idx === -1) return null;
      const updated: Booking = {
        ...state.bookings[idx]!,
        ...patch,
        id,
        updatedAt: new Date().toISOString(),
      };
      state.bookings[idx] = updated;
      await persistDbState(state);
      return enrichBooking(updated, state);
    });
  },

  async rescheduleBookingAtomic(input: {
    id: string;
    date: string;
    startMinutes: number;
    masterId?: string;
    bypassSlotCheck?: boolean;
  }): Promise<
    | { ok: true; booking: EnrichedBooking; previousDate: string; previousStartMinutes: number }
    | { ok: false; code: string; message: string }
  > {
    return withWriteLock(async () => {
      const state = await ensureDbLoaded();
      const idx = state.bookings.findIndex((b) => b.id === input.id);
      if (idx === -1) {
        return { ok: false, code: "NOT_FOUND", message: "Запись не найдена." };
      }

      const current = state.bookings[idx]!;
      const targetMasterId = input.masterId ?? current.masterId;
      const service = state.services.find((s) => s.id === current.serviceId);
      const ms = state.masterServices.find(
        (x) => x.masterId === targetMasterId && x.serviceId === current.serviceId,
      );
      const duration =
        ms?.durationMinutes ??
        service?.baseDurationMinutes ??
        current.endMinutes - current.startMinutes;

      if (!input.bypassSlotCheck) {
        const check = isSlotAvailableForMaster({
          state,
          masterId: targetMasterId,
          serviceId: current.serviceId,
          date: input.date,
          startMinutes: input.startMinutes,
          ignoreBookingId: current.id,
        });
        if (!check.available) {
          return {
            ok: false,
            code: "SLOT_TAKEN",
            message: "Выбранное время занято или вне графика мастера.",
          };
        }
      }

      const previousDate = current.date;
      const previousStartMinutes = current.startMinutes;

      const updated: Booking = {
        ...current,
        masterId: targetMasterId,
        date: input.date,
        startMinutes: input.startMinutes,
        endMinutes: input.startMinutes + duration,
        reminder24hSentAt: null,
        reminder8hSentAt: null,
        reminder2hSentAt: null,
        updatedAt: new Date().toISOString(),
      };
      state.bookings[idx] = updated;
      await persistDbState(state);

      return {
        ok: true,
        booking: enrichBooking(updated, state),
        previousDate,
        previousStartMinutes,
      };
    });
  },

  async linkTelegramByToken(params: {
    publicToken: string;
    chatId: string;
    username: string | null;
  }): Promise<EnrichedBooking | null> {
    return withWriteLock(async () => {
      const state = await ensureDbLoaded();
      const idx = state.bookings.findIndex((b) => b.publicToken === params.publicToken);
      if (idx === -1) return null;

      const existing = state.bookings[idx]!;
      if (
        existing.status === "cancelled" ||
        existing.status === "completed" ||
        existing.status === "no_show"
      ) {
        return null;
      }

      if (existing.telegramChatId && existing.telegramChatId !== params.chatId) {
        return null;
      }

      const nowIso = new Date().toISOString();
      const updated: Booking = {
        ...existing,
        telegramChatId: params.chatId,
        telegramUsername: params.username ? sanitizeText(params.username).slice(0, 64) : null,
        telegramLinkedAt: existing.telegramLinkedAt ?? nowIso,
        updatedAt: nowIso,
      };
      state.bookings[idx] = updated;
      await persistDbState(state);
      return enrichBooking(updated, state);
    });
  },

  async listClients(): Promise<ClientSummary[]> {
    const state = await readDbState();
    const map = new Map<string, ClientSummary>();

    for (const raw of state.bookings) {
      const enriched = enrichBooking(raw, state);
      const key = raw.clientPhoneNormalized;
      const existing = map.get(key);
      if (!existing) {
        map.set(key, {
          phoneNormalized: key,
          clientName: raw.clientName,
          clientPhone: raw.clientPhone,
          totalBookings: 1,
          completedVisits: raw.status === "completed" ? 1 : 0,
          cancelledVisits:
            raw.status === "cancelled" || raw.status === "no_show" ? 1 : 0,
          totalSpent:
            raw.status === "completed" ? (raw.finalPrice ?? raw.basePrice) : 0,
          lastVisitDate: raw.status === "completed" ? raw.date : null,
          hasTelegram: Boolean(raw.telegramChatId),
          bookings: [enriched],
        });
      } else {
        existing.totalBookings += 1;
        if (raw.status === "completed") {
          existing.completedVisits += 1;
          existing.totalSpent += raw.finalPrice ?? raw.basePrice;
          if (!existing.lastVisitDate || raw.date > existing.lastVisitDate) {
            existing.lastVisitDate = raw.date;
          }
        }
        if (raw.status === "cancelled" || raw.status === "no_show") {
          existing.cancelledVisits += 1;
        }
        if (raw.telegramChatId) {
          existing.hasTelegram = true;
        }
        existing.bookings.push(enriched);
      }
    }

    return Array.from(map.values())
      .map((client) => ({
        ...client,
        bookings: client.bookings.sort((a, b) => {
          if (a.date !== b.date) return b.date.localeCompare(a.date);
          return b.startMinutes - a.startMinutes;
        }),
      }))
      .sort((a, b) => b.totalSpent - a.totalSpent);
  },

  async getAnalytics(params: {
    mode: "day" | "month" | "period";
    dateFrom: string;
    dateTo: string;
    masterId?: string;
  }): Promise<AnalyticsResult> {
    const state = await readDbState();
    const masterFilter =
      params.masterId && params.masterId !== "all" ? params.masterId : null;

    const inRange = state.bookings.filter((b) => {
      if (b.date < params.dateFrom || b.date > params.dateTo) return false;
      if (masterFilter && b.masterId !== masterFilter) return false;
      return true;
    });

    // STRICT: Revenue calculated strictly from bookings with status === 'completed'
    const completed = inRange
      .filter((b) => b.status === "completed")
      .map((b) => enrichBooking(b, state))
      .sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return b.startMinutes - a.startMinutes;
      });

    const cancelledOrNoShowCount = inRange.filter(
      (b) => b.status === "cancelled" || b.status === "no_show",
    ).length;

    const totalRevenue = completed.reduce((acc, b) => acc + b.effectivePrice, 0);
    const completedCount = completed.length;
    const averageCheck =
      completedCount > 0 ? Math.round(totalRevenue / completedCount) : 0;

    const bucketMap = new Map<string, AnalyticsBucket>();

    if (params.mode === "month") {
      for (const b of completed) {
        const key = b.date.slice(0, 7);
        const existing = bucketMap.get(key) ?? {
          key,
          label: formatMonthLabel(key),
          revenue: 0,
          visits: 0,
        };
        existing.revenue += b.effectivePrice;
        existing.visits += 1;
        bucketMap.set(key, existing);
      }
    } else {
      let cursor = params.dateFrom;
      let guard = 0;
      while (cursor <= params.dateTo && guard < 45) {
        bucketMap.set(cursor, {
          key: cursor,
          label: formatRussianDateShort(cursor),
          revenue: 0,
          visits: 0,
        });
        cursor = addDays(cursor, 1);
        guard += 1;
      }

      for (const b of completed) {
        const existing = bucketMap.get(b.date) ?? {
          key: b.date,
          label: formatRussianDateShort(b.date),
          revenue: 0,
          visits: 0,
        };
        existing.revenue += b.effectivePrice;
        existing.visits += 1;
        bucketMap.set(b.date, existing);
      }
    }

    const series = Array.from(bucketMap.values()).sort((a, b) =>
      a.key.localeCompare(b.key),
    );

    const masterMap = new Map<string, AnalyticsMasterRow>();
    for (const b of completed) {
      const existing = masterMap.get(b.masterId) ?? {
        masterId: b.masterId,
        masterName: b.masterName,
        masterRole: b.masterRole,
        revenue: 0,
        visits: 0,
      };
      existing.revenue += b.effectivePrice;
      existing.visits += 1;
      masterMap.set(b.masterId, existing);
    }

    const byMaster = Array.from(masterMap.values()).sort(
      (a, b) => b.revenue - a.revenue,
    );

    return {
      mode: params.mode,
      dateFrom: params.dateFrom,
      dateTo: params.dateTo,
      totalRevenue,
      completedCount,
      averageCheck,
      cancelledOrNoShowCount,
      series,
      byMaster,
      completedBookings: completed,
    };
  },

  async addNotificationLog(
    log: Omit<NotificationLog, "id" | "createdAt">,
  ): Promise<NotificationLog> {
    return withWriteLock(async () => {
      const state = await ensureDbLoaded();
      const entry: NotificationLog = {
        ...log,
        id: `log-${generateToken(6)}`,
        createdAt: new Date().toISOString(),
      };
      state.notificationLogs.unshift(entry);
      if (state.notificationLogs.length > 200) {
        state.notificationLogs = state.notificationLogs.slice(0, 200);
      }
      await persistDbState(state);
      return entry;
    });
  },

  async listNotificationLogs(limit = 50): Promise<NotificationLog[]> {
    const state = await readDbState();
    return state.notificationLogs.slice(0, limit);
  },

  async deleteBookingForTest(id: string): Promise<boolean> {
    return withWriteLock(async () => {
      const state = await ensureDbLoaded();
      const prev = state.bookings.length;
      state.bookings = state.bookings.filter((b) => b.id !== id);
      if (state.bookings.length === prev) return false;
      await persistDbState(state);
      return true;
    });
  },
};
