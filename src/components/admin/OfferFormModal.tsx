"use client";

import { useState } from "react";
import type { Offer, OfferCategory, StoreName } from "@/lib/types";

interface OfferFormModalProps {
  offer?: Offer | null;
  onClose: () => void;
  onSaved: (offer: Offer) => void;
}

export default function OfferFormModal({
  offer,
  onClose,
  onSaved,
}: OfferFormModalProps) {
  const isEditing = Boolean(offer);

  const [name, setName] = useState(offer?.name || "");
  const [store, setStore] = useState<StoreName>(offer?.store || "Shopee");
  const [price, setPrice] = useState(offer ? String(offer.price) : "");
  const [oldPrice, setOldPrice] = useState(
    offer?.old_price != null ? String(offer.old_price) : ""
  );
  const [priceNote, setPriceNote] = useState(offer?.price_note || "");
  const [affiliateLink, setAffiliateLink] = useState(offer?.affiliate_link || "");
  const [instagramPost, setInstagramPost] = useState(offer?.instagram_post || "");
  const [productUrl, setProductUrl] = useState(offer?.product_url || "");
  const [category, setCategory] = useState<OfferCategory>(
    offer?.category || "extra"
  );
  const [seller, setSeller] = useState(offer?.seller || "");
  const [rating, setRating] = useState(
    offer?.rating != null ? String(offer.rating) : ""
  );
  const [reviews, setReviews] = useState(
    offer?.reviews != null ? String(offer.reviews) : ""
  );
  const [photos, setPhotos] = useState<string[]>(offer?.photos || []);
  const [photoInput, setPhotoInput] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAddPhotoUrl = () => {
    const trimmed = photoInput.trim();
    if (!trimmed) return;
    if (photos.length >= 4) {
      setError("Máximo de 4 fotos por oferta.");
      return;
    }
    setPhotos((prev) => [...prev, trimmed]);
    setPhotoInput("");
    setError(null);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    if (photos.length + fileList.length > 4) {
      setError("Máximo de 4 fotos por oferta.");
      return;
    }

    setUploading(true);
    setError(null);
    try {
      const form = new FormData();
      for (const file of Array.from(fileList)) {
        form.append("files", file);
      }
      const res = await fetch("/api/upload", { method: "POST", body: form });
      const data = (await res.json()) as {
        files?: { path: string }[];
        error?: string;
      };
      if (!res.ok) {
        setError(data.error || "Erro ao enviar foto.");
      } else if (data.files) {
        setPhotos((prev) => [
          ...prev,
          ...data.files!.map((f) => f.path).slice(0, 4 - prev.length),
        ]);
      }
    } catch {
      setError("Falha de rede ao enviar foto.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedPrice = Number(price.replace(",", "."));
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setError("Informe um preço válido (ex.: 56.61).");
      return;
    }

    const parsedOldPrice = oldPrice.trim()
      ? Number(oldPrice.replace(",", "."))
      : null;
    if (
      parsedOldPrice !== null &&
      (!Number.isFinite(parsedOldPrice) || parsedOldPrice <= 0)
    ) {
      setError("Preço antigo inválido.");
      return;
    }

    const parsedRating = rating.trim() ? Number(rating.replace(",", ".")) : null;
    const parsedReviews = reviews.trim() ? Number.parseInt(reviews, 10) : null;

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        store,
        price: parsedPrice,
        old_price: parsedOldPrice,
        price_note: priceNote.trim() || null,
        affiliate_link: affiliateLink.trim(),
        instagram_post: instagramPost.trim(),
        product_url: productUrl.trim() || null,
        photos,
        video: offer?.video ?? null,
        posted_at: offer?.posted_at || new Date().toISOString(),
        category,
        seller: seller.trim() || null,
        rating: parsedRating,
        reviews: Number.isInteger(parsedReviews) ? parsedReviews : null,
      };

      const url = isEditing ? `/api/offers/${offer!.id}` : "/api/offers";
      const method = isEditing ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as Offer & { error?: string };
      if (!res.ok) {
        setError(data.error || "Não foi possível salvar a oferta.");
        return;
      }

      onSaved(data);
    } catch {
      setError("Erro de conexão ao salvar oferta.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="offer-modal-title"
    >
      <div className="w-full max-w-md sm:max-w-lg max-h-[92vh] bg-surface-lowest border border-outline-variant rounded-t-2xl sm:rounded-2xl flex flex-col overflow-hidden">
        <div className="px-4 py-3 border-b border-outline-variant flex items-center justify-between">
          <h2
            id="offer-modal-title"
            className="font-headline text-base font-semibold text-on-surface"
          >
            {isEditing ? "Editar oferta" : "Novo anúncio"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-low"
          >
            <span className="material-symbols-outlined text-xl">close</span>
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-4 overflow-y-auto flex flex-col gap-3.5"
        >
          {error && (
            <div className="p-3 rounded-lg bg-error-container text-on-error-container text-xs font-medium">
              {error}
            </div>
          )}

          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-on-surface">
              Nome do produto *
            </span>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex.: Tênis Feminino Rixxon"
              className="px-3 py-2 rounded-lg border border-outline-variant bg-surface text-sm text-on-surface focus:outline-none focus:border-primary"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-on-surface">Loja *</span>
              <select
                value={store}
                onChange={(e) => setStore(e.target.value as StoreName)}
                className="px-3 py-2 rounded-lg border border-outline-variant bg-surface text-sm text-on-surface focus:outline-none focus:border-primary"
              >
                <option value="Shopee">Shopee</option>
                <option value="Mercado Livre">Mercado Livre</option>
                <option value="Amazon">Amazon</option>
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-on-surface">
                Categoria
              </span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as OfferCategory)}
                className="px-3 py-2 rounded-lg border border-outline-variant bg-surface text-sm text-on-surface focus:outline-none focus:border-primary"
              >
                <option value="extra">Achados / Extra</option>
                <option value="sapato_feminino">Calçados</option>
                <option value="utensilios_cozinha">Cozinha</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-on-surface">
                Preço (R$) *
              </span>
              <input
                type="text"
                inputMode="decimal"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="56.61"
                className="px-3 py-2 rounded-lg border border-outline-variant bg-surface text-sm font-mono text-on-surface focus:outline-none focus:border-primary"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-on-surface">
                Preço antigo (opcional)
              </span>
              <input
                type="text"
                inputMode="decimal"
                value={oldPrice}
                onChange={(e) => setOldPrice(e.target.value)}
                placeholder="69.90"
                className="px-3 py-2 rounded-lg border border-outline-variant bg-surface text-sm font-mono text-on-surface focus:outline-none focus:border-primary"
              />
            </label>
          </div>

          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-on-surface">
              Observação do preço (opcional)
            </span>
            <input
              type="text"
              value={priceNote}
              onChange={(e) => setPriceNote(e.target.value)}
              placeholder="Ex.: no Pix"
              className="px-3 py-2 rounded-lg border border-outline-variant bg-surface text-sm text-on-surface focus:outline-none focus:border-primary"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-on-surface">
              Link de afiliado *
            </span>
            <input
              type="url"
              required
              value={affiliateLink}
              onChange={(e) => setAffiliateLink(e.target.value)}
              placeholder="https://s.shopee.com.br/..."
              className="px-3 py-2 rounded-lg border border-outline-variant bg-surface text-xs font-mono text-on-surface focus:outline-none focus:border-primary"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-on-surface">
              Link do post no Instagram *
            </span>
            <input
              type="url"
              required
              value={instagramPost}
              onChange={(e) => setInstagramPost(e.target.value)}
              placeholder="https://www.instagram.com/p/..."
              className="px-3 py-2 rounded-lg border border-outline-variant bg-surface text-xs font-mono text-on-surface focus:outline-none focus:border-primary"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-on-surface">
              URL do anúncio original (opcional)
            </span>
            <input
              type="url"
              value={productUrl}
              onChange={(e) => setProductUrl(e.target.value)}
              placeholder="https://shopee.com.br/product/..."
              className="px-3 py-2 rounded-lg border border-outline-variant bg-surface text-xs font-mono text-on-surface focus:outline-none focus:border-primary"
            />
          </label>

          <div className="grid grid-cols-3 gap-2">
            <label className="flex flex-col gap-1 col-span-1">
              <span className="text-xs font-semibold text-on-surface">
                Nota (0-5)
              </span>
              <input
                type="text"
                inputMode="decimal"
                value={rating}
                onChange={(e) => setRating(e.target.value)}
                placeholder="4.7"
                className="px-2.5 py-2 rounded-lg border border-outline-variant bg-surface text-xs font-mono text-on-surface focus:outline-none focus:border-primary"
              />
            </label>
            <label className="flex flex-col gap-1 col-span-1">
              <span className="text-xs font-semibold text-on-surface">
                Avaliações
              </span>
              <input
                type="number"
                min={0}
                value={reviews}
                onChange={(e) => setReviews(e.target.value)}
                placeholder="746"
                className="px-2.5 py-2 rounded-lg border border-outline-variant bg-surface text-xs font-mono text-on-surface focus:outline-none focus:border-primary"
              />
            </label>
            <label className="flex flex-col gap-1 col-span-1">
              <span className="text-xs font-semibold text-on-surface">
                Vendedor
              </span>
              <input
                type="text"
                value={seller}
                onChange={(e) => setSeller(e.target.value)}
                placeholder="Opcional"
                className="px-2.5 py-2 rounded-lg border border-outline-variant bg-surface text-xs text-on-surface focus:outline-none focus:border-primary"
              />
            </label>
          </div>

          {/* Photos section */}
          <div className="flex flex-col gap-2 pt-1 border-t border-outline-variant/60">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-on-surface">
                Fotos do anúncio ({photos.length}/4)
              </span>
              <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface-low border border-outline-variant text-xs font-medium text-on-surface cursor-pointer hover:bg-surface-container">
                <span className="material-symbols-outlined text-sm">upload</span>
                <span>{uploading ? "Enviando..." : "Subir foto"}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  disabled={uploading || photos.length >= 4}
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>

            <div className="flex gap-2">
              <input
                type="url"
                value={photoInput}
                onChange={(e) => setPhotoInput(e.target.value)}
                placeholder="Ou cole a URL de uma foto..."
                className="flex-1 px-3 py-1.5 rounded-lg border border-outline-variant bg-surface text-xs font-mono text-on-surface focus:outline-none focus:border-primary"
              />
              <button
                type="button"
                onClick={handleAddPhotoUrl}
                disabled={photos.length >= 4}
                className="px-3 py-1.5 rounded-lg bg-surface-variant text-on-surface text-xs font-semibold hover:bg-surface-high disabled:opacity-50"
              >
                Adicionar
              </button>
            </div>

            {photos.length > 0 && (
              <div className="grid grid-cols-4 gap-2">
                {photos.map((url, idx) => (
                  <div
                    key={`${url}-${idx}`}
                    className="relative aspect-square rounded-lg overflow-hidden border border-outline-variant bg-surface-low"
                  >
                    <img
                      src={url}
                      alt={`Foto ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setPhotos((prev) => prev.filter((_, i) => i !== idx))
                      }
                      aria-label="Remover foto"
                      className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/70 text-white flex items-center justify-center"
                    >
                      <span className="material-symbols-outlined text-xs">
                        close
                      </span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-outline-variant/60">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-outline-variant text-xs font-semibold text-on-surface-variant hover:bg-surface-low"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving || uploading}
              className="px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container disabled:opacity-60"
            >
              {saving
                ? "Salvando..."
                : isEditing
                  ? "Salvar alterações"
                  : "Publicar oferta"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
