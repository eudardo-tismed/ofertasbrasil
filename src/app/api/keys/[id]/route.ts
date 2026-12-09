import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/auth";
import { getPool } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  const { id } = await context.params;
  const pool = getPool();
  const res = await pool.query(
    "UPDATE api_keys SET active = FALSE WHERE id = $1",
    [id]
  );

  if (!res.rowCount) {
    return NextResponse.json({ error: "Chave não encontrada." }, { status: 404 });
  }

  return NextResponse.json({ revoked: true, id });
}
