import { apiError, apiOk } from "@/lib/api-response";
import { getAdminSession } from "@/lib/auth";
import { dbRepo } from "@/lib/db/repository";
import { sendAdminTestMessage } from "@/lib/telegram";

export const dynamic = "force-dynamic";

export async function POST() {
  const session = await getAdminSession();
  if (!session) return apiError("UNAUTHORIZED", "Требуется авторизация", 401);

  const settings = await dbRepo.getSettings();
  const result = await sendAdminTestMessage(settings);
  if (!result.ok) {
    return apiError(
      "TELEGRAM_TEST_FAILED",
      result.error ?? "Не удалось отправить тестовое сообщение",
      400,
    );
  }

  return apiOk(result);
}
