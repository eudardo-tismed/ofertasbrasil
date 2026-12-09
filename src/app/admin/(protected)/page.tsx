import { Suspense } from "react";
import AdminDashboardClient from "@/components/admin/AdminDashboardClient";
import { getPool, getProfile, listOffers } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const pool = getPool();

  const since = new Date();
  since.setDate(since.getDate() - 6);
  since.setHours(0, 0, 0, 0);
  const sinceIso = since.toISOString();

  const [offers, profile, summaryRes] = await Promise.all([
    listOffers({ limit: 200, includeInactive: true }),
    getProfile(),
    pool.query(
      `
      SELECT
        COUNT(*) FILTER (WHERE type = 'view')::int AS views,
        COUNT(*) FILTER (WHERE type = 'click')::int AS clicks
      FROM events
      WHERE created_at >= $1
    `,
      [sinceIso]
    ),
  ]);

  const views = Number(summaryRes.rows[0]?.views || 0);
  const clicks = Number(summaryRes.rows[0]?.clicks || 0);
  const ctr = views > 0 ? Number(((clicks / views) * 100).toFixed(1)) : 0;

  return (
    <Suspense fallback={null}>
      <AdminDashboardClient
        initialOffers={offers}
        profile={profile}
        summary={{ views, clicks, ctr }}
      />
    </Suspense>
  );
}
