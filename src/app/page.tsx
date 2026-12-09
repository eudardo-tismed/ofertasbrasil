import PublicBioPage from "@/components/PublicBioPage";
import { getProfile, listOffers } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [offers, profile] = await Promise.all([
    listOffers({ limit: 50, includeInactive: false }),
    getProfile(),
  ]);

  return <PublicBioPage initialOffers={offers} profile={profile} />;
}
