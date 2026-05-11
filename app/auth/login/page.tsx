"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { ENDPOINTS } from "@/lib/endpoints";

export default function LoginPage() {
  const queryClient = useQueryClient();
  const [form, setForm]       = useState({ identifier: "", password: "" });
  const [error, setError]     = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    if (!form.identifier || !form.password) {
      setError("Remplis tous les champs.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await api.post(ENDPOINTS.auth.login, {
        identifier: form.identifier,
        password:   form.password,
      });

      const role = res.data.user?.role;
      queryClient.setQueryData(["current-user"], res.data.user);

      if (role === "FOURNISSEUR") {
        window.location.href = "/fournisseur/fournisseur";
      } else {
        window.location.href = "/dashboard";
      }

    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })
        ?.response?.data?.error;
      setError(msg || "Identifiants incorrects.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#f5f5f5] flex items-center justify-center">
      <div className="bg-white rounded-2xl border border-black/[0.07] p-8 w-full max-w-sm shadow-sm">

        {/* Logo */}
        <div className="flex items-center gap-2.5 mb-8">
          <div className="w-9 h-9 bg-[#FFD600] rounded-xl flex items-center justify-center">
            <span className="text-black font-black text-sm">S</span>
          </div>
          <span className="font-black text-[18px] text-[#111] tracking-tight">
            Stock<span className="text-[#FFD600]">Flow</span>
          </span>
        </div>

        <h1 className="text-[20px] font-black text-[#111] mb-1">Connexion</h1>
        <p className="text-[13px] text-[#555] mb-6">Accède à ton espace StockFlow</p>

        <div className="space-y-4">

          {/* Identifier */}
          <div>
            <label className="block text-[11px] font-bold text-[#111] uppercase tracking-wider mb-1.5">
              Email ou nom d&apos;utilisateur
            </label>
            <input
              type="text"
              value={form.identifier}
              onChange={e => setForm(p => ({ ...p, identifier: e.target.value }))}
              onKeyDown={e => e.key === "Enter" && handleLogin()}
              placeholder="ex: admin"
              className="w-full px-3 py-2.5 text-[13px] border border-black/[0.07] rounded-xl bg-[#f8f8f8] focus:outline-none focus:border-[#FFD600]/60 text-[#111] transition-colors placeholder:text-black/30"
            />
          </div>

          {/* Password */}
          <div>
            <label className="block text-[11px] font-bold text-[#111] uppercase tracking-wider mb-1.5">
              Mot de passe
            </label>
            <input
              type="password"
              value={form.password}
              onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
              onKeyDown={e => e.key === "Enter" && handleLogin()}
              placeholder="••••••••"
              className="w-full px-3 py-2.5 text-[13px] border border-black/[0.07] rounded-xl bg-[#f8f8f8] focus:outline-none focus:border-[#FFD600]/60 text-[#111] transition-colors placeholder:text-black/30"
            />
          </div>

          {/* Error */}
          {error && (
            <div className="px-4 py-3 bg-[#E24B4A]/8 border border-[#E24B4A]/20 rounded-xl">
              <p className="text-[12px] text-[#E24B4A] font-medium">{error}</p>
            </div>
          )}

          {/* Submit */}
          <button
            onClick={handleLogin}
            disabled={loading}
            className="w-full py-3 rounded-xl bg-[#FFD600] text-black text-[13px] font-bold hover:bg-yellow-300 transition-colors disabled:opacity-50"
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <span className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
                Connexion...
              </span>
            ) : "Se connecter"}
          </button>

        </div>
      </div>
    </div>
  );
}