"use client";

import { useState } from "react";
import { useBiGlobal } from "@/hooks/useWarehouses";
import { useDarkMode } from "@/hooks/useDarkMode";
import { motion } from "framer-motion";
import {
  Package, AlertTriangle, ArrowLeftRight,
  TrendingUp, Building2, Users, ShoppingCart,
  CheckCircle, BarChart2, Calendar, X, ChevronDown,
} from "lucide-react";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis,
  Tooltip, CartesianGrid, AreaChart, Area,
} from "recharts";

/* ─── helpers ────────────────────────────────────────────────── */
function fmt(val: number) {
  if (!val) return "0";
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1)}M`;
  if (val >= 1_000)     return `${(val / 1_000).toFixed(1)}k`;
  return `${val.toFixed(0)}`;
}
function fmtDT(val: number) { return `${fmt(val)} DT`; }

/* ─── date presets ───────────────────────────────────────────── */
const today = new Date();
function toISO(d: Date) { return d.toISOString().split("T")[0]; }
function addDays(d: Date, n: number) { const r = new Date(d); r.setDate(r.getDate() + n); return r; }
function startOfMonth(d: Date) { return new Date(d.getFullYear(), d.getMonth(), 1); }
function startOfYear(d: Date)  { return new Date(d.getFullYear(), 0, 1); }

const PRESETS = [
  { label: "7 jours",     getValue: () => ({ debut: toISO(addDays(today, -7)),  fin: toISO(today) }) },
  { label: "30 jours",    getValue: () => ({ debut: toISO(addDays(today, -30)), fin: toISO(today) }) },
  { label: "Ce mois",     getValue: () => ({ debut: toISO(startOfMonth(today)), fin: toISO(today) }) },
  { label: "Cette année", getValue: () => ({ debut: toISO(startOfYear(today)),  fin: toISO(today) }) },
];

/* ─── MiniBar ────────────────────────────────────────────────── */
function MiniBar({ value, max, dark }: { value: number; max: number; dark: boolean }) {
  const p = max > 0 ? Math.min((value / max) * 100, 100) : 0;
  return (
    <div className={`w-full h-1.5 rounded-full overflow-hidden ${dark ? "bg-white/10" : "bg-gray-100"}`}>
      <motion.div className="h-full rounded-full bg-gradient-to-r from-[#FFD600] to-[#FF8C00]"
        initial={{ width: 0 }} animate={{ width: `${p}%` }}
        transition={{ duration: 0.8, ease: "easeOut" }} />
    </div>
  );
}

/* ─── Tooltip ────────────────────────────────────────────────── */
const ChartTip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[#111] text-white px-3 py-2 rounded-xl text-[12px] shadow-xl border border-yellow-500/20">
      <p className="font-bold text-yellow-400 mb-1">{label}</p>
      {payload.map((p: any, i: number) => (
        <p key={i}>{p.name} : {fmt(p.value)} DT</p>
      ))}
    </div>
  );
};

/* ─── KpiCard ────────────────────────────────────────────────── */
function KpiCard({ label, value, sub, icon: Icon, bg, tc, sc, ic, index }: any) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06, duration: 0.45 }}
      whileHover={{ y: -3, transition: { duration: 0.2 } }}
      className={`${bg} rounded-2xl p-5`}>
      <div className={`w-10 h-10 ${ic} rounded-xl flex items-center justify-center mb-4`}>
        <Icon size={16} className={tc} />
      </div>
      <p className={`text-[26px] font-black leading-none ${tc}`}>{value}</p>
      <p className={`text-[12px] font-bold mt-1.5 ${tc} opacity-80`}>{label}</p>
      {sub && <p className={`text-[11px] mt-0.5 ${sc}`}>{sub}</p>}
    </motion.div>
  );
}

/* ─── SectionLabel ───────────────────────────────────────────── */
function SectionLabel({ title, dark }: { title: string; dark: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <p className={`text-[11px] font-black uppercase tracking-[0.15em] ${dark ? "text-white/40" : "text-gray-400"}`}>{title}</p>
      <div className={`flex-1 h-px ${dark ? "bg-white/8" : "bg-gray-100"}`} />
    </div>
  );
}

/* ─── Page ───────────────────────────────────────────────────── */
export default function ReportsPage() {
  const dark = useDarkMode();

  const [dateDebut, setDateDebut]       = useState("");
  const [dateFin, setDateFin]           = useState("");
  const [activePreset, setActivePreset] = useState<string | null>(null);
  const [showCustom, setShowCustom]     = useState(false);

  function applyPreset(p: typeof PRESETS[0]) {
    const v = p.getValue();
    setDateDebut(v.debut); setDateFin(v.fin);
    setActivePreset(p.label); setShowCustom(false);
  }
  function clearDates() {
    setDateDebut(""); setDateFin(""); setActivePreset(null); setShowCustom(false);
  }

  const { data: globalBi, isLoading, isError } = useBiGlobal();

  const textMain = dark ? "text-white"    : "text-[#111]";
  const textSub  = dark ? "text-white/40" : "text-gray-400";
  const cardBg   = dark ? "bg-[#1a1a1a] border border-white/8" : "bg-white border border-gray-100 shadow-sm";

  /* ── filtrage frontend sur ca_par_mois_3mois uniquement ── */
  const dataFiltered = (globalBi ?? []).map((w: any) => {
    if (!dateDebut && !dateFin) return w;
    const moisFiltres = (w.ca_par_mois_3mois ?? []).filter((m: any) => {
      if (dateDebut && m.mois < dateDebut.slice(0, 7)) return false;
      if (dateFin   && m.mois > dateFin.slice(0, 7))   return false;
      return true;
    });
    const caFiltre  = moisFiltres.reduce((s: number, m: any) => s + (m.ca ?? 0), 0);
    const nbVFiltre = moisFiltres.reduce((s: number, m: any) => s + (m.nb_ventes ?? 0), 0);
    return {
      ...w,
      ca_ce_mois:        caFiltre,
      nb_ventes_ce_mois: nbVFiltre,
      ca_par_mois_3mois: moisFiltres,
      // top_5_produits_ce_mois gardé intact depuis l'API
    };
  });

  /* ── agrégations ── */
  const T = dataFiltered.reduce((acc: any, w: any) => ({
    valeur_stock:           acc.valeur_stock           + (w.valeur_stock ?? 0),
    valeur_stock_reserve:   acc.valeur_stock_reserve   + (w.valeur_stock_reserve ?? 0),
    nb_produits:            acc.nb_produits            + (w.nb_produits ?? 0),
    nb_ruptures:            acc.nb_ruptures            + (w.nb_ruptures ?? 0),
    nb_stock_faible:        acc.nb_stock_faible        + (w.nb_stock_faible ?? 0),
    nb_membres:             acc.nb_membres             + (w.nb_membres ?? 0),
    nb_transferts_en_cours: acc.nb_transferts_en_cours + (w.nb_transferts_en_cours ?? 0),
    nb_transferts_total:    acc.nb_transferts_total    + (w.nb_transferts_total ?? 0),
    nb_alertes_actives:     acc.nb_alertes_actives     + (w.nb_alertes_actives ?? 0),
    nb_alertes_resolues:    acc.nb_alertes_resolues    + (w.nb_alertes_resolues_ce_mois ?? 0),
    valeur_achats:          acc.valeur_achats          + (w.valeur_achats_ce_mois ?? 0),
    ca_ce_mois:             acc.ca_ce_mois             + (w.ca_ce_mois ?? 0),
    ca_total:               acc.ca_total               + (w.ca_total ?? 0),
    nb_commandes:           acc.nb_commandes           + (w.nb_commandes_achat_ce_mois ?? 0),
    nb_commandes_en_cours:  acc.nb_commandes_en_cours  + (w.nb_commandes_achat_en_cours ?? 0),
    nb_ventes:              acc.nb_ventes              + (w.nb_ventes_ce_mois ?? 0),
    marge_brute:            acc.marge_brute            + (w.marge_brute_ce_mois ?? 0),
    nb_bons_livraison:      acc.nb_bons_livraison      + (w.nb_bons_livraison_en_cours ?? 0),
    nb_shifts:              acc.nb_shifts              + (w.nb_shifts ?? 0),
    nb_warehouses:          acc.nb_warehouses          + 1,
  }), {
    valeur_stock: 0, valeur_stock_reserve: 0, nb_produits: 0,
    nb_ruptures: 0, nb_stock_faible: 0, nb_membres: 0,
    nb_transferts_en_cours: 0, nb_transferts_total: 0,
    nb_alertes_actives: 0, nb_alertes_resolues: 0,
    valeur_achats: 0, ca_ce_mois: 0, ca_total: 0,
    nb_commandes: 0, nb_commandes_en_cours: 0, nb_ventes: 0,
    marge_brute: 0, nb_bons_livraison: 0, nb_shifts: 0, nb_warehouses: 0,
  });

  const taux_marge   = T.ca_ce_mois > 0 ? (T.marge_brute / T.ca_ce_mois) * 100 : 0;
  const taux_rupture = T.nb_produits > 0 ? (T.nb_ruptures / T.nb_produits) * 100 : 0;
  const maxValeur     = Math.max(...dataFiltered.map((w: any) => w.valeur_stock ?? 0), 1);
  const maxTransferts = Math.max(...dataFiltered.map((w: any) => w.nb_transferts_en_cours ?? 0), 1);

  /* ── top produits — depuis globalBi direct (pas dataFiltered) ── */
  const topProduitsMap = new Map<number, any>();
  (globalBi ?? []).forEach((w: any) => {
    (w.top_5_produits_ce_mois ?? []).forEach((p: any) => {
      const ex = topProduitsMap.get(p.produit_id);
      if (ex) {
        ex.quantite_vendue = (ex.quantite_vendue ?? 0) + (p.quantite_vendue ?? 0);
        ex.ca_genere       = (ex.ca_genere       ?? 0) + (p.ca_genere       ?? 0);
      } else {
        topProduitsMap.set(p.produit_id, { ...p });
      }
    });
  });
  const topProduits = Array.from(topProduitsMap.values())
    .sort((a, b) => (b.ca_genere ?? 0) - (a.ca_genere ?? 0))
    .slice(0, 8);
  const maxCa = Math.max(...topProduits.map((p) => p.ca_genere ?? 0), 1);

  /* ── bar chart ── */
  const barData = dataFiltered
    .filter((w: any) => w.valeur_stock > 0 || w.valeur_achats_ce_mois > 0)
    .sort((a: any, b: any) => (b.valeur_stock ?? 0) - (a.valeur_stock ?? 0))
    .slice(0, 6)
    .map((w: any) => ({
      nom:    w.warehouse_nom.split(" ").slice(0, 2).join(" "),
      stock:  w.valeur_stock ?? 0,
      achats: w.valeur_achats_ce_mois ?? 0,
    }));

  /* ── CA 3 mois agrégé ── */
  const caParMois = (() => {
    const ws   = dataFiltered;
    const keys = (globalBi ?? [])[0]?.ca_par_mois_3mois?.map((m: any) => m.mois) ?? [];
    const filteredKeys = dateDebut || dateFin
      ? keys.filter((mois: string) => {
          if (dateDebut && mois < dateDebut.slice(0, 7)) return false;
          if (dateFin   && mois > dateFin.slice(0, 7))   return false;
          return true;
        })
      : keys;
    return filteredKeys.map((mois: string) => ({
      mois,
      ca: ws.reduce((s: number, w: any) => {
        const e = (w.ca_par_mois_3mois ?? []).find((m: any) => m.mois === mois);
        return s + (e?.ca ?? 0);
      }, 0),
    }));
  })();

  /* ── KPIs ── */
  const kpisStock = [
    {
      label: "Valeur totale stock",
      value: fmtDT(T.valeur_stock),
      sub: `Réservé : ${fmtDT(T.valeur_stock_reserve)}`,
      icon: Package,
      bg: "bg-gradient-to-br from-[#FFD600] to-[#FF8C00] shadow-lg shadow-orange-500/20",
      tc: "text-black", sc: "text-black/60", ic: "bg-black/15",
    },
    {
      label: "Produits gérés",
      value: String(T.nb_produits),
      sub: `${T.nb_warehouses} entrepôts actifs`,
      icon: Building2,
      bg: dark ? "bg-[#1a1a1a] border border-yellow-500/10" : "bg-[#111]",
      tc: "text-white", sc: "text-white/40", ic: "bg-white/10",
    },
    {
      label: "Ruptures de stock",
      value: String(T.nb_ruptures),
      sub: `${T.nb_stock_faible} faibles · ${taux_rupture.toFixed(1)}%`,
      icon: AlertTriangle,
      bg: T.nb_ruptures > 0
        ? dark ? "bg-[#2a1a1a] border border-red-500/20" : "bg-red-50 border border-red-100"
        : dark ? "bg-[#1a1a1a] border border-white/8"    : "bg-white border border-gray-100 shadow-sm",
      tc: T.nb_ruptures > 0 ? dark ? "text-red-300" : "text-red-600" : dark ? "text-white" : "text-[#111]",
      sc: T.nb_ruptures > 0 ? "text-red-400" : dark ? "text-white/40" : "text-gray-400",
      ic: T.nb_ruptures > 0 ? dark ? "bg-red-500/20" : "bg-red-100" : dark ? "bg-white/8" : "bg-gray-100",
    },
    {
      label: "Alertes actives",
      value: String(T.nb_alertes_actives),
      sub: `${T.nb_alertes_resolues} résolues`,
      icon: AlertTriangle,
      bg: T.nb_alertes_actives > 0
        ? dark ? "bg-[#2a1a1a] border border-orange-500/20" : "bg-orange-50 border border-orange-100"
        : dark ? "bg-[#1a1a1a] border border-white/8"       : "bg-white border border-gray-100 shadow-sm",
      tc: T.nb_alertes_actives > 0 ? dark ? "text-orange-300" : "text-orange-600" : dark ? "text-white" : "text-[#111]",
      sc: T.nb_alertes_actives > 0 ? "text-orange-400" : dark ? "text-white/40" : "text-gray-400",
      ic: T.nb_alertes_actives > 0 ? dark ? "bg-orange-500/20" : "bg-orange-100" : dark ? "bg-white/8" : "bg-gray-100",
    },
  ];

  const kpisVentes = [
    {
      label: "CA ce mois",
      value: fmtDT(T.ca_ce_mois),
      sub: `${T.nb_ventes} ventes · total : ${fmtDT(T.ca_total)}`,
      icon: TrendingUp,
      bg: "bg-gradient-to-br from-[#FFD600] to-[#FF8C00] shadow-lg shadow-orange-500/20",
      tc: "text-black", sc: "text-black/60", ic: "bg-black/15",
    },
    {
      label: "Marge brute",
      value: fmtDT(T.marge_brute),
      sub: `Taux : ${taux_marge.toFixed(1)}%`,
      icon: BarChart2,
      bg: dark ? "bg-[#1a1a1a] border border-yellow-500/10" : "bg-[#111]",
      tc: "text-white", sc: "text-white/40", ic: "bg-white/10",
    },
    {
      label: "Valeur achats",
      value: fmtDT(T.valeur_achats),
      sub: `${T.nb_commandes} cmd · ${T.nb_commandes_en_cours} en cours`,
      icon: ShoppingCart,
      bg: dark ? "bg-[#1a1a1a] border border-white/8" : "bg-white border border-gray-100 shadow-sm",
      tc: dark ? "text-white" : "text-[#111]", sc: dark ? "text-white/40" : "text-gray-400",
      ic: dark ? "bg-yellow-500/15" : "bg-orange-50",
    },
    {
      label: "Bons de livraison",
      value: String(T.nb_bons_livraison),
      sub: "en cours",
      icon: CheckCircle,
      bg: dark ? "bg-[#1a1a1a] border border-white/8" : "bg-white border border-gray-100 shadow-sm",
      tc: dark ? "text-white" : "text-[#111]", sc: dark ? "text-white/40" : "text-gray-400",
      ic: dark ? "bg-white/8" : "bg-gray-100",
    },
  ];

  const kpisOps = [
    {
      label: "Membres actifs",
      value: String(T.nb_membres),
      sub: `${T.nb_shifts} shifts`,
      icon: Users,
      bg: "bg-gradient-to-br from-[#FFD600] to-[#FF8C00] shadow-lg shadow-orange-500/20",
      tc: "text-black", sc: "text-black/60", ic: "bg-black/15",
    },
    {
      label: "Transferts en cours",
      value: String(T.nb_transferts_en_cours),
      sub: `${T.nb_transferts_total} total`,
      icon: ArrowLeftRight,
      bg: dark ? "bg-[#1a1a1a] border border-yellow-500/10" : "bg-[#111]",
      tc: "text-white", sc: "text-white/40", ic: "bg-white/10",
    },
    {
      label: "Taux acceptation",
      value: (() => {
        const r = dataFiltered
          .map((w: any) => w.taux_acceptation_transferts ?? 0)
          .filter((v: number) => v > 0);
        return r.length
          ? `${(r.reduce((a: number, b: number) => a + b, 0) / r.length).toFixed(1)}%`
          : "—";
      })(),
      sub: "transferts",
      icon: CheckCircle,
      bg: dark ? "bg-[#1a1a1a] border border-white/8" : "bg-white border border-gray-100 shadow-sm",
      tc: dark ? "text-white" : "text-[#111]", sc: dark ? "text-white/40" : "text-gray-400",
      ic: dark ? "bg-yellow-500/15" : "bg-orange-50",
    },
    {
      label: "Dispo. stock moy.",
      value: (() => {
        const d = dataFiltered
          .map((w: any) => w.taux_disponibilite_pct ?? 0)
          .filter((v: number) => v > 0);
        return d.length
          ? `${(d.reduce((a: number, b: number) => a + b, 0) / d.length).toFixed(1)}%`
          : "—";
      })(),
      sub: "taux moyen",
      icon: Package,
      bg: dark ? "bg-[#1a1a1a] border border-white/8" : "bg-white border border-gray-100 shadow-sm",
      tc: dark ? "text-white" : "text-[#111]", sc: dark ? "text-white/40" : "text-gray-400",
      ic: dark ? "bg-white/8" : "bg-gray-100",
    },
  ];

  const hasFilter = !!(dateDebut || dateFin);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }} className="space-y-6">

      {/* ── Filtre date ── */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
        className={`${cardBg} rounded-2xl px-5 py-4`}>
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2.5 flex-shrink-0">
            <div className="w-8 h-8 bg-gradient-to-br from-[#FFD600] to-[#FF8C00] rounded-xl flex items-center justify-center">
              <Calendar size={14} className="text-black" />
            </div>
            <p className={`text-[13px] font-black ${textMain}`}>Période</p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {PRESETS.map((p) => (
              <button key={p.label} onClick={() => applyPreset(p)}
                className={`px-3 py-1.5 rounded-xl text-[12px] font-bold transition-all ${
                  activePreset === p.label
                    ? "bg-gradient-to-r from-[#FFD600] to-[#FF8C00] text-black shadow-md shadow-orange-500/20"
                    : dark ? "bg-white/8 text-white/60 hover:bg-white/12" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}>
                {p.label}
              </button>
            ))}
            <button onClick={() => { setShowCustom(!showCustom); setActivePreset(null); }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[12px] font-bold transition-all ${
                showCustom
                  ? dark ? "bg-white/15 text-white" : "bg-gray-200 text-[#111]"
                  : dark ? "bg-white/8 text-white/60 hover:bg-white/12" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}>
              <ChevronDown size={12} className={`transition-transform ${showCustom ? "rotate-180" : ""}`} />
              Personnalisé
            </button>
          </div>

          {showCustom && (
            <div className="flex items-center gap-2">
              <input type="date" value={dateDebut}
                onChange={(e) => { setDateDebut(e.target.value); setActivePreset(null); }}
                className={`px-3 py-1.5 text-[12px] rounded-xl border focus:outline-none transition-colors ${
                  dark ? "bg-[#111] border-white/10 text-white focus:border-yellow-400/50 [color-scheme:dark]"
                       : "bg-white border-gray-200 text-[#111] focus:border-[#FF8C00] [color-scheme:light]"
                }`} />
              <span className={`text-[12px] ${textSub}`}>→</span>
              <input type="date" value={dateFin}
                onChange={(e) => { setDateFin(e.target.value); setActivePreset(null); }}
                className={`px-3 py-1.5 text-[12px] rounded-xl border focus:outline-none transition-colors ${
                  dark ? "bg-[#111] border-white/10 text-white focus:border-yellow-400/50 [color-scheme:dark]"
                       : "bg-white border-gray-200 text-[#111] focus:border-[#FF8C00] [color-scheme:light]"
                }`} />
            </div>
          )}

          {hasFilter && (
            <div className="flex items-center gap-2 ml-auto">
              <span className={`text-[11px] px-3 py-1.5 rounded-xl font-semibold ${
                dark ? "bg-yellow-500/15 text-yellow-400" : "bg-yellow-50 text-yellow-700 border border-yellow-200"
              }`}>
                {dateDebut && dateFin ? `${dateDebut} → ${dateFin}` : dateDebut || dateFin}
              </span>
              <button onClick={clearDates}
                className={`w-7 h-7 rounded-xl border flex items-center justify-center transition-colors ${
                  dark ? "border-white/10 hover:bg-white/8 text-white/50" : "border-gray-200 hover:bg-gray-50 text-gray-400"
                }`}>
                <X size={13} />
              </button>
            </div>
          )}
        </div>
      </motion.div>

      {/* Loading / Error */}
      {isLoading && (
        <div className="flex items-center justify-center h-48">
          <div className="w-9 h-9 border-2 border-[#FFD600] border-t-transparent rounded-full animate-spin" />
        </div>
      )}
      {isError && (
        <div className="flex items-center justify-center h-48 text-sm text-red-500">
          Impossible de charger les données BI.
        </div>
      )}

      {!isLoading && !isError && <>

        {/* ── Stock & inventaire ── */}
        <div className="space-y-3">
          <SectionLabel title="Stock & inventaire" dark={dark} />
          <div className="grid grid-cols-4 gap-4">
            {kpisStock.map((k, i) => <KpiCard key={k.label} {...k} index={i} />)}
          </div>
        </div>

        {/* ── Ventes & achats ── */}
        <div className="space-y-3">
          <SectionLabel title="Ventes & achats" dark={dark} />
          <div className="grid grid-cols-4 gap-4">
            {kpisVentes.map((k, i) => <KpiCard key={k.label} {...k} index={i} />)}
          </div>
        </div>

        {/* ── Charts ── */}
        <div className="grid grid-cols-3 gap-4">

          {/* Bar chart */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.4 }}
            className={`col-span-2 ${cardBg} rounded-2xl p-5`}>
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className={`text-[14px] font-black ${textMain}`}>Stock vs Achats</p>
                <p className={`text-[11px] ${textSub}`}>par entrepôt (top 6)</p>
              </div>
              <div className="flex items-center gap-4">
                {[{ color: "#FFD600", label: "Stock" }, { color: "#FF8C00", label: "Achats" }].map(({ color, label }) => (
                  <div key={label} className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ background: color }} />
                    <span className={`text-[10px] ${textSub}`}>{label}</span>
                  </div>
                ))}
              </div>
            </div>
            {barData.length === 0 ? (
              <div className={`flex items-center justify-center h-44 text-[13px] ${textSub}`}>Aucune donnée</div>
            ) : (
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={barData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }} barGap={4}>
                  <CartesianGrid strokeDasharray="3 3" stroke={dark ? "rgba(255,255,255,0.05)" : "#f0f0f0"} />
                  <XAxis dataKey="nom" tick={{ fontSize: 10, fill: dark ? "rgba(255,255,255,0.35)" : "#9ca3af" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: dark ? "rgba(255,255,255,0.35)" : "#9ca3af" }} axisLine={false} tickLine={false}
                    tickFormatter={(v) => v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v} />
                  <Tooltip content={<ChartTip />} />
                  <Bar dataKey="stock"  name="Stock"  fill="#FFD600" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="achats" name="Achats" fill="#FF8C00" radius={[4, 4, 0, 0]} opacity={0.7} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </motion.div>

          {/* CA 3 mois */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.38, duration: 0.4 }}
            className={`${cardBg} rounded-2xl p-5`}>
            <p className={`text-[14px] font-black mb-1 ${textMain}`}>Tendance CA</p>
            <p className={`text-[11px] ${textSub} mb-4`}>3 derniers mois</p>
            {caParMois.length === 0 || caParMois.every((m: any) => m.ca === 0) ? (
              <div className={`flex items-center justify-center h-44 text-[13px] ${textSub}`}>Aucune vente</div>
            ) : (
              <ResponsiveContainer width="100%" height={160}>
                <AreaChart data={caParMois} margin={{ top: 5, right: 5, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="caGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="#FFD600" stopOpacity={dark ? 0.35 : 0.25} />
                      <stop offset="95%" stopColor="#FFD600" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={dark ? "rgba(255,255,255,0.05)" : "#f0f0f0"} />
                  <XAxis dataKey="mois" tick={{ fontSize: 10, fill: dark ? "rgba(255,255,255,0.35)" : "#9ca3af" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: dark ? "rgba(255,255,255,0.35)" : "#9ca3af" }} axisLine={false} tickLine={false}
                    tickFormatter={(v) => v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v} />
                  <Tooltip content={<ChartTip />} />
                  <Area type="monotone" dataKey="ca" name="CA" stroke="#FFD600" strokeWidth={2.5}
                    fill="url(#caGrad)" dot={{ fill: "#FFD600", r: 4, strokeWidth: 0 }} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </motion.div>
        </div>

        {/* ── RH & Opérations ── */}
        <div className="space-y-3">
          <SectionLabel title="RH & opérations" dark={dark} />
          <div className="grid grid-cols-4 gap-4">
            {kpisOps.map((k, i) => <KpiCard key={k.label} {...k} index={i} />)}
          </div>
        </div>

        {/* ── Top produits + classement ── */}
        <div className="space-y-3">
          <SectionLabel title="Top produits & classements" dark={dark} />
          <div className="grid grid-cols-3 gap-4">

            {/* Top produits */}
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.4 }}
              className={`col-span-2 ${cardBg} rounded-2xl p-5`}>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className={`text-[14px] font-black ${textMain}`}>Top produits</p>
                  <p className={`text-[11px] ${textSub}`}>classés par CA généré ce mois</p>
                </div>
                <span className={`text-[11px] px-2.5 py-1 rounded-full font-bold ${dark ? "bg-white/8 text-white/50" : "bg-gray-100 text-gray-500"}`}>
                  Top {topProduits.length}
                </span>
              </div>

              {topProduits.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 gap-2">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${dark ? "bg-white/5" : "bg-gray-100"}`}>
                    <Package size={20} className={textSub} />
                  </div>
                  <p className={`text-[13px] ${textSub}`}>Aucune vente enregistrée</p>
                </div>
              ) : (
                <div className={`divide-y ${dark ? "divide-white/5" : "divide-gray-50"}`}>
                  {topProduits.map((p: any, i: number) => (
                    <motion.div key={p.produit_id}
                      initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.04 }}
                      className="flex items-center gap-4 py-3">

                      {/* rang */}
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 text-[11px] font-black ${
                        i === 0 ? "bg-gradient-to-br from-[#FFD600] to-[#FF8C00] text-black shadow-md shadow-orange-500/20" :
                        i === 1 ? dark ? "bg-white/15 text-white/80" : "bg-gray-200 text-gray-700" :
                        i === 2 ? dark ? "bg-white/10 text-white/60" : "bg-gray-100 text-gray-500" :
                        dark ? "bg-white/5 text-white/30" : "bg-gray-50 text-gray-400"
                      }`}>
                        {i + 1}
                      </div>

                      {/* nom + barre */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1.5">
                          <div className="min-w-0 flex-1">
                            <p className={`text-[13px] font-bold truncate ${textMain}`}>
                              {p.designation ?? `Produit #${p.produit_id}`}
                            </p>
                            {p.reference && (
                              <p className={`text-[10px] font-mono ${textSub}`}>{p.reference}</p>
                            )}
                          </div>
                          <span className={`text-[12px] font-black ml-3 flex-shrink-0 ${textMain}`}>
                            {fmtDT(p.ca_genere ?? 0)}
                          </span>
                        </div>
                        <MiniBar value={p.ca_genere ?? 0} max={maxCa} dark={dark} />
                      </div>

                      {/* badge ventes */}
                      <div className="flex-shrink-0">
                        <span className={`text-[11px] px-2.5 py-1 rounded-full font-bold ${
                          dark ? "bg-blue-500/15 text-blue-400" : "bg-blue-50 text-blue-700"
                        }`}>
                          {p.quantite_vendue ?? 0} vte{(p.quantite_vendue ?? 0) > 1 ? "s" : ""}
                        </span>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </motion.div>

            {/* Classement entrepôts valeur stock */}
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.38, duration: 0.4 }}
              className={`${cardBg} rounded-2xl p-5`}>
              <p className={`text-[13px] font-black mb-4 ${textMain}`}>Valeur stock</p>
              <div className="space-y-3">
                {dataFiltered
                  .filter((w: any) => w.valeur_stock > 0)
                  .sort((a: any, b: any) => b.valeur_stock - a.valeur_stock)
                  .map((w: any, i: number) => (
                    <div key={w.warehouse_id}>
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className={`text-[10px] font-black w-5 flex-shrink-0 ${i === 0 ? "text-[#FFD600]" : textSub}`}>
                            #{i + 1}
                          </span>
                          <p className={`text-[11px] font-medium truncate ${textMain}`}>{w.warehouse_nom}</p>
                        </div>
                        <span className={`text-[11px] font-bold flex-shrink-0 ml-2 ${textMain}`}>{fmtDT(w.valeur_stock)}</span>
                      </div>
                      <MiniBar value={w.valeur_stock} max={maxValeur} dark={dark} />
                    </div>
                  ))}
                {dataFiltered.filter((w: any) => w.valeur_stock > 0).length === 0 && (
                  <p className={`text-[13px] text-center py-4 ${textSub}`}>Aucun stock</p>
                )}
              </div>
            </motion.div>
          </div>
        </div>

      </>}
    </motion.div>
  );
}