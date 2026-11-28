import { apiError, apiOk } from "@/lib/api-response";
import { getAdminSession } from "@/lib/auth";
import { processPendingReminders } from "@/lib/reminders";
import { timingSafeEqualStrings } from "@/lib/security";

export const dynamic = "force-dynamic";

async function authorizeCronOrAdmin(request: Request): Promise<boolean> {
  const session = await getAdminSession();
  if (session) return true;

  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization") ?? "";
  if (cronSecret && timingSafeEqualStrings(authHeader, `Bearer ${cronSecret}`)) {
    return true;
  }

  // Allow local Vercel Cron dev invocation when no CRON_SECRET is set in non-prod
  if (process.env.NODE_ENV !== "production" && !cronSecret) {
    return true;
  }

  return false;
}

export async function GET(request: Request) {
  if (!(await authorizeCronOrAdmin(request))) {
    return apiError("UNAUTHORIZED", "Unauthorized", 401);
  }
  const summary = await processPendingReminders();
  return apiOk(summary);
}

export async function POST(request: Request) {
  if (!(await authorizeCronOrAdmin(request))) {
    return apiError("UNAUTHORIZED", "Unauthorized", 401);
  }
  const summary = await processPendingReminders();
  return apiOk(summary);
}
