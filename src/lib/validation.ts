import type { OfferCategory, StoreName } from "./types";

const VALID_STORES: StoreName[] = ["Shopee", "Mercado Livre", "Amazon"];
const VALID_CATEGORIES: OfferCategory[] = [
  "sapato_feminino",
  "utensilios_cozinha",
  "extra",
];

export interface ValidatedOfferPayload {
  name: string;
  store: StoreName;
  price: number;
  old_price: number | null;
  price_note: string | null;
  affiliate_link: string;
  instagram_post: string;
  product_url: string | null;
  photos: string[];
  video: string | null;
  posted_at: string;
  category: OfferCategory;
  seller: string | null;
  rating: number | null;
  reviews: number | null;
  active?: boolean;
}

export function isValidUrlOrRelativePath(value: string, allowRelative = false): boolean {
  if (allowRelative && value.startsWith("/")) {
    return true;
  }
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function validateCreateOfferPayload(
  body: unknown,
  options?: { allowEmptyPhotos?: boolean }
): { ok: true; data: ValidatedOfferPayload } | { ok: false; field: string; error: string } {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, field: "body", error: "Corpo JSON inválido." };
  }

  const b = body as Record<string, unknown>;

  // name
  if (typeof b.name !== "string" || b.name.trim().length < 2) {
    return {
      ok: false,
      field: "name",
      error: "O campo 'name' é obrigatório e deve ser uma string válida.",
    };
  }

  // store
  if (typeof b.store !== "string" || !VALID_STORES.includes(b.store as StoreName)) {
    return {
      ok: false,
      field: "store",
      error: `O campo 'store' deve ser um de: ${VALID_STORES.join(", ")}.`,
    };
  }

  // price
  if (typeof b.price !== "number" || !Number.isFinite(b.price) || b.price <= 0) {
    return {
      ok: false,
      field: "price",
      error: "O campo 'price' é obrigatório e deve ser um número positivo (ex.: 56.61).",
    };
  }

  // old_price
  let oldPrice: number | null = null;
  if (b.old_price !== undefined && b.old_price !== null) {
    if (typeof b.old_price !== "number" || !Number.isFinite(b.old_price) || b.old_price <= 0) {
      return {
        ok: false,
        field: "old_price",
        error: "O campo 'old_price' deve ser um número positivo ou null.",
      };
    }
    oldPrice = b.old_price;
  }

  // price_note
  let priceNote: string | null = null;
  if (b.price_note !== undefined && b.price_note !== null && b.price_note !== "") {
    if (typeof b.price_note !== "string") {
      return {
        ok: false,
        field: "price_note",
        error: "O campo 'price_note' deve ser uma string ou null.",
      };
    }
    priceNote = b.price_note.trim();
  }

  // affiliate_link
  if (typeof b.affiliate_link !== "string" || !isValidUrlOrRelativePath(b.affiliate_link.trim())) {
    return {
      ok: false,
      field: "affiliate_link",
      error: "O campo 'affiliate_link' é obrigatório e deve ser uma URL válida (http/https).",
    };
  }

  // instagram_post
  if (typeof b.instagram_post !== "string" || !isValidUrlOrRelativePath(b.instagram_post.trim())) {
    return {
      ok: false,
      field: "instagram_post",
      error: "O campo 'instagram_post' é obrigatório e deve ser uma URL válida.",
    };
  }

  // product_url
  let productUrl: string | null = null;
  if (b.product_url !== undefined && b.product_url !== null && b.product_url !== "") {
    if (typeof b.product_url !== "string" || !isValidUrlOrRelativePath(b.product_url.trim())) {
      return {
        ok: false,
        field: "product_url",
        error: "O campo 'product_url' deve ser uma URL válida ou null.",
      };
    }
    productUrl = b.product_url.trim();
  }

  // photos (1 a 4 URLs conforme especificação; no formulário admin pode permitir 0 se allowEmptyPhotos)
  if (!Array.isArray(b.photos)) {
    return {
      ok: false,
      field: "photos",
      error: "O campo 'photos' é obrigatório e deve ser um array com 1 a 4 URLs.",
    };
  }
  const photos = b.photos
    .filter((p): p is string => typeof p === "string")
    .map((p) => p.trim())
    .filter(Boolean);

  if (!options?.allowEmptyPhotos && (photos.length < 1 || photos.length > 4)) {
    return {
      ok: false,
      field: "photos",
      error: "O campo 'photos' deve conter entre 1 e 4 URLs válidas.",
    };
  }
  if (photos.length > 4) {
    return {
      ok: false,
      field: "photos",
      error: "O campo 'photos' aceita no máximo 4 URLs.",
    };
  }
  for (const photo of photos) {
    if (!isValidUrlOrRelativePath(photo, true)) {
      return {
        ok: false,
        field: "photos",
        error: `URL de foto inválida em 'photos': ${photo}`,
      };
    }
  }

  // video
  let video: string | null = null;
  if (b.video !== undefined && b.video !== null && b.video !== "") {
    if (typeof b.video !== "string" || !isValidUrlOrRelativePath(b.video.trim(), true)) {
      return {
        ok: false,
        field: "video",
        error: "O campo 'video' deve ser uma URL válida ou null.",
      };
    }
    video = b.video.trim();
  }

  // posted_at
  if (typeof b.posted_at !== "string" || Number.isNaN(Date.parse(b.posted_at))) {
    return {
      ok: false,
      field: "posted_at",
      error: "O campo 'posted_at' é obrigatório e deve ser uma data ISO 8601 válida.",
    };
  }

  // category
  let category: OfferCategory = "extra";
  if (b.category !== undefined && b.category !== null && b.category !== "") {
    if (typeof b.category !== "string" || !VALID_CATEGORIES.includes(b.category as OfferCategory)) {
      return {
        ok: false,
        field: "category",
        error: `O campo 'category' deve ser um de: ${VALID_CATEGORIES.join(", ")}.`,
      };
    }
    category = b.category as OfferCategory;
  }

  // seller
  let seller: string | null = null;
  if (b.seller !== undefined && b.seller !== null && b.seller !== "") {
    if (typeof b.seller !== "string") {
      return { ok: false, field: "seller", error: "O campo 'seller' deve ser string ou null." };
    }
    seller = b.seller.trim();
  }

  // rating
  let rating: number | null = null;
  if (b.rating !== undefined && b.rating !== null) {
    if (typeof b.rating !== "number" || !Number.isFinite(b.rating) || b.rating < 0 || b.rating > 5) {
      return {
        ok: false,
        field: "rating",
        error: "O campo 'rating' deve ser um número entre 0 e 5 ou null.",
      };
    }
    rating = b.rating;
  }

  // reviews
  let reviews: number | null = null;
  if (b.reviews !== undefined && b.reviews !== null) {
    if (typeof b.reviews !== "number" || !Number.isInteger(b.reviews) || b.reviews < 0) {
      return {
        ok: false,
        field: "reviews",
        error: "O campo 'reviews' deve ser um número inteiro >= 0 ou null.",
      };
    }
    reviews = b.reviews;
  }

  return {
    ok: true,
    data: {
      name: b.name.trim(),
      store: b.store as StoreName,
      price: Number(b.price.toFixed(2)),
      old_price: oldPrice !== null ? Number(oldPrice.toFixed(2)) : null,
      price_note: priceNote,
      affiliate_link: b.affiliate_link.trim(),
      instagram_post: b.instagram_post.trim(),
      product_url: productUrl,
      photos,
      video,
      posted_at: b.posted_at.trim(),
      category,
      seller,
      rating,
      reviews,
      active: typeof b.active === "boolean" ? b.active : true,
    },
  };
}
