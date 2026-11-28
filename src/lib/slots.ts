import type {
  Booking,
  LocalDbState,
  Master,
  MasterDateOverride,
  MasterService,
  MasterWeeklySchedule,
  Service,
  StudioSettings,
  TimeRange,
} from "@/lib/db/types";
import { getDayOfWeek, getStudioNow, minutesToTime } from "@/lib/time";

export interface SlotMasterCandidate {
  masterId: string;
  masterName: string;
  masterRole: string;
  masterAvatarUrl: string;
  price: number;
  durationMinutes: number;
  dayBookingCount: number;
}

export interface SlotOption {
  startMinutes: number;
  endMinutes: number;
  time: string;
  availableMasters: SlotMasterCandidate[];
}

function rangesOverlap(
  aStart: number,
  aEnd: number,
  bStart: number,
  bEnd: number,
): boolean {
  return aStart < bEnd && aEnd > bStart;
}

function getEffectiveWorkingWindow(
  masterId: string,
  date: string,
  schedules: MasterWeeklySchedule[],
  overrides: MasterDateOverride[],
): {
  isWorking: boolean;
  startMinutes: number;
  endMinutes: number;
  breaks: TimeRange[];
} {
  const override = overrides.find(
    (o) => o.masterId === masterId && o.date === date,
  );
  if (override) {
    if (override.isDayOff) {
      return { isWorking: false, startMinutes: 0, endMinutes: 0, breaks: [] };
    }
    return {
      isWorking: true,
      startMinutes: override.startMinutes ?? 10 * 60,
      endMinutes: override.endMinutes ?? 20 * 60,
      breaks: override.breaks ?? [],
    };
  }

  const dow = getDayOfWeek(date);
  const weekly = schedules.find(
    (s) => s.masterId === masterId && s.dayOfWeek === dow,
  );
  if (!weekly || !weekly.isWorking) {
    return { isWorking: false, startMinutes: 0, endMinutes: 0, breaks: [] };
  }

  return {
    isWorking: true,
    startMinutes: weekly.startMinutes,
    endMinutes: weekly.endMinutes,
    breaks: weekly.breaks ?? [],
  };
}

export function computeMasterSlots(params: {
  master: Master;
  durationMinutes: number;
  schedules: MasterWeeklySchedule[];
  overrides: MasterDateOverride[];
  bookings: Booking[];
  date: string;
  settings: StudioSettings;
  ignoreBookingId?: string;
}): number[] {
  const {
    master,
    durationMinutes,
    schedules,
    overrides,
    bookings,
    date,
    settings,
    ignoreBookingId,
  } = params;

  if (!master.isActive) return [];

  const studioNow = getStudioNow(settings.timezone);
  if (date < studioNow.date) return [];

  const window = getEffectiveWorkingWindow(
    master.id,
    date,
    schedules,
    overrides,
  );
  if (!window.isWorking) return [];

  const step = Math.max(15, settings.slotStepMinutes || 30);
  const buffer = Math.max(0, settings.bufferMinutes || 0);
  const minAllowedStart =
    date === studioNow.date
      ? studioNow.minutes + Math.max(0, settings.minLeadTimeMinutes || 0)
      : -1;

  const busyRanges: TimeRange[] = [
    ...window.breaks,
    ...bookings
      .filter(
        (b) =>
          b.masterId === master.id &&
          b.date === date &&
          b.id !== ignoreBookingId &&
          (b.status === "pending" || b.status === "confirmed"),
      )
      .map((b) => ({
        startMinutes: b.startMinutes - buffer,
        endMinutes: b.endMinutes + buffer,
      })),
  ];

  const slots: number[] = [];
  for (
    let start = window.startMinutes;
    start + durationMinutes <= window.endMinutes;
    start += step
  ) {
    if (minAllowedStart >= 0 && start < minAllowedStart) {
      continue;
    }

    const end = start + durationMinutes;
    const hasConflict = busyRanges.some((busy) =>
      rangesOverlap(start, end, busy.startMinutes, busy.endMinutes),
    );
    if (!hasConflict) {
      slots.push(start);
    }
  }

  return slots;
}

export function isSlotAvailableForMaster(params: {
  state: LocalDbState;
  masterId: string;
  serviceId: string;
  date: string;
  startMinutes: number;
  ignoreBookingId?: string;
}): { available: boolean; durationMinutes: number; price: number } {
  const { state, masterId, serviceId, date, startMinutes, ignoreBookingId } =
    params;
  const master = state.masters.find((m) => m.id === masterId && m.isActive);
  const service = state.services.find((s) => s.id === serviceId && s.isActive);
  const ms = state.masterServices.find(
    (item) => item.masterId === masterId && item.serviceId === serviceId,
  );

  if (!master || !service || !ms) {
    return { available: false, durationMinutes: 0, price: 0 };
  }

  const durationMinutes = ms.durationMinutes ?? service.baseDurationMinutes;
  const slots = computeMasterSlots({
    master,
    durationMinutes,
    schedules: state.masterSchedules,
    overrides: state.masterDateOverrides,
    bookings: state.bookings,
    date,
    settings: state.settings,
    ignoreBookingId,
  });

  return {
    available: slots.includes(startMinutes),
    durationMinutes,
    price: ms.price,
  };
}

export function computeAvailableSlots(params: {
  state: LocalDbState;
  serviceId: string;
  masterId: string | "any";
  date: string;
  ignoreBookingId?: string;
}): { date: string; service: Service | null; slots: SlotOption[] } {
  const { state, serviceId, masterId, date, ignoreBookingId } = params;
  const service = state.services.find((s) => s.id === serviceId && s.isActive) ?? null;
  if (!service) {
    return { date, service: null, slots: [] };
  }

  const relevantMasterServices: MasterService[] = state.masterServices.filter(
    (ms) =>
      ms.serviceId === serviceId &&
      (masterId === "any" || ms.masterId === masterId),
  );

  const slotMap = new Map<number, SlotMasterCandidate[]>();

  for (const ms of relevantMasterServices) {
    const master = state.masters.find(
      (m) => m.id === ms.masterId && m.isActive,
    );
    if (!master) continue;

    const durationMinutes = ms.durationMinutes ?? service.baseDurationMinutes;
    const freeStarts = computeMasterSlots({
      master,
      durationMinutes,
      schedules: state.masterSchedules,
      overrides: state.masterDateOverrides,
      bookings: state.bookings,
      date,
      settings: state.settings,
      ignoreBookingId,
    });

    const dayBookingCount = state.bookings.filter(
      (b) =>
        b.masterId === master.id &&
        b.date === date &&
        (b.status === "pending" || b.status === "confirmed"),
    ).length;

    for (const startMinutes of freeStarts) {
      const candidate: SlotMasterCandidate = {
        masterId: master.id,
        masterName: master.name,
        masterRole: master.role,
        masterAvatarUrl: master.avatarUrl,
        price: ms.price,
        durationMinutes,
        dayBookingCount,
      };
      const existing = slotMap.get(startMinutes) ?? [];
      existing.push(candidate);
      slotMap.set(startMinutes, existing);
    }
  }

  const slots: SlotOption[] = Array.from(slotMap.entries())
    .sort(([a], [b]) => a - b)
    .map(([startMinutes, candidates]) => {
      const sortedCandidates = [...candidates].sort((a, b) => {
        if (a.dayBookingCount !== b.dayBookingCount) {
          return a.dayBookingCount - b.dayBookingCount;
        }
        return a.price - b.price;
      });
      const primaryDuration =
        sortedCandidates[0]?.durationMinutes ?? service.baseDurationMinutes;

      return {
        startMinutes,
        endMinutes: startMinutes + primaryDuration,
        time: minutesToTime(startMinutes),
        availableMasters: sortedCandidates,
      };
    });

  return { date, service, slots };
}
