"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { useDarkMode } from "@/hooks/useDarkMode";
import { usePaiements } from "@/hooks/usePurchases";
import {
  CreditCard, Search, CheckCircle, Clock, AlertTriangle,
  ChevronDown, X, SlidersHorizontal, ArrowUpDown,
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

function getPaiementCode(p: any) {
  return `PAY-${String(p.id).padStart(4, "0")}`;
}

const MODE_COLORS: Record<string, string> = {
  virement: "bg-[#6366f1]/10 text-[#6366f1] border-[#6366f1]/20",
  cheque:   "bg-[#f59e0b]/10 text-[#f59e0b] border-[#f59e0b]/20",
  especes:  "bg-[#22c55e]/10 text-[#22c55e] border-[#22c55e]/20",
  traite:   "bg-[#ec4899]/10 text-[#ec4899] border-[#ec4899]/20",
};

const MODES = ["virement", "cheque", "especes", "traite"];

type SortKey = "date" | "montant" | "restant";
type SortDir = "asc" | "desc";

/* ══════════════════════════════════════════════════════════════ */
export default function PaiementsPage() {
  const dark = useDarkMode();
  const { data: paiements, isLoading } = usePaiements();

  /* ── Filtres ── */
  const [search,       setSearch]       = useState("");
  const [modeFilter,   setModeFilter]   = useState("");
  const [completFilter,setCompletFilter]= useState<"" | "true" | "false">("");
  const [dateDebut,    setDateDebut]    = useState("");
  const [dateFin,      setDateFin]      = useState("");
  const [montantMin,   setMontantMin]   = useState("");
  const [montantMax,   setMontantMax]   = useState("");
  const [sortKey,      setSortKey]      = useState<SortKey>("date");
  const [sortDir,      setSortDir]      = useState<SortDir>("desc");
  const [showFilters,  setShowFilters]  = useState(false);

  const allPaiements = paiements ?? [];

  /* ── Logique filtrage + tri ── */
  const filtered = useMemo(() => {
    let list = [...allPaiements];

    // search
    if (search) {
      const s = search.toLowerCase();
      list = list.filter((p: any) =>
        getPaiementCode(p).toLowerCase().includes(s) ||
        (p.achat_code ?? "").toLowerCase().includes(s) ||
        (p.enregistre_par_nom ?? "").toLowerCase().includes(s)
      );
    }
    // mode
    if (modeFilter) list = list.filter((p: any) => p.mode_paiement === modeFilter);
    // complet
    if (completFilter !== "") list = list.filter((p: any) =>
      completFilter === "true" ? p.paiement_complet : !p.paiement_complet
    );
    // date debut
    if (dateDebut) list = list.filter((p: any) =>
      p.created_at && new Date(p.created_at) >= new Date(dateDebut)
    );
    // date fin
    if (dateFin) list = list.filter((p: any) =>
      p.created_at && new Date(p.created_at) <= new Date(dateFin + "T23:59:59")
    );
    // montant min
    if (montantMin) list = list.filter((p: any) => Number(p.montant) >= Number(montantMin));
    // montant max
    if (montantMax) list = list.filter((p: any) => Number(p.montant) <= Number(montantMax));

    // tri
    list.sort((a: any, b: any) => {
      let va: number, vb: number;
      if (sortKey === "date")    { va = new Date(a.created_at).getTime(); vb = new Date(b.created_at).getTime(); }
      else if (sortKey === "montant") { va = Number(a.montant); vb = Number(b.montant); }
      else                        { va = Number(a.restant_apres); vb = Number(b.restant_apres); }
      return sortDir === "asc" ? va - vb : vb - va;
    });

    return list;
  }, [allPaiements, search, modeFilter, completFilter, dateDebut, dateFin, montantMin, montantMax, sortKey, sortDir]);

  /* ── KPIs ── */
  const totalMontant = allPaiements.reduce((s: number, p: any) => s + Number(p.montant ?? 0), 0);
  const nbVirement   = allPaiements.filter((p: any) => p.mode_paiement === "virement").length;
  const nbCheque     = allPaiements.filter((p: any) => p.mode_paiement === "cheque").length;
  const nbComplets   = allPaiements.filter((p: any) => p.paiement_complet).length;
  const total        = allPaiements.length;

  /* ── Nb filtres actifs ── */
  const activeFilters = [modeFilter, completFilter, dateDebut, dateFin, montantMin, montantMax]
    .filter(Boolean).length;

  function resetFilters() {
    setModeFilter(""); setCompletFilter(""); setDateDebut("");
    setDateFin(""); setMontantMin(""); setMontantMax(""); setSearch("");
  }

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortDir(d => d === "asc" ? "desc" : "asc");
    else { setSortKey(key); setSortDir("desc"); }
  }

  /* ── Styles ── */
  const txtMain = dark ? "text-white"    : "text-[#111]";
  const txtMut  = dark ? "text-white/60" : "text-[#111]/50";
  const cardBg  = dark ? "bg-[#1a1a1a] border border-white/[0.07]" : "bg-white border border-black/[0.07] shadow-sm";
  const divider = dark ? "border-white/[0.07]" : "border-black/[0.07]";
  const rowHov  = dark ? "hover:bg-white/[0.04]" : "hover:bg-[#FFFDF0]";
  const thBg    = dark ? "bg-[#222]" : "bg-[#f8f8f8]";
  const inpCls  = `px-3 py-2 text-[12px] rounded-xl border focus:outline-none transition-colors ${
    dark
      ? "bg-[#111] border-white/[0.07] text-white placeholder:text-white/30 focus:border-[#FFD600]/40 [&>option]:bg-[#111]"
      : "bg-white border-black/[0.07] text-[#111] placeholder:text-[#111]/30 focus:border-[#FFD600]/60 [&>option]:bg-white"
  }`;

  const kpis = [
    { label: "Total payé",  value: fmtDT(totalMontant), sub: `${total} paiement${total > 1 ? "s" : ""}`, icon: CreditCard,    accent: true  },
    { label: "Virements",   value: String(nbVirement),  sub: "mode virement",                            icon: CheckCircle,   accent: false },
    { label: "Chèques",     value: String(nbCheque),    sub: "mode chèque",                              icon: Clock,         accent: false },
    { label: "Complets",    value: String(nbComplets),  sub: "paiement intégral",                        icon: AlertTriangle, accent: false },
  ];

  const SortBtn = ({ col }: { col: SortKey }) => (
    <button onClick={() => toggleSort(col)} className="ml-1 opacity-50 hover:opacity-100 transition-opacity">
      <ArrowUpDown size={10} className={sortKey === col ? "opacity-100 text-[#FFD600]" : ""} />
    </button>
  );

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }} className="space-y-5">

      {/* ── Header ── */}
      <div>
        <div className="flex items-center gap-2">
          <CreditCard size={18} className="text-[#FFD600]" />
          <h1 style={U} className={`text-[22px] ${txtMain}`}>Paiements</h1>
        </div>
        <p className={`text-[13px] mt-0.5 font-medium ${txtMut}`}>Suivi des paiements fournisseurs</p>
      </div>

      {/* ── KPI Cards ── */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {kpis.map(({ label, value, sub, icon: Icon, accent }, i) => (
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

      {/* ── Table card ── */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.32, duration: 0.4 }}
        className={`${cardBg} rounded-2xl overflow-hidden`}>

        <div className="h-0.5 w-full bg-gradient-to-r from-[#fff72e] via-[#FFD600] to-[#deae29]" />

        {/* ── Toolbar ligne 1 : search + boutons ── */}
        <div className={`flex items-center gap-3 px-5 py-4 border-b flex-wrap ${divider}`}>
          <p style={U} className={`text-[15px] ${txtMain}`}>
            Paiements <span className="text-[#FFD600]">({filtered.length})</span>
          </p>

          {/* Search */}
          <div className="relative">
            <Search size={13} className={`absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${txtMut}`} />
            <input type="text" placeholder="Réf., achat, utilisateur…" value={search}
              onChange={e => setSearch(e.target.value)}
              className={`${inpCls} pl-9 pr-4 w-52`} />
            {search && (
              <button onClick={() => setSearch("")} className={`absolute right-3 top-1/2 -translate-y-1/2 ${txtMut} hover:text-[#E24B4A]`}>
                <X size={11} />
              </button>
            )}
          </div>

          {/* Bouton filtres avancés */}
          <button
            onClick={() => setShowFilters(v => !v)}
            className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-[12px] font-bold transition-colors relative ${
              showFilters
                ? "bg-[#FFD600] border-[#FFD600] text-black"
                : dark
                  ? "border-white/[0.07] text-white hover:bg-white/[0.05]"
                  : "border-black/[0.07] text-[#111] hover:bg-black/[0.03]"
            }`}>
            <SlidersHorizontal size={13} />
            Filtres
            {activeFilters > 0 && (
              <span className={`w-4 h-4 rounded-full text-[10px] font-black flex items-center justify-center ${
                showFilters ? "bg-black text-[#FFD600]" : "bg-[#FFD600] text-black"
              }`}>{activeFilters}</span>
            )}
          </button>

          {/* Reset si filtres actifs */}
          {activeFilters > 0 && (
            <button onClick={resetFilters}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E24B4A]/30 text-[#E24B4A] text-[12px] font-bold hover:bg-[#E24B4A]/10 transition-colors">
              <X size={12} />Réinitialiser
            </button>
          )}
        </div>

        {/* ── Filtres avancés ── */}
        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.22 }}
              className="overflow-hidden">
              <div className={`px-5 py-4 border-b grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 ${divider} ${
                dark ? "bg-white/[0.02]" : "bg-[#fafafa]"
              }`}>

                {/* Mode paiement */}
                <div className="flex flex-col gap-1">
                  <label className={`text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>Mode</label>
                  <select value={modeFilter} onChange={e => setModeFilter(e.target.value)} className={inpCls}>
                    <option value="">Tous</option>
                    {MODES.map(m => <option key={m} value={m} className="capitalize">{m}</option>)}
                  </select>
                </div>

                {/* Complet */}
                <div className="flex flex-col gap-1">
                  <label className={`text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>Complet</label>
                  <select value={completFilter} onChange={e => setCompletFilter(e.target.value as any)} className={inpCls}>
                    <option value="">Tous</option>
                    <option value="true">Oui</option>
                    <option value="false">Non</option>
                  </select>
                </div>

                {/* Date début */}
                <div className="flex flex-col gap-1">
                  <label className={`text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>Date début</label>
                  <input type="date" value={dateDebut} onChange={e => setDateDebut(e.target.value)}
                    className={`${inpCls} [color-scheme:${dark ? "dark" : "light"}]`} />
                </div>

                {/* Date fin */}
                <div className="flex flex-col gap-1">
                  <label className={`text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>Date fin</label>
                  <input type="date" value={dateFin} onChange={e => setDateFin(e.target.value)}
                    className={`${inpCls} [color-scheme:${dark ? "dark" : "light"}]`} />
                </div>

                {/* Montant min */}
                <div className="flex flex-col gap-1">
                  <label className={`text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>Montant min</label>
                  <input type="number" min={0} placeholder="0" value={montantMin}
                    onChange={e => setMontantMin(e.target.value)} className={inpCls} />
                </div>

                {/* Montant max */}
                <div className="flex flex-col gap-1">
                  <label className={`text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>Montant max</label>
                  <input type="number" min={0} placeholder="∞" value={montantMax}
                    onChange={e => setMontantMax(e.target.value)} className={inpCls} />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Loading */}
        {isLoading && (
          <div className="flex items-center justify-center py-16">
            <div className="w-8 h-8 border-2 border-[#FFD600] border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {/* Empty */}
        {!isLoading && filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${dark ? "bg-white/[0.05]" : "bg-[#FFD600]/10"}`}>
              <CreditCard size={22} className="text-[#FFD600]" />
            </div>
            <p className={`text-[13px] font-medium ${txtMut}`}>Aucun paiement trouvé</p>
            {activeFilters > 0 && (
              <button onClick={resetFilters} className="text-[12px] text-[#FFD600] font-bold hover:underline">
                Réinitialiser les filtres
              </button>
            )}
          </div>
        )}

        {/* Table */}
        {!isLoading && filtered.length > 0 && (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px]">
                <thead>
                  <tr className={`${thBg} border-b ${divider}`}>
                    <th className={`text-left px-5 py-3 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>Réf. Paiement</th>
                    <th className={`text-left px-5 py-3 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>Réf. Achat</th>
                    <th className={`text-left px-5 py-3 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>
                      <span className="flex items-center">Date <SortBtn col="date" /></span>
                    </th>
                    <th className={`text-left px-5 py-3 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>
                      <span className="flex items-center">Montant <SortBtn col="montant" /></span>
                    </th>
                    <th className={`text-left px-5 py-3 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>Mode</th>
                    <th className={`text-left px-5 py-3 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>
                      <span className="flex items-center">Restant après <SortBtn col="restant" /></span>
                    </th>
                    <th className={`text-left px-5 py-3 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>Enregistré par</th>
                    <th className={`text-left px-5 py-3 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>Complet</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((p: any, i: number) => {
                    const modeCls = MODE_COLORS[p.mode_paiement ?? ""] ?? (
                      dark ? "bg-white/10 text-white border-white/10" : "bg-black/[0.05] text-[#111] border-black/[0.07]"
                    );
                    return (
                      <motion.tr key={p.id}
                        initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.025 }}
                        className={`border-b ${divider} transition-colors ${rowHov}`}>

                        {/* Réf. Paiement */}
                        <td className="px-5 py-3.5">
                          <span style={U} className={`text-[12px] font-mono ${txtMain}`}>
                            {getPaiementCode(p)}
                          </span>
                        </td>

                        {/* Réf. Achat — cliquable */}
                        <td className="px-5 py-3.5">
                         {p.achat_code ? (
  <Link href={`/dashboard/purchases/receptions/${p.achat}`} style={U}
    className="text-[12px] font-mono text-[#FFD600] underline underline-offset-2 hover:text-yellow-300 transition-colors">
    {p.achat_code}
  </Link>
) : (
  <span className={`text-[12px] font-mono ${txtMut}`}>—</span>
)}
                        </td>

                        {/* Date */}
                        <td className={`px-5 py-3.5 text-[12px] font-medium ${txtMut}`}>
                          {p.created_at ? new Date(p.created_at).toLocaleDateString("fr-FR") : "—"}
                        </td>

                        {/* Montant */}
                        <td className="px-5 py-3.5">
                          <p style={U} className="text-[13px] text-[#22c55e]">{fmtDT(p.montant)}</p>
                        </td>

                        {/* Mode */}
                        <td className="px-5 py-3.5">
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold border capitalize ${modeCls}`}>
                            {p.mode_display ?? p.mode_paiement ?? "—"}
                          </span>
                        </td>

                        {/* Restant après */}
                        <td className="px-5 py-3.5">
                          <p style={U} className={`text-[12px] ${Number(p.restant_apres) > 0 ? "text-[#E24B4A]" : "text-[#22c55e]"}`}>
                            {Number(p.restant_apres) > 0 ? fmtDT(p.restant_apres) : "—"}
                          </p>
                        </td>

                        {/* Enregistré par */}
                        <td className={`px-5 py-3.5 text-[12px] font-medium ${txtMut}`}>
                          {p.enregistre_par_nom ?? "—"}
                        </td>

                        {/* Complet */}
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