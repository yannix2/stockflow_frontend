// app/dashboard/ventes/[id]/page.tsx
"use client";

import { useParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { useDarkMode } from "@/hooks/useDarkMode";
import { useSale, usePayments } from "@/hooks/useSales";
import {
  ArrowLeft, ShoppingCart, CheckCircle, Clock,
  XCircle, CreditCard, TrendingUp, AlertCircle, User,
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

const STATUT_VENTE: Record<string, { label: string; light: string; dark: string; dot: string; icon: any }> = {
  EN_ATTENTE: { label: "En attente", light: "bg-[#f59e0b]/12 text-[#f59e0b] border border-[#f59e0b]/20", dark: "bg-[#f59e0b]/12 text-[#f59e0b] border border-[#f59e0b]/20", dot: "#f59e0b", icon: Clock        },
  CONFIRMEE:  { label: "Confirmée",  light: "bg-[#22c55e]/12 text-[#22c55e] border border-[#22c55e]/20", dark: "bg-[#22c55e]/12 text-[#22c55e] border border-[#22c55e]/20", dot: "#22c55e", icon: CheckCircle  },
  ANNULEE:    { label: "Annulée",    light: "bg-[#E24B4A]/12 text-[#E24B4A] border border-[#E24B4A]/20", dark: "bg-[#E24B4A]/12 text-[#E24B4A] border border-[#E24B4A]/20", dot: "#E24B4A", icon: XCircle      },
};

const CANAL_COLORS: Record<string, string> = {
  BOUTIQUE: "bg-[#6366f1]/10 text-[#6366f1] border-[#6366f1]/20",
  EN_LIGNE: "bg-[#60a5fa]/10 text-[#3b82f6] border-[#60a5fa]/20",
};

const MODE_COLORS: Record<string, string> = {
  CARTE_BANCAIRE: "bg-[#6366f1]/10 text-[#6366f1] border-[#6366f1]/20",
  CHEQUE:         "bg-[#f59e0b]/10 text-[#f59e0b] border-[#f59e0b]/20",
  ESPECES:        "bg-[#22c55e]/10 text-[#22c55e] border-[#22c55e]/20",
  VIREMENT:       "bg-[#60a5fa]/10 text-[#3b82f6] border-[#60a5fa]/20",
};

export default function VenteDetailPage() {
  const { id }  = useParams<{ id: string }>();
  const router  = useRouter();
  const dark    = useDarkMode();

  const { data: vente,    isLoading: loadingVente } = useSale(Number(id));
  const { data: payments, isLoading: loadingPay   } = usePayments({ vente_associee: Number(id) });

  const isLoading = loadingVente || loadingPay;

  /* ── Styles ── */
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

  if (!vente) return (
    <div className="flex flex-col items-center justify-center py-32 gap-4">
      <div className={`w-16 h-16 rounded-2xl flex items-center justify-center ${dark ? "bg-white/[0.05]" : "bg-[#FFD600]/10"}`}>
        <ShoppingCart size={28} className="text-[#FFD600]" />
      </div>
      <p style={U} className={`text-[16px] ${txtMain}`}>Vente introuvable</p>
      <button onClick={() => router.back()}
        className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FFD600] text-black text-[13px] font-bold hover:bg-yellow-300 transition-colors">
        <ArrowLeft size={14} />Retour
      </button>
    </div>
  );

  const sv = STATUT_VENTE[vente.statut] ?? {
    label: vente.statut, light: "bg-black/[0.05] text-[#111] border border-black/[0.07]",
    dark: "bg-white/10 text-white border border-white/10", dot: "#9CA3AF", icon: Clock,
  };
  const StatusIcon = sv.icon;

  const allPay    = payments ?? [];
  const restant   = Number(vente.montant_a_payer ?? 0);
  const lignes    = vente.lignes ?? [];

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
        <div className="flex-1">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 style={U} className={`text-[22px] ${txtMain}`}>{vente.ref_vente}</h1>
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${dark ? sv.dark : sv.light}`}>
              <span className="w-1.5 h-1.5 rounded-full" style={{ background: sv.dot }} />
              {sv.label}
            </span>
            {vente.canal && (
              <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold border ${CANAL_COLORS[vente.canal] ?? ""}`}>
                {vente.canal === "BOUTIQUE" ? "Boutique" : "En ligne"}
              </span>
            )}
          </div>
          <p className={`text-[13px] mt-0.5 font-medium ${txtMut}`}>
            {vente.client_details?.nom_complet ?? vente.nom_passager ?? "Client passager"} ·{" "}
            {vente.date_vente ? new Date(vente.date_vente).toLocaleDateString("fr-FR") : "—"}
          </p>
        </div>
      </div>

      {/* ── KPIs ── */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          { label: "Montant total", value: fmtDT(vente.montant_total), sub: "total facturé",      icon: TrendingUp,  accent: true  },
          { label: "Payé",          value: fmtDT(vente.montant_paye),  sub: "déjà réglé",         icon: CheckCircle, accent: false },
          { label: "Restant",       value: fmtDT(restant),             sub: "à encaisser",        icon: AlertCircle, accent: false },
          { label: "Produits",      value: String(lignes.length),      sub: "lignes de vente",    icon: ShoppingCart,accent: false },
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

      {/* ── Infos vente ── */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.4 }}
        className={`${cardBg} rounded-2xl overflow-hidden`}>
        <div className="h-0.5 w-full bg-gradient-to-r from-[#fff72e] via-[#FFD600] to-[#deae29]" />
        <div className="px-6 py-5 space-y-4">
          <p style={U} className={`text-[13px] ${txtMain}`}>Informations vente</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: "Référence",    value: vente.ref_vente },
              { label: "Date vente",   value: vente.date_vente ? new Date(vente.date_vente).toLocaleDateString("fr-FR") : "—" },
              { label: "Canal",        value: vente.canal === "BOUTIQUE" ? "Boutique" : "En ligne" },
              { label: "Statut",       value: sv.label },
              { label: "Montant total",value: fmtDT(vente.montant_total) },
              { label: "Montant payé", value: fmtDT(vente.montant_paye) },
              { label: "Restant",      value: fmtDT(restant) },
              { label: "Créé le",      value: vente.created_at ? new Date(vente.created_at).toLocaleDateString("fr-FR") : "—" },
            ].map(({ label, value }) => (
              <div key={label} className={`p-3 rounded-xl border ${rowBg}`}>
                <p className={`text-[10px] uppercase tracking-wider mb-1 font-bold ${txtMut}`}>{label}</p>
                <p style={U} className={`text-[13px] ${txtMain}`}>{value}</p>
              </div>
            ))}
          </div>

          {/* Client */}
          {(vente.client_details || vente.nom_passager) && (
            <div>
              <p style={U} className={`text-[12px] mb-3 ${txtMain}`}>Client</p>
              <div className={`p-4 rounded-xl border flex items-center gap-4 ${rowBg}`}>
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${dark ? "bg-white/10" : "bg-[#FFD600]/10"}`}>
                  <User size={18} className="text-[#FFD600]" />
                </div>
                {vente.client_details ? (
                  <div>
                    <p style={U} className={`text-[14px] ${txtMain}`}>{vente.client_details.nom_complet}</p>
                    <p className={`text-[12px] font-medium mt-0.5 ${txtMut}`}>{vente.client_details.email}</p>
                    {vente.client_details.telephone && (
                      <p className={`text-[12px] font-medium ${txtMut}`}>{vente.client_details.telephone}</p>
                    )}
                  </div>
                ) : (
                  <div>
                    <p style={U} className={`text-[14px] ${txtMain}`}>{vente.nom_passager ?? "Client passager"}</p>
                    <p className={`text-[12px] font-medium mt-0.5 ${txtMut}`}>Passager (sans compte)</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Note */}
          {vente.note && (
            <div className={`p-4 rounded-xl border ${rowBg}`}>
              <p className={`text-[10px] uppercase tracking-wider mb-1 font-bold ${txtMut}`}>Note</p>
              <p className={`text-[13px] font-medium ${txtMain}`}>{vente.note}</p>
            </div>
          )}

          {/* Lignes produits */}
          {lignes.length > 0 && (
            <div>
              <p style={U} className={`text-[12px] mb-3 ${txtMain}`}>Produits ({lignes.length})</p>
              <div className={`rounded-xl border overflow-hidden ${divider}`}>
                <table className="w-full min-w-[500px]">
                  <thead>
                    <tr className={`${thBg} border-b ${divider}`}>
                      {["Produit", "Quantité", "Prix unitaire", "Total"].map(h => (
                        <th key={h} className={`text-left px-4 py-2.5 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {lignes.map((l: any) => (
                      <tr key={l.id} className={`border-b last:border-0 transition-colors ${dark ? "border-white/[0.05]" : "border-black/[0.04]"} ${rowHov}`}>
                        <td style={U} className={`px-4 py-2.5 text-[12px] ${txtMain}`}>
                          {l.produit_nom ?? l.designation ?? `Produit ${l.produit}`}
                        </td>
                        <td className={`px-4 py-2.5 text-[12px] font-medium ${txtMut}`}>{l.quantite}</td>
                        <td className={`px-4 py-2.5 text-[12px] font-medium ${txtMut}`}>{fmtDT(l.prix_unitaire)}</td>
                        <td style={U} className={`px-4 py-2.5 text-[12px] ${txtMain}`}>{fmtDT(l.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                  {/* Total */}
                  <tfoot>
                    <tr className={`border-t ${divider} ${thBg}`}>
                      <td colSpan={3} className={`px-4 py-2.5 text-[11px] font-bold uppercase tracking-wider text-right ${txtMut}`}>Total</td>
                      <td style={U} className={`px-4 py-2.5 text-[13px] ${txtMain}`}>{fmtDT(vente.montant_total)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}
        </div>
      </motion.div>

      {/* ── Paiements ── */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.38, duration: 0.4 }}
        className={`${cardBg} rounded-2xl overflow-hidden`}>
        <div className="h-0.5 w-full bg-gradient-to-r from-[#fff72e] via-[#FFD600] to-[#deae29]" />
        <div className={`px-5 py-4 border-b ${divider}`}>
          <p style={U} className={`text-[15px] ${txtMain}`}>
            Paiements <span className="text-[#FFD600]">({allPay.length})</span>
          </p>
        </div>

        {allPay.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 gap-3">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${dark ? "bg-white/[0.05]" : "bg-[#FFD600]/10"}`}>
              <CreditCard size={20} className="text-[#FFD600]" />
            </div>
            <p className={`text-[13px] font-medium ${txtMut}`}>Aucun paiement enregistré</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px]">
                <thead>
                  <tr className={`${thBg} border-b ${divider}`}>
                    {["Référence", "Date", "Montant", "Mode", "Type", "N° référence"].map(h => (
                      <th key={h} className={`text-left px-5 py-3 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {allPay.map((p: any, i: number) => {
                    const modeCls = MODE_COLORS[p.mode_paiement] ?? (
                      dark ? "bg-white/10 text-white border-white/10" : "bg-black/[0.05] text-[#111] border-black/[0.07]"
                    );
                    return (
                      <motion.tr key={p.id}
                        initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }}
                        className={`border-b ${divider} transition-colors ${rowHov}`}>
                        <td className="px-5 py-3.5">
                          <span style={U} className={`text-[12px] font-mono ${txtMain}`}>{p.ref_paiement}</span>
                        </td>
                        <td className={`px-5 py-3.5 text-[12px] font-medium ${txtMut}`}>
                          {p.date_paiement ? new Date(p.date_paiement).toLocaleDateString("fr-FR") : "—"}
                        </td>
                        <td className="px-5 py-3.5">
                          <p style={U} className="text-[13px] text-[#22c55e]">{fmtDT(p.montant)}</p>
                        </td>
                        <td className="px-5 py-3.5">
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold border capitalize ${modeCls}`}>
                            {p.mode_paiement_display ?? p.mode_paiement ?? "—"}
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                            p.type_paiement === "ENTRANT"
                              ? "bg-[#22c55e]/10 text-[#22c55e] border-[#22c55e]/20"
                              : "bg-[#E24B4A]/10 text-[#E24B4A] border-[#E24B4A]/20"
                          }`}>
                            {p.type_paiement_display ?? p.type_paiement ?? "—"}
                          </span>
                        </td>
                        <td className={`px-5 py-3.5 text-[12px] font-medium ${txtMut}`}>
                          {p.numero_reference ?? "—"}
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