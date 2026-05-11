"use client";

import { useState } from "react";
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line,
  ComposedChart, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell,
} from "recharts";
import {
  ShoppingCart, Package, Users, AlertTriangle,
  BarChart2, Brain, RefreshCw, TrendingUp,
  ArrowUpRight, ArrowDownRight, Star,
  DollarSign, Warehouse,
} from "lucide-react";
import {
  useBIDashboard, useTopProducts,
  useTopWarehouses, useSalesKPIs,
} from "./hooks/useBIData";
import { useDarkMode } from "@/hooks/useDarkMode";
import { useCurrentUser } from "@/hooks/useAuth";

const PERIODS = [
  { label:"7j",     days:7   },
  { label:"30j",    days:30  },
  { label:"90j",    days:90  },
  { label:"6 mois", days:180 },
  { label:"1 an",   days:365 },
];

const CEO_ROLES = ["COMPANY_CEO"];

// ── Helpers ─────────────────────────────────────────────────
function PeriodFilter({ value, onChange, dark }: {
  value:number; onChange:(d:number)=>void; dark:boolean
}) {
  return (
    <div className={`flex gap-1 p-1 rounded-xl ${dark?"bg-white/[0.06]":"bg-black/[0.06]"}`}>
      {PERIODS.map(p => (
        <button key={p.days} onClick={() => onChange(p.days)}
          className={`px-3 py-1.5 rounded-lg text-[12px] font-bold transition-all ${
            value===p.days
              ? "bg-[#FFD600] text-black"
              : dark?"text-white/60 hover:text-white":"text-black/60 hover:text-black"
          }`}>{p.label}</button>
      ))}
    </div>
  );
}

function Spinner({ dark }: { dark:boolean }) {
  return (
    <div className="flex flex-col items-center justify-center h-[40vh] gap-4">
      <div className="w-9 h-9 border-2 border-[#FFD600] border-t-transparent rounded-full animate-spin" />
      <p className={`text-[13px] font-semibold ${dark?"text-white/50":"text-black/50"}`}>
        Chargement...
      </p>
    </div>
  );
}

function TT({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[#111] rounded-xl px-4 py-3 shadow-xl">
      <p className="text-[11px] text-white/40 mb-1">{label}</p>
      {payload.map((p:any,i:number) => (
        <p key={i} className="text-[12px] font-bold" style={{color:p.color||"#FFD600"}}>
          {p.name}: {typeof p.value==="number"
            ? p.value.toLocaleString("fr-TN") : p.value??"—"}
        </p>
      ))}
    </div>
  );
}

function Badge({ status }: { status:string }) {
  const m: Record<string,string> = {
    ok:"bg-[#dcfce7] text-[#15803d]",
    warning:"bg-[#fef9c3] text-[#a16207]",
    danger:"bg-[#fee2e2] text-[#b91c1c]",
    info:"bg-[#dbeafe] text-[#1d4ed8]",
  };
  const l: Record<string,string> = {
    ok:"OK", warning:"Attention", danger:"Critique", info:"Info"
  };
  return (
    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${m[status]||m.info}`}>
      {l[status]||"Info"}
    </span>
  );
}

function KPICard({ label, value, unit, change, sub, accent, icon:Icon, dark }: any) {
  const bg  = accent ? "bg-[#FFD600]"
    : dark ? "bg-white/[0.04] border border-white/[0.07]"
           : "bg-white border border-black/[0.06] shadow-sm";
  const tc  = accent?"text-black":dark?"text-white":"text-[#111]";
  const sc  = accent?"text-black/50":dark?"text-white/50":"text-black/50";
  const ic  = accent?"bg-black/10":"bg-[#FFD600]/10";
  const ic2 = accent?"text-black":"text-[#FFD600]";
  return (
    <div className={`${bg} rounded-2xl p-5 flex flex-col gap-3`}>
      <div className="flex items-center justify-between">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${ic}`}>
          <Icon size={16} className={ic2} />
        </div>
        {change!==undefined && change!==null && (
          <span className={`text-[11px] font-bold ${
            accent?"text-black":change>0?"text-[#22c55e]":"text-[#ef4444]"
          }`}>{change>0?"▲":"▼"} {Math.abs(change)}%</span>
        )}
      </div>
      <div>
        <p className={`text-[10px] uppercase tracking-[0.1em] font-bold ${sc} mb-1`}>{label}</p>
        <p className={`text-[24px] font-black leading-none ${tc}`}>
          {value!==null&&value!==undefined
            ? typeof value==="number"
              ? value>=1000 ? value.toLocaleString("fr-TN")
                : value%1!==0 ? value.toFixed(1) : value
              : value
            : "—"}
          <span className={`text-[12px] font-normal ml-1 ${sc}`}>{unit}</span>
        </p>
        {sub && <p className={`text-[11px] mt-1 ${sc}`}>{sub}</p>}
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
export default function BIPage() {
  const dark          = useDarkMode();
  const { data: user }= useCurrentUser();
  const userRole      = user?.role || "";
  const isCEO         = CEO_ROLES.includes(userRole);

  const [period, setPeriod] = useState(30);

  // Tabs selon rôle
  type TabId = "top_produits"|"ventes"|"achats"|"fournisseurs"|"previsions";
  const ALL_TABS: { id:TabId; label:string; ceoOnly:boolean }[] = [
    { id:"top_produits", label:"Top Produits",  ceoOnly:false },
    { id:"ventes",       label:"Ventes",        ceoOnly:false },
    { id:"achats",       label:"Achats",        ceoOnly:true  },
    { id:"fournisseurs", label:"Fournisseurs",  ceoOnly:true  },
    { id:"previsions",   label:"Prévisions ML", ceoOnly:true  },
  ];
  const TABS = ALL_TABS.filter(t => !t.ceoOnly || isCEO);
  const [tab, setTab] = useState<TabId>(TABS[0].id);

  const txt  = dark?"text-white":"text-[#111]";
  const sub  = dark?"text-white/50":"text-black/50";
  const card = dark
    ? "bg-white/[0.04] border border-white/[0.07]"
    : "bg-white border border-black/[0.06] shadow-sm";
  const tick = dark?"rgba(255,255,255,0.4)":"rgba(0,0,0,0.4)";
  const tip  = {
    backgroundColor:dark?"#1a1a1a":"#fff",
    border:`1px solid ${dark?"rgba(255,255,255,0.1)":"rgba(0,0,0,0.08)"}`,
    color:dark?"#fff":"#111", borderRadius:10, fontSize:12,
  };
  const divC = dark?"border-white/[0.06]":"border-black/[0.06]";

  // ── Hooks data ───────────────────────────────────────────
  const months = Math.max(1, Math.ceil(period/30));
  const { kpisData, purchaseData, supplierData, forecastData,
    loading:loadBI, reload:reloadBI } = useBIDashboard(period);
  const { data:productsData, loading:loadProd, reload:reloadProd } = useTopProducts(period, 10);
  const { data:warehousesData, loading:loadWH, reload:reloadWH }   = useTopWarehouses(period);
  const { data:salesData, loading:loadSales, reload:reloadSales }  = useSalesKPIs(period);

  const loading = loadBI || loadProd || loadWH || loadSales;

  function reload() {
    reloadBI(); reloadProd(); reloadWH(); reloadSales();
  }

  // ── Data extracts ────────────────────────────────────────
  const kpis      = (kpisData     as any)?.kpis || {};
  const monthly   = (purchaseData as any)?.monthly_spending || [];
  const statuses  = (purchaseData as any)?.status_distribution || [];
  const suppliers = (supplierData as any)?.supplier_performance || [];
  const historical= (forecastData as any)?.historical || [];
  const forecast  = (forecastData as any)?.forecast || [];
  const products  = (productsData as any)?.top_products || [];
  const warehouses= (warehousesData as any)?.warehouses || [];
  const caMarges  = (salesData    as any)?.ca_marges || {};
  const topProd   = (salesData    as any)?.top_produits?.produits || [];
  const tendances = (salesData    as any)?.tendances || [];
  const topClients= (salesData    as any)?.clients?.kpi_v10_top_clients?.clients || [];

  const maxCA     = Math.max(...topProd.map((p:any) => p.ca_tnd||0), 1);
  const totalCA   = warehouses.reduce((s:number,w:any) => s+(w.ca_sorties_tnd||0), 0);

  const statusColors: Record<string,string> = {
    recue:"#22c55e", en_livraison:"#3b82f6", en_attente:"#f59e0b",
    confirmee:"#6366f1", annulee:"#ef4444",
    attente_livreur:"#14b8a6", refusee:"#e11d48",
  };

  const chartForecast = [
    ...historical.map((h:any) => ({
      m:h.month?.slice(5,7)+"/"+h.month?.slice(2,4), hist:h.value, prev:h.value,
    })),
    ...forecast.map((f:any) => ({
      m:f.month_label, prev:f.predicted_value, low:f.lower_bound, high:f.upper_bound,
    })),
  ];

  const totalCmdes   = monthly.reduce((s:number,m:any) => s+(m.count||0), 0);
  const avgMontant   = monthly.length>0
    ? Math.round(monthly.reduce((s:number,m:any) => s+(m.avg_order||0),0)/monthly.length) : 0;

  return (
    <div className="space-y-6 pb-6">

      {/* ── Header ── */}
      <div className="flex items-end justify-between">
        <div>
          <p className={`text-[11px] font-bold uppercase tracking-[0.2em] ${sub} mb-1`}>
            {isCEO ? "Business Intelligence · CEO" : "Analytics · " + userRole}
          </p>
          <h1 className={`text-[26px] font-black leading-none ${txt}`}>Analytics</h1>
          <p className={`text-[12px] mt-1 ${sub}`}>
            {(kpisData as any)?.period?.current_month} · Données réelles
          </p>
        </div>
        <div className="flex items-center gap-3">
          <PeriodFilter value={period} onChange={setPeriod} dark={dark} />
          <button onClick={reload}
            className="flex items-center gap-2 bg-[#FFD600] text-black px-4 py-2 rounded-xl text-[12px] font-bold hover:bg-yellow-300 transition-colors">
            <RefreshCw size={13} className={loading?"animate-spin":""} /> Actualiser
          </button>
        </div>
      </div>

      {/* ── KPI Cards ── */}
      <div className="grid grid-cols-4 gap-4">
        <KPICard label="Dépenses achats" icon={ShoppingCart} accent dark={dark}
          value={kpis.total_spent?.value} unit="TND"
          change={kpis.total_spent?.change_pct}
          sub={`Période : ${PERIODS.find(p=>p.days===period)?.label}`} />
        <KPICard label="Valeur stock" icon={Package} dark={dark}
          value={kpis.stock_value?.value} unit="TND"
          sub={`${kpis.total_products?.value??"—"} produits`} />
        <KPICard label="Fournisseurs actifs" icon={Users} dark={dark}
          value={kpis.active_suppliers?.value} unit=""
          sub={`${kpis.orders_count?.pending??0} en attente`} />
        <KPICard label="Alertes stock" icon={AlertTriangle} dark={dark}
          value={kpis.low_stock_alerts?.value} unit=""
          sub={kpis.low_stock_alerts?.severity==="warning"
            ?"⚠ Requiert attention":"✓ Stock sain"} />
      </div>

      {/* ── Tabs ── */}
      <div className="flex items-center justify-between">
        <div className={`flex gap-1 p-1 rounded-xl ${dark?"bg-white/[0.06]":"bg-black/[0.06]"}`}>
          {TABS.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`px-4 py-2 rounded-lg text-[12px] font-bold transition-all ${
                tab===t.id
                  ? dark?"bg-white text-black":"bg-[#111] text-white"
                  : dark?"text-white/60 hover:text-white":"text-black/60 hover:text-black"
              }`}>{t.label}</button>
          ))}
        </div>
        <span className={`text-[12px] font-semibold ${sub}`}>
          Période : <span className={`font-bold ${txt}`}>
            {PERIODS.find(p=>p.days===period)?.label}
          </span>
        </span>
      </div>

      {loading ? <Spinner dark={dark} /> : (
        <>
          {/* ══ TAB TOP PRODUITS ══════════════════════════════ */}
          {tab==="top_produits" && (
            <div className="space-y-4">
              {/* Entrepôts + Produits */}
              <div className="grid grid-cols-3 gap-4">

                {/* Top entrepôts */}
                <div className={`${card} rounded-2xl p-5`}>
                  <div className="flex items-center gap-2 mb-4">
                    <div className="w-7 h-7 rounded-lg bg-[#dbeafe] flex items-center justify-center">
                      <Warehouse size={13} className="text-[#3b82f6]" />
                    </div>
                    <p className={`text-[13px] font-bold ${txt}`}>Performance entrepôts</p>
                  </div>
                  {warehouses.length===0
                    ? <p className={`text-[12px] ${sub}`}>Aucune donnée</p>
                    : warehouses.slice(0,5).map((wh:any) => {
                      const partCA = totalCA>0?(wh.ca_sorties_tnd/totalCA)*100:0;
                      return (
                        <div key={wh.warehouse_id} className={`flex items-center gap-3 py-2.5 border-b ${divC} last:border-0`}>
                          <div className="w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-black flex-shrink-0"
                            style={{ background:wh.rank===1?"#FFD600":"#111",
                              color:wh.rank===1?"#111":"#fff" }}>
                            {wh.rank===1?"★":wh.rank}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className={`text-[12px] font-bold ${txt} truncate`}>{wh.name}</p>
                            <div className={`h-1 rounded-full mt-1 ${dark?"bg-white/10":"bg-black/10"}`}>
                              <div className="h-full rounded-full"
                                style={{ width:`${Math.min(100,partCA)}%`,
                                  background:wh.rank===1?"#FFD600":"#111" }} />
                            </div>
                          </div>
                          <div className="text-right flex-shrink-0">
                            <p className={`text-[11px] font-black ${txt}`}>
                              {(wh.ca_sorties_tnd/1000).toFixed(1)}k
                            </p>
                            <Badge status={wh.status} />
                          </div>
                        </div>
                      );
                    })}
                </div>

                {/* Top produits table */}
                <div className={`col-span-2 ${card} rounded-2xl p-5`}>
                  <div className="flex items-center gap-2 mb-4">
                    <div className="w-7 h-7 rounded-lg bg-[#FFD600]/10 flex items-center justify-center">
                      <Package size={13} className="text-[#FFD600]" />
                    </div>
                    <p className={`text-[13px] font-bold ${txt}`}>
                      Top {products.length} produits les plus sortis
                    </p>
                  </div>
                  {products.length===0
                    ? <p className={`text-[12px] ${sub}`}>Aucun mouvement sur cette période</p>
                    : (
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead>
                            <tr className={`border-b ${divC}`}>
                              {["#","Produit","Cat.","Qté sortie","Stock","Couverture","Statut"].map(h => (
                                <th key={h} className={`text-left py-2 px-2 text-[10px] font-black uppercase tracking-wider ${sub}`}>{h}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {products.map((p:any) => (
                              <tr key={p.product_id} className={`border-b ${divC}`}>
                                <td className="py-2.5 px-2">
                                  <div className="w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-black"
                                    style={{ background:p.rank<=3?"#FFD600":dark?"rgba(255,255,255,0.1)":"rgba(0,0,0,0.08)",
                                      color:p.rank<=3?"#111":dark?"#fff":"#111" }}>
                                    {p.rank<=3 ? <Star size={8} fill="#111" /> : p.rank}
                                  </div>
                                </td>
                                <td className="py-2.5 px-2">
                                  <p className={`text-[12px] font-bold ${txt} whitespace-nowrap`}>{p.name}</p>
                                  <code className={`text-[10px] ${sub}`}>{p.reference}</code>
                                </td>
                                <td className="py-2.5 px-2">
                                  <span className="bg-[#dbeafe] text-[#0369a1] text-[10px] font-semibold px-1.5 py-0.5 rounded-full">
                                    {p.category||"—"}
                                  </span>
                                </td>
                                <td className="py-2.5 px-2">
                                  <div className="flex items-center gap-1.5">
                                    <div className={`w-8 h-1 rounded-full ${dark?"bg-white/10":"bg-black/10"}`}>
                                      <div className="h-full rounded-full bg-[#FFD600]"
                                        style={{ width:`${Math.min(100,(p.total_qty_sortie/(products[0]?.total_qty_sortie||1))*100)}%` }} />
                                    </div>
                                    <span className={`text-[11px] font-bold ${txt}`}>{p.total_qty_sortie}</span>
                                  </div>
                                </td>
                                <td className="py-2.5 px-2">
                                  <span className={`text-[12px] font-bold ${(p.stock_disponible||0)<30?"text-[#ef4444]":txt}`}>
                                    {p.stock_disponible??"—"}
                                  </span>
                                </td>
                                <td className="py-2.5 px-2">
                                  <span className="text-[11px] font-black px-2 py-0.5 rounded-full"
                                    style={{
                                      background:p.couverture_jours<7?"#fee2e2":p.couverture_jours<15?"#fef9c3":"#dcfce7",
                                      color:p.couverture_jours<7?"#b91c1c":p.couverture_jours<15?"#a16207":"#15803d",
                                    }}>
                                    {p.couverture_jours===999?"∞":`${p.couverture_jours}j`}
                                  </span>
                                </td>
                                <td className="py-2.5 px-2"><Badge status={p.status} /></td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                </div>
              </div>
            </div>
          )}

          {/* ══ TAB VENTES ════════════════════════════════════ */}
          {tab==="ventes" && (
            <div className="space-y-4">
              {/* KPIs ventes */}
              <div className="grid grid-cols-4 gap-4">
                <KPICard id="V1" label="CA période" icon={DollarSign} accent dark={dark}
                  value={caMarges.kpi_v1_ca_mois?.value} unit="TND"
                  change={caMarges.kpi_v1_ca_mois?.change_pct}
                  sub={`${caMarges.kpi_v1_ca_mois?.nb_commandes??"—"} ventes`} />
                <KPICard id="V2" label="Marge brute" icon={TrendingUp} dark={dark}
                  value={caMarges.kpi_v2_marge_brute?.marge_pct} unit="%"
                  sub={`${(caMarges.kpi_v2_marge_brute?.value||0).toLocaleString("fr-TN")} TND`} />
                <KPICard id="V3" label="Panier moyen" icon={ShoppingCart} dark={dark}
                  value={caMarges.kpi_v3_panier_moyen?.value} unit="TND"
                  change={caMarges.kpi_v3_panier_moyen?.change_pct} />
                <KPICard id="V4" label="Taux transf." icon={BarChart2} dark={dark}
                  value={caMarges.kpi_v4_taux_transformation?.value} unit="%"
                  sub={`${caMarges.kpi_v4_taux_transformation?.nb_confirmees??"—"} confirmées`} />
              </div>

              <div className="grid grid-cols-2 gap-4">
                {/* CA Tendances */}
                {tendances.length>0 && (
                  <div className="bg-[#111] rounded-2xl p-5">
                    <p className="text-[10px] text-white/40 uppercase mb-1">CA & Marge</p>
                    <p className="text-[14px] font-black text-white mb-4">Évolution mensuelle</p>
                    <ResponsiveContainer width="100%" height={200}>
                      <ComposedChart data={tendances}>
                        <defs>
                          <linearGradient id="caG" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#FFD600" stopOpacity={0.25} />
                            <stop offset="95%" stopColor="#FFD600" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                        <XAxis dataKey="month_label" tick={{fontSize:10,fill:"rgba(255,255,255,0.35)"}} axisLine={false} tickLine={false} />
                        <YAxis tick={{fontSize:9,fill:"rgba(255,255,255,0.35)"}} axisLine={false} tickLine={false}
                          tickFormatter={v=>`${(v/1000).toFixed(0)}k`} />
                        <Tooltip contentStyle={{backgroundColor:"#1a1a1a",border:"1px solid rgba(255,255,255,0.1)",color:"#fff",borderRadius:10,fontSize:12}} />
                        <Area type="monotone" dataKey="ca" name="CA TND"
                          stroke="#FFD600" strokeWidth={2.5} fill="url(#caG)" dot={false} />
                        <Line type="monotone" dataKey="marge_pct" name="Marge %"
                          stroke="#22c55e" strokeWidth={1.5} strokeDasharray="4 3" dot={false} />
                      </ComposedChart>
                    </ResponsiveContainer>
                  </div>
                )}

                {/* Top produits vendus */}
                <div className={`${card} rounded-2xl p-5`}>
                  <p className={`text-[13px] font-bold ${txt} mb-4`}>Top produits vendus</p>
                  {topProd.length===0
                    ? <p className={`text-[12px] ${sub}`}>Aucune vente confirmée</p>
                    : topProd.slice(0,5).map((p:any,i:number) => (
                      <div key={i} className={`flex items-center gap-3 py-2.5 border-b ${divC} last:border-0`}>
                        <div className="w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-black flex-shrink-0"
                          style={{ background:i<3?"#FFD600":dark?"rgba(255,255,255,0.1)":"rgba(0,0,0,0.08)",
                            color:i<3?"#111":dark?"#fff":"#111" }}>
                          {i<3?<Star size={8} fill="#111"/>:i+1}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className={`text-[12px] font-bold ${txt} truncate`}>{p.name}</p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <div className={`flex-1 h-1 rounded-full ${dark?"bg-white/10":"bg-black/10"}`}>
                              <div className="h-full rounded-full bg-[#FFD600]"
                                style={{ width:`${Math.min(100,(p.ca_tnd/maxCA)*100)}%` }} />
                            </div>
                          </div>
                        </div>
                        <div className="text-right flex-shrink-0">
                          <p className={`text-[11px] font-black ${txt}`}>
                            {p.ca_tnd?.toLocaleString("fr-TN")} TND
                          </p>
                          <p className={`text-[10px] font-bold ${
                            p.marge_pct>=30?"text-[#22c55e]":p.marge_pct>=15?"text-[#f59e0b]":"text-[#ef4444]"
                          }`}>{p.marge_pct?.toFixed(1)}% marge</p>
                        </div>
                      </div>
                    ))}
                </div>
              </div>

              {/* Top clients */}
              {topClients.length>0 && (
                <div className={`${card} rounded-2xl p-5`}>
                  <p className={`text-[13px] font-bold ${txt} mb-4`}>Top clients</p>
                  <div className="grid grid-cols-3 gap-3">
                    {topClients.slice(0,3).map((c:any,i:number) => (
                      <div key={i} className={`rounded-xl p-4 ${
                        i===0?"bg-[#FFD600]":dark?"bg-white/[0.04] border border-white/[0.07]":"bg-black/[0.03] border border-black/[0.06]"
                      }`}>
                        <p className={`text-[14px] font-black mb-1 ${i===0?"text-black":txt}`}>
                          {i===0?"★":`#${i+1}`} {c.name}
                        </p>
                        <p className={`text-[11px] ${i===0?"text-black/50":sub}`}>
                          {c.nb_commandes} ventes
                        </p>
                        <p className={`text-[16px] font-black mt-2 ${i===0?"text-black":txt}`}>
                          {c.ca_tnd?.toLocaleString("fr-TN")}
                          <span className={`text-[11px] font-normal ml-1 ${i===0?"text-black/50":sub}`}>TND</span>
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ══ TAB ACHATS (CEO only) ═════════════════════════ */}
          {tab==="achats" && isCEO && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <div className={`col-span-2 ${card} rounded-2xl p-5`}>
                  <p className={`text-[14px] font-bold ${txt} mb-4`}>Évolution des dépenses</p>
                  {monthly.length===0
                    ? <p className={`text-[13px] ${sub}`}>Aucune donnée</p>
                    : (
                      <ResponsiveContainer width="100%" height={220}>
                        <AreaChart data={monthly}>
                          <defs>
                            <linearGradient id="ag" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#FFD600" stopOpacity={0.3} />
                              <stop offset="95%" stopColor="#FFD600" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke={dark?"rgba(255,255,255,0.06)":"rgba(0,0,0,0.06)"} />
                          <XAxis dataKey="month_label" tick={{fontSize:11,fill:tick}} axisLine={false} tickLine={false} />
                          <YAxis tick={{fontSize:10,fill:tick}} axisLine={false} tickLine={false}
                            tickFormatter={v=>`${(v/1000).toFixed(0)}k`} />
                          <Tooltip contentStyle={tip} />
                          <Area type="monotone" dataKey="total" name="Dépenses TND"
                            stroke="#FFD600" strokeWidth={2.5} fill="url(#ag)"
                            dot={{r:4,fill:"#FFD600",stroke:dark?"#1a1a1a":"#fff",strokeWidth:2}} />
                        </AreaChart>
                      </ResponsiveContainer>
                    )}
                </div>
                <div className={`${card} rounded-2xl p-5`}>
                  <p className={`text-[14px] font-bold ${txt} mb-4`}>Statuts commandes</p>
                  {statuses.length===0
                    ? <p className={`text-[13px] ${sub}`}>Aucune donnée</p>
                    : (
                      <>
                        <ResponsiveContainer width="100%" height={130}>
                          <PieChart>
                            <Pie data={statuses} dataKey="count" nameKey="status"
                              cx="50%" cy="50%" outerRadius={55} innerRadius={30} paddingAngle={3}>
                              {statuses.map((s:any,i:number) => (
                                <Cell key={i} fill={statusColors[s.status]||"#6b7280"} />
                              ))}
                            </Pie>
                            <Tooltip contentStyle={tip} />
                          </PieChart>
                        </ResponsiveContainer>
                        {statuses.map((s:any) => (
                          <div key={s.status} className="flex items-center justify-between py-1.5">
                            <div className="flex items-center gap-2">
                              <div className="w-2 h-2 rounded-full" style={{background:statusColors[s.status]||"#6b7280"}} />
                              <span className={`text-[11px] ${sub}`}>{s.status}</span>
                            </div>
                            <span className={`text-[12px] font-bold ${txt}`}>{s.count}</span>
                          </div>
                        ))}
                      </>
                    )}
                </div>
              </div>

              {/* Nb commandes + Montant moyen */}
              {monthly.length>0 && (
                <div className="grid grid-cols-2 gap-4">
                  <div className={`${card} rounded-2xl p-5`}>
                    <div className="flex items-center justify-between mb-1">
                      <p className={`text-[14px] font-bold ${txt}`}>Nombre de commandes</p>
                      <div className={`px-3 py-1 rounded-xl ${dark?"bg-white/[0.06]":"bg-black/[0.04]"}`}>
                        <span className={`text-[13px] font-black ${txt}`}>{totalCmdes}</span>
                        <span className={`text-[10px] ml-1 ${sub}`}>total</span>
                      </div>
                    </div>
                    <p className={`text-[11px] ${sub} mb-3`}>Par mois · dernière = mois courant</p>
                    <ResponsiveContainer width="100%" height={180}>
                      <BarChart data={monthly} barSize={32}>
                        <CartesianGrid strokeDasharray="3 3" stroke={dark?"rgba(255,255,255,0.06)":"rgba(0,0,0,0.06)"} vertical={false} />
                        <XAxis dataKey="month_label" tick={{fontSize:11,fill:tick}} axisLine={false} tickLine={false} />
                        <YAxis tick={{fontSize:10,fill:tick}} axisLine={false} tickLine={false} allowDecimals={false} />
                        <Tooltip contentStyle={tip} formatter={(v:any) => [v,"Commandes"]} />
                        <Bar dataKey="count" name="Nb commandes" radius={[6,6,0,0]}>
                          {monthly.map((_:any,i:number) => (
                            <Cell key={i} fill={i===monthly.length-1?"#FFD600":dark?"rgba(255,255,255,0.75)":"#111"} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <div className={`${card} rounded-2xl p-5`}>
                    <div className="flex items-center justify-between mb-1">
                      <p className={`text-[14px] font-bold ${txt}`}>Montant moyen</p>
                      <div className="px-3 py-1 rounded-xl bg-[#FFD600]/10">
                        <span className="text-[13px] font-black text-[#FFD600]">
                          {avgMontant.toLocaleString("fr-TN")}
                        </span>
                        <span className={`text-[10px] ml-1 ${sub}`}>TND</span>
                      </div>
                    </div>
                    <p className={`text-[11px] ${sub} mb-3`}>TND / commande</p>
                    <ResponsiveContainer width="100%" height={180}>
                      <AreaChart data={monthly}>
                        <defs>
                          <linearGradient id="avgG" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#FFD600" stopOpacity={0.25} />
                            <stop offset="95%" stopColor="#FFD600" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke={dark?"rgba(255,255,255,0.06)":"rgba(0,0,0,0.06)"} />
                        <XAxis dataKey="month_label" tick={{fontSize:11,fill:tick}} axisLine={false} tickLine={false} />
                        <YAxis tick={{fontSize:10,fill:tick}} axisLine={false} tickLine={false}
                          tickFormatter={v=>`${(v/1000).toFixed(0)}k`} />
                        <Tooltip contentStyle={tip}
                          formatter={(v:any) => [`${Number(v).toLocaleString("fr-TN")} TND`,"Montant moyen"]} />
                        <Area type="monotone" dataKey="avg_order" name="Montant moyen"
                          stroke="#FFD600" strokeWidth={2.5} fill="url(#avgG)"
                          dot={{r:5,fill:"#FFD600",stroke:dark?"#1a1a1a":"#fff",strokeWidth:2}} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ══ TAB FOURNISSEURS (CEO only) ═══════════════════ */}
          {tab==="fournisseurs" && isCEO && (
            <div className={`${card} rounded-2xl p-5`}>
              <p className={`text-[14px] font-bold ${txt} mb-4`}>
                Performance fournisseurs — {suppliers.length} actifs
              </p>
              {suppliers.length===0
                ? <p className={`text-[13px] ${sub}`}>Aucun fournisseur</p>
                : suppliers.map((s:any,i:number) => (
                  <div key={i} className={`flex items-center gap-4 py-4 ${
                    i<suppliers.length-1?`border-b ${divC}`:""
                  }`}>
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-[12px] font-black flex-shrink-0 ${
                      i===0?"bg-[#FFD600] text-black":dark?"bg-white/10 text-white":"bg-black/10 text-black"
                    }`}>{i+1}</div>
                    <div className="flex-1">
                      <p className={`text-[13px] font-bold ${txt} mb-1`}>{s.name}</p>
                      <div className="flex items-center gap-2">
                        <div className={`flex-1 h-2 rounded-full ${dark?"bg-white/10":"bg-black/10"}`}>
                          <div style={{ width:`${s.delivery_rate}%` }}
                            className={`h-full rounded-full ${
                              s.delivery_rate>=90?"bg-[#22c55e]":s.delivery_rate>=75?"bg-[#FFD600]":"bg-[#ef4444]"
                            }`} />
                        </div>
                        <span className={`text-[11px] font-bold w-10 text-right ${sub}`}>{s.delivery_rate}%</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`text-[13px] font-bold ${txt}`}>
                        {s.total_amount?.toLocaleString("fr-TN")} TND
                      </p>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        s.score>=80?"bg-[#dcfce7] text-[#15803d]":s.score>=60?"bg-[#fef9c3] text-[#a16207]":"bg-[#fee2e2] text-[#b91c1c]"
                      }`}>Score {s.score}/100</span>
                    </div>
                  </div>
                ))}
            </div>
          )}

          {/* ══ TAB PRÉVISIONS (CEO only) ═════════════════════ */}
          {tab==="previsions" && isCEO && (
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-[#111] rounded-2xl p-5">
                <div className="w-10 h-10 rounded-xl bg-[#FFD600]/10 flex items-center justify-center mb-4">
                  <Brain size={18} className="text-[#FFD600]" />
                </div>
                <p className="text-[10px] text-white/40 uppercase mb-1">Modèle ML</p>
                <p className="text-[16px] font-black text-white mb-5">
                  {(forecastData as any)?.model||"Régression Linéaire"}
                </p>
                {[
                  {l:"R²",       v:(forecastData as any)?.r_squared??"—", y:true},
                  {l:"Tendance", v:(forecastData as any)?.trend??"—",     y:true},
                  {l:"Horizon",  v:`${(forecastData as any)?.months_ahead??3} mois`, y:false},
                ].map(m => (
                  <div key={m.l} className="flex justify-between py-2 border-b border-white/[0.06]">
                    <span className="text-[11px] text-white/40">{m.l}</span>
                    <span className={`text-[11px] font-bold ${m.y?"text-[#FFD600]":"text-white"}`}>
                      {String(m.v)}
                    </span>
                  </div>
                ))}
              </div>
              <div className={`col-span-2 ${card} rounded-2xl p-5`}>
                <p className={`text-[14px] font-bold ${txt} mb-4`}>Prévisions des dépenses</p>
                {chartForecast.length<3
                  ? <p className={`text-[13px] ${sub}`}>Données insuffisantes (min. 3 mois)</p>
                  : (
                    <>
                      <ResponsiveContainer width="100%" height={220}>
                        <LineChart data={chartForecast}>
                          <CartesianGrid strokeDasharray="3 3" stroke={dark?"rgba(255,255,255,0.06)":"rgba(0,0,0,0.06)"} />
                          <XAxis dataKey="m" tick={{fontSize:11,fill:tick}} axisLine={false} tickLine={false} />
                          <YAxis tick={{fontSize:10,fill:tick}} axisLine={false} tickLine={false}
                            tickFormatter={v=>`${(v/1000).toFixed(0)}k`} />
                          <Tooltip contentStyle={tip} />
                          <Line type="monotone" dataKey="hist" name="Historique TND"
                            stroke={dark?"#fff":"#111"} strokeWidth={2.5}
                            dot={{r:4,fill:dark?"#fff":"#111"}} connectNulls={false} />
                          <Line type="monotone" dataKey="prev" name="Prévision TND"
                            stroke="#6366f1" strokeWidth={2} strokeDasharray="6 3"
                            dot={{r:4,fill:"#6366f1"}} connectNulls />
                        </LineChart>
                      </ResponsiveContainer>
                      <div className="grid gap-3 mt-4"
                        style={{gridTemplateColumns:`repeat(${forecast.length||1},1fr)`}}>
                        {forecast.map((f:any) => (
                          <div key={f.month} className="bg-[#6366f1]/10 border border-[#6366f1]/20 rounded-xl p-3 text-center">
                            <p className={`text-[10px] font-bold uppercase ${sub} mb-1`}>{f.month_label}</p>
                            <p className="text-[18px] font-black text-[#6366f1]">
                              {(f.predicted_value/1000).toFixed(0)}k
                              <span className={`text-[11px] font-normal ml-1 ${sub}`}>TND</span>
                            </p>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}