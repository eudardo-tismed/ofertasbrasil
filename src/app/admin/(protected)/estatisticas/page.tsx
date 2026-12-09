import AdminStatsClient from "@/components/admin/AdminStatsClient";
import { getProfile } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AdminStatsPage() {
  const profile = await getProfile();
  return <AdminStatsClient profile={profile} />;
}
