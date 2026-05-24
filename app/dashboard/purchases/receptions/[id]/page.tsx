// app/dashboard/purchases/receptions/[id]/page.tsx
"use client";

import { useParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { useDarkMode } from "@/hooks/useDarkMode";
import { usePaiements, useCreatePaiement } from "@/hooks/usePurchases";
import { useQuery } from "@tanstack/react-query";
import api from "@/lib/api";
import {
  ArrowLeft, Package, CheckCircle, Clock,
  CreditCard, Plus, X, TrendingUp, AlertCircle,
} from "lucide-react";
import { useState } from "react";
import { createPortal } from "react-dom";

const U: React.CSSProperties = {
  fontFamily: "'Syne', 'Space Grotesk', var(--font-sans, system-ui, sans-serif)",
  letterSpacing: "-0.04em",
  fontWeight: 800,
};

function fmtDT(val: number | string) {
  const n = Number(val);
  if (!n) return "0 DT";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M DT`;
  if (n >= 1_000)     return `${(n / 1_000).toFixed(1)}k DT`;
  return `${n.toFixed(2)} DT`;
}

function getCode(id: number) { return `ACH-${String(id).padStart(4, "0")}`; }

const STATUT_PAIEMENT: Record<string, { label: string; light: string; dark: string; dot: string }> = {
  en_attente_paiement: { label: "Non payé", light: "bg-[#E24B4A]/12 text-[#E24B4A] border border-[#E24B4A]/20", dark: "bg-[#E24B4A]/12 text-[#E24B4A] border border-[#E24B4A]/20", dot: "#E24B4A" },
  partiellement_paye:  { label: "Partiel",  light: "bg-[#60a5fa]/12 text-[#3b82f6] border border-[#60a5fa]/20", dark: "bg-[#60a5fa]/12 text-[#60a5fa] border border-[#60a5fa]/20", dot: "#60a5fa" },
  paye:                { label: "Payé",     light: "bg-[#22c55e]/12 text-[#22c55e] border border-[#22c55e]/20", dark: "bg-[#22c55e]/12 text-[#22c55e] border border-[#22c55e]/20", dot: "#22c55e" },
};

const MODE_PAIEMENT = ["virement", "cheque", "especes", "traite"];

const MODE_COLORS: Record<string, string> = {
  virement: "bg-[#6366f1]/10 text-[#6366f1] border-[#6366f1]/20",
  cheque:   "bg-[#f59e0b]/10 text-[#f59e0b] border-[#f59e0b]/20",
  especes:  "bg-[#22c55e]/10 text-[#22c55e] border-[#22c55e]/20",
  traite:   "bg-[#ec4899]/10 text-[#ec4899] border-[#ec4899]/20",
};

function useAchat(id: number) {
  return useQuery({
    queryKey: ["achat", id],
    queryFn: async () => {
      const res = await api.get(`/api/purchases/purchases/${id}/`);
      return res.data;
    },
    enabled: !!id,
  });
}

/* ══════════════════════ MODAL ══════════════════════ */
function Modal({ children, onClose, dark }: { children: React.ReactNode; onClose: () => void; dark: boolean }) {
  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 backdrop-blur-sm" onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        onClick={e => e.stopPropagation()}
        className={`w-full max-w-md mx-4 rounded-2xl shadow-2xl flex flex-col overflow-hidden border ${
          dark ? "bg-[#1a1a1a] border-white/[0.07]" : "bg-white border-black/[0.07]"
        }`}
        style={{ maxHeight: "92vh" }}>
        <div className="h-0.5 w-full bg-gradient-to-r from-[#fff72e] via-[#FFD600] to-[#deae29] flex-shrink-0" />
        {children}
      </motion.div>
    </div>
  );
}

function inpCls(dark: boolean) {
  return `w-full px-4 py-3 text-[13px] rounded-xl border transition-colors focus:outline-none ${
    dark
      ? "bg-[#111] border-white/[0.07] text-white placeholder:text-white/40 focus:border-[#FFD600]/40 [&>option]:bg-[#111]"
      : "bg-white border-black/[0.07] text-[#111] placeholder:text-[#111]/40 focus:border-[#FFD600]/60 [&>option]:bg-white"
  }`;
}

/* ══════════════════════ PAYER DIALOG ══════════════════════ */
function CreatePaiementDialog({ achat, onClose, dark }: { achat: any; onClose: () => void; dark: boolean }) {
  const createPaiement = useCreatePaiement();
  const restant = Number(achat.montant_restant ?? 0);
  const [form, setForm] = useState({
    montant: restant.toFixed(2),
    mode_paiement: "virement",
    note: "",
    paiement_complet: false,
  });
  const [error, setError] = useState("");

  const txtMain = dark ? "text-white"    : "text-[#111]";
  const txtMut  = dark ? "text-white/60" : "text-[#111]/50";
  const rowBg   = dark ? "bg-white/[0.04] border-white/[0.07]" : "bg-[#f8f8f8] border-black/[0.07]";
  const divCls  = dark ? "border-white/[0.07]" : "border-black/[0.07]";

  async function handleSubmit() {
    if (!form.mode_paiement)                                      { setError("Sélectionnez un mode."); return; }
    if (!form.paiement_complet && Number(form.montant) <= 0)      { setError("Montant invalide."); return; }
    if (!form.paiement_complet && Number(form.montant) > restant) { setError(`Supérieur au restant (${fmtDT(restant)}).`); return; }
    try {
      await createPaiement.mutateAsync({
        achat:         achat.id,
        montant:       form.paiement_complet ? restant : Number(form.montant),
        mode_paiement: form.mode_paiement,
        note:          form.note,
      });
      onClose();
    } catch (err: any) {
      const msg = err?.response?.data?.detail ?? err?.response?.data?.montant ?? err?.response?.data;
      setError(typeof msg === "string" ? msg : JSON.stringify(msg) ?? "Erreur.");
    }
  }

  return (
    <Modal onClose={onClose} dark={dark}>
      <div className={`flex-shrink-0 flex items-center justify-between px-6 py-5 border-b ${divCls}`}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[#FFD600] rounded-xl flex items-center justify-center">
            <CreditCard size={17} className="text-black" />
          </div>
          <div>
            <p style={U} className={`text-[15px] ${txtMain}`}>Enregistrer un paiement</p>
            <p className={`text-[11px] mt-0.5 font-medium ${txtMut}`}>{getCode(achat.id)} · Restant : {fmtDT(restant)}</p>
          </div>
        </div>
        <button onClick={onClose} className={`w-8 h-8 rounded-xl flex items-center justify-center border transition-colors ${
          dark ? "border-white/[0.07] hover:bg-white/[0.07] text-white" : "border-black/[0.07] hover:bg-black/[0.04] text-[#111]"
        }`}><X size={14} /></button>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
        {/* Résumé */}
        <div className={`p-4 rounded-xl border space-y-2 ${rowBg}`}>
          {[
            { label: "Fournisseur", value: achat.fournisseur_nom,             cls: txtMain                      },
            { label: "Montant TTC", value: fmtDT(achat.montant_ttc),          cls: `font-bold ${txtMain}`       },
            { label: "Déjà payé",   value: fmtDT(Number(achat.montant_paye)), cls: "font-medium text-[#22c55e]" },
            { label: "Restant",     value: fmtDT(restant),                    cls: "font-black text-[#E24B4A]"  },
          ].map(({ label, value, cls }) => (
            <div key={label} className="flex justify-between items-center">
              <span className={`text-[12px] font-medium ${txtMut}`}>{label}</span>
              <span style={U} className={`text-[12px] ${cls}`}>{value}</span>
            </div>
          ))}
        </div>

        {/* Toggle paiement complet */}
        <div className={`flex items-center justify-between p-4 rounded-xl border ${
          dark ? "bg-[#FFD600]/6 border-[#FFD600]/15" : "bg-yellow-50 border-yellow-100"
        }`}>
          <div>
            <p style={U} className={`text-[13px] ${txtMain}`}>Paiement complet</p>
            <p className={`text-[11px] mt-0.5 font-medium ${txtMut}`}>{fmtDT(restant)}</p>
          </div>
          <button
            onClick={() => setForm(p => ({ ...p, paiement_complet: !p.paiement_complet, montant: restant.toFixed(2) }))}
            className={`w-11 h-6 rounded-full transition-colors relative flex-shrink-0 ${
              form.paiement_complet ? "bg-[#FFD600]" : dark ? "bg-white/20" : "bg-black/20"
            }`}>
            <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${
              form.paiement_complet ? "translate-x-5" : "translate-x-0.5"
            }`} />
          </button>
        </div>

        {/* Montant */}
        {!form.paiement_complet && (
          <div>
            <label className={`block text-[10px] font-bold uppercase tracking-[0.12em] mb-2 ${dark ? "text-white" : "text-[#111]"}`}>
              Montant (DT) <span className="text-[#E24B4A]">*</span>
            </label>
            <input type="number" step="0.01" min={0.01} max={restant}
              value={form.montant} onChange={e => setForm(p => ({ ...p, montant: e.target.value }))}
              className={inpCls(dark)} />
          </div>
        )}

        {/* Mode */}
        <div>
          <label className={`block text-[10px] font-bold uppercase tracking-[0.12em] mb-2 ${dark ? "text-white" : "text-[#111]"}`}>
            Mode <span className="text-[#E24B4A]">*</span>
          </label>
          <div className="grid grid-cols-4 gap-2">
            {MODE_PAIEMENT.map(m => (
              <button key={m} onClick={() => setForm(p => ({ ...p, mode_paiement: m }))}
                className={`py-2.5 rounded-xl text-[11px] font-bold border-2 capitalize transition-all ${
                  form.mode_paiement === m
                    ? "border-[#FFD600] bg-[#FFD600] text-black"
                    : dark
                      ? "border-white/[0.07] text-white hover:border-white/20"
                      : "border-black/[0.07] text-[#111] hover:border-black/20"
                }`}>{m}</button>
            ))}
          </div>
        </div>

        {/* Note */}
        <div>
          <label className={`block text-[10px] font-bold uppercase tracking-[0.12em] mb-2 ${dark ? "text-white" : "text-[#111]"}`}>Note</label>
          <input value={form.note} onChange={e => setForm(p => ({ ...p, note: e.target.value }))}
            placeholder="Note optionnelle..." className={inpCls(dark)} />
        </div>

        {error && (
          <div className="px-4 py-3 bg-[#E24B4A]/10 border border-[#E24B4A]/20 rounded-xl">
            <p className="text-[12px] text-[#E24B4A] font-medium">{error}</p>
          </div>
        )}
      </div>

      <div className={`flex-shrink-0 flex gap-3 px-6 py-4 border-t ${divCls}`}>
        <button onClick={onClose} className={`flex-1 py-3 rounded-xl border text-[13px] font-bold transition-colors ${
          dark ? "border-white/[0.07] text-white hover:bg-white/[0.05]" : "border-black/[0.07] text-[#111] hover:bg-black/[0.03]"
        }`}>Annuler</button>
        <button onClick={handleSubmit} disabled={createPaiement.isPending}
          className="flex-1 py-3 rounded-xl bg-[#FFD600] text-black text-[13px] font-bold hover:bg-yellow-300 disabled:opacity-50 flex items-center justify-center gap-2 transition-colors">
          {createPaiement.isPending
            ? <><span className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />Enregistrement...</>
            : <><CreditCard size={15} />Enregistrer</>}
        </button>
      </div>
    </Modal>
  );
}

/* ══════════════════════ PAGE PRINCIPALE ══════════════════════ */
export default function ReceptionDetailPage() {
  const { id }  = useParams<{ id: string }>();
  const router  = useRouter();
  const dark    = useDarkMode();

  const { data: achat, isLoading: loadingAchat } = useAchat(Number(id));
  const { data: paiements, isLoading: loadingPay } = usePaiements({ achat: Number(id) });
  const [payingAchat, setPayingAchat] = useState<any>(null);

  const isLoading = loadingAchat || loadingPay;

  const txtMain = dark ? "text-white"    : "text-[#111]";
  const txtMut  = dark ? "text-white/60" : "text-[#111]/50";
  const cardBg  = dark ? "bg-[#1a1a1a] border border-white/[0.07]" : "bg-white border border-black/[0.07] shadow-sm";
  const divider = dark ? "border-white/[0.07]" : "border-black/[0.07]";
  const rowHov  = dark ? "hover:bg-white/[0.04]" : "hover:bg-[#FFFDF0]";
  const thBg    = dark ? "bg-[#222]" : "bg-[#f8f8f8]";
  const rowBg   = dark ? "bg-white/[0.04] border-white/[0.07]" : "bg-[#f8f8f8] border-black/[0.07]";

  if (isLoading) return (
    <div className="flex items-center justify-center py-32">
      <div className="w-10 h-10 border-2 border-[#FFD600] border-t-transparent rounded-full animate-spin" />
    </div>
  );

  if (!achat) return (
    <div className="flex flex-col items-center justify-center py-32 gap-4">
      <div className={`w-16 h-16 rounded-2xl flex items-center justify-center ${dark ? "bg-white/[0.05]" : "bg-[#FFD600]/10"}`}>
        <Package size={28} className="text-[#FFD600]" />
      </div>
      <p style={U} className={`text-[16px] ${txtMain}`}>Réception introuvable</p>
      <button onClick={() => router.back()}
        className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FFD600] text-black text-[13px] font-bold hover:bg-yellow-300 transition-colors">
        <ArrowLeft size={14} />Retour
      </button>
    </div>
  );

  const statut = achat.statut_paiement ?? achat.statut;
  const sp = STATUT_PAIEMENT[statut] ?? {
    label: statut,
    light: "bg-black/[0.05] text-[#111] border border-black/[0.07]",
    dark:  "bg-white/10 text-white border border-white/10",
    dot:   "#9CA3AF",
  };
  const canPay   = statut !== "paye";
  const restant  = Number(achat.montant_restant ?? 0);
  const allPay   = paiements ?? [];

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }} className="space-y-5">

      {payingAchat && typeof window !== "undefined" && createPortal(
        <CreatePaiementDialog achat={payingAchat} onClose={() => setPayingAchat(null)} dark={dark} />, document.body
      )}

      {/* ── Header ── */}
      <div className="flex items-start gap-4">
        <button onClick={() => router.back()}
          className={`mt-1 w-9 h-9 rounded-xl border flex items-center justify-center flex-shrink-0 transition-colors ${
            dark ? "border-white/[0.07] hover:bg-white/[0.07] text-white" : "border-black/[0.07] hover:bg-black/[0.04] text-[#111]"
          }`}>
          <ArrowLeft size={15} />
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-3 flex-wrap justify-between">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 style={U} className={`text-[22px] ${txtMain}`}>{getCode(achat.id)}</h1>
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${dark ? sp.dark : sp.light}`}>
                <span className="w-1.5 h-1.5 rounded-full" style={{ background: sp.dot }} />
                {sp.label}
              </span>
            </div>
            {canPay && (
              <button onClick={() => setPayingAchat(achat)}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FFD600] text-black text-[13px] font-bold hover:bg-yellow-300 transition-colors">
                <Plus size={14} />Payer
              </button>
            )}
          </div>
          <p className={`text-[13px] mt-0.5 font-medium ${txtMut}`}>
            {achat.fournisseur_nom} · {achat.depot_nom ?? "—"}
          </p>
        </div>
      </div>

      {/* ── KPI Cards ── */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          { label: "Montant TTC", value: fmtDT(achat.montant_ttc),          sub: "total facturé",      icon: TrendingUp,  accent: true  },
          { label: "Payé",        value: fmtDT(Number(achat.montant_paye)), sub: "déjà réglé",         icon: CheckCircle, accent: false },
          { label: "Restant",     value: fmtDT(restant),                    sub: "à régler",           icon: AlertCircle, accent: false },
          { label: "Paiements",   value: String(allPay.length),             sub: "tranches effectuées",icon: CreditCard,  accent: false },
        ].map(({ label, value, sub, icon: Icon, accent }, i) => (
          <motion.div key={label}
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07, duration: 0.4 }}
            className={`rounded-2xl p-5 flex flex-col gap-3 relative overflow-hidden ${accent ? "bg-[#FFD600]" : cardBg}`}>
            {!accent && (
              <div style={{
                position: "absolute", bottom: -20, right: -10, width: 100, height: 80, borderRadius: "50%",
                background: dark
                  ? "radial-gradient(ellipse, rgba(255,247,46,0.07) 0%, transparent 75%)"
                  : "radial-gradient(ellipse, rgba(255,247,46,0.20) 0%, transparent 75%)",
                filter: "blur(14px)", pointerEvents: "none",
              }} />
            )}
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${accent ? "bg-black/10" : "bg-[#FFD600]/10"}`}>
              <Icon size={18} className={accent ? "text-black" : "text-[#FFD600]"} />
            </div>
            <div>
              <p className={`text-[10px] uppercase tracking-[0.12em] font-semibold mb-1 ${accent ? "text-black/60" : txtMut}`}>{label}</p>
              <p style={U} className={`text-[28px] leading-none ${accent ? "text-black" : txtMain}`}>{value}</p>
              <p className={`text-[11px] mt-1 font-medium ${accent ? "text-black/50" : txtMut}`}>{sub}</p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* ── Infos réception ── */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.4 }}
        className={`${cardBg} rounded-2xl overflow-hidden`}>
        <div className="h-0.5 w-full bg-gradient-to-r from-[#fff72e] via-[#FFD600] to-[#deae29]" />
        <div className="px-6 py-5 space-y-4">
          <p style={U} className={`text-[13px] ${txtMain}`}>Informations réception</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: "Code",           value: getCode(achat.id) },
              { label: "Fournisseur",    value: achat.fournisseur_nom },
              { label: "Dépôt",          value: achat.depot_nom ?? "—" },
              { label: "Date réception", value: achat.date_reception ? new Date(achat.date_reception).toLocaleDateString("fr-FR") : "—" },
              { label: "Reçu par",       value: achat.recu_par_nom ?? "—" },
              { label: "TVA",            value: `${achat.tva}%` },
              { label: "Montant HT",     value: fmtDT(achat.montant_ht) },
              { label: "Montant TVA",    value: fmtDT(achat.montant_tva) },
              ...(Number(achat.frais_livraison) > 0       ? [{ label: "Frais livraison",       value: fmtDT(achat.frais_livraison) }]       : []),
              ...(Number(achat.frais_supplementaires) > 0 ? [{ label: "Frais supplémentaires", value: fmtDT(achat.frais_supplementaires) }] : []),
            ].map(({ label, value }) => (
              <div key={label} className={`p-3 rounded-xl border ${rowBg}`}>
                <p className={`text-[10px] uppercase tracking-wider mb-1 font-bold ${txtMut}`}>{label}</p>
                <p style={U} className={`text-[13px] ${txtMain}`}>{value}</p>
              </div>
            ))}
            {/* Stock entré */}
            <div className={`p-3 rounded-xl border ${rowBg}`}>
              <p className={`text-[10px] uppercase tracking-wider mb-1 font-bold ${txtMut}`}>Stock entré</p>
              <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                achat.stock_entre
                  ? "bg-[#22c55e]/12 text-[#22c55e] border border-[#22c55e]/20"
                  : dark ? "bg-white/10 text-white/50 border border-white/10" : "bg-black/[0.05] text-[#111]/40 border border-black/[0.07]"
              }`}>
                {achat.stock_entre ? <><CheckCircle size={10} />Oui</> : <><Clock size={10} />Non</>}
              </span>
            </div>
          </div>

          {/* Produits */}
          {(achat.lignes ?? []).length > 0 && (
            <div>
              <p style={U} className={`text-[12px] mb-3 ${txtMain}`}>Produits reçus ({achat.lignes.length})</p>
              <div className={`rounded-xl border overflow-hidden ${divider}`}>
                <table className="w-full min-w-[600px]">
                  <thead>
                    <tr className={`${thBg} border-b ${divider}`}>
                      {["Produit","Qté commandée","Qté reçue","Écart","Prix achat","Total"].map(h => (
                        <th key={h} className={`text-left px-4 py-2.5 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {achat.lignes.map((l: any) => (
                      <tr key={l.id} className={`border-b last:border-0 transition-colors ${dark ? "border-white/[0.05]" : "border-black/[0.04]"} ${rowHov}`}>
                        <td style={U} className={`px-4 py-2.5 text-[12px] ${txtMain}`}>{l.produit_nom}</td>
                        <td className={`px-4 py-2.5 text-[12px] font-medium ${txtMut}`}>{l.quantite_commandee}</td>
                        <td className={`px-4 py-2.5 text-[12px] font-medium ${txtMut}`}>{l.quantite_recue}</td>
                        <td className="px-4 py-2.5">
                          <span className={`text-[12px] font-bold ${l.ecart === 0 ? "text-[#22c55e]" : "text-[#E24B4A]"}`}>
                            {l.ecart === 0 ? "—" : l.ecart > 0 ? `+${l.ecart}` : l.ecart}
                          </span>
                        </td>
                        <td className={`px-4 py-2.5 text-[12px] font-medium ${txtMut}`}>{fmtDT(l.prix_achat)}</td>
                        <td style={U} className={`px-4 py-2.5 text-[12px] ${txtMain}`}>{fmtDT(l.montant_total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </motion.div>

      {/* ── Tranches de paiement ── */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.38, duration: 0.4 }}
        className={`${cardBg} rounded-2xl overflow-hidden`}>
        <div className="h-0.5 w-full bg-gradient-to-r from-[#fff72e] via-[#FFD600] to-[#deae29]" />
        <div className={`flex items-center justify-between px-5 py-4 border-b ${divider}`}>
          <p style={U} className={`text-[15px] ${txtMain}`}>
            Paiements <span className="text-[#FFD600]">({allPay.length})</span>
          </p>
          {canPay && (
            <button onClick={() => setPayingAchat(achat)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FFD600] text-black text-[12px] font-bold hover:bg-yellow-300 transition-colors">
              <Plus size={12} />Nouveau paiement
            </button>
          )}
        </div>

        {allPay.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 gap-3">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${dark ? "bg-white/[0.05]" : "bg-[#FFD600]/10"}`}>
              <CreditCard size={20} className="text-[#FFD600]" />
            </div>
            <p className={`text-[13px] font-medium ${txtMut}`}>Aucun paiement enregistré</p>
            {canPay && (
              <button onClick={() => setPayingAchat(achat)}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FFD600] text-black text-[13px] font-bold hover:bg-yellow-300 transition-colors">
                <Plus size={14} />Enregistrer un paiement
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px]">
                <thead>
                  <tr className={`${thBg} border-b ${divider}`}>
                    {["Réf. Paiement","Date","Montant","Mode","Restant après","Enregistré par","Complet"].map(h => (
                      <th key={h} className={`text-left px-5 py-3 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {allPay.map((p: any, i: number) => {
                    const modeCls = MODE_COLORS[p.mode_paiement ?? ""] ?? (
                      dark ? "bg-white/10 text-white border-white/10" : "bg-black/[0.05] text-[#111] border-black/[0.07]"
                    );
                    return (
                      <motion.tr key={p.id}
                        initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }}
                        className={`border-b ${divider} transition-colors ${rowHov}`}>
                        <td className="px-5 py-3.5">
                          <span style={U} className={`text-[12px] font-mono ${txtMain}`}>
                            PAY-{String(p.id).padStart(4, "0")}
                          </span>
                        </td>
                        <td className={`px-5 py-3.5 text-[12px] font-medium ${txtMut}`}>
                          {p.created_at ? new Date(p.created_at).toLocaleDateString("fr-FR") : "—"}
                        </td>
                        <td className="px-5 py-3.5">
                          <p style={U} className="text-[13px] text-[#22c55e]">{fmtDT(p.montant)}</p>
                        </td>
                        <td className="px-5 py-3.5">
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold border capitalize ${modeCls}`}>
                            {p.mode_display ?? p.mode_paiement ?? "—"}
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          <p style={U} className={`text-[12px] ${Number(p.restant_apres) > 0 ? "text-[#E24B4A]" : "text-[#22c55e]"}`}>
                            {Number(p.restant_apres) > 0 ? fmtDT(p.restant_apres) : "—"}
                          </p>
                        </td>
                        <td className={`px-5 py-3.5 text-[12px] font-medium ${txtMut}`}>
                          {p.enregistre_par_nom ?? "—"}
                        </td>
                        <td className="px-5 py-3.5">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                            p.paiement_complet
                              ? "bg-[#22c55e]/10 text-[#22c55e] border-[#22c55e]/20"
                              : dark
                                ? "bg-white/[0.05] text-white/50 border-white/[0.07]"
                                : "bg-black/[0.04] text-[#111]/40 border-black/[0.06]"
                          }`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${p.paiement_complet ? "bg-[#22c55e]" : "bg-current opacity-40"}`} />
                            {p.paiement_complet ? "Oui" : "Non"}
                          </span>
                        </td>
                      </motion.tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="h-px w-full bg-gradient-to-r from-transparent via-[#FFD600]/30 to-transparent" />
          </>
        )}
      </motion.div>
    </motion.div>
  );
}