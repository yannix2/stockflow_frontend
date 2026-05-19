"use client";

import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { usePortailFournisseur } from "@/hooks/usePurchases";
import { useCurrentUser } from "@/hooks/useAuth";
import { useDarkMode } from "@/hooks/useDarkMode";
import {
  ShoppingCart, Clock, CheckCircle, TrendingUp,
  ChevronRight, AlertTriangle,
} from "lucide-react";

const U: React.CSSProperties = {
  fontFamily: "var(--font-sans, 'Inter', system-ui, sans-serif)",
  letterSpacing: "-0.02em",
  fontWeight: 800,
};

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

export default function FournisseurDashboard() {
  const router = useRouter();
  const dark   = useDarkMode();
  const { data: user }    = useCurrentUser();
  const { data: portail, isLoading, isError } = usePortailFournisseur();

  const stats     = portail?.stats     ?? {};
  const commandes = portail?.commandes ?? [];

  const txtMain = dark ? "text-white"    : "text-[#111]";
  const txtSub  = dark ? "text-white/70" : "text-[#333]";
  const txtMut  = dark ? "text-white/50" : "text-[#555]";
  const cardBg  = dark ? "bg-[#1a1a1a] border border-white/[0.07]" : "bg-white border border-black/[0.07] shadow-sm";
  const divider = dark ? "border-white/[0.07]" : "border-black/[0.07]";
  const rowHov  = dark ? "hover:bg-white/[0.04]" : "hover:bg-black/[0.025]";
  const thBg    = dark ? "bg-[#222]" : "bg-[#f8f8f8]";

  const kpis = [
    { label: "Total commandes", value: String(stats.total         ?? 0), sub: "toutes périodes", icon: ShoppingCart, accent: true  },
    { label: "En cours",        value: String(stats.en_cours      ?? 0), sub: "à traiter",       icon: Clock,        accent: false },
    { label: "Confirmées",      value: String(stats.confirmees    ?? 0), sub: "ce mois",          icon: CheckCircle,  accent: false },
    { label: "Valeur totale",   value: fmtDT(stats.valeur_totale  ?? 0), sub: "montant cumulé",   icon: TrendingUp,   accent: false },
  ];

  return (
    <div className="space-y-6">

      {/* Greeting */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <p style={U} className={`text-[24px] ${txtMain}`}>
          Bonjour, {user?.prenom ?? "—"} 
        </p>
        <p className={`text-[13px] mt-1 ${txtMut}`}>
          Voici un aperçu de vos commandes en cours
        </p>
      </motion.div>

      {/* ── KPI Cards ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {kpis.map(({ label, value, sub, icon: Icon, accent }, i) => (
          <motion.div key={label}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.07, duration: 0.4 }}
            className={`rounded-2xl p-5 flex flex-col gap-3 ${accent ? "bg-[#FFD600]" : cardBg}`}
          >
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
              accent ? "bg-black/10" : "bg-[#FFD600]/10"
            }`}>
              <Icon size={18} className={accent ? "text-black" : "text-[#FFD600]"} />
            </div>
            <div>
              <p className={`text-[10px] uppercase tracking-[0.12em] font-semibold mb-1 ${
                accent ? "text-black/55" : txtMut
              }`}>{label}</p>
              <p style={U} className={`text-[26px] leading-none ${accent ? "text-black" : txtMain}`}>
                {value}
              </p>
              <p className={`text-[11px] mt-1 ${accent ? "text-black/50" : txtMut}`}>{sub}</p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* ── Commandes ── */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.32, duration: 0.4 }}
        className={`${cardBg} rounded-2xl overflow-hidden`}
      >
        {/* Toolbar */}
        <div className={`flex items-center justify-between px-6 py-4 border-b ${divider}`}>
          <p style={U} className={`text-[15px] ${txtMain}`}>
            Mes commandes <span className="text-[#FFD600]">({commandes.length})</span>
          </p>
          <button
            onClick={() => router.push("/fournisseur/fournisseur/commandes")}
            className={`flex items-center gap-1.5 text-[12px] font-bold transition-colors ${
              dark ? "text-[#FFD600] hover:text-yellow-300" : "text-[#c49a00] hover:text-[#FFD600]"
            }`}>
            Voir tout <ChevronRight size={14} />
          </button>
        </div>

        {/* Loading */}
        {isLoading && (
          <div className="flex items-center justify-center py-16">
            <div className="w-8 h-8 border-2 border-[#FFD600] border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {/* Error */}
        {isError && (
          <div className="flex items-center justify-center py-16 gap-2 text-[#E24B4A]">
            <AlertTriangle size={16} />
            <p className="text-[13px]">Impossible de charger les commandes</p>
          </div>
        )}

        {/* Empty */}
        {!isLoading && !isError && commandes.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${
              dark ? "bg-white/[0.05]" : "bg-black/[0.04]"
            }`}>
              <ShoppingCart size={22} className={txtMut} />
            </div>
            <p className={`text-[13px] font-medium ${txtMut}`}>Aucune commande</p>
          </div>
        )}

        {/* Table */}
        {!isLoading && !isError && commandes.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px]">
              <thead>
                <tr className={`${thBg} border-b ${divider}`}>
                  {["Code","Dépôt","Date","Produits","Montant TTC","Statut",""].map(h => (
                    <th key={h} className={`text-left px-5 py-3 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {commandes.slice(0, 8).map((o: any, i: number) => {
                  const st = STATUT_CONFIG[o.statut] ?? {
                    label: o.statut_display,
                    light: "bg-black/[0.05] text-[#555]",
                    dark:  "bg-white/10 text-white/50",
                    dot:   "#9CA3AF",
                  };
                  return (
                    <motion.tr key={o.id}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.03 }}
                      className={`border-b ${divider} transition-colors cursor-pointer ${rowHov}`}
                      onClick={() => router.push(`/fournisseur/fournisseur/commandes/${o.id}`)}
                    >
                      <td className="px-5 py-3.5">
                        <p style={U} className={`text-[12px] ${txtMut}`}>{o.code}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        <p style={U} className={`text-[13px] ${txtMain}`}>
                          {o.depot_nom ?? o.depot_detail?.nom ?? "—"}
                        </p>
                      </td>
                      <td className={`px-5 py-3.5 text-[12px] ${txtMut}`}>
                        {new Date(o.date_commande).toLocaleDateString("fr-FR")}
                      </td>
                      <td className={`px-5 py-3.5 text-[13px] ${txtSub}`}>
                        {o.nb_produits ?? o.lignes?.length ?? "—"}
                      </td>
                      <td className="px-5 py-3.5">
                        <p style={U} className={`text-[13px] ${txtMain}`}>{fmtDT(o.montant_ttc)}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                          dark ? st.dark : st.light
                        }`}>
                          <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: st.dot }} />
                          {st.label}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <ChevronRight size={14} className={txtMut} />
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </motion.div>
    </div>
  );
}