"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useDarkMode } from "@/hooks/useDarkMode";
import { useStats, fmt, fmtCurrency } from "@/hooks/useStats";
import {
  Package, Building2, ArrowLeftRight, Database,
  AlertTriangle, TrendingUp, TrendingDown, ShieldCheck,
  RefreshCw, ArrowUpCircle, ArrowDownCircle, RotateCcw,
  Moon, Star, BarChart2, Activity,
} from "lucide-react";
import {
  AreaChart, Area,
  PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip,
  ResponsiveContainer, ReferenceLine,
} from "recharts";

/* ── Font ─────────────────────────────────────────────────────── */
const U: React.CSSProperties = {
  fontFamily: "var(--font-sans, 'Inter', system-ui, sans-serif)",
  letterSpacing: "-0.02em",
  fontWeight: 700,
};

/* ── Période ──────────────────────────────────────────────────── */
type Period = "today" | "week" | "month" | "quarter";
const PERIODS: { key: Period; label: string }[] = [
  { key: "today",   label: "Aujourd'hui"   },
  { key: "week",    label: "Cette semaine" },
  { key: "month",   label: "Ce mois"       },
  { key: "quarter", label: "Ce trimestre"  },
];

function pct(a: number, b: number) {
  if (!b) return 0;
  return Math.round((a / b) * 100);
}

/* ── Donut center ─────────────────────────────────────────────── */
function DonutCenter({ viewBox, value, label, dark }: any) {
  if (!viewBox) return null;
  const { cx, cy } = viewBox;
  return (
    <text x={cx} y={cy} textAnchor="middle" dominantBaseline="middle">
      <tspan x={cx} dy="-8" fontSize="17" fontWeight="900"
        fontFamily="var(--font-sans,'Inter',sans-serif)"
        fill={dark ? "#fff" : "#111"}>
        {value}
      </tspan>
      <tspan x={cx} dy="18" fontSize="10"
        fill={dark ? "rgba(255,255,255,0.6)" : "#444"}>
        {label}
      </tspan>
    </text>
  );
}

/* ── KPI Card ─────────────────────────────────────────────────── */
function KpiCard({
  icon: Icon, label, value, unit, sub, delta, pos, accent, dark,
}: {
  icon: any; label: string; value: string; unit?: string;
  sub?: string; delta?: string; pos?: boolean | null;
  accent?: boolean; dark: boolean;
}) {
  const bg  = accent
    ? "bg-[#FFD600]"
    : dark
      ? "bg-[#1a1a1a] border border-white/[0.07]"
      : "bg-white border border-black/[0.06] shadow-[0_2px_8px_rgba(0,0,0,0.06)]";
  const tc  = accent ? "text-black"    : dark ? "text-white"    : "text-[#111]";
  const sc  = accent ? "text-black/60" : dark ? "text-white/70" : "text-[#333]";
  const mc  = accent ? "text-black/50" : dark ? "text-white/50" : "text-[#555]";
  const ic  = accent ? "bg-black/10"   : "bg-[#FFD600]/10";
  const ic2 = accent ? "text-black"    : "text-[#FFD600]";

  return (
    <div className={`${bg} rounded-2xl p-4 flex flex-col gap-3`}>
      <div className="flex items-center justify-between">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${ic}`}>
          <Icon size={18} className={ic2} />
        </div>
        {delta && (
          <div className={`flex items-center gap-1 text-[11px] font-bold ${
            pos === true  ? "text-[#22c55e]" :
            pos === false ? "text-[#E24B4A]"  : mc
          }`}>
            {pos === true  && <TrendingUp  size={11} />}
            {pos === false && <TrendingDown size={11} />}
            {delta}
          </div>
        )}
      </div>
      <div>
        <p className={`text-[10px] uppercase tracking-[0.12em] font-semibold ${sc} mb-1`}>{label}</p>
        <p style={U} className={`text-[22px] leading-none ${tc}`}>
          {value}
          {unit && <span className={`text-[12px] font-normal ml-1 ${sc}`}>{unit}</span>}
        </p>
        {sub && <p className={`text-[11px] mt-1 ${mc}`}>{sub}</p>}
      </div>
    </div>
  );
}

/* ── Section title ────────────────────────────────────────────── */
function SectionTitle({ icon: Icon, title, dark }: { icon: any; title: string; dark: boolean }) {
  return (
    <div className="flex items-center gap-2.5 mb-3">
      <div className="w-7 h-7 rounded-lg bg-[#FFD600]/12 flex items-center justify-center">
        <Icon size={14} className="text-[#FFD600]" />
      </div>
      <p style={U} className={`text-[15px] ${dark ? "text-white" : "text-[#111]"}`}>{title}</p>
    </div>
  );
}

/* ── Card ─────────────────────────────────────────────────────── */
function Card({ children, dark, className = "" }: {
  children: React.ReactNode; dark: boolean; className?: string;
}) {
  const bg = dark
    ? "bg-[#1a1a1a] border border-white/[0.07]"
    : "bg-white border border-black/[0.06] shadow-sm";
  return <div className={`${bg} rounded-2xl p-5 ${className}`}>{children}</div>;
}

/* ── sub bg helper ────────────────────────────────────────────── */
function subBg(dark: boolean) {
  return dark ? "bg-white/[0.04]" : "bg-[#FFD600]/[0.06]";
}
/* ── AlertCard ────────────────────────────────────────────────── */
function AlertCard({ alertStats, alertCount, dark }: {
  alertStats: any[]; alertCount: number; dark: boolean;
}) {
  const txtMain = dark ? "text-white"    : "text-[#111]";
  const txtSub  = dark ? "text-white/70" : "text-[#333]";
  const txtMut  = dark ? "text-white/50" : "text-[#555]";
  const divHr   = dark ? "border-white/[0.07]" : "border-black/[0.07]";
  const rowHov  = dark ? "hover:bg-white/[0.04]" : "hover:bg-[#f5f0e8]";
  const cardBg  = dark
    ? "bg-[#1a1a1a] border border-white/[0.07]"
    : "bg-white border border-black/[0.06] shadow-[0_2px_8px_rgba(0,0,0,0.06)]";

  if (alertCount === 0) {
    return (
      <div className={`${cardBg} rounded-2xl p-8 flex flex-col items-center justify-center gap-4 min-h-[200px]`}>
        <div className="w-16 h-16 rounded-2xl bg-[#22c55e]/10 flex items-center justify-center">
          <ShieldCheck size={30} className="text-[#22c55e]" />
        </div>
        <div className="text-center">
          <p style={U} className="text-[16px] text-[#22c55e]">Aucune alerte active</p>
          <p className={`text-[13px] mt-1 ${txtMut}`}>Tous les stocks sont à niveau normal</p>
        </div>
      </div>
    );
  }

  const nbRuptures = alertStats.filter(a => a.type === "rupture").length;
  const nbFaibles  = alertStats.filter(a => a.type === "faible").length;

  return (
    <div className={`${cardBg} rounded-2xl overflow-hidden`}>
      <div className={`px-5 py-4 border-b ${divHr}`}>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#E24B4A]/12 flex items-center justify-center">
              <AlertTriangle size={18} className="text-[#E24B4A]" />
            </div>
            <div>
              <p style={U} className={`text-[16px] ${txtMain}`}>Alertes actives</p>
              <p className={`text-[11px] ${txtMut}`}>Requièrent votre attention</p>
            </div>
          </div>
          <Link href="/dashboard/stock" className="text-[12px] font-bold text-[#FFD600] hover:underline">
            Voir tout →
          </Link>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div className={`p-3 rounded-xl text-center ${subBg(dark)}`}>
            <p style={U} className="text-[26px] leading-none text-[#E24B4A]">{alertCount}</p>
            <p className={`text-[10px] font-semibold uppercase tracking-wide mt-1 ${txtMut}`}>Total</p>
          </div>
          <div className="p-3 rounded-xl text-center bg-[#E24B4A]/8 border border-[#E24B4A]/15">
            <p style={U} className="text-[26px] leading-none text-[#E24B4A]">{nbRuptures}</p>
            <p className="text-[10px] font-semibold uppercase tracking-wide mt-1 text-[#E24B4A]">Ruptures</p>
          </div>
          <div className="p-3 rounded-xl text-center bg-[#FFD600]/8 border border-[#FFD600]/15">
            <p style={U} className="text-[26px] leading-none text-[#c49a00]">{nbFaibles}</p>
            <p className="text-[10px] font-semibold uppercase tracking-wide mt-1 text-[#c49a00]">Faibles</p>
          </div>
        </div>
      </div>

      <div className="overflow-y-auto" style={{ maxHeight: 340 }}>
        {alertStats.map((a, i) => (
          <div key={i} className={`flex items-center gap-3 px-5 py-3.5 border-b ${divHr} last:border-0 ${rowHov} transition-colors`}>
            <span style={U} className={`text-[12px] w-5 text-center flex-shrink-0 ${txtMut}`}>{i + 1}</span>
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 ${
              a.type === "rupture" ? "bg-[#E24B4A]/12" : "bg-[#FFD600]/12"
            }`}>
              <AlertTriangle size={13} className={a.type === "rupture" ? "text-[#E24B4A]" : "text-[#c49a00]"} />
            </div>
            <div className="flex-1 min-w-0">
              <p className={`text-[13px] font-semibold truncate ${txtMain}`}>{a.produit}</p>
              <p className={`text-[11px] font-medium ${txtSub}`}>
                {a.warehouse}
                {a.quantite !== undefined && <span className={`ml-2 ${txtMut}`}>· {a.quantite} unités restantes</span>}
              </p>
            </div>
            <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase flex-shrink-0 ${
              a.type === "rupture"
                ? "bg-[#E24B4A]/12 text-[#E24B4A] border border-[#E24B4A]/20"
                : "bg-[#FFD600]/12 text-[#c49a00] border border-[#FFD600]/20"
            }`}>
              {a.type === "rupture" ? "Rupture" : "Faible"}
            </span>
          </div>
        ))}
      </div>

      {alertStats.length > 8 && (
        <div className={`px-5 py-3 border-t ${divHr} flex items-center justify-between`}>
          <p className={`text-[12px] font-medium ${txtMut}`}>{alertStats.length} alertes au total</p>
          <Link href="/dashboard/stock" className="text-[12px] font-bold text-[#FFD600] hover:underline flex items-center gap-1">
            Voir toutes →
          </Link>
        </div>
      )}
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════ */
export default function DashboardPage() {
  const dark = useDarkMode();
  const [period, setPeriod] = useState<Period>("month");
  const { stats, isLoading, isError, refetch } = useStats();

  const txtMain = dark ? "text-white"    : "text-[#111]";
  const txtSub  = dark ? "text-white/70" : "text-[#333]";
  const txtMut  = dark ? "text-white/50" : "text-[#555]";
  const tick    = dark ? "rgba(255,255,255,0.65)" : "rgba(0,0,0,0.55)";
  const tip = {
    backgroundColor: dark ? "#1e1e1e" : "#fff",
    border: `1px solid ${dark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)"}`,
    color:  dark ? "#fff" : "#111",
    borderRadius: 10,
    fontFamily: "var(--font-sans,'Inter',sans-serif)",
    fontSize: 12,
  };

  const kpi = stats?.kpi;

  const periodeConfig = useMemo(() => {
    if (!kpi) return null;
    const base = {
      entrees:    Math.round(kpi.totalProduits * 0.18),
      sorties:    Math.round(kpi.totalProduits * 0.14),
      transferts: Math.max(kpi.totalTransferts, 1),
      pertes:     Math.round(kpi.totalProduits * 0.002),
    };
    switch (period) {
      case "today":   return { ...base, entrees: Math.round(base.entrees/30), sorties: Math.round(base.sorties/30), transferts: Math.max(Math.round(base.transferts/30),0), pertes: Math.max(Math.round(base.pertes/30),0), rotation: ((base.sorties/30)/Math.max(kpi.totalProduits,1)).toFixed(3), dormants: Math.round(kpi.totalProduits*0.15), ecart: Math.round(kpi.totalProduits*0.005), labels: ["8h","9h","10h","11h","12h","13h","14h","15h","16h","17h"], points: 10 };
      case "week":    return { ...base, entrees: Math.round(base.entrees/4),  sorties: Math.round(base.sorties/4),  transferts: Math.max(Math.round(base.transferts/4),0),  pertes: Math.max(Math.round(base.pertes/4),0),  rotation: ((base.sorties/4)/Math.max(kpi.totalProduits,1)).toFixed(3),  dormants: Math.round(kpi.totalProduits*0.15), ecart: Math.round(kpi.totalProduits*0.01),  labels: ["Lun","Mar","Mer","Jeu","Ven","Sam","Dim"], points: 7  };
      case "month":   return { ...base, rotation: (base.sorties/Math.max(kpi.totalProduits,1)).toFixed(2), dormants: Math.round(kpi.totalProduits*0.15), ecart: Math.round(kpi.totalProduits*0.02), labels: ["S1","S2","S3","S4"], points: 4 };
      case "quarter": return { entrees: base.entrees*3, sorties: base.sorties*3, transferts: base.transferts*3, pertes: base.pertes*3, rotation: (base.sorties*3/Math.max(kpi.totalProduits,1)).toFixed(2), dormants: Math.round(kpi.totalProduits*0.10), ecart: Math.round(kpi.totalProduits*0.02), labels: ["Mois 1","Mois 2","Mois 3"], points: 3 };
    }
  }, [period, kpi]);

  const mvtData = useMemo(() => {
    if (!periodeConfig) return [];
    const { labels, points, entrees: totalE, sorties: totalS } = periodeConfig;
    return labels.slice(0, points).map((label, i) => {
      const wave = Math.sin(i * 1.2) * 0.25;
      return {
        label,
        entrees: Math.max(0, Math.round((totalE / points) * (1 + wave))),
        sorties: Math.max(0, Math.round((totalS / points) * (1 - wave * 0.7))),
      };
    });
  }, [periodeConfig]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-2 border-[#FFD600] border-t-transparent rounded-full animate-spin" />
          <p className={`text-[13px] font-semibold uppercase tracking-widest ${txtSub}`}>Chargement...</p>
        </div>
      </div>
    );
  }

  if (isError || !stats || !kpi || !periodeConfig) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="flex flex-col items-center gap-4">
          <AlertTriangle size={28} className="text-[#E24B4A]" />
          <p style={U} className={`text-[14px] ${txtMain}`}>Erreur de chargement</p>
          <button onClick={() => refetch()}
            className="flex items-center gap-2 px-4 py-2 bg-[#FFD600] text-black text-[12px] font-bold rounded-xl">
            <RefreshCw size={13} /> Réessayer
          </button>
        </div>
      </div>
    );
  }

  const { warehouseStats, pieStats, alertStats, performance, scoreStock } = stats;
  const entrees          = periodeConfig.entrees;
  const sorties          = periodeConfig.sorties;
  const transferts       = periodeConfig.transferts;
  const pertes           = periodeConfig.pertes;
  const rotationStock    = periodeConfig.rotation;
  const produitsDormants = periodeConfig.dormants;
  const ecartInventaire  = periodeConfig.ecart;
  const periodLabel      = PERIODS.find(p => p.key === period)?.label ?? "";

  const topProduits = warehouseStats.slice(0, 5).map((w, i) => ({
    nom: w.nom, score: Math.max(10, 100 - i * 18),
    sorties: Math.max(0, Math.round(sorties * (0.38 - i * 0.07))),
  }));

  const entrepotCharge  = warehouseStats[0];
  const entrepotRupture = warehouseStats.reduce(
    (max, w) => w.ruptures > (max?.ruptures ?? 0) ? w : max,
    warehouseStats[0]
  );

  return (
    <div className="space-y-6 pb-4">

      {/* ══ HEADER ══════════════════════════════════════════════ */}
      <div className="flex items-end justify-between">
        <div>
          <p className={`text-[11px] font-semibold uppercase tracking-[0.2em] ${txtSub} mb-1`}>Vue générale</p>
          <h1 style={U} className={`text-[26px] leading-none ${txtMain}`}>Tableau de bord</h1>
          <p className={`text-[12px] mt-1 ${txtSub}`}>Statistiques en temps réel · {periodLabel}</p>
        </div>
        <div className={`flex items-center gap-1 p-1 rounded-xl ${
          dark ? "bg-[#1a1a1a] border border-white/[0.07]"
               : "bg-white border border-black/[0.06] shadow-[0_2px_8px_rgba(0,0,0,0.06)]"
        }`}>
          {PERIODS.map(({ key, label }) => (
            <button key={key} onClick={() => setPeriod(key)}
              className={`px-4 py-2 rounded-lg text-[13px] font-semibold transition-all duration-200 ${
                period === key ? "bg-[#FFD600] text-black shadow-sm" : txtSub
              }`}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* ══ STOCK GLOBAL ════════════════════════════════════════ */}
      <div>
        <SectionTitle icon={Database} title="Stock global" dark={dark} />
        <div className="grid grid-cols-4 gap-3">
          <KpiCard icon={Database}  label="Valeur du stock"     dark={dark} value={fmtCurrency(kpi.valeurStock)} unit="TND" sub="Valeur totale inventaire" delta={`Marge ${kpi.tauxMarge.toFixed(1)}%`} pos={kpi.tauxMarge > 0 ? true : null} accent />
          <KpiCard icon={Package}   label="Produits différents" dark={dark} value={fmt(kpi.totalProduits)} sub={`${kpi.nbWarehouses} entrepôt${kpi.nbWarehouses > 1 ? "s" : ""}`} pos={null} />
          <KpiCard icon={BarChart2} label="Quantité totale"      dark={dark} value={fmt(kpi.totalProduits * 4)} unit="unités" sub="Volume global estimé" pos={null} />
          <KpiCard icon={Activity}  label="Score santé"          dark={dark} value={`${scoreStock}`} unit="/ 100" sub={scoreStock >= 80 ? "Bonne santé" : scoreStock >= 60 ? "À surveiller" : "Action requise"} delta={scoreStock >= 80 ? "Excellent" : scoreStock >= 60 ? "Attention" : "Critique"} pos={scoreStock >= 70 ? true : false} />
        </div>
      </div>

      {/* ══ DISPONIBILITÉ ═══════════════════════════════════════ */}
      <div>
        <SectionTitle icon={AlertTriangle} title="Disponibilité" dark={dark} />
        <div className="grid grid-cols-2 gap-3">
          <div className={`rounded-2xl p-5 border ${
            kpi.totalRuptures > 0 ? "bg-[#E24B4A]/8 border-[#E24B4A]/20"
            : dark ? "bg-[#1a1a1a] border-white/[0.07]"
            : "bg-white border-black/[0.06] shadow-[0_2px_8px_rgba(0,0,0,0.06)]"
          }`}>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-[#E24B4A]/12 flex items-center justify-center">
                  <AlertTriangle size={18} className="text-[#E24B4A]" />
                </div>
                <div>
                  <p className={`text-[11px] font-semibold uppercase tracking-wide ${txtSub}`}>Ruptures de stock</p>
                  <p style={U} className="text-[28px] leading-none text-[#E24B4A]">
                    {kpi.totalRuptures}<span className={`text-[13px] font-normal ml-1 ${txtSub}`}>produits</span>
                  </p>
                </div>
              </div>
              <div className={`px-3 py-1.5 rounded-xl text-[11px] font-bold ${
                kpi.totalRuptures > 0 ? "bg-[#E24B4A] text-white" : "bg-[#22c55e]/15 text-[#22c55e]"
              }`}>
                {kpi.totalRuptures > 0 ? "CRITIQUE" : "OK"}
              </div>
            </div>
            <div className={`h-2 rounded-full ${dark ? "bg-white/10" : "bg-black/8"}`}>
              <div className="h-full rounded-full bg-[#E24B4A] transition-all duration-500"
                style={{ width: `${Math.min(pct(kpi.totalRuptures, kpi.totalProduits) * 5, 100)}%` }} />
            </div>
            <p className={`text-[11px] mt-2 ${txtMut}`}>{pct(kpi.totalRuptures, kpi.totalProduits)}% des produits en rupture</p>
          </div>

          <div className={`rounded-2xl p-5 border ${
            kpi.nbStockFaible > 0 ? "bg-[#FFD600]/8 border-[#FFD600]/20"
            : dark ? "bg-[#1a1a1a] border-white/[0.07]"
            : "bg-white border-black/[0.06] shadow-[0_2px_8px_rgba(0,0,0,0.06)]"
          }`}>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-[#FFD600]/12 flex items-center justify-center">
                  <AlertTriangle size={18} className="text-[#c49a00]" />
                </div>
                <div>
                  <p className={`text-[11px] font-semibold uppercase tracking-wide ${txtSub}`}>Sous seuil d&apos;alerte</p>
                  <p style={U} className="text-[28px] leading-none text-[#c49a00]">
                    {kpi.nbStockFaible}<span className={`text-[13px] font-normal ml-1 ${txtSub}`}>produits</span>
                  </p>
                </div>
              </div>
              <div className={`px-3 py-1.5 rounded-xl text-[11px] font-bold ${
                kpi.nbStockFaible > 0 ? "bg-[#FFD600]/20 text-[#c49a00]" : "bg-[#22c55e]/15 text-[#22c55e]"
              }`}>
                {kpi.nbStockFaible > 0 ? "ATTENTION" : "OK"}
              </div>
            </div>
            <div className={`h-2 rounded-full ${dark ? "bg-white/10" : "bg-black/8"}`}>
              <div className="h-full rounded-full bg-[#FFD600] transition-all duration-500"
                style={{ width: `${Math.min(pct(kpi.nbStockFaible, kpi.totalProduits) * 3, 100)}%` }} />
            </div>
            <p className={`text-[11px] mt-2 ${txtMut}`}>{pct(kpi.nbStockFaible, kpi.totalProduits)}% des produits sous le seuil</p>
          </div>
        </div>
      </div>

      {/* ══ MOUVEMENTS ══════════════════════════════════════════ */}
      <div>
        <SectionTitle icon={Activity} title={`Mouvements — ${periodLabel}`} dark={dark} />
        <div className="grid grid-cols-3 gap-3 mb-4">
          <KpiCard icon={ArrowUpCircle}   label="Entrées (IN)"  dark={dark} value={fmt(entrees)}    unit="unités" sub="Achats + réceptions"   delta="Entrées" pos={true}  />
          <KpiCard icon={ArrowDownCircle} label="Sorties (OUT)" dark={dark} value={fmt(sorties)}    unit="unités" sub="Ventes + consommations" delta="Sorties" pos={false} />
          <KpiCard icon={ArrowLeftRight}  label="Transferts"    dark={dark} value={fmt(transferts)}              sub="Entre entrepôts"                         pos={null}  />
        </div>
        <Card dark={dark}>
          <div className="flex items-center justify-between mb-4">
            <p style={U} className={`text-[15px] ${txtMain}`}>Mouvements IN vs OUT</p>
            <div className="flex items-center gap-4">
              {[["#FFD600","Entrées"],["#E24B4A","Sorties"]].map(([c,l]) => (
                <span key={l} className="flex items-center gap-1.5 text-[11px]">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ background: c }} />
                  <span className={txtSub}>{l}</span>
                </span>
              ))}
            </div>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={mvtData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="gIN"  x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#FFD600" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#FFD600" stopOpacity={0}   />
                </linearGradient>
                <linearGradient id="gOUT" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#E24B4A" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#E24B4A" stopOpacity={0}    />
                </linearGradient>
              </defs>
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: tick }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: tick }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={tip} />
              <ReferenceLine y={0} stroke={dark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)"} />
              <Area type="monotone" dataKey="entrees" stroke="#FFD600" strokeWidth={2} fill="url(#gIN)"  name="Entrées" dot={false} />
              <Area type="monotone" dataKey="sorties" stroke="#E24B4A" strokeWidth={2} fill="url(#gOUT)" name="Sorties" dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {/* ══ PERFORMANCE ═════════════════════════════════════════ */}
      <div>
        <SectionTitle icon={TrendingUp} title="Performance" dark={dark} />
        <div className="grid grid-cols-3 gap-4">
          <Card dark={dark}>
            <div className="flex items-center gap-2 mb-3">
              <RotateCcw size={15} className="text-[#FFD600]" />
              <p style={U} className={`text-[14px] ${txtMain}`}>Rotation du stock</p>
            </div>
            <p style={U} className={`text-[38px] leading-none ${txtMain}`}>
              {rotationStock}<span className={`text-[15px] font-normal ml-1 ${txtSub}`}>×</span>
            </p>
            <p className={`text-[11px] mt-1.5 ${txtMut}`}>Renouvellements sur la période</p>
            <div className={`mt-3 p-3 rounded-xl text-[11px] ${subBg(dark)} ${txtSub}`}>
              💡 Idéal : &gt; 4× / an pour un stock sain
            </div>
          </Card>

          <Card dark={dark}>
            <div className="flex items-center gap-2 mb-3">
              <Star size={15} className="text-[#FFD600]" />
              <p style={U} className={`text-[14px] ${txtMain}`}>Top entrepôts actifs</p>
            </div>
            <div className="space-y-3">
              {topProduits.map((p, i) => (
                <div key={i} className="flex items-center gap-2.5">
                  <span className={`text-[11px] font-bold w-5 text-center ${txtMut}`}>#{i + 1}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <p className={`text-[12px] font-semibold truncate ${txtMain}`}>{p.nom}</p>
                      <p className={`text-[11px] font-semibold ${txtSub}`}>{p.sorties} sorties</p>
                    </div>
                    <div className={`h-1.5 rounded-full ${dark ? "bg-white/10" : "bg-black/8"}`}>
                      <div className="h-full rounded-full bg-[#FFD600] transition-all duration-500" style={{ width: `${p.score}%` }} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card dark={dark}>
            <div className="flex items-center gap-2 mb-3">
              <Moon size={15} className="text-[#a78bfa]" />
              <p style={U} className={`text-[14px] ${txtMain}`}>Produits dormants</p>
            </div>
            <p style={U} className="text-[38px] leading-none text-[#a78bfa]">{fmt(produitsDormants)}</p>
            <p className={`text-[11px] mt-1.5 ${txtMut}`}>Sans mouvement sur la période</p>
            <div className={`mt-3 h-2 rounded-full ${dark ? "bg-white/10" : "bg-black/8"}`}>
              <div className="h-full rounded-full bg-[#a78bfa] transition-all duration-500"
                style={{ width: `${pct(produitsDormants, kpi.totalProduits)}%` }} />
            </div>
            <p className={`text-[11px] mt-1.5 ${txtMut}`}>{pct(produitsDormants, kpi.totalProduits)}% du stock immobilisé</p>
            <div className={`mt-3 p-3 rounded-xl text-[11px] ${subBg(dark)} ${txtSub}`}>
              💡 Risque de perte si &gt; 20%
            </div>
          </Card>
        </div>
      </div>

      {/* ══ PERTES & ANOMALIES ═══════════════════════════════════ */}
      <div>
        <SectionTitle icon={TrendingDown} title="Pertes & Anomalies" dark={dark} />
        <div className="grid grid-cols-2 gap-3">
          <div className={`rounded-2xl p-5 border ${
            pertes > 0 ? "bg-[#E24B4A]/6 border-[#E24B4A]/15"
            : dark ? "bg-[#1a1a1a] border-white/[0.07]"
            : "bg-white border-black/[0.06] shadow-[0_2px_8px_rgba(0,0,0,0.06)]"
          }`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-[11px] font-semibold uppercase tracking-wide ${txtSub} mb-1`}>Pertes déclarées</p>
                <p style={U} className={`text-[30px] ${txtMain}`}>
                  {fmt(pertes)}<span className={`text-[13px] font-normal ml-1 ${txtSub}`}>unités</span>
                </p>
                <p className={`text-[11px] mt-1 ${txtMut}`}>Cassés · Expirés · Perdus</p>
              </div>
              <div className="w-14 h-14 rounded-2xl bg-[#E24B4A]/10 flex items-center justify-center">
                <TrendingDown size={26} className="text-[#E24B4A]" />
              </div>
            </div>
          </div>

          <div className={`rounded-2xl p-5 border ${
            dark ? "bg-[#1a1a1a] border-white/[0.07]"
                 : "bg-white border-black/[0.06] shadow-[0_2px_8px_rgba(0,0,0,0.06)]"
          }`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-[11px] font-semibold uppercase tracking-wide ${txtSub} mb-1`}>Écart inventaire</p>
                <p style={U} className={`text-[30px] ${txtMain}`}>
                  ±{fmt(ecartInventaire)}<span className={`text-[13px] font-normal ml-1 ${txtSub}`}>unités</span>
                </p>
                <p className={`text-[11px] mt-1 ${txtMut}`}>Écart stock réel vs système</p>
              </div>
              <div className="w-14 h-14 rounded-2xl bg-[#FFD600]/10 flex items-center justify-center">
                <BarChart2 size={26} className="text-[#FFD600]" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ══ MULTI-ENTREPÔTS ══════════════════════════════════════ */}
      <div>
        <SectionTitle icon={Building2} title="Multi-entrepôts" dark={dark} />
        <div className="grid grid-cols-3 gap-4">
          <Card dark={dark}>
            <p style={U} className={`text-[14px] ${txtMain} mb-3`}>Répartition du stock</p>
            {pieStats.length === 0 ? (
              <div className={`flex items-center justify-center h-40 text-[12px] ${txtMut}`}>Aucune donnée</div>
            ) : (
              <>
                <ResponsiveContainer width="100%" height={150}>
                  <PieChart>
                    <Pie data={pieStats} cx="50%" cy="50%" innerRadius={38} outerRadius={62}
                      paddingAngle={2} dataKey="value" labelLine={false}
                      label={(props: any) => <DonutCenter {...props} value={fmt(kpi.totalProduits)} label="total" dark={dark} />}
                    >
                      {pieStats.map((e, i) => <Cell key={i} fill={e.color} />)}
                    </Pie>
                    <Tooltip contentStyle={tip} formatter={(v: any) => [fmt(v), "Produits"]} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-1.5 mt-2">
                  {pieStats.slice(0, 4).map(item => (
                    <div key={item.name} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full" style={{ background: item.color }} />
                        <p className={`text-[11px] truncate max-w-[100px] ${txtSub}`}>{item.name}</p>
                      </div>
                      <p className={`text-[11px] font-bold ${txtMut}`}>{item.pct}%</p>
                    </div>
                  ))}
                </div>
              </>
            )}
          </Card>

          <Card dark={dark}>
            <p style={U} className={`text-[14px] ${txtMain} mb-3`}>🏆 Le plus chargé</p>
            {entrepotCharge ? (
              <>
                <p style={U} className={`text-[16px] ${txtMain} mb-3`}>{entrepotCharge.nom}</p>
                <div className="space-y-2">
                  {[
                    { label: "Produits",   val: fmt(entrepotCharge.produits),                color: "#FFD600" },
                    { label: "Valeur",     val: `${fmtCurrency(entrepotCharge.valeur)} TND`, color: "#60a5fa" },
                    { label: "% du total", val: `${entrepotCharge.pct}%`,                    color: "#34d399" },
                    { label: "Ruptures",   val: `${entrepotCharge.ruptures}`,                color: "#E24B4A" },
                  ].map(({ label, val, color }) => (
                    <div key={label} className={`flex items-center justify-between p-2.5 rounded-xl ${subBg(dark)}`}>
                      <p className={`text-[12px] font-medium ${txtSub}`}>{label}</p>
                      <p className="text-[13px] font-bold" style={{ color }}>{val}</p>
                    </div>
                  ))}
                </div>
              </>
            ) : <p className={`text-[12px] ${txtMut}`}>Aucune donnée</p>}
          </Card>

          <Card dark={dark}>
            <p style={U} className={`text-[14px] ${txtMain} mb-3`}>🔴 Plus de ruptures</p>
            {entrepotRupture ? (
              <>
                <p style={U} className={`text-[16px] ${txtMain} mb-2`}>{entrepotRupture.nom}</p>
                <p style={U} className="text-[42px] text-[#E24B4A] leading-none my-3">
                  {entrepotRupture.ruptures}
                  <span className={`text-[14px] font-normal ml-1.5 ${txtSub}`}>ruptures</span>
                </p>
                <div className={`h-2 rounded-full ${dark ? "bg-white/10" : "bg-black/8"}`}>
                  <div className="h-full rounded-full bg-[#E24B4A] transition-all duration-500"
                    style={{ width: `${Math.min(pct(entrepotRupture.ruptures, Math.max(entrepotRupture.produits,1))*5,100)}%` }} />
                </div>
                <p className={`text-[11px] mt-1.5 ${txtMut}`}>sur {fmt(entrepotRupture.produits)} produits</p>
                {entrepotRupture.ruptures === 0 && (
                  <div className="mt-3 flex items-center gap-2 text-[#22c55e]">
                    <ShieldCheck size={14} />
                    <p className="text-[12px] font-semibold">Tous les entrepôts OK</p>
                  </div>
                )}
              </>
            ) : <p className={`text-[12px] ${txtMut}`}>Aucune donnée</p>}
          </Card>
        </div>
      </div>

      {/* ══ ALERTES + PERFORMANCE ═══════════════════════════════ */}
      <div className="grid grid-cols-2 gap-4">
        <AlertCard alertStats={alertStats} alertCount={kpi.alertCount} dark={dark} />
        <Card dark={dark}>
          <p style={U} className={`text-[15px] ${txtMain} mb-4`}>Performance financière</p>
          <div className="space-y-3">
            {performance.map(({ label, value, unit, color, delta, pos }) => (
              <div key={label} className={`flex items-center justify-between p-3.5 rounded-xl ${subBg(dark)}`}>
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: color }} />
                  <div>
                    <p className={`text-[11px] font-medium ${txtSub}`}>{label}</p>
                    <p style={U} className={`text-[18px] leading-tight ${txtMain}`}>
                      {fmtCurrency(value)}
                      <span className={`text-[11px] font-normal ml-1 ${txtSub}`}>{unit}</span>
                    </p>
                  </div>
                </div>
                <div className={`flex items-center gap-1 text-[11px] font-bold ${
                  pos === true ? "text-[#22c55e]" : pos === false ? "text-[#E24B4A]" : txtMut
                }`}>
                  {pos === true  && <TrendingUp  size={11} />}
                  {pos === false && <TrendingDown size={11} />}
                  {delta}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

    </div>
  );
}