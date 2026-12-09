"use client";

import { useEffect, useState } from "react";
import AdminShell from "./AdminShell";
import type { ProfileSettings, StatsOverview } from "@/lib/types";
import {
  formatBRL,
  formatNumber,
  formatPercent,
  storeBadgeStyle,
} from "@/lib/format";

interface AdminStatsClientProps {
  profile: ProfileSettings;
}

const PERIODS = [
  { id: "today", label: "Hoje" },
  { id: "7d", label: "7 dias" },
  { id: "30d", label: "30 dias" },
] as const;

const STORES = ["Todas", "Shopee", "Mercado Livre", "Amazon"] as const;

export default function AdminStatsClient({ profile }: AdminStatsClientProps) {
  const [period, setPeriod] = useState<"today" | "7d" | "30d">("7d");
  const [store, setStore] = useState<(typeof STORES)[number]>("Todas");
  const [stats, setStats] = useState<StatsOverview | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const params = new URLSearchParams({ period, store });
    fetch(`/api/stats?${params.toString()}`)
      .then((r) => r.json())
      .then((data: StatsOverview) => {
        if (!cancelled) {
          setStats(data);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [period, store]);

  const maxDailyVal = stats
    ? Math.max(
        1,
        ...stats.daily.map((d) => Math.max(d.views, d.clicks))
      )
    : 1;

  return (
    <AdminShell profile={profile}>
      <section className="flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h2 className="font-headline text-xl sm:text-2xl font-semibold text-on-surface">
            Estatísticas de Cliques e Visualizações
          </h2>

          {/* Period Chips */}
          <div className="flex items-center gap-2" role="group" aria-label="Período">
            {PERIODS.map((p) => {
              const selected = period === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setPeriod(p.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors duration-100 ${
                    selected
                      ? "bg-primary text-on-primary"
                      : "bg-surface-lowest border border-outline-variant text-on-surface-variant hover:bg-surface-low"
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Store Filter Chips */}
        <div
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
          role="group"
          aria-label="Plataforma"
        >
          {STORES.map((s) => {
            const selected = store === s;
            return (
              <button
                key={s}
                type="button"
                aria-pressed={selected}
                onClick={() => setStore(s)}
                className={`px-3 py-1 rounded-full text-xs font-medium shrink-0 transition-colors duration-100 ${
                  selected
                    ? "bg-surface-variant text-primary font-semibold border border-primary/30"
                    : "bg-surface-lowest border border-outline-variant text-on-surface-variant hover:bg-surface-low"
                }`}
              >
                {s === "Todas" ? "Todas plataformas" : s}
              </button>
            );
          })}
        </div>
      </section>

      {/* KPI Cards */}
      <section className="grid grid-cols-3 gap-2">
        <div className="bg-surface-lowest border border-outline-variant rounded-xl p-3 flex flex-col gap-0.5">
          <span className="text-[11px] text-on-surface-variant">
            Visualizações
          </span>
          <span className="font-headline text-xl font-bold text-on-surface tabular-nums">
            {loading || !stats ? "—" : formatNumber(stats.views)}
          </span>
        </div>

        <div className="bg-surface-lowest border border-outline-variant rounded-xl p-3 flex flex-col gap-0.5">
          <span className="text-[11px] text-on-surface-variant">Cliques</span>
          <span className="font-headline text-xl font-bold text-primary tabular-nums">
            {loading || !stats ? "—" : formatNumber(stats.clicks)}
          </span>
        </div>

        <div className="bg-surface-lowest border border-outline-variant rounded-xl p-3 flex flex-col gap-0.5">
          <span className="text-[11px] text-on-surface-variant">CTR</span>
          <span className="font-headline text-xl font-bold text-on-surface tabular-nums">
            {loading || !stats ? "—" : formatPercent(stats.ctr)}
          </span>
        </div>
      </section>

      {/* Daily Chart */}
      <section className="bg-surface-lowest border border-outline-variant rounded-xl p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h3 className="font-headline text-sm font-semibold text-on-surface">
            Cliques e visualizações
          </h3>
          <div className="flex items-center gap-3 text-[11px] text-on-surface-variant">
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-surface-variant border border-outline" />
              Views
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-primary" />
              Cliques
            </span>
          </div>
        </div>

        {!stats || stats.daily.length === 0 ? (
          <p className="text-xs text-outline py-6 text-center">
            Sem dados no período.
          </p>
        ) : (
          <div className="flex items-end gap-1.5 h-32 pt-2">
            {stats.daily.slice(-10).map((d) => {
              const viewPct = Math.round((d.views / maxDailyVal) * 100);
              const clickPct = Math.round((d.clicks / maxDailyVal) * 100);
              return (
                <div
                  key={d.date}
                  className="flex-1 flex flex-col items-center gap-1 h-full justify-end"
                >
                  <div className="w-full flex items-end justify-center gap-0.5 flex-1">
                    <div
                      title={`${d.label}: ${d.views} views`}
                      style={{ height: `${Math.max(4, viewPct)}%` }}
                      className="w-2.5 rounded-t bg-surface-variant"
                    />
                    <div
                      title={`${d.label}: ${d.clicks} cliques`}
                      style={{ height: `${Math.max(4, clickPct)}%` }}
                      className="w-2.5 rounded-t bg-primary"
                    />
                  </div>
                  <span className="font-mono text-[10px] text-outline tabular-nums">
                    {d.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Top Offers + Traffic Sources side-by-side on desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <section className="lg:col-span-7 bg-surface-lowest border border-outline-variant rounded-xl p-4 flex flex-col gap-3">
        <h3 className="font-headline text-sm font-semibold text-on-surface">
          Desempenho por oferta
        </h3>

        {!stats || stats.top_offers.length === 0 ? (
          <p className="text-xs text-outline">
            Nenhuma oferta registrada para este filtro.
          </p>
        ) : (
          <div className="flex flex-col gap-2.5">
            {stats.top_offers.map((item) => {
              const badge = storeBadgeStyle(item.store);
              return (
                <div
                  key={item.id}
                  className="flex flex-col gap-1 pb-2.5 border-b border-outline-variant/50 last:border-b-0 last:pb-0"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-on-surface truncate">
                      {item.name}
                    </p>
                    <span className="font-mono text-xs font-semibold text-primary shrink-0 tabular-nums">
                      {formatNumber(item.clicks)} cliques
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-outline">
                    <span
                      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded ${badge.bg} ${badge.text}`}
                    >
                      {item.store}
                    </span>
                    <span className="font-mono tabular-nums">
                      {formatBRL(item.price)} · {formatPercent(item.share)}
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-surface-low overflow-hidden mt-0.5">
                    <div
                      className="h-full bg-primary rounded-full"
                      style={{ width: `${Math.min(100, item.share)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Traffic Sources */}
        <section className="lg:col-span-5 bg-surface-lowest border border-outline-variant rounded-xl p-4 flex flex-col gap-3">
        <h3 className="font-headline text-sm font-semibold text-on-surface">
          Origem dos acessos
        </h3>

        {!stats || stats.sources.length === 0 ? (
          <p className="text-xs text-outline">
            Os acessos aparecerão aqui assim que o link da bio receber visitas.
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            {stats.sources.map((src) => (
              <div key={src.source} className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-on-surface font-medium">{src.label}</span>
                  <span className="font-mono text-on-surface-variant tabular-nums">
                    {formatNumber(src.count)} ({formatPercent(src.share)})
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-surface-low overflow-hidden">
                  <div
                    className="h-full bg-accent rounded-full"
                    style={{ width: `${Math.min(100, src.share)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
        </section>
      </div>
    </AdminShell>
  );
}
