// app/dashboard/purchases/commandes/[id]/page.tsx
"use client";

import { useParams } from "next/navigation";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { useDarkMode } from "@/hooks/useDarkMode";
import { usePurchaseOrder, usePurchasesByCommande } from "@/hooks/usePurchases";
import {
  ArrowLeft, Package, CheckCircle, Clock, XCircle,
  Truck, AlertCircle, ShoppingCart, TrendingUp, Eye,
} from "lucide-react";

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

const STATUT_COMMANDE: Record<string, { label: string; light: string; dark: string; dot: string; icon: any }> = {
  en_attente:      { label: "En attente",              light: "bg-[#f59e0b]/12 text-[#f59e0b] border border-[#f59e0b]/20",  dark: "bg-[#f59e0b]/12 text-[#f59e0b] border border-[#f59e0b]/20",  dot: "#f59e0b", icon: Clock        },
  en_preparation:  { label: "En préparation",          light: "bg-[#6366f1]/12 text-[#6366f1] border border-[#6366f1]/20",  dark: "bg-[#6366f1]/12 text-[#6366f1] border border-[#6366f1]/20",  dot: "#6366f1", icon: Package      },
  attente_livreur: { label: "En attente d'un livreur", light: "bg-[#f59e0b]/12 text-[#f59e0b] border border-[#f59e0b]/20",  dark: "bg-[#f59e0b]/12 text-[#f59e0b] border border-[#f59e0b]/20",  dot: "#f59e0b", icon: AlertCircle  },
  en_livraison:    { label: "En cours de livraison",   light: "bg-[#60a5fa]/12 text-[#3b82f6] border border-[#60a5fa]/20",  dark: "bg-[#60a5fa]/12 text-[#60a5fa] border border-[#60a5fa]/20",  dot: "#60a5fa", icon: Truck        },
  en_pointage:     { label: "En pointage",             light: "bg-[#a78bfa]/12 text-[#8b5cf6] border border-[#a78bfa]/20",  dark: "bg-[#a78bfa]/12 text-[#a78bfa] border border-[#a78bfa]/20",  dot: "#a78bfa", icon: Eye          },
  recue:           { label: "Reçue",                   light: "bg-[#22c55e]/12 text-[#22c55e] border border-[#22c55e]/20",  dark: "bg-[#22c55e]/12 text-[#22c55e] border border-[#22c55e]/20",  dot: "#22c55e", icon: CheckCircle  },
  livre:           { label: "Livré",                   light: "bg-[#22c55e]/12 text-[#22c55e] border border-[#22c55e]/20",  dark: "bg-[#22c55e]/12 text-[#22c55e] border border-[#22c55e]/20",  dot: "#22c55e", icon: CheckCircle  },
  refusee:         { label: "Refusée",                 light: "bg-[#E24B4A]/12 text-[#E24B4A] border border-[#E24B4A]/20",  dark: "bg-[#E24B4A]/12 text-[#E24B4A] border border-[#E24B4A]/20",  dot: "#E24B4A", icon: XCircle      },
};

const STATUT_PAIEMENT: Record<string, { label: string; light: string; dark: string; dot: string }> = {
  en_attente_paiement: { label: "Non payé", light: "bg-[#E24B4A]/12 text-[#E24B4A] border border-[#E24B4A]/20", dark: "bg-[#E24B4A]/12 text-[#E24B4A] border border-[#E24B4A]/20", dot: "#E24B4A" },
  partiellement_paye:  { label: "Partiel",  light: "bg-[#60a5fa]/12 text-[#3b82f6] border border-[#60a5fa]/20", dark: "bg-[#60a5fa]/12 text-[#60a5fa] border border-[#60a5fa]/20", dot: "#60a5fa" },
  paye:                { label: "Payé",     light: "bg-[#22c55e]/12 text-[#22c55e] border border-[#22c55e]/20", dark: "bg-[#22c55e]/12 text-[#22c55e] border border-[#22c55e]/20", dot: "#22c55e" },
};

export default function CommandeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router  = useRouter();
  const dark    = useDarkMode();

  const { data: commande, isLoading: loadingCmd } = usePurchaseOrder(Number(id));
  const { data: receptions, isLoading: loadingRec } = usePurchasesByCommande(Number(id));

  const isLoading = loadingCmd || loadingRec;

  /* ── Styles ── */
  const txtMain  = dark ? "text-white"    : "text-[#111]";
  const txtMut   = dark ? "text-white/60" : "text-[#111]/50";
  const cardBg   = dark ? "bg-[#1a1a1a] border border-white/[0.07]" : "bg-white border border-black/[0.07] shadow-sm";
  const divider  = dark ? "border-white/[0.07]" : "border-black/[0.07]";
  const rowHov   = dark ? "hover:bg-white/[0.04]" : "hover:bg-[#FFFDF0]";
  const thBg     = dark ? "bg-[#222]" : "bg-[#f8f8f8]";
  const rowBg    = dark ? "bg-white/[0.04] border-white/[0.07]" : "bg-[#f8f8f8] border-black/[0.07]";

  if (isLoading) return (
    <div className="flex items-center justify-center py-32">
      <div className="w-10 h-10 border-2 border-[#FFD600] border-t-transparent rounded-full animate-spin" />
    </div>
  );

  if (!commande) return (
    <div className="flex flex-col items-center justify-center py-32 gap-4">
      <div className={`w-16 h-16 rounded-2xl flex items-center justify-center ${dark ? "bg-white/[0.05]" : "bg-[#FFD600]/10"}`}>
        <Package size={28} className="text-[#FFD600]" />
      </div>
      <p style={U} className={`text-[16px] ${txtMain}`}>Commande introuvable</p>
      <button onClick={() => router.back()}
        className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FFD600] text-black text-[13px] font-bold hover:bg-yellow-300 transition-colors">
        <ArrowLeft size={14} />Retour
      </button>
    </div>
  );

  const sc = STATUT_COMMANDE[commande.statut] ?? {
    label: commande.statut_display ?? commande.statut,
    light: "bg-black/[0.05] text-[#111] border border-black/[0.07]",
    dark:  "bg-white/10 text-white border border-white/10",
    dot:   "#9CA3AF",
    icon:  Package,
  };
  const StatusIcon = sc.icon;

  /* ── KPIs réceptions ── */
  const allRec       = receptions ?? [];
  const totalPaye    = allRec.reduce((s: number, r: any) => s + Number(r.montant_paye ?? 0), 0);
  const totalRestant = allRec.reduce((s: number, r: any) => s + Number(r.montant_restant ?? 0), 0);
  const totalTTC     = allRec.reduce((s: number, r: any) => s + Number(r.montant_ttc ?? 0), 0);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }} className="space-y-5">

      {/* ── Header ── */}
      <div className="flex items-start gap-4">
        <button onClick={() => router.back()}
          className={`mt-1 w-9 h-9 rounded-xl border flex items-center justify-center flex-shrink-0 transition-colors ${
            dark ? "border-white/[0.07] hover:bg-white/[0.07] text-white" : "border-black/[0.07] hover:bg-black/[0.04] text-[#111]"
          }`}>
          <ArrowLeft size={15} />
        </button>
        <div>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 style={U} className={`text-[22px] ${txtMain}`}>{commande.code}</h1>
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${dark ? sc.dark : sc.light}`}>
              <span className="w-1.5 h-1.5 rounded-full" style={{ background: sc.dot }} />
              {sc.label}
            </span>
          </div>
          <p className={`text-[13px] mt-0.5 font-medium ${txtMut}`}>
            {commande.fournisseur_nom} · {commande.depot_nom ?? "—"}
          </p>
        </div>
      </div>

      {/* ── KPI Cards ── */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          { label: "Montant TTC",   value: fmtDT(commande.montant_ttc), sub: `TVA incluse`,           icon: TrendingUp,  accent: true  },
          { label: "Total payé",    value: fmtDT(totalPaye),            sub: "toutes réceptions",     icon: CheckCircle, accent: false },
          { label: "Restant",       value: fmtDT(totalRestant),         sub: "à régler",              icon: AlertCircle, accent: false },
          { label: "Nb produits",   value: String(commande.nb_produits),sub: "références commandées", icon: Package,     accent: false },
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

      {/* ── Infos commande ── */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.4 }}
        className={`${cardBg} rounded-2xl overflow-hidden`}>
        <div className="h-0.5 w-full bg-gradient-to-r from-[#fff72e] via-[#FFD600] to-[#deae29]" />
        <div className="px-6 py-5">
          <p style={U} className={`text-[13px] mb-4 ${txtMain}`}>Informations commande</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: "Code",         value: commande.code },
              { label: "Fournisseur",  value: commande.fournisseur_nom },
              { label: "Dépôt",        value: commande.depot_nom ?? "—" },
              { label: "Date commande",value: commande.date_commande ? new Date(commande.date_commande).toLocaleDateString("fr-FR") : "—" },
              { label: "Statut",       value: sc.label },
              { label: "Nb produits",  value: String(commande.nb_produits) },
              { label: "Montant TTC",  value: fmtDT(commande.montant_ttc) },
              { label: "Créé le",      value: commande.created_at ? new Date(commande.created_at).toLocaleDateString("fr-FR") : "—" },
            ].map(({ label, value }) => (
              <div key={label} className={`p-3 rounded-xl border ${rowBg}`}>
                <p className={`text-[10px] uppercase tracking-wider mb-1 font-bold ${txtMut}`}>{label}</p>
                <p style={U} className={`text-[13px] ${txtMain}`}>{value}</p>
              </div>
            ))}
          </div>

          {/* Lignes produits */}
          {(commande.lignes ?? []).length > 0 && (
            <div className="mt-5">
              <p style={U} className={`text-[12px] mb-3 ${txtMain}`}>
                Produits commandés ({commande.lignes.length})
              </p>
              <div className={`rounded-xl border overflow-hidden ${divider}`}>
                <table className="w-full min-w-[600px]">
                  <thead>
                    <tr className={`${thBg} border-b ${divider}`}>
                      {["Produit", "Quantité", "Prix achat", "Total"].map(h => (
                        <th key={h} className={`text-left px-4 py-2.5 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {commande.lignes.map((l: any) => (
                      <tr key={l.id} className={`border-b last:border-0 transition-colors ${dark ? "border-white/[0.05]" : "border-black/[0.04]"} ${rowHov}`}>
                        <td style={U} className={`px-4 py-2.5 text-[12px] ${txtMain}`}>{l.produit_nom}</td>
                        <td className={`px-4 py-2.5 text-[12px] font-medium ${txtMut}`}>{l.quantite}</td>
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

      {/* ── Réceptions liées ── */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.38, duration: 0.4 }}
        className={`${cardBg} rounded-2xl overflow-hidden`}>
        <div className="h-0.5 w-full bg-gradient-to-r from-[#fff72e] via-[#FFD600] to-[#deae29]" />
        <div className={`px-5 py-4 border-b ${divider}`}>
          <p style={U} className={`text-[15px] ${txtMain}`}>
            Réceptions liées <span className="text-[#FFD600]">({allRec.length})</span>
          </p>
        </div>

        {allRec.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 gap-3">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${dark ? "bg-white/[0.05]" : "bg-[#FFD600]/10"}`}>
              <Package size={20} className="text-[#FFD600]" />
            </div>
            <p className={`text-[13px] font-medium ${txtMut}`}>Aucune réception pour cette commande</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px]">
              <thead>
                <tr className={`${thBg} border-b ${divider}`}>
                  {["Code réception", "Dépôt", "Date", "Montant TTC", "Payé", "Restant", "Statut paiement", "Stock"].map(h => (
                    <th key={h} className={`text-left px-5 py-3 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {allRec.map((r: any, i: number) => {
                  const statut = r.statut_paiement ?? r.statut;
                  const sp = STATUT_PAIEMENT[statut] ?? {
                    label: statut,
                    light: "bg-black/[0.05] text-[#111] border border-black/[0.07]",
                    dark:  "bg-white/10 text-white border border-white/10",
                    dot:   "#9CA3AF",
                  };
                  const restant = Number(r.montant_restant ?? 0);
                  return (
                    <motion.tr key={r.id}
                      initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }}
                      className={`border-b ${divider} transition-colors ${rowHov}`}>
                      <td className="px-5 py-3.5">
                        <span style={U} className={`text-[12px] font-mono ${txtMain}`}>
                          ACH-{String(r.id).padStart(4, "0")}
                        </span>
                      </td>
                      <td className={`px-5 py-3.5 text-[12px] font-medium ${txtMut}`}>{r.depot_nom ?? "—"}</td>
                      <td className={`px-5 py-3.5 text-[12px] font-medium ${txtMut}`}>
                        {r.date_reception ? new Date(r.date_reception).toLocaleDateString("fr-FR") : "—"}
                      </td>
                      <td className="px-5 py-3.5">
                        <p style={U} className={`text-[13px] ${txtMain}`}>{fmtDT(r.montant_ttc)}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        <p style={U} className="text-[13px] text-[#22c55e]">{fmtDT(Number(r.montant_paye))}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        {restant > 0
                          ? <p style={U} className="text-[13px] text-[#E24B4A]">{fmtDT(restant)}</p>
                          : <p style={U} className="text-[13px] text-[#22c55e]">—</p>
                        }
                      </td>
                      <td className="px-5 py-3.5">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${dark ? sp.dark : sp.light}`}>
                          <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: sp.dot }} />
                          {sp.label}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        {r.stock_entre ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#22c55e]/12 text-[#22c55e] border border-[#22c55e]/20">
                            <CheckCircle size={10} />Oui
                          </span>
                        ) : (
                          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                            dark ? "bg-white/10 text-white/50 border border-white/10" : "bg-black/[0.05] text-[#111]/40 border border-black/[0.07]"
                          }`}>
                            <Clock size={10} />Non
                          </span>
                        )}
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <div className="h-px w-full bg-gradient-to-r from-transparent via-[#FFD600]/30 to-transparent" />
      </motion.div>

    </motion.div>
  );
}