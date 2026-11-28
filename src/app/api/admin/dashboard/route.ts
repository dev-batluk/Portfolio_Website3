import { apiError, apiOk } from "@/lib/api-response";
import { getAdminSession } from "@/lib/auth";
import { dbRepo, enrichBooking } from "@/lib/db/repository";
import { getStudioNow } from "@/lib/time";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getAdminSession();
  if (!session) return apiError("UNAUTHORIZED", "Требуется авторизация", 401);

  const state = await dbRepo.getState();
  const now = getStudioNow(state.settings.timezone);

  const todayBookings = state.bookings
    .filter((b) => b.date === now.date)
    .sort((a, b) => a.startMinutes - b.startMinutes)
    .map((b) => enrichBooking(b, state));

  const activeToday = todayBookings.filter(
    (b) => b.status === "pending" || b.status === "confirmed",
  );

  const nextClient =
    activeToday.find((b) => b.endMinutes >= now.minutes) ??
    activeToday[0] ??
    null;

  const pendingCount = state.bookings.filter((b) => b.status === "pending").length;
  const completedToday = todayBookings.filter((b) => b.status === "completed");
  const todayRevenue = completedToday.reduce((sum, b) => sum + b.effectivePrice, 0);

  return apiOk({
    todayDate: now.date,
    nowMinutes: now.minutes,
    stats: {
      todayTotal: todayBookings.filter((b) => b.status !== "cancelled").length,
      todayConfirmed: todayBookings.filter((b) => b.status === "confirmed").length,
      todayCompleted: completedToday.length,
      todayRevenue,
      pendingTotal: pendingCount,
    },
    nextClient,
    todayBookings,
  });
}
