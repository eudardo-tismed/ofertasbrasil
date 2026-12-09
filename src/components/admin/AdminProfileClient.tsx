"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AdminShell from "./AdminShell";
import type { ApiKeyRecord, ProfileSettings } from "@/lib/types";
import { formatPostedDate } from "@/lib/format";

interface AdminProfileClientProps {
  initialProfile: ProfileSettings;
  initialKeys: ApiKeyRecord[];
}

export default function AdminProfileClient({
  initialProfile,
  initialKeys,
}: AdminProfileClientProps) {
  const router = useRouter();
  const [profile, setProfile] = useState<ProfileSettings>(initialProfile);
  const [keys, setKeys] = useState<ApiKeyRecord[]>(initialKeys);
  const [editingProfile, setEditingProfile] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  const [newKeyName, setNewKeyName] = useState("Mestre (Automação)");
  const [creatingKey, setCreatingKey] = useState(false);
  const [revealedKey, setRevealedKey] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [origin, setOrigin] = useState(
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
  );

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((c) => (c === msg ? null : c)), 2500);
  };

  const copyText = async (text: string, msg: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(msg);
    } catch {
      showToast("Não foi possível copiar.");
    }
  };

  const saveProfilePatch = async (patch: Partial<ProfileSettings>) => {
    setSavingProfile(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (res.ok) {
        const updated = (await res.json()) as ProfileSettings;
        setProfile(updated);
        showToast("Configurações salvas!");
        setEditingProfile(false);
      }
    } finally {
      setSavingProfile(false);
    }
  };

  const handleCreateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingKey(true);
    try {
      const res = await fetch("/api/keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newKeyName.trim() || "Mestre (API)" }),
      });
      if (res.ok) {
        const created = (await res.json()) as ApiKeyRecord & { key: string };
        setRevealedKey(created.key);
        setKeys((prev) => [
          {
            id: created.id,
            name: created.name,
            key_prefix: created.key_prefix,
            active: true,
            created_at: created.created_at,
            last_used_at: null,
          },
          ...prev,
        ]);
        showToast("Nova chave gerada! Copie agora.");
      }
    } finally {
      setCreatingKey(false);
    }
  };

  const handleRevokeKey = async (id: string) => {
    if (!window.confirm("Revogar esta chave? O Mestre perderá acesso com ela.")) {
      return;
    }
    const res = await fetch(`/api/keys/${id}`, { method: "DELETE" });
    if (res.ok) {
      setKeys((prev) =>
        prev.map((k) => (k.id === id ? { ...k, active: false } : k))
      );
      showToast("Chave revogada.");
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  return (
    <AdminShell profile={profile}>
      <h2 className="font-headline text-xl sm:text-2xl font-semibold text-on-surface">
        Perfil e Integração com Instagram
      </h2>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        <div className="flex flex-col gap-4">
      {/* Profile Identity Card */}
      <section className="bg-surface-lowest border border-outline-variant rounded-xl p-4 flex flex-col gap-3">
        <div className="flex items-start gap-3">
          <img
            src={profile.avatar_url || "/logo-ofertasbrasil25.svg"}
            alt={profile.handle}
            className="w-14 h-14 rounded-full object-cover border border-outline-variant shrink-0 bg-primary"
          />
          <div className="min-w-0 flex-1 flex flex-col gap-1">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-headline text-base font-semibold text-on-surface truncate">
                {profile.handle}
              </h3>
              <button
                type="button"
                onClick={() => setEditingProfile((v) => !v)}
                className="text-xs font-semibold text-primary hover:underline"
              >
                {editingProfile ? "Fechar" : "Editar perfil"}
              </button>
            </div>
            <p className="text-xs text-on-surface-variant leading-relaxed">
              {profile.bio}
            </p>
          </div>
        </div>

        {editingProfile && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveProfilePatch({
                handle: profile.handle,
                bio: profile.bio,
                badge_text: profile.badge_text,
                instagram_url: profile.instagram_url,
              });
            }}
            className="pt-3 border-t border-outline-variant/60 flex flex-col gap-2.5"
          >
            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-on-surface">
                Handle (@)
              </span>
              <input
                type="text"
                value={profile.handle}
                onChange={(e) =>
                  setProfile({ ...profile, handle: e.target.value })
                }
                className="px-3 py-1.5 rounded-lg border border-outline-variant bg-surface text-xs text-on-surface"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-on-surface">
                Bio da página pública
              </span>
              <textarea
                rows={2}
                value={profile.bio}
                onChange={(e) =>
                  setProfile({ ...profile, bio: e.target.value })
                }
                className="px-3 py-1.5 rounded-lg border border-outline-variant bg-surface text-xs text-on-surface"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-on-surface">
                Selo de atualização
              </span>
              <input
                type="text"
                value={profile.badge_text}
                onChange={(e) =>
                  setProfile({ ...profile, badge_text: e.target.value })
                }
                className="px-3 py-1.5 rounded-lg border border-outline-variant bg-surface text-xs text-on-surface"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-on-surface">
                URL do perfil no Instagram
              </span>
              <input
                type="url"
                value={profile.instagram_url}
                onChange={(e) =>
                  setProfile({ ...profile, instagram_url: e.target.value })
                }
                className="px-3 py-1.5 rounded-lg border border-outline-variant bg-surface text-xs font-mono text-on-surface"
              />
            </label>

            <button
              type="submit"
              disabled={savingProfile}
              className="self-end px-4 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container"
            >
              {savingProfile ? "Salvando..." : "Salvar perfil"}
            </button>
          </form>
        )}
      </section>

      {/* Instagram & Bio Link Card */}
      <section className="bg-surface-lowest border border-outline-variant rounded-xl p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h3 className="font-headline text-sm font-semibold text-on-surface">
            Integração com Instagram
          </h3>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface-variant text-primary text-[11px] font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-primary" />
            Ativo
          </span>
        </div>

        <p className="text-xs text-on-surface-variant">
          Coloque a URL abaixo no campo <strong>Site / Link</strong> da bio do{" "}
          <strong>{profile.handle}</strong>. Ela nunca mais precisa mudar.
        </p>

        <div className="p-2.5 rounded-lg bg-surface-low border border-outline-variant font-mono text-xs text-primary break-all">
          {origin}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => copyText(origin, "Link da bio copiado!")}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container"
          >
            <span className="material-symbols-outlined text-base">
              content_copy
            </span>
            Copiar link
          </button>

          <a
            href={profile.instagram_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-surface-low border border-outline-variant text-on-surface text-xs font-semibold hover:bg-surface-container"
          >
            <span className="material-symbols-outlined text-base">
              open_in_new
            </span>
            Abrir Instagram
          </a>
        </div>
      </section>
        </div>

        <div className="flex flex-col gap-4">
      {/* API Keys for Mestre */}
      <section className="bg-surface-lowest border border-outline-variant rounded-xl p-4 flex flex-col gap-3">
        <div>
          <h3 className="font-headline text-sm font-semibold text-on-surface">
            Chaves de API (Mestre)
          </h3>
          <p className="text-xs text-on-surface-variant mt-0.5">
            Use uma chave Bearer para publicar ofertas via{" "}
            <code className="font-mono text-[11px] bg-surface-low px-1 py-0.5 rounded">
              POST {origin}/api/offers
            </code>{" "}
            e enviar fotos via{" "}
            <code className="font-mono text-[11px] bg-surface-low px-1 py-0.5 rounded">
              POST {origin}/api/upload
            </code>
            .
          </p>
        </div>

        {revealedKey && (
          <div className="p-3 rounded-lg bg-surface-variant border border-primary/40 flex flex-col gap-2">
            <p className="text-xs font-semibold text-primary">
              Nova chave criada (exibida apenas uma vez):
            </p>
            <code className="font-mono text-[11px] break-all bg-surface-lowest p-2 rounded border border-outline-variant text-on-surface">
              {revealedKey}
            </code>
            <button
              type="button"
              onClick={() => copyText(revealedKey, "Chave API copiada!")}
              className="self-start inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-semibold"
            >
              <span className="material-symbols-outlined text-sm">
                content_copy
              </span>
              Copiar chave
            </button>
          </div>
        )}

        <form onSubmit={handleCreateKey} className="flex gap-2">
          <input
            type="text"
            value={newKeyName}
            onChange={(e) => setNewKeyName(e.target.value)}
            placeholder="Nome da chave (ex.: Mestre)"
            className="flex-1 px-3 py-1.5 rounded-lg border border-outline-variant bg-surface text-xs text-on-surface"
          />
          <button
            type="submit"
            disabled={creatingKey}
            className="px-3 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-semibold shrink-0 hover:bg-primary-container"
          >
            {creatingKey ? "Gerando..." : "Gerar chave"}
          </button>
        </form>

        <div className="flex flex-col gap-2">
          {keys.length === 0 ? (
            <p className="text-xs text-outline">
              Nenhuma chave criada ainda.
            </p>
          ) : (
            keys.map((k) => (
              <div
                key={k.id}
                className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-surface-low border border-outline-variant/60"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-on-surface truncate">
                      {k.name}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                        k.active
                          ? "bg-surface-variant text-primary"
                          : "bg-error-container text-on-error-container"
                      }`}
                    >
                      {k.active ? "Ativa" : "Revogada"}
                    </span>
                  </div>
                  <p className="font-mono text-[11px] text-outline">
                    {k.key_prefix} ·{" "}
                    {k.last_used_at
                      ? `Último uso ${formatPostedDate(k.last_used_at)}`
                      : "Nunca usada"}
                  </p>
                </div>

                {k.active && (
                  <button
                    type="button"
                    onClick={() => handleRevokeKey(k.id)}
                    className="px-2.5 py-1 rounded-lg text-xs font-semibold text-error hover:bg-error-container/50 shrink-0"
                  >
                    Revogar
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </section>

      {/* Bio Preferences */}
      <section className="bg-surface-lowest border border-outline-variant rounded-xl p-4 flex flex-col gap-3">
        <h3 className="font-headline text-sm font-semibold text-on-surface">
          Preferências da bio
        </h3>

        {[
          {
            key: "show_ratings" as const,
            title: "Exibir avaliações",
            desc: "Mostra nota e número de avaliações verificadas nos cards.",
          },
          {
            key: "show_old_price" as const,
            title: "Exibir preço antigo e % de desconto",
            desc: "Mostra apenas quando old_price existir no anúncio.",
          },
          {
            key: "show_instagram_link" as const,
            title: "Botão 'Ver o post no Instagram'",
            desc: "Exibe atalho para o post original do feed em cada oferta.",
          },
        ].map((item) => {
          const checked = profile[item.key];
          return (
            <div
              key={item.key}
              className="flex items-center justify-between gap-3 py-1"
            >
              <div>
                <p className="text-xs font-semibold text-on-surface">
                  {item.title}
                </p>
                <p className="text-[11px] text-on-surface-variant">
                  {item.desc}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={checked}
                onClick={() => saveProfilePatch({ [item.key]: !checked })}
                className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-100 ${
                  checked ? "bg-primary" : "bg-outline-variant"
                }`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform duration-100 ${
                    checked ? "translate-x-4.5" : "translate-x-1"
                  }`}
                />
              </button>
            </div>
          );
        })}
      </section>

      {/* Logout */}
      <button
        type="button"
        onClick={handleLogout}
        className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-outline-variant text-xs font-semibold text-error bg-surface-lowest hover:bg-error-container/30 transition-colors"
      >
        <span className="material-symbols-outlined text-base">logout</span>
        Sair do painel administrativo
      </button>
        </div>
      </div>

      {toast && (
        <div
          role="status"
          className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-on-surface text-surface text-xs font-medium"
        >
          {toast}
        </div>
      )}
    </AdminShell>
  );
}
