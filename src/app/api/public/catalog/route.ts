import { apiOk } from "@/lib/api-response";
import { buildPublicCatalog } from "@/lib/public-catalog";
import { dbRepo } from "@/lib/db/repository";

export const dynamic = "force-dynamic";

export async function GET() {
  const state = await dbRepo.getState();
  return apiOk(buildPublicCatalog(state));
}
