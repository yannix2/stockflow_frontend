"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";

import { createPortal } from "react-dom";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { useDarkMode } from "@/hooks/useDarkMode";
import { usePayments } from "@/hooks/useSales";
import {
  CreditCard, Search, CheckCircle, TrendingUp,
  Eye, X, SlidersHorizontal, ArrowUpDown,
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

const MODE_COLORS: Record<string, string> = {
  CARTE_BANCAIRE: "bg-[#6366f1]/10 text-[#6366f1] border-[#6366f1]/20",
  CHEQUE:         "bg-[#f59e0b]/10 text-[#f59e0b] border-[#f59e0b]/20",
  ESPECES:        "bg-[#22c55e]/10 text-[#22c55e] border-[#22c55e]/20",
  VIREMENT:       "bg-[#60a5fa]/10 text-[#3b82f6] border-[#60a5fa]/20",
};

const TYPE_COLORS: Record<string, string> = {
  ENTRANT: "bg-[#22c55e]/10 text-[#22c55e] border-[#22c55e]/20",
  SORTANT: "bg-[#E24B4A]/10 text-[#E24B4A] border-[#E24B4A]/20",
};

type SortKey = "date" | "montant";
type SortDir = "asc" | "desc";

/* ══════════════════════ MODAL ══════════════════════ */
function Modal({ children, onClose, dark }: {
  children: React.ReactNode; onClose: () => void; dark: boolean;
}) {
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

/* ══════════════════════ DETAIL DIALOG ══════════════════════ */
function PaymentDetailDialog({ payment, onClose, dark }: {
  payment: any; onClose: () => void; dark: boolean;
}) {
  const txtMain = dark ? "text-white"    : "text-[#111]";
  const txtMut  = dark ? "text-white/60" : "text-[#111]/50";
  const divCls  = dark ? "border-white/[0.07]" : "border-black/[0.07]";
  const rowBg   = dark ? "bg-white/[0.04] border-white/[0.07]" : "bg-[#f8f8f8] border-black/[0.07]";
  const modeCls = MODE_COLORS[payment.mode_paiement] ?? (
    dark ? "bg-white/10 text-white border-white/10" : "bg-black/[0.05] text-[#111] border-black/[0.07]"
  );
  const typeCls = TYPE_COLORS[payment.type_paiement] ?? (
    dark ? "bg-white/10 text-white border-white/10" : "bg-black/[0.05] text-[#111] border-black/[0.07]"
  );

  return (
    <Modal onClose={onClose} dark={dark}>
      <div className={`flex-shrink-0 flex items-center justify-between px-6 py-5 border-b ${divCls}`}>
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${dark ? "bg-white/10" : "bg-[#111]"}`}>
            <CreditCard size={17} className="text-white" />
          </div>
          <div>
            <p style={U} className={`text-[15px] ${txtMain}`}>{payment.ref_paiement}</p>
            <p className={`text-[11px] mt-0.5 font-medium ${txtMut}`}>
              {payment.client_nom ?? `Client ${payment.client}`}
            </p>
          </div>
        </div>
        <button onClick={onClose} className={`w-8 h-8 rounded-xl flex items-center justify-center border transition-colors ${
          dark ? "border-white/[0.07] hover:bg-white/[0.07] text-white" : "border-black/[0.07] hover:bg-black/[0.04] text-[#111]"
        }`}><X size={14} /></button>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
        <div className="p-4 bg-[#FFD600] rounded-xl">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="text-[10px] text-black/60 uppercase tracking-wider mb-1">Montant</p>
              <p style={U} className="text-[24px] text-black">{fmtDT(payment.montant)}</p>
            </div>
            <div>
              <p className="text-[10px] text-black/60 uppercase tracking-wider mb-1">Date</p>
              <p style={U} className="text-[13px] text-black">
                {new Date(payment.date_paiement).toLocaleDateString("fr-FR")}
              </p>
            </div>
          </div>
        </div>

        <div className="flex gap-2 flex-wrap">
          <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold border ${modeCls}`}>
            {payment.mode_paiement_display ?? payment.mode_paiement}
          </span>
          <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold border ${typeCls}`}>
            {payment.type_paiement_display ?? payment.type_paiement}
          </span>
        </div>

        <div className={`p-4 rounded-xl border space-y-2 ${rowBg}`}>
          <p style={U} className={`text-[12px] mb-1 ${txtMain}`}>Détails</p>
          {[
            { label: "Client",       value: payment.client_nom ?? `Client ${payment.client}` },
            { label: "Référence",    value: payment.ref_paiement },
            { label: "N° référence", value: payment.numero_reference ?? "—" },
            { label: "Vente",        value: payment.vente_associee ? `Vente ${payment.vente_associee}` : "—" },
            { label: "Facture",      value: payment.facture_reference ?? "—" },
            { label: "Canal",        value: payment.canal_display ?? payment.canal ?? "—" },
            ...(payment.note ? [{ label: "Note", value: payment.note }] : []),
          ].map(({ label, value }) => (
            <div key={label} className="flex justify-between gap-4">
              <span className={`text-[12px] font-medium flex-shrink-0 ${txtMut}`}>{label}</span>
              <span style={U} className={`text-[12px] text-right ${txtMain}`}>{value}</span>
            </div>
          ))}
        </div>
      </div>

      <div className={`flex-shrink-0 px-6 py-4 border-t ${divCls}`}>
        <button onClick={onClose} className={`w-full py-3 rounded-xl border text-[13px] font-bold transition-colors ${
          dark ? "border-white/[0.07] text-white hover:bg-white/[0.07]" : "border-black/[0.07] text-[#111] hover:bg-black/[0.04]"
        }`}>Fermer</button>
      </div>
    </Modal>
  );
}

/* ══════════════════════ PAGE PRINCIPALE ══════════════════════ */
export default function PaiementsClientsPage() {
  const dark = useDarkMode();
  const router = useRouter();

  const { data: payments, isLoading } = usePayments({ type_paiement: "ENTRANT" });

  /* ── Filtres ── */
  const [search,         setSearch]         = useState("");
  const [modeFilter,     setModeFilter]     = useState("");
  const [typeFilter,     setTypeFilter]     = useState("");
  const [dateDebut,      setDateDebut]      = useState("");
  const [dateFin,        setDateFin]        = useState("");
  const [montantMin,     setMontantMin]     = useState("");
  const [montantMax,     setMontantMax]     = useState("");
  const [sortKey,        setSortKey]        = useState<SortKey>("date");
  const [sortDir,        setSortDir]        = useState<SortDir>("desc");
  const [showFilters,    setShowFilters]    = useState(false);
  const [viewingPayment, setViewingPayment] = useState<any>(null);


  const POWERBI_PAIEMENTS_URL = "https://app.powerbi.com/reportEmbed?reportId=80de5e93-9cac-4b19-8cd2-f2a247204ca5&autoAuth=true&ctid=dbd6664d-4eb9-46eb-99d8-5c43ba153c61&actionBarEnabled=true";






  /* ── Filtrage + tri ── */
  const filtered = useMemo(() => {
    // Déduplique par id
    const seen = new Set<number>();
    let list = (payments ?? []).filter((p: any) => {
      if (seen.has(p.id)) return false;
      seen.add(p.id);
      return true;
    });

    if (search) {
      const s = search.toLowerCase();
      list = list.filter((p: any) =>
        (p.ref_paiement    ?? "").toLowerCase().includes(s) ||
        (p.client_nom      ?? "").toLowerCase().includes(s) ||
        (p.numero_reference ?? "").toLowerCase().includes(s)
      );
    }
    if (modeFilter) list = list.filter((p: any) => p.mode_paiement  === modeFilter);
    if (typeFilter) list = list.filter((p: any) => p.type_paiement  === typeFilter);
    if (dateDebut)  list = list.filter((p: any) => p.date_paiement && new Date(p.date_paiement) >= new Date(dateDebut));
    if (dateFin)    list = list.filter((p: any) => p.date_paiement && new Date(p.date_paiement) <= new Date(dateFin + "T23:59:59"));
    if (montantMin) list = list.filter((p: any) => Number(p.montant) >= Number(montantMin));
    if (montantMax) list = list.filter((p: any) => Number(p.montant) <= Number(montantMax));

    list.sort((a: any, b: any) => {
      const va = sortKey === "date" ? new Date(a.date_paiement).getTime() : Number(a.montant);
      const vb = sortKey === "date" ? new Date(b.date_paiement).getTime() : Number(b.montant);
      return sortDir === "asc" ? va - vb : vb - va;
    });
    return list;
  }, [payments, search, modeFilter, typeFilter, dateDebut, dateFin, montantMin, montantMax, sortKey, sortDir]);

  const activeFilters = [modeFilter, typeFilter, dateDebut, dateFin, montantMin, montantMax].filter(Boolean).length;

  function resetFilters() {
    setModeFilter(""); setTypeFilter(""); setDateDebut(""); setDateFin("");
    setMontantMin(""); setMontantMax(""); setSearch("");
  }

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortDir(d => d === "asc" ? "desc" : "asc");
    else { setSortKey(key); setSortDir("desc"); }
  }

  /* ── KPIs ── */
  const all          = useMemo(() => {
    const seen = new Set<number>();
    return (payments ?? []).filter((p: any) => {
      if (seen.has(p.id)) return false;
      seen.add(p.id);
      return true;
    });
  }, [payments]);

  const totalMontant = all.reduce((s: number, p: any) => s + Number(p.montant ?? 0), 0);
  const moyenne      = all.length > 0 ? totalMontant / all.length : 0;

  /* ── Styles ── */
  const txtMain   = dark ? "text-white"    : "text-[#111]";
  const txtMut    = dark ? "text-white/60" : "text-[#111]/50";
  const cardBg    = dark ? "bg-[#1a1a1a] border border-white/[0.07]" : "bg-white border border-black/[0.07] shadow-sm";
  const divider   = dark ? "border-white/[0.07]" : "border-black/[0.07]";
  const rowHov    = dark ? "hover:bg-white/[0.04]" : "hover:bg-[#FFFDF0]";
  const thBg      = dark ? "bg-[#222]" : "bg-[#f8f8f8]";
  const filterInp = `px-3 py-2 text-[12px] rounded-xl border focus:outline-none transition-colors ${
    dark
      ? "bg-[#111] border-white/[0.07] text-white placeholder:text-white/30 focus:border-[#FFD600]/40 [&>option]:bg-[#111]"
      : "bg-white border-black/[0.07] text-[#111] placeholder:text-[#111]/30 focus:border-[#FFD600]/60 [&>option]:bg-white"
  }`;

  const kpis = [
    { label: "Total encaissé", value: fmtDT(totalMontant), sub: "montant reçu",        icon: CreditCard,  accent: true  },
    { label: "Paiements",      value: String(all.length),  sub: "transactions reçues",  icon: CheckCircle, accent: false },
    { label: "Moyenne",        value: fmtDT(moyenne),      sub: "par paiement",         icon: TrendingUp,  accent: false },
  ];

  const SortBtn = ({ col }: { col: SortKey }) => (
    <button onClick={() => toggleSort(col)} className="ml-1 opacity-40 hover:opacity-100 transition-opacity">
      <ArrowUpDown size={10} className={sortKey === col ? "opacity-100 text-[#FFD600]" : ""} />
    </button>
  );

  const MODES = ["CARTE_BANCAIRE", "CHEQUE", "ESPECES", "VIREMENT"];
  const TYPES = ["ENTRANT", "SORTANT"];

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }} className="space-y-5">

      {viewingPayment && typeof window !== "undefined" && createPortal(
        <PaymentDetailDialog payment={viewingPayment} onClose={() => setViewingPayment(null)} dark={dark} />,
        document.body
      )}



      {/* ── Header ── */}
     <div className="w-full flex items-center justify-end">
  <button
    onClick={() => router.push("/dashboard/paiements/paiementsin/stats")}

    className="px-5 py-2.5 rounded-xl 
               bg-gradient-to-r from-[#FFD600] to-[#FFB800]
               text-black text-[13px] font-bold 
               hover:scale-[1.02] active:scale-95
               transition-all duration-200
               flex items-center gap-2 shadow-sm hover:shadow-md"
  >
    <TrendingUp size={16} />
    Voir stat paiement
  </button>
</div>


      {/* ── KPIs ── */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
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
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.28, duration: 0.4 }}
        className={`${cardBg} rounded-2xl overflow-hidden`}>
        <div className="h-0.5 w-full bg-gradient-to-r from-[#fff72e] via-[#FFD600] to-[#deae29]" />

        {/* Toolbar */}
        <div className={`flex items-center gap-3 px-5 py-4 border-b flex-wrap ${divider}`}>
          <p style={U} className={`text-[15px] ${txtMain}`}>
            Paiements <span className="text-[#FFD600]">({filtered.length})</span>
          </p>

          <div className="relative">
            <Search size={13} className={`absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${txtMut}`} />
            <input type="text" placeholder="Réf., client, N° référence…" value={search}
              onChange={e => setSearch(e.target.value)}
              className={`${filterInp} pl-9 pr-8 w-56`} />
            {search && (
              <button onClick={() => setSearch("")} className={`absolute right-3 top-1/2 -translate-y-1/2 ${txtMut} hover:text-[#E24B4A]`}>
                <X size={11} />
              </button>
            )}
          </div>

          <button onClick={() => setShowFilters(v => !v)}
            className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-[12px] font-bold transition-colors ${
              showFilters
                ? "bg-[#FFD600] border-[#FFD600] text-black"
                : dark ? "border-white/[0.07] text-white hover:bg-white/[0.05]" : "border-black/[0.07] text-[#111] hover:bg-black/[0.03]"
            }`}>
            <SlidersHorizontal size={13} />
            Filtres
            {activeFilters > 0 && (
              <span className={`w-4 h-4 rounded-full text-[10px] font-black flex items-center justify-center ${
                showFilters ? "bg-black text-[#FFD600]" : "bg-[#FFD600] text-black"
              }`}>{activeFilters}</span>
            )}
          </button>

          {activeFilters > 0 && (
            <button onClick={resetFilters}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E24B4A]/30 text-[#E24B4A] text-[12px] font-bold hover:bg-[#E24B4A]/10 transition-colors">
              <X size={12} />Réinitialiser
            </button>
          )}
        </div>

        {/* Filtres avancés panel */}
        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }}
              className="overflow-hidden">
              <div className={`px-5 py-4 border-b grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 ${divider} ${
                dark ? "bg-white/[0.02]" : "bg-[#fafafa]"
              }`}>
                <div className="flex flex-col gap-1">
                  <label className={`text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>Mode</label>
                  <select value={modeFilter} onChange={e => setModeFilter(e.target.value)} className={`${filterInp} appearance-none`}>
                    <option value="">Tous</option>
                    {MODES.map(m => <option key={m} value={m}>{m.replace(/_/g, " ")}</option>)}
                  </select>
                </div>
                <div className="flex flex-col gap-1">
                  <label className={`text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>Type</label>
                  <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} className={`${filterInp} appearance-none`}>
                    <option value="">Tous</option>
                    {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="flex flex-col gap-1">
                  <label className={`text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>Date début</label>
                  <input type="date" value={dateDebut} onChange={e => setDateDebut(e.target.value)}
                    className={`${filterInp} [color-scheme:${dark ? "dark" : "light"}]`} />
                </div>
                <div className="flex flex-col gap-1">
                  <label className={`text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>Date fin</label>
                  <input type="date" value={dateFin} onChange={e => setDateFin(e.target.value)}
                    className={`${filterInp} [color-scheme:${dark ? "dark" : "light"}]`} />
                </div>
                <div className="flex flex-col gap-1">
                  <label className={`text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>Montant min</label>
                  <input type="number" min={0} placeholder="0" value={montantMin}
                    onChange={e => setMontantMin(e.target.value)} className={filterInp} />
                </div>
                <div className="flex flex-col gap-1">
                  <label className={`text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>Montant max</label>
                  <input type="number" min={0} placeholder="∞" value={montantMax}
                    onChange={e => setMontantMax(e.target.value)} className={filterInp} />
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
                    <th className={`text-left px-5 py-3 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>Référence</th>
                    <th className={`text-left px-5 py-3 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>Client</th>
                    <th className={`text-left px-5 py-3 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>
                      <span className="flex items-center">Montant <SortBtn col="montant" /></span>
                    </th>
                    <th className={`text-left px-5 py-3 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>
                      <span className="flex items-center">Date <SortBtn col="date" /></span>
                    </th>
                    <th className={`text-left px-5 py-3 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>Mode</th>
                    <th className={`text-left px-5 py-3 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>Type</th>
                    <th className={`text-left px-5 py-3 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>Vente</th>
                    <th className={`text-left px-5 py-3 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((p: any, i: number) => {
                    const modeCls = MODE_COLORS[p.mode_paiement] ?? (
                      dark ? "bg-white/10 text-white border-white/10" : "bg-black/[0.05] text-[#111] border-black/[0.07]"
                    );
                    const typeCls = TYPE_COLORS[p.type_paiement] ?? (
                      dark ? "bg-white/10 text-white border-white/10" : "bg-black/[0.05] text-[#111] border-black/[0.07]"
                    );
                    return (
                   <motion.tr key={`${p.id}-${i}`}
  initial={{ opacity: 0, x: -8 }}
  animate={{ opacity: 1, x: 0 }}
  transition={{ delay: i * 0.025 }}
  className={`border-b ${divider} transition-colors ${rowHov}`}>

                        <td className="px-5 py-3.5">
                          <span style={U} className={`text-[12px] font-mono ${txtMain}`}>{p.ref_paiement}</span>
                        </td>

                        <td className="px-5 py-3.5">
                          {p.client ? (
                            <Link href={`/dashboard/clients/${p.client}`} style={U}
                              className="text-[12px] text-[#FFD600] underline underline-offset-2 hover:text-yellow-300 transition-colors">
                              {p.client_nom ?? `Client ${p.client}`}
                            </Link>
                          ) : (
                            <span style={U} className={`text-[12px] ${txtMain}`}>{p.client_nom ?? "—"}</span>
                          )}
                        </td>

                        <td className="px-5 py-3.5">
                          <p style={U} className="text-[13px] text-[#22c55e]">{fmtDT(p.montant)}</p>
                        </td>

                        <td className={`px-5 py-3.5 text-[12px] font-medium ${txtMut}`}>
                          {p.date_paiement ? new Date(p.date_paiement).toLocaleDateString("fr-FR") : "—"}
                        </td>

                        <td className="px-5 py-3.5">
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold border ${modeCls}`}>
                            {p.mode_paiement_display ?? p.mode_paiement ?? "—"}
                          </span>
                        </td>

                        <td className="px-5 py-3.5">
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold border ${typeCls}`}>
                            {p.type_paiement_display ?? p.type_paiement ?? "—"}
                          </span>
                        </td>

                        <td className="px-5 py-3.5">
                          {p.vente_associee ? (
                            <Link href={`/dashboard/ventes/${p.vente_associee}`} style={U}
                              className="text-[12px] font-mono text-[#FFD600] underline underline-offset-2 hover:text-yellow-300 transition-colors">
                              Vente {p.vente_associee}
                            </Link>
                          ) : (
                            <span className={`text-[12px] ${txtMut}`}>—</span>
                          )}
                        </td>

                        <td className="px-5 py-3.5">
                          <button onClick={() => setViewingPayment(p)}
                            className={`w-7 h-7 rounded-xl border flex items-center justify-center transition-colors ${
                              dark ? "border-white/[0.07] hover:bg-white/[0.07] text-white" : "border-black/[0.07] hover:bg-black/[0.04] text-[#111]"
                            }`}>
                            <Eye size={12} />
                          </button>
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