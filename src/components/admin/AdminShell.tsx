"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ProfileSettings } from "@/lib/types";

interface AdminShellProps {
  profile: ProfileSettings;
  onNewOffer?: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { href: "/admin", label: "Painel", icon: "dashboard", match: "exact" },
  { href: "/admin#catalogo", label: "Catálogo", icon: "inventory_2", match: "hash" },
  { href: "/admin/estatisticas", label: "Cliques", icon: "bar_chart", match: "prefix" },
  { href: "/admin/perfil", label: "Ajustes", icon: "tune", match: "prefix" },
] as const;

export default function AdminShell({
  profile,
  onNewOffer,
  children,
}: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [bioHost, setBioHost] = useState("bio.ofertasbrasil25.com.br");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setBioHost(window.location.host);
    }
  }, []);

  const handleNewClick = () => {
    if (onNewOffer) {
      onNewOffer();
    } else {
      router.push("/admin?novo=1");
    }
  };

  const isNavActive = (item: (typeof NAV_ITEMS)[number]) => {
    if (item.match === "exact") return pathname === "/admin";
    if (item.match === "hash") return false;
    return pathname.startsWith(item.href);
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-surface text-on-surface">
      {/* Desktop Sidebar (exact reference: lg:w-64, surface-lowest, 1px outline-variant) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-surface-lowest border-r border-outline-variant p-4 justify-between">
        <div className="flex flex-col gap-6">
          <Link href="/admin" className="flex items-center gap-2">
            <img
              src={profile.avatar_url || "/logo-ofertasbrasil25.svg"}
              alt={`Logo ${profile.handle}`}
              className="w-10 h-10 rounded-full object-cover border border-outline-variant shrink-0 bg-primary"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1">
                <span className="font-headline text-[15px] font-semibold text-on-surface truncate">
                  {profile.handle}
                </span>
                <span
                  className="inline-block w-2 h-2 rounded-full bg-primary shrink-0"
                  aria-hidden="true"
                />
              </div>
              <p className="text-xs text-on-surface-variant">
                Link na bio ativo
              </p>
            </div>
          </Link>

          <nav
            aria-label="Navegação principal desktop"
            className="flex flex-col gap-1"
          >
            {NAV_ITEMS.map((item) => {
              const active = isNavActive(item);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-2 px-3 py-2 rounded-[8px] text-sm font-semibold transition-colors duration-100 ${
                    active
                      ? "bg-surface-variant text-primary"
                      : "text-on-surface-variant hover:bg-surface-low hover:text-on-surface"
                  }`}
                >
                  <span
                    className={`material-symbols-outlined text-xl ${
                      active ? "material-symbols-filled" : ""
                    }`}
                    aria-hidden="true"
                  >
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <Link
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="p-3 rounded-[12px] bg-surface-low border border-outline-variant flex flex-col gap-1 hover:bg-surface-container transition-colors duration-100"
        >
          <span className="text-xs font-medium text-on-surface-variant">
            Bio conectada
          </span>
          <span className="font-mono text-[13px] font-medium text-primary truncate">
            {bioHost}
          </span>
        </Link>
      </aside>

      {/* Mobile/Tablet Sticky Header */}
      <header className="lg:hidden sticky top-0 z-20 bg-surface border-b border-outline-variant px-4 py-3 flex items-center justify-between gap-2">
        <Link href="/admin" className="flex items-center gap-2 min-w-0">
          <img
            src={profile.avatar_url || "/logo-ofertasbrasil25.svg"}
            alt={`Logo ${profile.handle}`}
            className="w-9 h-9 rounded-full object-cover border border-outline-variant shrink-0 bg-primary"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1">
              <span className="font-headline text-[15px] font-semibold text-on-surface truncate">
                {profile.handle}
              </span>
              <span
                className="inline-block w-2 h-2 rounded-full bg-primary shrink-0"
                aria-hidden="true"
              />
            </div>
            <p className="text-xs text-on-surface-variant">Link na bio ativo</p>
          </div>
        </Link>

        <button
          type="button"
          onClick={handleNewClick}
          className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-[8px] bg-primary text-on-primary text-xs font-medium shrink-0 hover:bg-primary-container transition-colors duration-100"
        >
          <span className="material-symbols-outlined text-base">add</span>
          <span>Novo anúncio</span>
        </button>
      </header>

      {/* Main Content */}
      <main className="flex-1 min-w-0 max-w-6xl mx-auto w-full px-4 lg:px-6 py-4 lg:py-6 pb-24 lg:pb-6 flex flex-col gap-6">
        {children}
      </main>

      {/* Mobile Bottom Navigation (4 items matching reference) */}
      <nav
        aria-label="Navegação principal mobile"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-20 bg-surface-lowest border-t border-outline-variant px-2 py-1 grid grid-cols-4 gap-1"
      >
        {NAV_ITEMS.map((item) => {
          const active = isNavActive(item);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex flex-col items-center justify-center gap-1 py-1 rounded-[8px] ${
                active ? "text-primary" : "text-on-surface-variant"
              }`}
            >
              <span
                className={`material-symbols-outlined text-xl ${
                  active ? "material-symbols-filled" : ""
                }`}
                aria-hidden="true"
              >
                {item.icon}
              </span>
              <span className="text-xs font-medium">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
