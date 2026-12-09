import { NextRequest, NextResponse } from "next/server";
import { isWriteAuthorized } from "@/lib/auth";
import { uploadMediaBuffer } from "@/lib/storage";

export const dynamic = "force-dynamic";

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "video/mp4": ".mp4",
};

const MAX_BYTES = 15 * 1024 * 1024; // 15MB

export async function POST(req: NextRequest) {
  if (!(await isWriteAuthorized(req))) {
    return NextResponse.json(
      { error: "Chave de autenticação ausente ou inválida." },
      { status: 401 }
    );
  }

  try {
    const formData = await req.formData();
    const files: File[] = [];

    for (const [, value] of formData.entries()) {
      if (value instanceof File && value.size > 0) {
        files.push(value);
      }
    }

    if (files.length === 0) {
      return NextResponse.json(
        { error: "Nenhum arquivo enviado. Envie no campo 'file' ou 'files'." },
        { status: 400 }
      );
    }

    if (files.length > 5) {
      return NextResponse.json(
        { error: "Envie no máximo 5 arquivos por requisição." },
        { status: 400 }
      );
    }

    const origin =
      process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
      `${req.nextUrl.protocol}//${req.nextUrl.host}`;

    const uploaded = [];

    for (const file of files) {
      const ext = ALLOWED_TYPES[file.type];
      if (!ext) {
        return NextResponse.json(
          {
            error: `Tipo de arquivo não suportado (${file.type}). Use JPG, PNG, WebP, GIF ou MP4.`,
          },
          { status: 400 }
        );
      }
      if (file.size > MAX_BYTES) {
        return NextResponse.json(
          { error: `Arquivo '${file.name}' excede o limite de 15MB.` },
          { status: 400 }
        );
      }

      const buffer = Buffer.from(await file.arrayBuffer());
      const result = await uploadMediaBuffer({
        buffer,
        contentType: file.type,
        extension: ext,
        origin,
      });
      uploaded.push(result);
    }

    return NextResponse.json(
      {
        storage: uploaded[0].storage,
        url: uploaded[0].url,
        path: uploaded[0].path,
        urls: uploaded.map((u) => u.url),
        files: uploaded,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/upload error:", err);
    return NextResponse.json(
      { error: "Erro ao processar upload (verifique as credenciais da AWS S3)." },
      { status: 500 }
    );
  }
}
