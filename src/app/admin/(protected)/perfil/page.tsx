import AdminProfileClient from "@/components/admin/AdminProfileClient";
import { getProfile, listApiKeys } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AdminProfilePage() {
  const [profile, keys] = await Promise.all([getProfile(), listApiKeys()]);
  return <AdminProfileClient initialProfile={profile} initialKeys={keys} />;
}
