import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/auth";
import { getPool, getStoreIdByName } from "@/lib/db";
import type { StatsOverview, StoreName } from "@/lib/types";

export const dynamic = "force-dynamic";

const SOURCE_LABELS: Record<string, string> = {
  instagram_bio: "Link na bio (Instagram)",
  instagram_stories: "Stories do Instagram",
  direct: "Acesso direto",
  other: "Outras origens",
};

export async function GET(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  const pool = getPool();
  const { searchParams } = new URL(req.url);
  const periodParam = searchParams.get("period");
  const period: "today" | "7d" | "30d" =
    periodParam === "today" || periodParam === "30d" ? periodParam : "7d";
  const store = searchParams.get("store")?.trim() || "Todas";
  const storeId =
    store && store !== "Todas" ? await getStoreIdByName(store) : null;

  const now = new Date();
  const days = period === "today" ? 1 : period === "7d" ? 7 : 30;
  const startDate = new Date(now);
  if (period === "today") {
    startDate.setHours(0, 0, 0, 0);
  } else {
    startDate.setDate(startDate.getDate() - (days - 1));
    startDate.setHours(0, 0, 0, 0);
  }
  const sinceIso = startDate.toISOString();

  const [viewsRes, clicksRes, countsRes, dailyRes, topRes, sourcesRes] =
    await Promise.all([
      pool.query(
        "SELECT COUNT(*)::int AS count FROM events WHERE type = 'view' AND created_at >= $1",
        [sinceIso]
      ),
      storeId
        ? pool.query(
            "SELECT COUNT(*)::int AS count FROM events WHERE type = 'click' AND created_at >= $1 AND store_id = $2",
            [sinceIso, storeId]
          )
        : pool.query(
            "SELECT COUNT(*)::int AS count FROM events WHERE type = 'click' AND created_at >= $1",
            [sinceIso]
          ),
      pool.query(`
        SELECT
          COUNT(*) FILTER (WHERE active = TRUE)::int AS active_offers,
          COUNT(*) FILTER (WHERE active = FALSE)::int AS paused_offers
        FROM offers
      `),
      storeId
        ? pool.query(
            `
            SELECT type, to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS day, COUNT(*)::int AS count
            FROM events
            WHERE created_at >= $1 AND (type = 'view' OR store_id = $2)
            GROUP BY type, day
          `,
            [sinceIso, storeId]
          )
        : pool.query(
            `
            SELECT type, to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS day, COUNT(*)::int AS count
            FROM events
            WHERE created_at >= $1
            GROUP BY type, day
          `,
            [sinceIso]
          ),
      storeId
        ? pool.query(
            `
            SELECT o.id, o.name, s.name AS store, o.price, o.active,
              COUNT(e.id)::int AS clicks
            FROM offers o
            JOIN stores s ON s.id = o.store_id
            LEFT JOIN events e
              ON e.offer_id = o.id AND e.type = 'click' AND e.created_at >= $1
            WHERE o.store_id = $2
            GROUP BY o.id, s.name
            ORDER BY clicks DESC, o.posted_at DESC
            LIMIT 10
          `,
            [sinceIso, storeId]
          )
        : pool.query(
            `
            SELECT o.id, o.name, s.name AS store, o.price, o.active,
              COUNT(e.id)::int AS clicks
            FROM offers o
            JOIN stores s ON s.id = o.store_id
            LEFT JOIN events e
              ON e.offer_id = o.id AND e.type = 'click' AND e.created_at >= $1
            GROUP BY o.id, s.name
            ORDER BY clicks DESC, o.posted_at DESC
            LIMIT 10
          `,
            [sinceIso]
          ),
      pool.query(
        `
        SELECT source, COUNT(*)::int AS count
        FROM events
        WHERE created_at >= $1
        GROUP BY source
        ORDER BY count DESC
      `,
        [sinceIso]
      ),
    ]);

  const views = Number(viewsRes.rows[0]?.count || 0);
  const clicks = Number(clicksRes.rows[0]?.count || 0);
  const ctr = views > 0 ? Number(((clicks / views) * 100).toFixed(1)) : 0;

  // Daily map
  const dailyMap = new Map<string, { views: number; clicks: number }>();
  const bucketCount = period === "today" ? 1 : days;
  for (let i = bucketCount - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    dailyMap.set(key, { views: 0, clicks: 0 });
  }

  for (const row of dailyRes.rows as {
    type: string;
    day: string;
    count: number;
  }[]) {
    const bucket = dailyMap.get(row.day);
    if (bucket) {
      if (row.type === "view") bucket.views += Number(row.count);
      if (row.type === "click") bucket.clicks += Number(row.count);
    }
  }

  const daily = Array.from(dailyMap.entries()).map(([date, val]) => {
    const [, m, d] = date.split("-");
    return {
      date,
      label: `${d}/${m}`,
      views: val.views,
      clicks: val.clicks,
    };
  });

  const top_offers = (
    topRes.rows as {
      id: string;
      name: string;
      store: StoreName;
      price: string | number;
      active: boolean;
      clicks: number;
    }[]
  ).map((r) => ({
    id: r.id,
    name: r.name,
    store: r.store,
    price: Number(r.price),
    clicks: Number(r.clicks),
    share:
      clicks > 0 ? Number(((Number(r.clicks) / clicks) * 100).toFixed(1)) : 0,
    active: Boolean(r.active),
  }));

  const sourceRows = sourcesRes.rows as { source: string; count: number }[];
  const totalSourceEvents = sourceRows.reduce(
    (acc, r) => acc + Number(r.count),
    0
  );
  const sources = sourceRows.map((r) => ({
    source: r.source,
    label: SOURCE_LABELS[r.source] || r.source,
    count: Number(r.count),
    share:
      totalSourceEvents > 0
        ? Number(((Number(r.count) / totalSourceEvents) * 100).toFixed(1))
        : 0,
  }));

  const response: StatsOverview = {
    period,
    store,
    views,
    clicks,
    ctr,
    active_offers: Number(countsRes.rows[0]?.active_offers || 0),
    paused_offers: Number(countsRes.rows[0]?.paused_offers || 0),
    daily,
    top_offers,
    sources,
  };

  return NextResponse.json(response);
}
