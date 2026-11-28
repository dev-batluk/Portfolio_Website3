import { STUDIO_CONFIG } from "@/config/studio.config";
import type {
  LocalDbState,
  Master,
  MasterService,
  Service,
  StudioSettings,
} from "@/lib/db/types";

export function toPublicSettings(settings: StudioSettings): StudioSettings {
  return {
    studioName: settings.studioName,
    shortName: settings.shortName,
    tagline: settings.tagline,
    phone: settings.phone,
    email: settings.email,
    address: settings.address,
    mapUrl: settings.mapUrl,
    workingHoursLabel: settings.workingHoursLabel,
    telegramChannelUrl: settings.telegramChannelUrl,
    whatsappUrl: settings.whatsappUrl,
    instagramHandle: settings.instagramHandle,
    legalName: settings.legalName,
    inn: settings.inn,
    ogrnip: settings.ogrnip,
    bankDetails: settings.bankDetails,
    timezone: settings.timezone,
    currency: settings.currency,
    slotStepMinutes: settings.slotStepMinutes,
    minLeadTimeMinutes: settings.minLeadTimeMinutes,
    bufferMinutes: settings.bufferMinutes,
  };
}

export function buildPublicCatalog(state: LocalDbState) {
  const services: Service[] = state.services
    .filter((s) => s.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((s) => ({
      id: s.id,
      category: s.category,
      name: s.name,
      description: s.description,
      basePrice: s.basePrice,
      baseDurationMinutes: s.baseDurationMinutes,
      sortOrder: s.sortOrder,
      isActive: true,
      isPopular: s.isPopular,
    }));

  const masters: Master[] = state.masters
    .filter((m) => m.isActive)
    .map((m) => ({
      id: m.id,
      name: m.name,
      role: m.role,
      experienceYears: m.experienceYears,
      bio: m.bio,
      avatarUrl: m.avatarUrl,
      isActive: true,
    }));

  const activeServiceIds = new Set(services.map((s) => s.id));
  const activeMasterIds = new Set(masters.map((m) => m.id));

  const masterServices: MasterService[] = state.masterServices
    .filter(
      (ms) =>
        activeServiceIds.has(ms.serviceId) && activeMasterIds.has(ms.masterId),
    )
    .map((ms) => ({
      masterId: ms.masterId,
      serviceId: ms.serviceId,
      price: ms.price,
      durationMinutes: ms.durationMinutes,
    }));

  return {
    settings: toPublicSettings(state.settings),
    brand: STUDIO_CONFIG.brand,
    categories: [...STUDIO_CONFIG.categories],
    directions: [...STUDIO_CONFIG.directions],
    services,
    masters,
    masterServices,
    portfolio: [...STUDIO_CONFIG.portfolio],
    reviews: [...STUDIO_CONFIG.reviews],
  };
}
