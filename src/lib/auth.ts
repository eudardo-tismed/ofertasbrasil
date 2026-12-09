import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextRequest } from "next/server";
import { getPool } from "./db";

export const ADMIN_COOKIE_NAME = "ob25_admin_session";

function getSessionSecret(): string {
  return process.env.SESSION_SECRET || "ofertasbrasil25-dev-secret-change-me";
}

export function getAdminPassword(): string {
  return process.env.ADMIN_PASSWORD || "ofertas2026";
}

function signToken(payload: string): string {
  return crypto
    .createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("hex");
}

export function createAdminSessionValue(): string {
  const issuedAt = Date.now().toString();
  const nonce = crypto.randomBytes(12).toString("hex");
  const payload = `${issuedAt}.${nonce}`;
  const sig = signToken(payload);
  return `${payload}.${sig}`;
}

export function verifyAdminSessionValue(value: string | undefined): boolean {
  if (!value) return false;
  const parts = value.split(".");
  if (parts.length !== 3) return false;
  const [issuedAt, nonce, sig] = parts;
  if (!issuedAt || !nonce || !sig) return false;

  const expected = signToken(`${issuedAt}.${nonce}`);
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return false;

  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return false;

  const ageMs = Date.now() - Number(issuedAt);
  if (Number.isNaN(ageMs) || ageMs < 0 || ageMs > 14 * 24 * 60 * 60 * 1000) {
    return false;
  }

  return true;
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminSessionValue(token);
}

export function isAdminRequest(req: NextRequest): boolean {
  const token = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminSessionValue(token);
}

export function hashApiKey(rawKey: string): string {
  return crypto.createHash("sha256").update(rawKey).digest("hex");
}

export async function verifyBearerApiKey(req: NextRequest): Promise<boolean> {
  const authHeader = req.headers.get("authorization");
  if (!authHeader) return false;

  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) return false;

  const rawKey = match[1].trim();
  if (!rawKey) return false;

  const pool = getPool();
  const hash = hashApiKey(rawKey);
  const { rows } = await pool.query(
    "SELECT id FROM api_keys WHERE key_hash = $1 AND active = TRUE",
    [hash]
  );

  if (rows[0]?.id) {
    await pool.query(
      "UPDATE api_keys SET last_used_at = NOW() WHERE id = $1",
      [rows[0].id]
    );
    return true;
  }

  const envKey = process.env.MESTRE_API_KEY?.trim();
  if (envKey && envKey.length >= 8) {
    const a = Buffer.from(rawKey);
    const b = Buffer.from(envKey);
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      return true;
    }
  }

  return false;
}

/**
 * Allows either a valid Bearer API key (Mestre) OR an authenticated Admin session (UI).
 */
export async function isWriteAuthorized(req: NextRequest): Promise<boolean> {
  if (isAdminRequest(req)) return true;
  return verifyBearerApiKey(req);
}
