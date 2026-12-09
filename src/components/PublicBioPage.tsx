"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { Offer, ProfileSettings } from "@/lib/types";
import {
  calcDiscountPercent,
  formatBRL,
  formatNumber,
  formatRating,
} from "@/lib/format";

interface PublicBioPageProps {
  initialOffers: Offer[];
  profile: ProfileSettings;
}

const STORES = ["Todas", "Shopee", "Mercado Livre", "Amazon"] as const;

function OfferCard({
  offer,
  profile,
}: {
  offer: Offer;
  profile: ProfileSettings;
}) {
  const photos = offer.photos || [];
  const mainPhoto = photos[0] || null;
  const discount = profile.show_old_price
    ? calcDiscountPercent(offer.price, offer.old_price)
    : null;

  return (
    <article className="h-full bg-surface-lowest border border-outline-variant rounded-[12px] p-3 flex flex-col justify-between gap-2 transition-colors duration-100 hover:bg-surface-low/60">
      {/* Top row matching exact Design System horizontal compact card */}
      <a
        href={`/r/${offer.id}?src=instagram_bio`}
        target="_blank"
        rel="noopener noreferrer sponsored"
        className="flex items-center gap-3 group"
      >
        {mainPhoto ? (
          <img
            src={mainPhoto}
            alt={offer.name}
            loading="lazy"
            className="w-16 h-16 sm:w-20 sm:h-20 rounded-[4px] object-cover border border-outline-variant shrink-0 bg-surface-low"
          />
        ) : (
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-[4px] bg-surface-high border border-outline-variant flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-on-surface-variant text-2xl">
              local_offer
            </span>
          </div>
        )}

        <div className="min-w-0 flex-1 flex flex-col gap-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="inline-flex items-center px-2 py-0.5 rounded-[4px] bg-surface-variant text-on-surface-variant text-xs font-medium">
              {offer.store}
            </span>
            {discount !== null && (
              <span className="inline-flex items-center px-1.5 py-0.5 rounded-[4px] bg-secondary-container text-on-secondary-container text-[11px] font-semibold tabular-nums">
                -{discount}%
              </span>
            )}
            {offer.price_note && (
              <span className="text-xs text-on-surface-variant">
                {offer.price_note}
              </span>
            )}
          </div>

          <h2 className="font-body text-[15px] font-semibold leading-5 text-on-surface line-clamp-2 group-hover:text-primary transition-colors">
            {offer.name}
          </h2>

          <div className="flex items-baseline flex-wrap gap-x-2 gap-y-0.5">
            <p className="font-headline text-[18px] font-semibold text-primary tabular-nums leading-6">
              {formatBRL(offer.price)}
            </p>
            {profile.show_old_price &&
              offer.old_price !== null &&
              offer.old_price > offer.price && (
                <span className="text-xs text-outline line-through tabular-nums">
                  {formatBRL(offer.old_price)}
                </span>
              )}
          </div>
        </div>

        <span
          className="inline-flex items-center justify-center w-9 h-9 rounded-[8px] bg-primary text-on-primary shrink-0 group-hover:bg-primary-container transition-colors duration-100"
          aria-hidden="true"
        >
          <span className="material-symbols-outlined text-lg">
            arrow_forward
          </span>
        </span>
      </a>

      {/* Compact Meta Footer (Rating + Instagram post link) */}
      {(profile.show_ratings && offer.rating !== null) ||
      (profile.show_instagram_link && offer.instagram_post) ? (
        <footer className="pt-2 border-t border-outline-variant/70 flex items-center justify-between gap-2 text-xs text-on-surface-variant">
          {profile.show_ratings && offer.rating !== null ? (
            <span className="inline-flex items-center gap-1 tabular-nums">
              <span className="material-symbols-outlined material-symbols-filled text-[14px] text-accent">
                star
              </span>
              <strong className="font-semibold text-on-surface">
                {formatRating(offer.rating)}
              </strong>
              {offer.reviews !== null && (
                <span className="text-outline">
                  ({formatNumber(offer.reviews)})
                </span>
              )}
            </span>
          ) : (
            <span />
          )}

          {profile.show_instagram_link && offer.instagram_post && (
            <a
              href={offer.instagram_post}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-on-surface-variant hover:text-primary transition-colors"
            >
              <span className="material-symbols-outlined text-[14px]">
                photo_camera
              </span>
              <span>Ver post no Instagram</span>
            </a>
          )}
        </footer>
      ) : null}
    </article>
  );
}

export default function PublicBioPage({
  initialOffers,
  profile,
}: PublicBioPageProps) {
  const [selectedStore, setSelectedStore] =
    useState<(typeof STORES)[number]>("Todas");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const src = params.get("utm_source") || params.get("src") || undefined;
    fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "view", source: src }),
    }).catch(() => {});
  }, []);

  const counts = useMemo(() => {
    const map: Record<string, number> = {
      Todas: initialOffers.length,
      Shopee: 0,
      "Mercado Livre": 0,
      Amazon: 0,
    };
    for (const o of initialOffers) {
      if (map[o.store] !== undefined) {
        map[o.store] += 1;
      }
    }
    return map;
  }, [initialOffers]);

  const filteredOffers = useMemo(() => {
    if (selectedStore === "Todas") return initialOffers;
    return initialOffers.filter((o) => o.store === selectedStore);
  }, [initialOffers, selectedStore]);

  return (
    <div className="min-h-screen w-full bg-surface text-on-surface">
      <div className="min-h-screen max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 flex flex-col justify-between gap-6">
        <div className="flex flex-col gap-5">
          {/* Public Profile Header */}
          <header className="flex flex-col items-center text-center gap-2">
            <img
              src={profile.avatar_url || "/logo-ofertasbrasil25.svg"}
              alt={`Logo ${profile.handle}`}
              className="w-20 h-20 rounded-full object-cover border border-outline-variant bg-primary"
            />
            <div className="flex flex-col items-center gap-1">
              <div className="flex items-center gap-1">
                <h1 className="font-headline text-[20px] font-semibold text-on-surface">
                  {profile.handle}
                </h1>
                <span
                  className="material-symbols-outlined material-symbols-filled text-[18px] text-primary"
                  aria-label="Perfil verificado"
                >
                  verified
                </span>
              </div>
              <p className="font-body text-sm text-on-surface-variant max-w-md leading-5">
                {profile.bio}
              </p>
            </div>
            {profile.badge_text && (
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-surface-variant text-on-surface-variant text-xs font-medium">
                {profile.badge_text}
              </span>
            )}
          </header>

          {/* Affiliate Platform Filter Chips */}
          <div
            className="flex items-center sm:justify-center gap-2 overflow-x-auto no-scrollbar pb-1"
            role="group"
            aria-label="Filtrar ofertas por loja"
          >
            {STORES.map((store) => {
              const isSelected = selectedStore === store;
              const count = counts[store] ?? 0;
              return (
                <button
                  key={store}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedStore(store)}
                  className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium shrink-0 transition-colors duration-100 ${
                    isSelected
                      ? "bg-primary text-on-primary"
                      : "bg-surface-lowest text-on-surface-variant border border-outline-variant hover:bg-surface-low"
                  }`}
                >
                  <span>
                    {store === "Todas" ? `Todas (${count})` : store}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Compact Horizontal Cards Grid (1 col mobile, 2 cols web — exact Design System) */}
          <main aria-label="Ofertas disponíveis">
            {filteredOffers.length === 0 ? (
              <div className="max-w-md mx-auto bg-surface-lowest border border-outline-variant rounded-[12px] p-6 text-center text-xs text-on-surface-variant">
                Nenhuma oferta ativa em {selectedStore}.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-stretch">
                {filteredOffers.map((offer) => (
                  <OfferCard key={offer.id} offer={offer} profile={profile} />
                ))}
              </div>
            )}
          </main>
        </div>

        {/* Public Storefront Footer */}
        <footer className="pt-3 border-t border-outline-variant flex items-center justify-between gap-2 text-xs text-on-surface-variant">
          <div className="flex items-center gap-2">
            <span>{profile.handle} · Links verificados</span>
            <span>·</span>
            <Link href="/admin" className="text-primary hover:underline">
              Painel
            </Link>
          </div>
          <a
            href={profile.instagram_url}
            target="_blank"
            rel="noopener noreferrer"
            className="font-mono text-[13px] text-on-surface-variant hover:text-primary"
          >
            bio.ofertasbrasil25
          </a>
        </footer>
      </div>
    </div>
  );
}
