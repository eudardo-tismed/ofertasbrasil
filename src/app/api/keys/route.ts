import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { hashApiKey, isAdminRequest } from "@/lib/auth";
import { getPool, listApiKeys } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }
  return NextResponse.json({ keys: await listApiKeys() });
}

export async function POST(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  let name = "Mestre (API)";
  try {
    const body = (await req.json()) as { name?: string };
    if (typeof body.name === "string" && body.name.trim()) {
      name = body.name.trim().slice(0, 60);
    }
  } catch {
    // default name
  }

  const rawKey = `ob25_live_${crypto.randomBytes(24).toString("hex")}`;
  const keyHash = hashApiKey(rawKey);
  const keyPrefix = `${rawKey.slice(0, 14)}...${rawKey.slice(-4)}`;

  const pool = getPool();
  const { rows } = await pool.query(
    `
    INSERT INTO api_keys (name, key_hash, key_prefix, active)
    VALUES ($1, $2, $3, TRUE)
    RETURNING id, created_at
  `,
    [name, keyHash, keyPrefix]
  );

  return NextResponse.json(
    {
      id: String(rows[0].id),
      name,
      key: rawKey,
      key_prefix: keyPrefix,
      active: true,
      created_at:
        rows[0].created_at instanceof Date
          ? rows[0].created_at.toISOString()
          : String(rows[0].created_at),
    },
    { status: 201 }
  );
}
