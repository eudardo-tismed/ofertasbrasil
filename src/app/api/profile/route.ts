import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/auth";
import { getPool, getProfile } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const profile = await getProfile();
  return NextResponse.json(profile);
}

export async function PATCH(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  const updates: string[] = [];
  const params: unknown[] = [];
  const push = (col: string, val: unknown) => {
    params.push(val);
    updates.push(`${col} = $${params.length}`);
  };

  if (typeof body.handle === "string" && body.handle.trim()) {
    push("handle", body.handle.trim());
  }
  if (typeof body.display_name === "string" && body.display_name.trim()) {
    push("display_name", body.display_name.trim());
  }
  if (typeof body.bio === "string") {
    push("bio", body.bio.trim());
  }
  if (typeof body.badge_text === "string") {
    push("badge_text", body.badge_text.trim());
  }
  if (typeof body.avatar_url === "string" && body.avatar_url.trim()) {
    push("avatar_url", body.avatar_url.trim());
  }
  if (typeof body.instagram_url === "string" && body.instagram_url.trim()) {
    push("instagram_url", body.instagram_url.trim());
  }
  if (typeof body.instagram_connected === "boolean") {
    push("instagram_connected", body.instagram_connected);
  }
  if (typeof body.show_ratings === "boolean") {
    push("show_ratings", body.show_ratings);
  }
  if (typeof body.show_instagram_link === "boolean") {
    push("show_instagram_link", body.show_instagram_link);
  }
  if (typeof body.show_old_price === "boolean") {
    push("show_old_price", body.show_old_price);
  }

  if (updates.length > 0) {
    const pool = getPool();
    await pool.query(
      `UPDATE profile SET ${updates.join(", ")} WHERE id = 1`,
      params
    );
  }

  return NextResponse.json(await getProfile());
}
