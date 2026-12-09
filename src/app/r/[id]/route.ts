import { NextRequest, NextResponse } from "next/server";
import { getPool } from "@/lib/db";

export const dynamic = "force-dynamic";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!UUID_RE.test(id)) {
    return NextResponse.redirect(new URL("/", req.url));
  }

  const pool = getPool();
  const { rows } = await pool.query(
    "SELECT id, store_id, affiliate_link FROM offers WHERE id = $1",
    [id]
  );
  const offer = rows[0] as
    | { id?: string; store_id?: number; affiliate_link?: string }
    | undefined;

  if (!offer?.id || !offer?.affiliate_link) {
    return NextResponse.redirect(new URL("/", req.url));
  }

  const srcParam = req.nextUrl.searchParams.get("src");
  const referer = req.headers.get("referer")?.toLowerCase() || "";
  let source = "direct";
  if (
    srcParam &&
    ["instagram_bio", "instagram_stories", "direct", "other"].includes(srcParam)
  ) {
    source = srcParam;
  } else if (referer.includes("instagram.com")) {
    source = "instagram_bio";
  }

  try {
    await pool.query(
      "INSERT INTO events (type, offer_id, store_id, source) VALUES ('click', $1, $2, $3)",
      [offer.id, offer.store_id ?? null, source]
    );
  } catch {
    // Never block affiliate redirect on analytics error
  }

  return NextResponse.redirect(offer.affiliate_link, { status: 302 });
}
