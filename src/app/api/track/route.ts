import { NextRequest, NextResponse } from "next/server";
import { getPool } from "@/lib/db";

export const dynamic = "force-dynamic";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function detectSource(req: NextRequest, explicit?: string): string {
  if (
    explicit &&
    ["instagram_bio", "instagram_stories", "direct", "other"].includes(explicit)
  ) {
    return explicit;
  }
  const referer = req.headers.get("referer")?.toLowerCase() || "";
  if (referer.includes("instagram.com") || referer.includes("l.instagram.com")) {
    return "instagram_bio";
  }
  if (!referer) return "direct";
  return "other";
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      type?: "view" | "click";
      offer_id?: string;
      source?: string;
    };

    const type = body.type === "click" ? "click" : "view";
    const pool = getPool();
    let offerId: string | null = null;
    let storeId: number | null = null;

    if (
      type === "click" &&
      typeof body.offer_id === "string" &&
      UUID_RE.test(body.offer_id)
    ) {
      const { rows } = await pool.query(
        "SELECT id, store_id FROM offers WHERE id = $1",
        [body.offer_id]
      );
      if (rows[0]) {
        offerId = String(rows[0].id);
        storeId = Number(rows[0].store_id);
      }
    }

    const source = detectSource(req, body.source);
    await pool.query(
      "INSERT INTO events (type, offer_id, store_id, source) VALUES ($1, $2, $3, $4)",
      [type, offerId, storeId, source]
    );

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
