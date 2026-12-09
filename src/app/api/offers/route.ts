import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest, isWriteAuthorized } from "@/lib/auth";
import {
  getCategoryIdBySlug,
  getOfferById,
  getPool,
  getStoreIdByName,
  listOffers,
  replaceOfferPhotos,
} from "@/lib/db";
import { validateCreateOfferPayload } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const store = searchParams.get("store")?.trim() || undefined;
    const limitParam = searchParams.get("limit");
    const includeInactive =
      searchParams.get("includeInactive") === "true" && isAdminRequest(req);

    let limit = 20;
    if (limitParam) {
      const parsed = Number.parseInt(limitParam, 10);
      if (Number.isFinite(parsed) && parsed > 0) {
        limit = Math.min(parsed, 100);
      }
    }

    const offers = await listOffers({ store, limit, includeInactive });
    return NextResponse.json({ offers }, { status: 200 });
  } catch (err) {
    console.error("GET /api/offers error:", err);
    return NextResponse.json(
      { error: "Erro interno ao listar ofertas." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  if (!(await isWriteAuthorized(req))) {
    return NextResponse.json(
      { error: "Chave de autenticação ausente ou inválida." },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "JSON malformado no corpo da requisição.", field: "body" },
      { status: 400 }
    );
  }

  const isAdmin = isAdminRequest(req);
  const validation = validateCreateOfferPayload(body, {
    allowEmptyPhotos: isAdmin,
  });

  if (!validation.ok) {
    return NextResponse.json(
      { error: validation.error, field: validation.field },
      { status: 400 }
    );
  }

  const data = validation.data;
  const pool = getPool();
  const client = await pool.connect();

  try {
    // Deduplication by affiliate_link -> 409 Conflict
    const existingRes = await client.query(
      "SELECT id FROM offers WHERE affiliate_link = $1",
      [data.affiliate_link]
    );
    if (existingRes.rows[0]?.id) {
      return NextResponse.json(
        {
          error: "Já existe uma oferta cadastrada com este affiliate_link.",
          field: "affiliate_link",
          existing_id: existingRes.rows[0].id,
        },
        { status: 409 }
      );
    }

    const storeId = await getStoreIdByName(data.store, client);
    const categoryId = await getCategoryIdBySlug(data.category, client);

    if (!storeId || !categoryId) {
      return NextResponse.json(
        { error: "Loja ou categoria inválida." },
        { status: 400 }
      );
    }

    await client.query("BEGIN");
    const insertRes = await client.query(
      `
      INSERT INTO offers (
        name, store_id, category_id, price, old_price, price_note,
        affiliate_link, instagram_post, product_url, video,
        posted_at, seller, rating, reviews, active
      ) VALUES (
        $1, $2, $3, $4, $5, $6,
        $7, $8, $9, $10,
        $11, $12, $13, $14, $15
      )
      RETURNING id
    `,
      [
        data.name,
        storeId,
        categoryId,
        data.price,
        data.old_price,
        data.price_note,
        data.affiliate_link,
        data.instagram_post,
        data.product_url,
        data.video,
        data.posted_at,
        data.seller,
        data.rating,
        data.reviews,
        data.active ?? true,
      ]
    );

    const createdId = String(insertRes.rows[0].id);
    await replaceOfferPhotos(createdId, data.photos, client);
    await client.query("COMMIT");

    const created = await getOfferById(createdId);
    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("POST /api/offers error:", err);
    return NextResponse.json(
      { error: "Erro interno ao salvar oferta." },
      { status: 500 }
    );
  } finally {
    client.release();
  }
}
