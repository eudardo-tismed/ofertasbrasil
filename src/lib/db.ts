import { Pool, type PoolClient } from "pg";
import type {
  ApiKeyRecord,
  Offer,
  OfferCategory,
  ProfileSettings,
  StoreName,
} from "./types";

const globalForPg = globalThis as unknown as {
  __ofertasPgPool?: Pool;
};

export function getPool(): Pool {
  if (!globalForPg.__ofertasPgPool) {
    const ssl =
      process.env.PGSSLMODE === "require"
        ? { rejectUnauthorized: false }
        : false;

    if (process.env.DATABASE_URL) {
      globalForPg.__ofertasPgPool = new Pool({
        connectionString: process.env.DATABASE_URL,
        ssl,
        max: 10,
      });
    } else {
      globalForPg.__ofertasPgPool = new Pool({
        host: process.env.PGHOST || "127.0.0.1",
        port: Number(process.env.PGPORT || 5432),
        database: process.env.PGDATABASE || "ofertasbrasil",
        user: process.env.PGUSER || "postgres",
        password: process.env.PGPASSWORD || "",
        ssl,
        max: 10,
      });
    }
  }
  return globalForPg.__ofertasPgPool;
}

export function mapOfferRow(row: Record<string, unknown>): Offer {
  let photos: string[] = [];
  if (Array.isArray(row.photos)) {
    photos = row.photos.filter((p): p is string => typeof p === "string");
  }

  return {
    id: String(row.id),
    name: String(row.name),
    store: row.store as StoreName,
    price: Number(row.price),
    old_price:
      row.old_price === null || row.old_price === undefined
        ? null
        : Number(row.old_price),
    price_note: row.price_note ? String(row.price_note) : null,
    affiliate_link: String(row.affiliate_link),
    instagram_post: String(row.instagram_post),
    product_url: row.product_url ? String(row.product_url) : null,
    photos,
    video: row.video ? String(row.video) : null,
    posted_at:
      row.posted_at instanceof Date
        ? row.posted_at.toISOString()
        : String(row.posted_at),
    category: (row.category as OfferCategory) || "extra",
    seller: row.seller ? String(row.seller) : null,
    rating:
      row.rating === null || row.rating === undefined
        ? null
        : Number(row.rating),
    reviews:
      row.reviews === null || row.reviews === undefined
        ? null
        : Number(row.reviews),
    active: Boolean(row.active),
    clicks: row.clicks !== undefined ? Number(row.clicks) : undefined,
    created_at:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : row.created_at
          ? String(row.created_at)
          : undefined,
    updated_at:
      row.updated_at instanceof Date
        ? row.updated_at.toISOString()
        : row.updated_at
          ? String(row.updated_at)
          : undefined,
  };
}

const OFFER_SELECT_SQL = `
  SELECT
    o.id,
    o.name,
    s.name AS store,
    c.slug AS category,
    o.price,
    o.old_price,
    o.price_note,
    o.affiliate_link,
    o.instagram_post,
    o.product_url,
    o.video,
    o.posted_at,
    o.seller,
    o.rating,
    o.reviews,
    o.active,
    o.created_at,
    o.updated_at,
    COALESCE(
      (
        SELECT json_agg(p.url ORDER BY p.position ASC)
        FROM offer_photos p
        WHERE p.offer_id = o.id
      ),
      '[]'::json
    ) AS photos,
    (
      SELECT COUNT(*)::int
      FROM events e
      WHERE e.offer_id = o.id AND e.type = 'click'
    ) AS clicks
  FROM offers o
  JOIN stores s ON s.id = o.store_id
  JOIN categories c ON c.id = o.category_id
`;

export async function listOffers(options?: {
  store?: string;
  limit?: number;
  includeInactive?: boolean;
}): Promise<Offer[]> {
  const pool = getPool();
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (!options?.includeInactive) {
    conditions.push("o.active = TRUE");
  }

  if (options?.store && options.store !== "Todas") {
    params.push(options.store);
    conditions.push(`s.name = $${params.length}`);
  }

  const whereClause =
    conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const limit = options?.limit ?? 50;
  params.push(limit);

  const { rows } = await pool.query(
    `
    ${OFFER_SELECT_SQL}
    ${whereClause}
    ORDER BY o.posted_at DESC, o.created_at DESC
    LIMIT $${params.length}
  `,
    params
  );

  return rows.map((r) => mapOfferRow(r as Record<string, unknown>));
}

export async function getOfferById(id: string): Promise<Offer | null> {
  const pool = getPool();
  const { rows } = await pool.query(
    `
    ${OFFER_SELECT_SQL}
    WHERE o.id = $1
  `,
    [id]
  );

  if (!rows[0]) return null;
  return mapOfferRow(rows[0] as Record<string, unknown>);
}

export async function getStoreIdByName(
  name: string,
  client?: PoolClient
): Promise<number | null> {
  const executor = client ?? getPool();
  const { rows } = await executor.query(
    "SELECT id FROM stores WHERE name = $1",
    [name]
  );
  return rows[0]?.id ? Number(rows[0].id) : null;
}

export async function getCategoryIdBySlug(
  slug: string,
  client?: PoolClient
): Promise<number | null> {
  const executor = client ?? getPool();
  const { rows } = await executor.query(
    "SELECT id FROM categories WHERE slug = $1",
    [slug]
  );
  return rows[0]?.id ? Number(rows[0].id) : null;
}

export async function replaceOfferPhotos(
  offerId: string,
  photos: string[],
  client?: PoolClient
): Promise<void> {
  const executor = client ?? getPool();
  await executor.query("DELETE FROM offer_photos WHERE offer_id = $1", [
    offerId,
  ]);
  for (let i = 0; i < photos.length; i++) {
    const url = photos[i];
    const s3Key = extractS3KeyFromUrl(url);
    await executor.query(
      `INSERT INTO offer_photos (offer_id, url, s3_key, position)
       VALUES ($1, $2, $3, $4)`,
      [offerId, url, s3Key, i]
    );
  }
}

function extractS3KeyFromUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (
      parsed.hostname.includes(".amazonaws.com") ||
      (process.env.AWS_S3_PUBLIC_URL &&
        url.startsWith(process.env.AWS_S3_PUBLIC_URL))
    ) {
      return parsed.pathname.replace(/^\/+/, "") || null;
    }
    return null;
  } catch {
    return null;
  }
}

export async function getProfile(): Promise<ProfileSettings> {
  const pool = getPool();
  const { rows } = await pool.query("SELECT * FROM profile WHERE id = 1");
  const row = rows[0] as Record<string, unknown> | undefined;

  if (!row) {
    return {
      handle: "@ofertasBrasil25",
      display_name: "Ofertas Brasil 25",
      bio: "Achados e ofertas diárias verificadas com entrega rápida para todo o Brasil.",
      badge_text: "Catálogo atualizado hoje",
      avatar_url: "/logo-ofertasbrasil25.svg",
      instagram_connected: true,
      instagram_url: "https://www.instagram.com/ofertasbrasil25/",
      show_ratings: true,
      show_instagram_link: true,
      show_old_price: true,
      updated_at: new Date().toISOString(),
    };
  }

  return {
    handle: String(row.handle),
    display_name: String(row.display_name),
    bio: String(row.bio),
    badge_text: String(row.badge_text),
    avatar_url: String(row.avatar_url),
    instagram_connected: Boolean(row.instagram_connected),
    instagram_url: String(row.instagram_url),
    show_ratings: Boolean(row.show_ratings),
    show_instagram_link: Boolean(row.show_instagram_link),
    show_old_price: Boolean(row.show_old_price),
    updated_at:
      row.updated_at instanceof Date
        ? row.updated_at.toISOString()
        : String(row.updated_at),
  };
}

export async function listApiKeys(): Promise<ApiKeyRecord[]> {
  const pool = getPool();
  const { rows } = await pool.query(
    "SELECT id, name, key_prefix, active, created_at, last_used_at FROM api_keys ORDER BY created_at DESC"
  );

  return rows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    key_prefix: String(r.key_prefix),
    active: Boolean(r.active),
    created_at:
      r.created_at instanceof Date
        ? r.created_at.toISOString()
        : String(r.created_at),
    last_used_at:
      r.last_used_at instanceof Date
        ? r.last_used_at.toISOString()
        : r.last_used_at
          ? String(r.last_used_at)
          : null,
  }));
}
