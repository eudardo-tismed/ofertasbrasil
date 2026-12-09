"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import AdminShell from "./AdminShell";
import OfferFormModal from "./OfferFormModal";
import type { Offer, ProfileSettings } from "@/lib/types";
import { formatBRL, formatNumber, formatPercent } from "@/lib/format";

interface AdminDashboardClientProps {
  initialOffers: Offer[];
  profile: ProfileSettings;
  summary: {
    views: number;
    clicks: number;
    ctr: number;
  };
}

const FILTERS = [
  "Todas",
  "Shopee",
  "Mercado Livre",
  "Amazon",
  "Pausadas",
] as const;

function shortLinkDisplay(url: string): string {
  try {
    const parsed = new URL(url);
    return `${parsed.host}${parsed.pathname}`.replace(/\/$/, "");
  } catch {
    return url;
  }
}

export default function AdminDashboardClient({
  initialOffers,
  profile,
  summary,
}: AdminDashboardClientProps) {
  const searchParams = useSearchParams();
  const [offers, setOffers] = useState<Offer[]>(initialOffers);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("Todas");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingOffer, setEditingOffer] = useState<Offer | null>(null);
  const [copiedBio, setCopiedBio] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [bioUrl, setBioUrl] = useState<string>(
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
  );

  useEffect(() => {
    if (typeof window !== "undefined") {
      setBioUrl(window.location.origin);
    }
  }, []);

  useEffect(() => {
    if (searchParams.get("novo") === "1") {
      setEditingOffer(null);
      setModalOpen(true);
    }
  }, [searchParams]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 2200);
  };

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(label);
    } catch {
      showToast("Não foi possível copiar.");
    }
  };

  const handleCopyBio = async () => {
    await copyText(bioUrl, "Link da bio copiado!");
    setCopiedBio(true);
    setTimeout(() => setCopiedBio(false), 1800);
  };

  const counts = useMemo(() => {
    const active = offers.filter((o) => o.active);
    const paused = offers.filter((o) => !o.active);
    return {
      Todas: active.length,
      Shopee: active.filter((o) => o.store === "Shopee").length,
      "Mercado Livre": active.filter((o) => o.store === "Mercado Livre").length,
      Amazon: active.filter((o) => o.store === "Amazon").length,
      Pausadas: paused.length,
    };
  }, [offers]);

  const filteredOffers = useMemo(() => {
    if (filter === "Pausadas") return offers.filter((o) => !o.active);
    if (filter === "Todas") return offers;
    return offers.filter((o) => o.store === filter);
  }, [offers, filter]);

  const handleToggleActive = async (offer: Offer) => {
    const nextActive = !offer.active;
    setOffers((prev) =>
      prev.map((o) => (o.id === offer.id ? { ...o, active: nextActive } : o))
    );

    const res = await fetch(`/api/offers/${offer.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: nextActive }),
    });

    if (!res.ok) {
      setOffers((prev) =>
        prev.map((o) =>
          o.id === offer.id ? { ...o, active: offer.active } : o
        )
      );
      showToast("Erro ao atualizar status da oferta.");
    } else {
      showToast(nextActive ? "Oferta ativada na bio!" : "Oferta pausada.");
    }
  };

  const handleDelete = async (offer: Offer) => {
    if (
      !window.confirm(`Remover "${offer.name}" permanentemente do catálogo?`)
    ) {
      return;
    }

    const res = await fetch(`/api/offers/${offer.id}?hard=true`, {
      method: "DELETE",
    });

    if (res.ok) {
      setOffers((prev) => prev.filter((o) => o.id !== offer.id));
      showToast("Oferta removida.");
    } else {
      showToast("Erro ao remover oferta.");
    }
  };

  const handleSaved = (saved: Offer) => {
    setOffers((prev) => {
      const exists = prev.some((o) => o.id === saved.id);
      if (exists) {
        return prev.map((o) => (o.id === saved.id ? saved : o));
      }
      return [saved, ...prev];
    });
    setModalOpen(false);
    setEditingOffer(null);
    showToast(editingOffer ? "Oferta atualizada!" : "Nova oferta publicada!");
  };

  return (
    <AdminShell
      profile={profile}
      onNewOffer={() => {
        setEditingOffer(null);
        setModalOpen(true);
      }}
    >
      {/* Desktop Top Bar (exact reference) */}
      <div className="hidden lg:flex items-center justify-between gap-3">
        <div>
          <h1 className="font-headline text-[20px] font-semibold text-on-surface leading-[26px]">
            Painel de Anúncios e Links
          </h1>
          <p className="text-sm text-on-surface-variant">
            Gerencie o link da bio do Instagram e suas ofertas de afiliados.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingOffer(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-1 px-4 py-2 rounded-[8px] bg-primary text-on-primary text-sm font-semibold shrink-0 hover:bg-primary-container transition-colors duration-100"
        >
          <span className="material-symbols-outlined text-base">add</span>
          <span>Novo anúncio</span>
        </button>
      </div>

      {/* Bio Link + 3-Column KPI Row (exact reference: 5 cols + 7 cols) */}
      <section
        aria-label="Resumo e link na bio"
        className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch"
      >
        {/* Bio Link Copy Card */}
        <div className="lg:col-span-5">
          <article className="h-full bg-surface-lowest border border-outline-variant rounded-[12px] p-4 flex flex-col justify-between gap-3">
            <header className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1 flex flex-col gap-1">
                <p className="text-xs font-medium text-on-surface-variant">
                  Seu link para colar na bio do Instagram
                </p>
                <p className="font-mono text-[13px] font-medium text-primary break-all">
                  {bioUrl}
                </p>
              </div>
              <span className="inline-flex items-center px-2 py-1 rounded-[4px] bg-surface-variant text-on-surface-variant text-xs font-medium shrink-0">
                Online
              </span>
            </header>

            <footer className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleCopyBio}
                className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-[8px] bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container transition-colors duration-100"
              >
                <span className="material-symbols-outlined text-base">
                  content_copy
                </span>
                <span>{copiedBio ? "Copiado!" : "Copiar link"}</span>
              </button>

              <a
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-[8px] bg-surface-lowest text-on-surface border border-outline-variant text-sm font-semibold hover:bg-surface-low transition-colors duration-100"
              >
                <span className="material-symbols-outlined text-base">
                  open_in_new
                </span>
                <span>Ver página</span>
              </a>
            </footer>
          </article>
        </div>

        {/* 3-Column KPI Strip */}
        <div className="lg:col-span-7 grid grid-cols-3 gap-3 items-stretch">
          <article className="h-full bg-surface-lowest border border-outline-variant rounded-[12px] p-4 flex flex-col justify-between gap-2">
            <header>
              <p className="text-xs font-medium text-on-surface-variant">
                Cliques (7d)
              </p>
            </header>
            <div className="flex flex-col gap-1">
              <p className="font-headline text-[20px] font-semibold text-on-surface tabular-nums">
                {formatNumber(summary.clicks)}
              </p>
              <span className="text-xs font-medium text-primary tabular-nums">
                {formatNumber(summary.views)} views
              </span>
            </div>
          </article>

          <article className="h-full bg-surface-lowest border border-outline-variant rounded-[12px] p-4 flex flex-col justify-between gap-2">
            <header>
              <p className="text-xs font-medium text-on-surface-variant">
                Taxa CTR
              </p>
            </header>
            <div className="flex flex-col gap-1">
              <p className="font-headline text-[20px] font-semibold text-on-surface tabular-nums">
                {formatPercent(summary.ctr)}
              </p>
              <span className="text-xs text-on-surface-variant">
                Bio → Loja
              </span>
            </div>
          </article>

          <article className="h-full bg-surface-lowest border border-outline-variant rounded-[12px] p-4 flex flex-col justify-between gap-2">
            <header>
              <p className="text-xs font-medium text-on-surface-variant">
                Ofertas ativas
              </p>
            </header>
            <div className="flex flex-col gap-1">
              <p className="font-headline text-[20px] font-semibold text-on-surface tabular-nums">
                {counts.Todas} de {offers.length}
              </p>
              <span className="text-xs text-on-surface-variant tabular-nums">
                {counts.Pausadas}{" "}
                {counts.Pausadas === 1 ? "pausada" : "pausadas"}
              </span>
            </div>
          </article>
        </div>
      </section>

      {/* Offer Catalog & Affiliate Platform Filters (exact reference) */}
      <section
        id="catalogo"
        aria-labelledby="catalog-heading"
        className="flex flex-col gap-3"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-baseline gap-2">
            <h2
              id="catalog-heading"
              className="font-headline text-[18px] font-semibold text-on-surface"
            >
              Catálogo de ofertas
            </h2>
            <span className="text-xs text-on-surface-variant tabular-nums">
              {offers.length} links
            </span>
          </div>

          {/* Filter Chips */}
          <div
            className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 sm:pb-0"
            role="group"
            aria-label="Filtrar por plataforma afiliada"
          >
            {FILTERS.map((f) => {
              const active = filter === f;
              return (
                <button
                  key={f}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilter(f)}
                  className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium shrink-0 transition-colors duration-100 ${
                    active
                      ? "bg-primary text-on-primary"
                      : "bg-surface-lowest text-on-surface-variant border border-outline-variant hover:bg-surface-low"
                  }`}
                >
                  <span>
                    {f === "Todas" ? `Todas (${offers.length})` : f}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Responsive 2-Column Offer Grid (exact reference cards) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-stretch">
          {filteredOffers.length === 0 ? (
            <div className="md:col-span-2 bg-surface-lowest border border-outline-variant rounded-[12px] p-6 text-center text-xs text-on-surface-variant">
              Nenhuma oferta encontrada neste filtro.
            </div>
          ) : (
            filteredOffers.map((offer) => (
              <article
                key={offer.id}
                className="h-full bg-surface-lowest border border-outline-variant rounded-[12px] p-3 flex flex-col justify-between gap-2"
              >
                <div className="flex items-start gap-3">
                  {offer.photos[0] ? (
                    <img
                      src={offer.photos[0]}
                      alt={offer.name}
                      className="w-16 h-16 rounded-[4px] object-cover border border-outline-variant shrink-0 bg-surface-low"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-[4px] bg-surface-high border border-outline-variant flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-on-surface-variant text-2xl">
                        local_offer
                      </span>
                    </div>
                  )}

                  <div className="min-w-0 flex-1 flex flex-col gap-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-body text-[15px] font-semibold leading-5 text-on-surface line-clamp-2">
                        {offer.name}
                      </h3>

                      {/* Exact reference toggle switch h-6 w-11 */}
                      <button
                        type="button"
                        role="switch"
                        aria-checked={offer.active}
                        aria-label={`Ativar ou pausar ${offer.name}`}
                        onClick={() => handleToggleActive(offer)}
                        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors duration-100 ${
                          offer.active
                            ? "bg-primary"
                            : "bg-surface-high border border-outline-variant"
                        }`}
                      >
                        <span
                          className={`inline-block h-5 w-5 rounded-full transition-transform duration-100 ${
                            offer.active
                              ? "translate-x-5 bg-on-primary"
                              : "translate-x-0 bg-on-surface-variant"
                          }`}
                        />
                      </button>
                    </div>

                    <p className="text-xs text-on-surface-variant tabular-nums">
                      {offer.store} · {formatBRL(offer.price)}
                      {offer.price_note ? ` ${offer.price_note}` : ""} ·{" "}
                      {formatNumber(offer.clicks ?? 0)} cliques
                    </p>
                  </div>
                </div>

                <footer className="pt-2 border-t border-outline-variant flex items-center justify-between gap-2">
                  <span className="font-mono text-[13px] font-medium text-on-surface-variant truncate">
                    {shortLinkDisplay(offer.affiliate_link)}
                  </span>

                  <div className="flex items-center gap-1 shrink-0">
                    <span
                      className={`inline-flex items-center px-2 py-1 rounded-[4px] text-xs font-medium ${
                        offer.active
                          ? "bg-surface-variant text-on-surface-variant"
                          : "bg-surface-high text-on-surface-variant"
                      }`}
                    >
                      {offer.active ? "Ativa na bio" : "Pausada"}
                    </span>

                    <button
                      type="button"
                      title="Copiar link da oferta"
                      aria-label={`Copiar link da oferta ${offer.name}`}
                      onClick={() =>
                        copyText(
                          offer.affiliate_link,
                          "Link da oferta copiado!"
                        )
                      }
                      className="inline-flex items-center justify-center w-8 h-8 rounded-[8px] bg-surface-low text-on-surface border border-outline-variant hover:bg-surface-container transition-colors duration-100"
                    >
                      <span className="material-symbols-outlined text-base">
                        content_copy
                      </span>
                    </button>

                    <button
                      type="button"
                      title="Editar oferta"
                      aria-label={`Editar oferta ${offer.name}`}
                      onClick={() => {
                        setEditingOffer(offer);
                        setModalOpen(true);
                      }}
                      className="inline-flex items-center justify-center w-8 h-8 rounded-[8px] bg-surface-low text-on-surface border border-outline-variant hover:bg-surface-container transition-colors duration-100"
                    >
                      <span className="material-symbols-outlined text-base">
                        edit
                      </span>
                    </button>

                    <button
                      type="button"
                      title="Excluir oferta"
                      aria-label={`Excluir oferta ${offer.name}`}
                      onClick={() => handleDelete(offer)}
                      className="inline-flex items-center justify-center w-8 h-8 rounded-[8px] bg-surface-low text-error border border-outline-variant hover:bg-error-container/40 transition-colors duration-100"
                    >
                      <span className="material-symbols-outlined text-base">
                        delete
                      </span>
                    </button>
                  </div>
                </footer>
              </article>
            ))
          )}
        </div>
      </section>

      {modalOpen && (
        <OfferFormModal
          offer={editingOffer}
          onClose={() => {
            setModalOpen(false);
            setEditingOffer(null);
          }}
          onSaved={handleSaved}
        />
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-30 bg-[#2D312F] text-[#EEF2ED] px-4 py-2 rounded-full text-xs font-medium whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </AdminShell>
  );
}
