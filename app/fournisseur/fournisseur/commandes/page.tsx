"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { usePortailFournisseur } from "@/hooks/usePurchases";
import { useDarkMode } from "@/hooks/useDarkMode";
import {
  ShoppingCart, Search, ChevronRight,
  AlertTriangle, ChevronDown,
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

/* ══════════════════════════════════════════════════════════════ */
export default function FournisseurCommandes() {
  const router = useRouter();
  const dark   = useDarkMode();
  const { data: portail, isLoading, isError } = usePortailFournisseur();

  const [search,       setSearch]       = useState("");
  const [statutFilter, setStatutFilter] = useState("");

  /* ── tokens ── */
  const txtMain = dark ? "text-white"    : "text-[#111]";
  const txtMut  = dark ? "text-white/50" : "text-[#555]";
  const cardBg  = dark ? "bg-[#1a1a1a] border border-white/[0.07]" : "bg-white border border-black/[0.07] shadow-sm";
  const divider = dark ? "border-white/[0.07]" : "border-black/[0.07]";
  const rowHov  = dark ? "hover:bg-white/[0.04]" : "hover:bg-black/[0.025]";
  const thBg    = dark ? "bg-[#222]" : "bg-[#f8f8f8]";
  const inpCls  = `text-[12px] rounded-xl border focus:outline-none transition-colors ${
    dark
      ? "bg-[#111] border-white/[0.07] text-white placeholder:text-white/30 focus:border-[#FFD600]/40 [&>option]:bg-[#111] [&>option]:text-white"
      : "bg-white border-black/[0.07] text-[#111] placeholder:text-black/30 focus:border-[#FFD600]/60 [&>option]:bg-white [&>option]:text-[#111]"
  }`;

  const commandes = (portail?.commandes ?? []).filter((o: any) => {
    const matchSearch = !search ||
      o.code.toLowerCase().includes(search.toLowerCase()) ||
      (o.depot_nom ?? "").toLowerCase().includes(search.toLowerCase());
    const matchStatut = !statutFilter || o.statut === statutFilter;
    return matchSearch && matchStatut;
  });

  return (
    <div className="space-y-5">

      {/* ── Titre page ── */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <p style={U} className={`text-[22px] ${txtMain}`}>Mes commandes</p>
        <p className={`text-[12px] mt-1 ${txtMut}`}>
          {commandes.length} commande{commandes.length > 1 ? "s" : ""}
          {(search || statutFilter) ? " · filtrées" : " au total"}
        </p>
      </motion.div>

      {/* ── Filtres ── */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="flex items-center gap-3 flex-wrap"
      >
        {/* Search */}
        <div className="relative">
          <Search size={13} className={`absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${txtMut}`} />
          <input
            type="text"
            placeholder="Rechercher..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className={`pl-9 pr-4 py-2.5 w-52 ${inpCls}`}
          />
        </div>

        {/* Statut filter */}
        <div className="relative">
          <select
            value={statutFilter}
            onChange={e => setStatutFilter(e.target.value)}
            className={`pl-3 pr-8 py-2.5 appearance-none ${inpCls}`}
          >
            <option value="">Tous les statuts</option>
            {Object.entries(STATUT_CONFIG).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </select>
          <ChevronDown size={12} className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none ${txtMut}`} />
        </div>

        {/* Badge + reset */}
        {(search || statutFilter) && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex items-center gap-2"
          >
            <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${
              dark ? "bg-white/[0.07] text-white/50" : "bg-black/[0.05] text-[#555]"
            }`}>
              {commandes.length} résultat{commandes.length > 1 ? "s" : ""}
            </span>
            <button
              onClick={() => { setSearch(""); setStatutFilter(""); }}
              className={`text-[11px] font-bold transition-colors ${
                dark ? "text-[#FFD600] hover:text-yellow-300" : "text-[#c49a00] hover:text-[#FFD600]"
              }`}
            >
              Réinitialiser
            </button>
          </motion.div>
        )}
      </motion.div>

      {/* ── Table ── */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.4 }}
        className={`${cardBg} rounded-2xl overflow-hidden`}
      >
        {/* Loading */}
        {isLoading && (
          <div className="flex items-center justify-center py-20">
            <div className="w-8 h-8 border-2 border-[#FFD600] border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {/* Error */}
        {isError && (
          <div className="flex items-center justify-center py-20 gap-2 text-[#E24B4A]">
            <AlertTriangle size={16} />
            <p className="text-[13px]">Impossible de charger les commandes</p>
          </div>
        )}

        {/* Empty */}
        {!isLoading && !isError && commandes.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${
              dark ? "bg-white/[0.05]" : "bg-black/[0.04]"
            }`}>
              <ShoppingCart size={22} className={txtMut} />
            </div>
            <p className={`text-[13px] font-medium ${txtMut}`}>Aucune commande trouvée</p>
            {(search || statutFilter) && (
              <button
                onClick={() => { setSearch(""); setStatutFilter(""); }}
                className="text-[12px] font-bold text-[#FFD600] hover:text-yellow-300 transition-colors"
              >
                Effacer les filtres
              </button>
            )}
          </div>
        )}

        {/* Table */}
        {!isLoading && !isError && commandes.length > 0 && (
          <table className="w-full">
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
              {commandes.map((o: any, i: number) => {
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
                    transition={{ delay: i * 0.02 }}
                    className={`border-b ${divider} transition-colors cursor-pointer ${rowHov}`}
                    onClick={() => router.push(`/fournisseur/fournisseur/commandes/${o.id}`)}
                  >
                    <td className="px-5 py-3.5">
                      <p style={U} className={`text-[12px] ${txtMut}`}>{o.code}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <p style={U} className={`text-[13px] ${txtMain}`}>{o.depot_nom ?? "—"}</p>
                    </td>
                    <td className={`px-5 py-3.5 text-[12px] ${txtMut}`}>
                      {new Date(o.date_commande).toLocaleDateString("fr-FR")}
                    </td>
                    <td className={`px-5 py-3.5 text-[13px] ${txtMut}`}>
                      {o.nb_produits ?? "—"}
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
        )}
      </motion.div>
    </div>
  );
}