import { buildPublicCatalog } from "@/lib/public-catalog";
import { dbRepo } from "@/lib/db/repository";
import { ClientExperience } from "@/components/client/ClientExperience";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const state = await dbRepo.getState();
  const publicCatalog = buildPublicCatalog(state);

  return <ClientExperience initialData={publicCatalog} />;
}
