"use client";

import { useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { motion } from "framer-motion";
import {
  usePortailCommandeDetail,
  useChangerStatutFournisseur,
  useDemandeLivreur,
} from "@/hooks/usePurchases";
import { useDarkMode } from "@/hooks/useDarkMode";
import {
  Package, CheckCircle, XCircle,
  AlertTriangle, Truck, FileText, X,
} from "lucide-react";

/* ── Font ────────────────────────────────────────────────────── */
const U: React.CSSProperties = {
  fontFamily: "var(--font-sans, 'Inter', system-ui, sans-serif)",
  letterSpacing: "-0.02em",
  fontWeight: 800,
};

/* ── Helpers ─────────────────────────────────────────────────── */
function fmtDT(val: number | string) {
  const n = Number(val);
  if (!n) return "0 DT";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M DT`;
  if (n >= 1_000)     return `${(n / 1_000).toFixed(1)}k DT`;
  return `${n.toFixed(2)} DT`;
}

const STATUT_CONFIG: Record<string, { label: string; light: string; dark: string; dot: string }> = {
  en_attente:      { label: "En attente",      light: "bg-black/[0.05] text-[#555]",        dark: "bg-white/10 text-white/50",        dot: "#9CA3AF" },
  en_preparation:  { label: "En préparation",  light: "bg-[#60a5fa]/12 text-[#3b82f6]",     dark: "bg-[#60a5fa]/12 text-[#60a5fa]",   dot: "#3B82F6" },
  en_pointage:     { label: "En pointage",     light: "bg-purple-100 text-purple-700",      dark: "bg-purple-500/15 text-purple-400", dot: "#8B5CF6" },
  confirmee:       { label: "Confirmée",       light: "bg-[#FFD600]/12 text-[#c49a00]",     dark: "bg-[#FFD600]/12 text-[#c49a00]",   dot: "#FFD600" },
  attente_livreur: { label: "Attente livreur", light: "bg-[#fb923c]/12 text-[#fb923c]",     dark: "bg-[#fb923c]/12 text-[#fb923c]",   dot: "#F97316" },
  en_livraison:    { label: "En livraison",    light: "bg-[#38bdf8]/12 text-[#0ea5e9]",     dark: "bg-[#38bdf8]/12 text-[#38bdf8]",   dot: "#0EA5E9" },
  livre:           { label: "Livré",           light: "bg-[#22c55e]/12 text-[#22c55e]",     dark: "bg-[#22c55e]/12 text-[#22c55e]",   dot: "#22C55E" },
  recue:           { label: "Reçue",           light: "bg-[#FFD600] text-black",            dark: "bg-[#FFD600] text-black",           dot: "#FFD600" },
  annulee:         { label: "Annulée",         light: "bg-[#E24B4A]/12 text-[#E24B4A]",     dark: "bg-[#E24B4A]/12 text-[#E24B4A]",   dot: "#EF4444" },
  refusee:         { label: "Refusée",         light: "bg-[#E24B4A]/12 text-[#E24B4A]",     dark: "bg-[#E24B4A]/12 text-[#E24B4A]",   dot: "#EF4444" },
};

interface Transition {
  label:   string;
  next:    string;
  action?: string;
  icon:    any;
  cls:     string;
}

const TRANSITIONS: Record<string, Transition[]> = {
  en_attente: [
    { label: "Commencer préparation", next: "en_preparation",  icon: Package,     cls: "bg-[#60a5fa]/12 text-[#3b82f6] border border-[#60a5fa]/20 hover:bg-[#60a5fa]/20" },
    { label: "Refuser",               next: "refusee",         icon: XCircle,     cls: "bg-[#E24B4A]/12 text-[#E24B4A] border border-[#E24B4A]/20 hover:bg-[#E24B4A]/20" },
  ],
  en_preparation: [
    { label: "Passer en pointage",    next: "en_pointage",     icon: CheckCircle, cls: "bg-purple-500/12 text-purple-400 border border-purple-500/20 hover:bg-purple-500/20" },
    { label: "Refuser",               next: "refusee",         icon: XCircle,     cls: "bg-[#E24B4A]/12 text-[#E24B4A] border border-[#E24B4A]/20 hover:bg-[#E24B4A]/20" },
  ],
  en_pointage: [
    { label: "Confirmer la commande", next: "confirmee",       icon: CheckCircle, cls: "bg-[#FFD600] text-black hover:bg-yellow-300" },
    { label: "Refuser",               next: "refusee",         icon: XCircle,     cls: "bg-[#E24B4A]/12 text-[#E24B4A] border border-[#E24B4A]/20 hover:bg-[#E24B4A]/20" },
  ],
  confirmee: [
    { label: "Demander un livreur",   next: "attente_livreur", action: "demander_livreur", icon: Truck, cls: "bg-[#FFD600] text-black hover:bg-yellow-300" },
    { label: "Livraison interne",     next: "en_livraison",    icon: Truck,       cls: "bg-[#38bdf8]/12 text-[#0ea5e9] border border-[#38bdf8]/20 hover:bg-[#38bdf8]/20" },
  ],
};

/* ── ChangerStatutDialog ─────────────────────────────────────── */
function ChangerStatutDialog({ orderId, transition, onClose, dark }: {
  orderId: number; transition: Transition; onClose: () => void; dark: boolean;
}) {
  const changerStatut   = useChangerStatutFournisseur();
  const demanderLivreur = useDemandeLivreur();
  const [note,  setNote]  = useState("");
  const [frais, setFrais] = useState("");
  const [error, setError] = useState("");

  const isPending = changerStatut.isPending || demanderLivreur.isPending;
  const Icon      = transition.icon;

  const div    = dark ? "border-white/[0.07]" : "border-black/[0.07]";
  const txtMain= dark ? "text-white" : "text-[#111]";
  const inpCls = `w-full px-4 py-3 text-[13px] rounded-xl border transition-colors focus:outline-none ${
    dark
      ? "bg-[#111] border-white/[0.07] text-white placeholder:text-white/30 focus:border-[#FFD600]/40"
      : "bg-white border-black/[0.07] text-[#111] placeholder:text-black/30 focus:border-[#FFD600]/60"
  }`;

  async function handleSubmit() {
    try {
      if (transition.action === "demander_livreur") {
        await demanderLivreur.mutateAsync({ id: orderId });
      } else {
        await changerStatut.mutateAsync({
          id:                    orderId,
          statut:                transition.next,
          note_fournisseur:      note || undefined,
          frais_supplementaires: frais ? Number(frais) : undefined,
        });
      }
      onClose();
    } catch (err: any) {
      const msg = err?.response?.data?.detail ?? err?.response?.data;
      setError(typeof msg === "string" ? msg : JSON.stringify(msg) ?? "Erreur.");
    }
  }

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className={`rounded-2xl w-full max-w-sm mx-4 shadow-2xl border ${div} ${
          dark ? "bg-[#1a1a1a]" : "bg-white"
        }`}
      >
        {/* Header */}
        <div className={`flex items-center justify-between px-6 py-5 border-b ${div}`}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#FFD600] rounded-xl flex items-center justify-center">
              <Icon size={16} className="text-black" />
            </div>
            <p style={U} className={`text-[15px] ${txtMain}`}>{transition.label}</p>
          </div>
          <button onClick={onClose}
            className={`w-8 h-8 rounded-xl border flex items-center justify-center transition-colors ${
              dark ? "border-white/[0.07] hover:bg-white/[0.07] text-white/50"
                   : "border-black/[0.07] hover:bg-black/[0.04] text-black/50"
            }`}>
            <X size={14} />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5 space-y-4">
          {transition.action === "demander_livreur" && (
            <div className={`p-3.5 rounded-xl border text-[12px] ${
              dark ? "bg-[#FFD600]/6 border-[#FFD600]/15 text-[#c49a00]"
                   : "bg-yellow-50 border-yellow-100 text-yellow-800"
            }`}>
              Une notification sera envoyée aux livreurs disponibles. La commande passera en <strong>"Attente livreur"</strong>.
            </div>
          )}

          {transition.action !== "demander_livreur" && (
            <div>
              <label className={`block text-[10px] font-bold uppercase tracking-[0.12em] mb-2 ${
                dark ? "text-white" : "text-[#111]"
              }`}>Note fournisseur</label>
              <input value={note} onChange={e => setNote(e.target.value)}
                placeholder="Note optionnelle..." className={inpCls} />
            </div>
          )}

          {transition.next === "confirmee" && (
            <div>
              <label className={`block text-[10px] font-bold uppercase tracking-[0.12em] mb-2 ${
                dark ? "text-white" : "text-[#111]"
              }`}>Frais supplémentaires (DT)</label>
              <input type="number" step="0.001" min={0} value={frais}
                onChange={e => setFrais(e.target.value)}
                placeholder="0.000" className={inpCls} />
            </div>
          )}

          {error && (
            <div className="px-4 py-3 bg-[#E24B4A]/10 border border-[#E24B4A]/20 rounded-xl">
              <p className="text-[12px] text-[#E24B4A] font-medium">{error}</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className={`flex gap-3 px-6 py-4 border-t ${div}`}>
          <button onClick={onClose}
            className={`flex-1 py-3 rounded-xl border text-[13px] font-bold transition-colors ${
              dark
                ? "border-[#E24B4A]/25 text-white hover:bg-[#E24B4A]/10 hover:text-[#E24B4A] hover:border-[#E24B4A]/40"
                : "border-[#E24B4A]/20 text-[#111] hover:bg-[#E24B4A]/8 hover:text-[#E24B4A] hover:border-[#E24B4A]/35"
            }`}>
            Annuler
          </button>
          <button onClick={handleSubmit} disabled={isPending}
            className={`flex-1 py-3 rounded-xl text-[13px] font-bold transition-all disabled:opacity-50 flex items-center justify-center gap-2 ${transition.cls}`}>
            {isPending
              ? <><span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />Envoi...</>
              : <><Icon size={15} />{transition.label}</>}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════ */
export default function FournisseurCommandeDetail() {
  const router = useRouter();
  const params = useParams();
  const id     = Number(params.id);
  const dark   = useDarkMode();

  const { data: order, isLoading, isError } = usePortailCommandeDetail(id);
  const [activeTransition, setActiveTransition] = useState<Transition | null>(null);

  /* ── tokens ── */
  const txtMain = dark ? "text-white"    : "text-[#111]";
  const txtSub  = dark ? "text-white/70" : "text-[#333]";
  const txtMut  = dark ? "text-white/50" : "text-[#555]";
  const cardBg  = dark ? "bg-[#1a1a1a] border border-white/[0.07]" : "bg-white border border-black/[0.07] shadow-sm";
  const divider = dark ? "border-white/[0.07]" : "border-black/[0.07]";
  const rowHov  = dark ? "hover:bg-white/[0.04]" : "hover:bg-black/[0.025]";
  const thBg    = dark ? "bg-[#222]" : "bg-[#f8f8f8]";

  /* Loading */
  if (isLoading) return (
    <div className="flex items-center justify-center py-32">
      <div className="w-9 h-9 border-2 border-[#FFD600] border-t-transparent rounded-full animate-spin" />
    </div>
  );

  /* Error */
  if (isError || !order) return (
    <div className="flex flex-col items-center justify-center py-32 gap-3">
      <div className="w-14 h-14 bg-[#E24B4A]/12 rounded-2xl flex items-center justify-center">
        <AlertTriangle size={22} className="text-[#E24B4A]" />
      </div>
      <p className="text-[14px] text-[#E24B4A] font-medium">Commande introuvable</p>
      <button
        onClick={() => router.push("/fournisseur/fournisseur/commandes")}
        className={`text-[12px] underline underline-offset-2 ${txtMut}`}
      >
        Retour aux commandes
      </button>
    </div>
  );

  const st          = STATUT_CONFIG[order.statut] ?? { label: order.statut_display, light: "bg-black/[0.05] text-[#555]", dark: "bg-white/10 text-white/50", dot: "#9CA3AF" };
  const transitions = TRANSITIONS[order.statut] ?? [];

  return (
    <div className="space-y-5">

      {/* Dialog */}
      {activeTransition && (
        <ChangerStatutDialog
          orderId={id}
          transition={activeTransition}
          dark={dark}
          onClose={() => setActiveTransition(null)}
        />
      )}

      {/* ── Titre page ── */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
        className="flex items-start justify-between gap-4">
        <div>
          <p style={U} className={`text-[22px] ${txtMain}`}>{order.code}</p>
          <p className={`text-[12px] mt-1 ${txtMut}`}>
            {order.depot_nom} · {new Date(order.date_commande).toLocaleDateString("fr-FR")}
          </p>
        </div>
        <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-bold flex-shrink-0 ${
          dark ? st.dark : st.light
        }`}>
          <span className="w-1.5 h-1.5 rounded-full" style={{ background: st.dot }} />
          {st.label}
        </span>
      </motion.div>

      {/* ── Actions ── */}
      {transitions.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.04 }}
          className={`${cardBg} rounded-2xl p-5`}>
          <p className={`text-[10px] font-bold uppercase tracking-[0.15em] mb-3 ${
            dark ? "text-white" : "text-[#111]"
          }`}>Actions disponibles</p>
          <div className="flex items-center gap-3 flex-wrap">
            {transitions.map(t => {
              const Icon = t.icon;
              return (
                <button key={t.next} onClick={() => setActiveTransition(t)}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-[13px] font-bold transition-all ${t.cls}`}>
                  <Icon size={15} />
                  {t.label}
                </button>
              );
            })}
          </div>
        </motion.div>
      )}

      {/* ── Montants ── */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.06 }}
        className="p-5 bg-[#FFD600] rounded-2xl">
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: "Montant HT",          value: fmtDT(order.montant_ht)  },
            { label: `TVA (${order.tva}%)`, value: fmtDT(order.montant_tva) },
            { label: "Total TTC",           value: fmtDT(order.montant_ttc), big: true },
          ].map(({ label, value, big }) => (
            <div key={label}>
              <p className="text-[10px] text-black/60 uppercase tracking-wider mb-1">{label}</p>
              <p style={U} className={`text-black ${big ? "text-[20px]" : "text-[15px]"}`}>{value}</p>
            </div>
          ))}
        </div>
      </motion.div>

      {/* ── Frais ── */}
      {(Number(order.frais_transport) > 0 || Number(order.frais_supplementaires) > 0) && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08 }}
          className="grid grid-cols-2 gap-4">
          {Number(order.frais_transport) > 0 && (
            <div className={`${cardBg} rounded-2xl p-4`}>
              <p className={`text-[10px] uppercase tracking-wider mb-1.5 ${dark ? "text-white/60" : "text-[#555]"}`}>
                Frais transport
              </p>
              <p style={U} className={`text-[18px] ${txtMain}`}>{fmtDT(order.frais_transport)}</p>
            </div>
          )}
          {Number(order.frais_supplementaires) > 0 && (
            <div className={`${cardBg} rounded-2xl p-4`}>
              <p className={`text-[10px] uppercase tracking-wider mb-1.5 ${dark ? "text-white/60" : "text-[#555]"}`}>
                Frais supplémentaires
              </p>
              <p style={U} className={`text-[18px] ${txtMain}`}>{fmtDT(order.frais_supplementaires)}</p>
            </div>
          )}
        </motion.div>
      )}

      {/* ── Produits ── */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className={`${cardBg} rounded-2xl overflow-hidden`}>
        <div className={`px-5 py-4 border-b ${divider}`}>
          <p style={U} className={`text-[14px] ${txtMain}`}>
            Produits{" "}
            <span className={`text-[12px] font-semibold ${txtMut}`}>({(order.lignes ?? []).length})</span>
          </p>
        </div>
        {(order.lignes ?? []).length === 0 ? (
          <div className={`flex items-center justify-center py-10 text-[13px] ${txtMut}`}>
            Aucun produit
          </div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className={`${thBg} border-b ${divider}`}>
                {["Produit","Qté","Prix achat","Total"].map(h => (
                  <th key={h} className={`text-left px-5 py-3 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(order.lignes ?? []).map((l: any) => (
                <tr key={l.id} className={`border-b ${divider} last:border-0 transition-colors ${rowHov}`}>
                  <td className={`px-5 py-3.5 text-[13px] font-medium ${txtMain}`}>{l.produit_nom}</td>
                  <td className={`px-5 py-3.5 text-[13px] ${txtSub}`}>{l.quantite}</td>
                  <td className={`px-5 py-3.5 text-[13px] ${txtSub}`}>{fmtDT(l.prix_achat)}</td>
                  <td className="px-5 py-3.5">
                    <p style={U} className={`text-[13px] ${txtMain}`}>{fmtDT(l.montant_total)}</p>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </motion.div>

      {/* ── Notes ── */}
      {(order.note || order.note_fournisseur) && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12 }}
          className="space-y-3">
          {order.note && (
            <div className={`${cardBg} rounded-2xl p-5`}>
              <div className="flex items-center gap-2 mb-2">
                <FileText size={14} className={txtMut} />
                <p className={`text-[10px] font-bold uppercase tracking-[0.12em] ${dark ? "text-white" : "text-[#111]"}`}>
                  Note admin
                </p>
              </div>
              <p className={`text-[13px] ${txtSub}`}>{order.note}</p>
            </div>
          )}
          {order.note_fournisseur && (
            <div className={`rounded-2xl p-5 border ${
              dark ? "bg-[#FFD600]/6 border-[#FFD600]/15" : "bg-yellow-50 border-yellow-200"
            }`}>
              <div className="flex items-center gap-2 mb-2">
                <FileText size={14} className="text-[#c49a00]" />
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#c49a00]">Votre note</p>
              </div>
              <p className={`text-[13px] ${txtSub}`}>{order.note_fournisseur}</p>
            </div>
          )}
        </motion.div>
      )}

      {/* ── Traçabilité ── */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.14 }}
        className={`${cardBg} rounded-2xl p-5`}>
        <p className={`text-[10px] font-bold uppercase tracking-[0.15em] mb-3 ${dark ? "text-white" : "text-[#111]"}`}>
          Traçabilité
        </p>
        <div className="space-y-2.5">
          {[
            { label: "Passé par",   value: order.passe_par_nom ?? "—" },
            { label: "Créée le",    value: new Date(order.created_at).toLocaleDateString("fr-FR") },
            { label: "Mise à jour", value: new Date(order.updated_at).toLocaleDateString("fr-FR") },
          ].map(({ label, value }) => (
            <div key={label} className="flex justify-between items-center">
              <span className={`text-[12px] ${txtMut}`}>{label}</span>
              <span style={U} className={`text-[12px] ${txtMain}`}>{value}</span>
            </div>
          ))}
        </div>
      </motion.div>

    </div>
  );
}