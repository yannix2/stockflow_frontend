"use client";

import { useState } from "react";
import {
  TrendingUp, TrendingDown, DollarSign, Package, Users,
  AlertTriangle, ShoppingCart, Truck, Clock, BarChart2,
  ChevronRight, RefreshCw,
} from "lucide-react";
import { useCEOKPIs } from "../hooks/useBIData";
import { useDarkMode } from "@/hooks/useDarkMode";

const PERIODS = [
  { label: "7j",     days: 7   },
  { label: "30j",    days: 30  },
  { label: "90j",    days: 90  },
  { label: "6 mois", days: 180 },
  { label: "1 an",   days: 365 },
];

function PeriodFilter({ value, onChange, dark }: {
  value: number; onChange: (d: number) => void; dark: boolean;
}) {
  return (
    <div className={`flex gap-1 p-1 rounded-xl ${dark ? "bg-white/[0.06]" : "bg-black/[0.06]"}`}>
      {PERIODS.map(p => (
        <button key={p.days} onClick={() => onChange(p.days)}
          className={`px-3 py-1.5 rounded-lg text-[12px] font-bold transition-all ${
            value === p.days
              ? "bg-[#FFD600] text-black"
              : dark ? "text-white/60 hover:text-white" : "text-black/60 hover:text-black"
          }`}>
          {p.label}
        </button>
      ))}
    </div>
  );
}

function Badge({ status }: { status: string }) {
  const m: Record<string, string> = {
    ok:      "bg-[#dcfce7] text-[#15803d]",
    warning: "bg-[#fef9c3] text-[#a16207]",
    danger:  "bg-[#fee2e2] text-[#b91c1c]",
    info:    "bg-[#dbeafe] text-[#1d4ed8]",
  };
  const labels: Record<string, string> = {
    ok: "OK", warning: "Attention", danger: "Critique", info: "Info"
  };
  return (
    <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${m[status] || m.info}`}>
      {labels[status] || "Info"}
    </span>
  );
}

function buildKPIs(raw: any) {
  if (!raw) return [];
  const t = raw.tresorerie_couts || {};
  const s = raw.sante_stock || {};
  const a = raw.performance_achats || {};
  const pick = (obj: any) => ({
    value: obj?.value ?? null, status: obj?.status || "info",
    change: obj?.change_pct ?? undefined,
    interp: obj?.interpretation, decision: obj?.decision,
    budget: obj?.budget_total, depenses: obj?.depenses, restant: obj?.restant,
  });
  return [
    { id:"V1",  label:"Stock immobilisé",    unit:"TND",      icon:DollarSign,   ...pick(t.kpi_1_stock_immobilise)  },
    { id:"V2",  label:"Coût de détention",   unit:"TND/mois", icon:DollarSign,   ...pick(t.kpi_2_cout_detention)    },
    { id:"V3",  label:"Dépenses achats",     unit:"TND",      icon:ShoppingCart, ...pick(t.kpi_3_depenses_achats)   },
    { id:"V4",  label:"Budget consommé",     unit:"%",        icon:BarChart2,    ...pick(t.kpi_4_budget_consomme)   },
    { id:"V5",  label:"Rotation stock",      unit:"rot./mois",icon:Package,      ...pick(s.kpi_5_rotation_stock)    },
    { id:"V6",  label:"Taux de rupture",     unit:"%",        icon:AlertTriangle,...pick(s.kpi_6_taux_rupture)      },
    { id:"V7",  label:"Couverture stock",    unit:"jours",    icon:Clock,        ...pick(s.kpi_7_couverture_stock)  },
    { id:"V8",  label:"Alertes actives",     unit:"%",        icon:AlertTriangle,...pick(s.kpi_8_alertes_actives)   },
    { id:"V9",  label:"Taux de service",     unit:"%",        icon:Truck,        ...pick(a.kpi_9_taux_service)      },
    { id:"V10", label:"Délai livraison",     unit:"jours",    icon:Clock,        ...pick(a.kpi_10_delai_livraison)  },
    { id:"V11", label:"Cmdes en retard",     unit:"%",        icon:AlertTriangle,...pick(a.kpi_11_commandes_retard) },
    { id:"V12", label:"Concentration fourn.",unit:"%",        icon:Users,        ...pick(a.kpi_12_concentration_fournisseurs) },
  ];
}

const SECTIONS = [
  { title: "Trésorerie & Coûts",           ids: ["V1","V2","V3","V4"] },
  { title: "Santé du Stock",               ids: ["V5","V6","V7","V8"] },
  { title: "Performance Achats & Fourni.", ids: ["V9","V10","V11","V12"] },
];

function KPICard({ kpi, dark }: { kpi: any; dark: boolean }) {
  const [open, setOpen] = useState(false);
  const Icon = kpi.icon;
  const sc: Record<string,string> = {
    ok:"#22c55e", warning:"#f59e0b", danger:"#ef4444", info:"#3b82f6"
  };
  const color = sc[kpi.status] || "#6b7280";
  const card  = dark
    ? "bg-white/[0.04] border border-white/[0.07]"
    : "bg-white border border-black/[0.06] shadow-sm";
  const txt   = dark ? "text-white"    : "text-[#111]";
  const sub   = dark ? "text-white/50" : "text-black/50";

  return (
    <div className={`${card} rounded-2xl p-4 flex flex-col gap-3`}
      style={{ borderLeft: `3px solid ${color}` }}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#FFD600]/10 flex items-center justify-center">
            <Icon size={14} className="text-[#FFD600]" />
          </div>
          <div>
            <p className={`text-[9px] font-black uppercase tracking-wider ${sub}`}>
              KPI-{kpi.id}
            </p>
            <p className={`text-[12px] font-bold ${txt}`}>{kpi.label}</p>
          </div>
        </div>
        <Badge status={kpi.status} />
      </div>

      <div className="flex items-end gap-2">
        <span className={`text-[22px] font-black leading-none ${txt}`}>
          {kpi.value !== null && kpi.value !== undefined
            ? typeof kpi.value === "number"
              ? kpi.value >= 1000 ? kpi.value.toLocaleString("fr-TN")
                : kpi.value % 1 !== 0 ? kpi.value.toFixed(1) : kpi.value
              : kpi.value
            : "—"}
        </span>
        <span className={`text-[11px] mb-0.5 ${sub}`}>{kpi.unit}</span>
        {kpi.change !== undefined && kpi.change !== null && (
          <div className="ml-auto flex items-center gap-1"
            style={{ color: kpi.change > 0 ? "#ef4444" : "#22c55e" }}>
            {kpi.change > 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
            <span className="text-[11px] font-bold">{Math.abs(kpi.change)}%</span>
          </div>
        )}
      </div>

      {kpi.budget && (
        <div>
          <div className={`h-1.5 rounded-full ${dark ? "bg-white/10" : "bg-black/10"}`}>
            <div className="h-full rounded-full transition-all"
              style={{ width: `${Math.min(100, kpi.value || 0)}%`, background: color }} />
          </div>
          <div className={`flex justify-between text-[10px] mt-1 ${sub}`}>
            <span>{kpi.depenses?.toLocaleString("fr-TN")} dépensés</span>
            <span>{kpi.restant?.toLocaleString("fr-TN")} restants</span>
          </div>
        </div>
      )}

      {(kpi.interp || kpi.decision) && (
        <button onClick={() => setOpen(o => !o)}
          className={`flex items-center gap-1.5 text-[11px] font-semibold ${sub} hover:opacity-70`}>
          <ChevronRight size={12}
            style={{ transform: open ? "rotate(90deg)" : "none", transition: "0.2s" }} />
          {open ? "Masquer" : "Aide à la décision"}
        </button>
      )}

      {open && (
        <div className={`rounded-xl p-3 flex flex-col gap-2 ${
          dark ? "bg-white/[0.04]" : "bg-black/[0.03]"
        }`}>
          {kpi.interp && (
            <p className={`text-[11px] leading-relaxed ${sub}`}>📊 {kpi.interp}</p>
          )}
          {kpi.decision && (
            <div className="rounded-lg p-2.5"
              style={{ background: color + "15", border: `1px solid ${color}30` }}>
              <p className={`text-[11px] font-semibold ${txt}`}>✅ {kpi.decision}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function CEOKPIsPage() {
  const dark = useDarkMode();
  const [period, setPeriod] = useState(30);
  const { data: rawData, loading, error, reload } = useCEOKPIs(period);

  const txt = dark ? "text-white"    : "text-[#111]";
  const sub = dark ? "text-white/50" : "text-black/50";

  const kpis    = buildKPIs(rawData);
  const danger  = kpis.filter(k => k.status === "danger").length;
  const warning = kpis.filter(k => k.status === "warning").length;
  const ok      = kpis.filter(k => k.status === "ok").length;
  const total   = kpis.filter(k => k.status !== "info").length || 1;
  const score   = Math.round(((ok*100)+(warning*50))/total);
  const sc      = score >= 75 ? "#22c55e" : score >= 50 ? "#f59e0b" : "#ef4444";

  return (
    <div className="space-y-6 pb-6">

      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <p className={`text-[11px] font-bold uppercase tracking-[0.2em] ${sub} mb-1`}>
            BI · KPIs CEO
          </p>
          <h1 className={`text-[26px] font-black leading-none ${txt}`}>
            Indicateurs Décisionnels
          </h1>
          <p className={`text-[12px] mt-1 ${sub}`}>
            {(rawData as any)?.meta?.periode} · Données réelles
          </p>
        </div>
        <div className="flex items-center gap-3">
          <PeriodFilter value={period} onChange={setPeriod} dark={dark} />
          <button onClick={reload}
            className="flex items-center gap-2 bg-[#FFD600] text-black px-4 py-2 rounded-xl text-[12px] font-bold">
            <RefreshCw size={13} /> Actualiser
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center h-[40vh] gap-4">
          <div className="w-9 h-9 border-2 border-[#FFD600] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : error ? (
        <div className="bg-red-50 border border-red-200 rounded-2xl px-8 py-6 text-center">
          <p className="text-red-600 font-bold mb-3">{error}</p>
          <button onClick={reload}
            className="bg-[#111] text-white px-5 py-2 rounded-xl text-[12px] font-bold">
            Réessayer
          </button>
        </div>
      ) : (
        <>
          {/* Score global */}
          <div className="bg-[#111] rounded-2xl p-5 flex items-center gap-6">
            <div className="text-center min-w-[80px]">
              <div className="text-[44px] font-black leading-none" style={{ color: sc }}>
                {score}
              </div>
              <div className="text-[11px] text-white/40 uppercase">/100</div>
            </div>
            <div className="flex-1">
              <p className="text-[#FFD600] text-[12px] font-black uppercase tracking-wider mb-1">
                Score de santé global
              </p>
              <p className="text-white/50 text-[12px] mb-3">
                {kpis.length} indicateurs ·{" "}
                {PERIODS.find(p => p.days === period)?.label}
              </p>
              <div className="flex gap-4">
                {[
                  { l:"OK", n:ok, c:"#22c55e" },
                  { l:"Attention", n:warning, c:"#f59e0b" },
                  { l:"Critique", n:danger, c:"#ef4444" }
                ].map(s => (
                  <div key={s.l} className="flex items-center gap-1.5">
                    <div className="w-2 h-2 rounded-full" style={{ background: s.c }} />
                    <span className="text-[11px] text-white/50">{s.n} {s.l}</span>
                  </div>
                ))}
              </div>
            </div>
            <svg width={80} height={80}>
              <circle cx={40} cy={40} r={32} fill="none"
                stroke="rgba(255,255,255,0.1)" strokeWidth={6} />
              <circle cx={40} cy={40} r={32} fill="none"
                stroke={sc} strokeWidth={6}
                strokeDasharray={`${score*2.01} 201`} strokeLinecap="round"
                transform="rotate(-90 40 40)" />
            </svg>
          </div>

          {/* KPI Sections */}
          {SECTIONS.map(section => (
            <div key={section.title}>
              <p className={`text-[11px] font-black uppercase tracking-[0.15em] ${sub} mb-3`}>
                {section.title}
              </p>
              <div className="grid grid-cols-4 gap-3">
                {kpis.filter(k => section.ids.includes(k.id)).map(kpi => (
                  <KPICard key={kpi.id} kpi={kpi} dark={dark} />
                ))}
              </div>
            </div>
          ))}
        </>
      )}
    </div>
  );
}