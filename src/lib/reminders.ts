import { dbRepo, enrichBooking } from "@/lib/db/repository";
import { notifyBookingReminder } from "@/lib/telegram";
import { getMinutesUntilBooking } from "@/lib/time";

export interface ReminderRunSummary {
  checked: number;
  sent24h: number;
  sent8h: number;
  sent2h: number;
}

export async function processPendingReminders(): Promise<ReminderRunSummary> {
  const state = await dbRepo.getState();
  const confirmedWithTg = state.bookings.filter(
    (b) => b.status === "confirmed" && Boolean(b.telegramChatId),
  );

  let sent24h = 0;
  let sent8h = 0;
  let sent2h = 0;
  const nowMs = Date.now();

  for (const booking of confirmedWithTg) {
    const linkedAgoMs = booking.telegramLinkedAt
      ? nowMs - new Date(booking.telegramLinkedAt).getTime()
      : Infinity;
    const confirmedAgoMs = booking.confirmedAt
      ? nowMs - new Date(booking.confirmedAt).getTime()
      : Infinity;

    if (linkedAgoMs < 20 * 60_000 || confirmedAgoMs < 20 * 60_000) {
      continue;
    }

    const minutesUntil = getMinutesUntilBooking(
      booking.date,
      booking.startMinutes,
      state.settings.timezone,
    );

    if (minutesUntil <= 0) continue;

    const enriched = enrichBooking(booking, state);

    if (
      minutesUntil >= 1380 &&
      minutesUntil <= 1470 &&
      !booking.reminder24hSentAt
    ) {
      const res = await notifyBookingReminder(enriched, 24, state.settings);
      if (res.delivered) {
        await dbRepo.updateBooking(booking.id, {
          reminder24hSentAt: new Date().toISOString(),
        });
        sent24h += 1;
      }
      continue;
    }

    if (
      minutesUntil >= 420 &&
      minutesUntil <= 510 &&
      !booking.reminder8hSentAt
    ) {
      const res = await notifyBookingReminder(enriched, 8, state.settings);
      if (res.delivered) {
        await dbRepo.updateBooking(booking.id, {
          reminder8hSentAt: new Date().toISOString(),
        });
        sent8h += 1;
      }
      continue;
    }

    if (
      minutesUntil >= 75 &&
      minutesUntil <= 150 &&
      !booking.reminder2hSentAt
    ) {
      const res = await notifyBookingReminder(enriched, 2, state.settings);
      if (res.delivered) {
        await dbRepo.updateBooking(booking.id, {
          reminder2hSentAt: new Date().toISOString(),
        });
        sent2h += 1;
      }
    }
  }

  return {
    checked: confirmedWithTg.length,
    sent24h,
    sent8h,
    sent2h,
  };
}
