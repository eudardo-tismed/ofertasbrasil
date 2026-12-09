"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function AdminLoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Senha inválida.");
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Erro de conexão.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-surface px-4 py-10 flex items-center justify-center">
      <div className="w-full max-w-md bg-surface-lowest border border-outline-variant rounded-[12px] p-6 flex flex-col gap-5">
        <div className="flex flex-col items-center text-center gap-2">
          <img
            src="/logo-ofertasbrasil25.svg"
            alt="Logo @ofertasBrasil25"
            className="w-16 h-16 rounded-full border border-outline-variant bg-primary"
          />
          <div className="flex items-center gap-1">
            <h1 className="font-headline text-[20px] font-semibold text-on-surface">
              @ofertasBrasil25
            </h1>
            <span className="material-symbols-outlined material-symbols-filled text-[18px] text-primary">
              verified
            </span>
          </div>
          <p className="text-xs text-on-surface-variant">
            Digite a senha de administrador para acessar o painel de ofertas e links.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          {error && (
            <div className="p-2.5 rounded-[8px] bg-error-container text-on-error-container text-xs font-medium">
              {error}
            </div>
          )}

          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-on-surface">
              Senha de acesso
            </span>
            <input
              type="password"
              required
              autoFocus
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="px-3 py-2.5 rounded-[8px] border border-outline-variant bg-surface text-sm text-on-surface focus:outline-none focus:border-primary"
            />
          </label>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-[8px] bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container transition-colors duration-100 disabled:opacity-60"
          >
            {loading ? "Entrando..." : "Entrar no painel"}
          </button>
        </form>

        <div className="pt-3 border-t border-outline-variant text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
          >
            <span className="material-symbols-outlined text-sm">
              arrow_back
            </span>
            Voltar para a página pública
          </Link>
        </div>
      </div>
    </div>
  );
}
