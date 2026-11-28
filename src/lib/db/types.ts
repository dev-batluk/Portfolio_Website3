export type BookingStatus =
  | "pending"
  | "confirmed"
  | "completed"
  | "cancelled"
  | "no_show";

export interface TimeRange {
  startMinutes: number;
  endMinutes: number;
}

export interface StudioSettings {
  studioName: string;
  shortName: string;
  tagline: string;
  phone: string;
  email: string;
  address: string;
  mapUrl: string;
  workingHoursLabel: string;
  telegramChannelUrl: string;
  whatsappUrl: string;
  instagramHandle: string;
  legalName: string;
  inn: string;
  ogrnip: string;
  bankDetails: string;
  timezone: string;
  currency: string;
  slotStepMinutes: number;
  minLeadTimeMinutes: number;
  bufferMinutes: number;
  telegramAdminChatId?: string;
}

export interface Service {
  id: string;
  category: string;
  name: string;
  description: string;
  basePrice: number;
  baseDurationMinutes: number;
  sortOrder: number;
  isActive: boolean;
  isPopular?: boolean;
}

export interface Master {
  id: string;
  name: string;
  role: string;
  experienceYears: number;
  bio: string;
  avatarUrl: string;
  isActive: boolean;
}

export interface MasterService {
  masterId: string;
  serviceId: string;
  price: number;
  durationMinutes?: number;
}

export interface MasterWeeklySchedule {
  masterId: string;
  dayOfWeek: number; // 0 (Sunday) .. 6 (Saturday)
  isWorking: boolean;
  startMinutes: number;
  endMinutes: number;
  breaks: TimeRange[];
}

export interface MasterDateOverride {
  id: string;
  masterId: string;
  date: string; // YYYY-MM-DD
  isDayOff: boolean;
  startMinutes?: number;
  endMinutes?: number;
  breaks: TimeRange[];
  note?: string;
}

export interface Booking {
  id: string;
  publicToken: string;
  serviceId: string;
  masterId: string;
  clientName: string;
  clientPhone: string;
  clientPhoneNormalized: string;
  date: string; // YYYY-MM-DD in studio timezone
  startMinutes: number;
  endMinutes: number;
  status: BookingStatus;
  basePrice: number;
  finalPrice: number | null;
  priceNote: string | null;
  cancelReason: string | null;
  adminComment: string | null;
  telegramChatId: string | null;
  telegramUsername: string | null;
  telegramLinkedAt: string | null;
  confirmedAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  reminder24hSentAt: string | null;
  reminder8hSentAt: string | null;
  reminder2hSentAt: string | null;
  source: "web" | "admin";
  createdAt: string;
  updatedAt: string;
}

export interface NotificationLog {
  id: string;
  bookingId: string;
  chatId: string | null;
  type:
    | "admin_new_booking"
    | "linked"
    | "confirmed"
    | "rescheduled"
    | "cancelled"
    | "reminder_24h"
    | "reminder_8h"
    | "reminder_2h";
  messagePreview: string;
  deliveryStatus: "sent" | "simulated_local" | "failed";
  errorText?: string;
  createdAt: string;
}

export interface LocalDbState {
  version: number;
  settings: StudioSettings;
  services: Service[];
  masters: Master[];
  masterServices: MasterService[];
  masterSchedules: MasterWeeklySchedule[];
  masterDateOverrides: MasterDateOverride[];
  bookings: Booking[];
  notificationLogs: NotificationLog[];
}

export interface EnrichedBooking extends Booking {
  serviceName: string;
  serviceCategory: string;
  masterName: string;
  masterRole: string;
  masterAvatarUrl: string;
  effectivePrice: number;
}

export interface ClientSummary {
  phoneNormalized: string;
  clientName: string;
  clientPhone: string;
  totalBookings: number;
  completedVisits: number;
  cancelledVisits: number;
  totalSpent: number;
  lastVisitDate: string | null;
  hasTelegram: boolean;
  bookings: EnrichedBooking[];
}

export interface AnalyticsBucket {
  key: string;
  label: string;
  revenue: number;
  visits: number;
}

export interface AnalyticsMasterRow {
  masterId: string;
  masterName: string;
  masterRole: string;
  revenue: number;
  visits: number;
}

export interface AnalyticsResult {
  mode: "day" | "month" | "period";
  dateFrom: string;
  dateTo: string;
  totalRevenue: number;
  completedCount: number;
  averageCheck: number;
  cancelledOrNoShowCount: number;
  series: AnalyticsBucket[];
  byMaster: AnalyticsMasterRow[];
  completedBookings: EnrichedBooking[];
}
