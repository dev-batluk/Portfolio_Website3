import { apiError, apiOk } from "@/lib/api-response";
import { getAdminSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return apiError("UNAUTHORIZED", "Не авторизован", 401);
  }
  return apiOk({ authenticated: true, login: session.login });
}
