import { NextRequest, NextResponse } from "next/server";
import { isWriteAuthorized } from "@/lib/auth";
import {
  getCategoryIdBySlug,
  getOfferById,
  getPool,
  getStoreIdByName,
  replaceOfferPhotos,
} from "@/lib/db";
import { isValidUrlOrRelativePath } from "@/lib/validation";

export const dynamic = "force-dynamic";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_req: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: "Oferta não encontrada." }, { status: 404 });
  }

  const offer = await getOfferById(id);
  if (!offer) {
    return NextResponse.json({ error: "Oferta não encontrada." }, { status: 404 });
  }
  return NextResponse.json(offer);
}

export async function PATCH(req: NextRequest, context: RouteContext) {
  if (!(await isWriteAuthorized(req))) {
    return NextResponse.json(
      { error: "Chave de autenticação ausente ou inválida." },
      { status: 401 }
    );
  }

  const { id } = await context.params;
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: "Oferta não encontrada." }, { status: 404 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  const pool = getPool();
  const client = await pool.connect();

  try {
    const existingRes = await client.query(
      "SELECT id FROM offers WHERE id = $1",
      [id]
    );
    if (!existingRes.rows[0]) {
      return NextResponse.json(
        { error: "Oferta não encontrada." },
        { status: 404 }
      );
    }

    const updates: string[] = [];
    const params: unknown[] = [];
    const pushField = (col: string, val: unknown) => {
      params.push(val);
      updates.push(`${col} = $${params.length}`);
    };

    if (typeof body.active === "boolean") {
      pushField("active", body.active);
    }
    if (typeof body.name === "string" && body.name.trim().length >= 2) {
      pushField("name", body.name.trim());
    }
    if (typeof body.store === "string") {
      const storeId = await getStoreIdByName(body.store, client);
      if (storeId) pushField("store_id", storeId);
    }
    if (typeof body.category === "string") {
      const catId = await getCategoryIdBySlug(body.category, client);
      if (catId) pushField("category_id", catId);
    }
    if (
      typeof body.price === "number" &&
      Number.isFinite(body.price) &&
      body.price > 0
    ) {
      pushField("price", Number(body.price.toFixed(2)));
    }
    if (body.old_price === null) {
      pushField("old_price", null);
    } else if (
      typeof body.old_price === "number" &&
      Number.isFinite(body.old_price) &&
      body.old_price > 0
    ) {
      pushField("old_price", Number(body.old_price.toFixed(2)));
    }
    if (body.price_note === null || body.price_note === "") {
      pushField("price_note", null);
    } else if (typeof body.price_note === "string") {
      pushField("price_note", body.price_note.trim());
    }
    if (
      typeof body.affiliate_link === "string" &&
      isValidUrlOrRelativePath(body.affiliate_link.trim())
    ) {
      const dupRes = await client.query(
        "SELECT id FROM offers WHERE affiliate_link = $1 AND id <> $2",
        [body.affiliate_link.trim(), id]
      );
      if (dupRes.rows[0]?.id) {
        return NextResponse.json(
          {
            error: "affiliate_link já utilizado em outra oferta.",
            field: "affiliate_link",
          },
          { status: 409 }
        );
      }
      pushField("affiliate_link", body.affiliate_link.trim());
    }
    if (
      typeof body.instagram_post === "string" &&
      isValidUrlOrRelativePath(body.instagram_post.trim())
    ) {
      pushField("instagram_post", body.instagram_post.trim());
    }
    if (body.product_url === null || body.product_url === "") {
      pushField("product_url", null);
    } else if (
      typeof body.product_url === "string" &&
      isValidUrlOrRelativePath(body.product_url.trim())
    ) {
      pushField("product_url", body.product_url.trim());
    }
    if (body.video === null || body.video === "") {
      pushField("video", null);
    } else if (
      typeof body.video === "string" &&
      isValidUrlOrRelativePath(body.video.trim(), true)
    ) {
      pushField("video", body.video.trim());
    }
    if (body.seller === null || body.seller === "") {
      pushField("seller", null);
    } else if (typeof body.seller === "string") {
      pushField("seller", body.seller.trim());
    }
    if (body.rating === null) {
      pushField("rating", null);
    } else if (
      typeof body.rating === "number" &&
      body.rating >= 0 &&
      body.rating <= 5
    ) {
      pushField("rating", body.rating);
    }
    if (body.reviews === null) {
      pushField("reviews", null);
    } else if (
      typeof body.reviews === "number" &&
      Number.isInteger(body.reviews) &&
      body.reviews >= 0
    ) {
      pushField("reviews", body.reviews);
    }

    const hasPhotosUpdate = Array.isArray(body.photos);

    if (updates.length === 0 && !hasPhotosUpdate) {
      return NextResponse.json(
        { error: "Nenhum campo válido fornecido para atualização." },
        { status: 400 }
      );
    }

    await client.query("BEGIN");

    if (updates.length > 0) {
      params.push(id);
      await client.query(
        `UPDATE offers SET ${updates.join(", ")} WHERE id = $${params.length}`,
        params
      );
    }

    if (hasPhotosUpdate) {
      const photos = (body.photos as unknown[])
        .filter((p): p is string => typeof p === "string")
        .map((p) => p.trim())
        .filter((p) => isValidUrlOrRelativePath(p, true))
        .slice(0, 4);
      await replaceOfferPhotos(id, photos, client);
    }

    await client.query("COMMIT");

    const updated = await getOfferById(id);
    return NextResponse.json(updated);
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("PATCH /api/offers/[id] error:", err);
    return NextResponse.json(
      { error: "Erro ao atualizar oferta." },
      { status: 500 }
    );
  } finally {
    client.release();
  }
}

export async function DELETE(req: NextRequest, context: RouteContext) {
  if (!(await isWriteAuthorized(req))) {
    return NextResponse.json(
      { error: "Chave de autenticação ausente ou inválida." },
      { status: 401 }
    );
  }

  const { id } = await context.params;
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: "Oferta não encontrada." }, { status: 404 });
  }

  const { searchParams } = new URL(req.url);
  const hardDelete = searchParams.get("hard") === "true";

  const pool = getPool();
  const existing = await pool.query("SELECT id FROM offers WHERE id = $1", [id]);
  if (!existing.rows[0]) {
    return NextResponse.json({ error: "Oferta não encontrada." }, { status: 404 });
  }

  if (hardDelete) {
    await pool.query("DELETE FROM offers WHERE id = $1", [id]);
    return NextResponse.json({ deleted: true, id, mode: "hard" });
  }

  await pool.query("UPDATE offers SET active = FALSE WHERE id = $1", [id]);
  return NextResponse.json({ deleted: true, id, mode: "soft", active: false });
}
