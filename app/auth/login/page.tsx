"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Eye, EyeOff, AlertCircle, ArrowRight } from "lucide-react";
import api from "@/lib/api";
import { ENDPOINTS } from "@/lib/endpoints";
import { Logo } from "@/components/layout/logo";

export default function LoginPage() {
  const queryClient               = useQueryClient();
  const [form, setForm]           = useState({ identifier: "", password: "" });
  const [showPass, setShowPass]   = useState(false);
  const [error, setError]         = useState("");
  const [loading, setLoading]     = useState(false);

  async function handleLogin() {
    if (!form.identifier || !form.password) { setError("Remplis tous les champs."); return; }
    setLoading(true); setError("");
    try {
      const res  = await api.post(ENDPOINTS.auth.login, { identifier: form.identifier, password: form.password });
      const role = res.data.user?.role;
      queryClient.setQueryData(["current-user"], res.data.user);
      if      (role === "FOURNISSEUR") window.location.href = "/fournisseur/fournisseur";
      else if (role === "CLIENT")      window.location.href = "/client/client";
      else if (role === "LIVREUR")     window.location.href = "/livreur";
      else                             window.location.href = "/dashboard/warehouses";
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      setError(msg || "Identifiants incorrects.");
    } finally { setLoading(false); }
  }

  return (
    <div className="min-h-screen flex" style={{ fontFamily: "var(--font-sans,'Inter',system-ui,sans-serif)" }}>

      {/* ── LEFT PANEL ── */}
      <div className="hidden lg:flex lg:w-[52%] bg-[#0a0a0a] flex-col justify-between p-12 relative overflow-hidden">

        {/* grid pattern */}
        <div className="absolute inset-0 opacity-[0.04]"
          style={{ backgroundImage: "linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px)", backgroundSize: "48px 48px" }} />

        {/* glow */}
        <div className="absolute top-[-120px] left-[-120px] w-[500px] h-[500px] rounded-full"
          style={{ background: "radial-gradient(circle,rgba(255,214,0,0.12) 0%,transparent 70%)" }} />
        <div className="absolute bottom-[-80px] right-[-80px] w-[400px] h-[400px] rounded-full"
          style={{ background: "radial-gradient(circle,rgba(255,214,0,0.06) 0%,transparent 70%)" }} />

        {/* logo */}
        <div className="relative flex items-center gap-3">
          <div className="w-10 h-10 bg-[#FFD600] rounded-xl flex items-center justify-center">
            <span className="text-black font-black text-[15px]">S</span>
          </div>
          <span className="text-white font-black text-[20px] tracking-tight">
            Stock<span className="text-[#FFD600]">Flow</span>
          </span>
        </div>

        {/* center content */}
        <div className="relative space-y-8">
          <div>
            <p className="text-[#FFD600] text-[11px] font-bold uppercase tracking-[0.2em] mb-4">
              Plateforme ERP
            </p>
            <h2 className="text-white font-black text-[42px] leading-[1.1] tracking-tight">
              Gérez votre
              stock avec<br />
              <span className="text-[#FFD600]">précision.</span>
            </h2>
            
          </div>

          
        </div>

        {/* footer */}
        <p className="relative text-white/20 text-[12px]">
          © {new Date().getFullYear()} StockFlow ERP · Tous droits réservés
        </p>
      </div>

      {/* ── RIGHT PANEL ── */}
      <div className="flex-1 bg-[#fafafa] flex items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
          className="w-full max-w-[400px]"
        >
          {/* mobile logo */}
          <div className="flex items-center gap-2.5 mb-10 lg:hidden">
            <div className="w-9 h-9 bg-[#FFD600] rounded-xl flex items-center justify-center">
              <span className="text-black font-black text-sm">S</span>
            </div>
            <span className="font-black text-[18px] text-[#111] tracking-tight">
              Stock<span className="text-[#FFD600]">Flow</span>
            </span>
          </div>

          {/* heading */}
          <div className="mb-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#999] mb-2">
              Bienvenue
            </p>
            <h1 className="text-[30px] font-black text-[#111] leading-tight tracking-tight">
              Connexion
            </h1>
            <p className="text-[14px] text-[#888] mt-1.5">
              Accédez à votre espace de gestion
            </p>
          </div>

          <div className="space-y-4">

            {/* identifier */}
            <div>
              <label className="block text-[12px] font-semibold text-[#333] mb-2">
                Email ou nom d&apos;utilisateur
              </label>
              <input
                type="text"
                value={form.identifier}
                onChange={e => setForm(p => ({ ...p, identifier: e.target.value }))}
                onKeyDown={e => e.key === "Enter" && handleLogin()}
                placeholder="ex: admin"
                className="w-full h-12 px-4 text-[14px] border border-black/[0.1] rounded-xl bg-white focus:outline-none focus:border-[#FFD600] focus:ring-2 focus:ring-[#FFD600]/20 text-[#111] transition-all placeholder:text-black/25"
              />
            </div>

            {/* password */}
            <div>
              <label className="block text-[12px] font-semibold text-[#333] mb-2">
                Mot de passe
              </label>
              <div className="relative">
                <input
                  type={showPass ? "text" : "password"}
                  value={form.password}
                  onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
                  onKeyDown={e => e.key === "Enter" && handleLogin()}
                  placeholder="••••••••"
                  className="w-full h-12 px-4 pr-12 text-[14px] border border-black/[0.1] rounded-xl bg-white focus:outline-none focus:border-[#FFD600] focus:ring-2 focus:ring-[#FFD600]/20 text-[#111] transition-all placeholder:text-black/25"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(v => !v)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-[#aaa] hover:text-[#555] transition-colors"
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {/* error */}
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center gap-2.5 px-4 py-3 bg-[#E24B4A]/8 border border-[#E24B4A]/20 rounded-xl"
              >
                <AlertCircle size={14} className="text-[#E24B4A] flex-shrink-0" />
                <p className="text-[13px] text-[#E24B4A] font-medium">{error}</p>
              </motion.div>
            )}

            {/* submit */}
            <button
              onClick={handleLogin}
              disabled={loading}
              className="w-full h-12 rounded-xl bg-[#111] text-white text-[14px] font-bold hover:bg-[#222] active:scale-[0.99] transition-all disabled:opacity-50 flex items-center justify-center gap-2 mt-2"
            >
              {loading ? (
                <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  Se connecter
                  <ArrowRight size={16} />
                </>
              )}
            </button>

          </div>

          {/* divider */}
          <div className="flex items-center gap-3 my-6">
            <div className="flex-1 h-px bg-black/[0.08]" />
            <span className="text-[11px] text-[#bbb] font-medium">StockFlow ERP</span>
            <div className="flex-1 h-px bg-black/[0.08]" />
          </div>

          {/* badge */}
          <div className="flex items-center justify-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-[#22c55e]" />
            <p className="text-[12px] text-[#aaa]">Connexion sécurisée · Session chiffrée</p>
          </div>

        </motion.div>
      </div>
    </div>
  );
}
