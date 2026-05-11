"use client";

import { useState } from "react";
import {
  AreaChart, Area, BarChart, Bar, ComposedChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from "recharts";
import {
  DollarSign, TrendingUp, ShoppingBag, Users,
  Package, BarChart2, ArrowUpRight, ArrowDownRight,
  Star, RefreshCw, Clock,
} from "lucide-react";
import { useSalesKPIs } from "../hooks/useBIData";
import { useDarkMode } from "@/hooks/useDarkMode";

const PERIODS = [
  { label: "7j",     days: 7   },
  { label: "30j",    days: 30  },
  { label: "90j",    days: 90  },
  { label: "6 mois", days: 180 },
  { label: "1 an",   days: 365 },
];
const CAT_COLORS = ["#FFD600","#111111","#3b82f6","#14b8a6","#6366f1","#6b7280"];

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

function KPICard({ id, label, value, unit, change, sub, accent, icon: Icon, dark }: any) {
  const bg = accent
    ? "bg-[#FFD600]"
    : dark ? "bg-white/[0.04] border border-white/[0.07]"
           : "bg-white border border-black/[0.06] shadow-sm";
  const tc = accent ? "text-black" : dark ? "text-white" : "text-[#111]";
  const sc = accent ? "text-black/50" : dark ? "text-white/50" : "text-black/50";
  const ic = accent ? "bg-black/10" : "bg-[#FFD600]/10";
  const ic2= accent ? "text-black"  : "text-[#FFD600]";
  return (
    <div className={`${bg} rounded-2xl p-5 flex flex-col gap-3`}>
      <div className="flex items-center justify-between">
        <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${ic}`}>
          <Icon size={15} className={ic2} />
        </div>
        {change !== undefined && change !== null && (
          <span className={`text-[11px] font-bold ${
            accent ? "text-black" : change > 0 ? "text-[#22c55e]" : "text-[#ef4444]"
          }`}>
            {change > 0 ? "▲" : "▼"} {Math.abs(change)}%
          </span>
        )}
      </div>
      {id && <p className={`text-[9px] font-black uppercase tracking-wider ${sc}`}>KPI-{id}</p>}
      <div>
        <p className={`text-[10px] uppercase tracking-[0.1em] font-bold ${sc} mb-1`}>{label}</p>
        <p className={`text-[22px] font-black leading-none ${tc}`}>
          {value !== null && value !== undefined
            ? typeof value === "number"
              ? value >= 1000 ? value.toLocaleString("fr-TN")
                : value % 1 !== 0 ? value.toFixed(1) : value
              : value
            : "—"}
          <span className={`text-[12px] font-normal ml-1 ${sc}`}>{unit}</span>
        </p>
        {sub && <p className={`text-[11px] mt-1 ${sc}`}>{sub}</p>}
      </div>
    </div>
  );
}

export default function VentesPage() {
  const dark = useDarkMode();
  const [period, setPeriod] = useState(30);
  const [sortBy, setSortBy] = useState<"ca"|"marge"|"qty">("ca");

  const { data: rawData, loading, error, reload } = useSalesKPIs(period);

  const txt   = dark ? "text-white"    : "text-[#111]";
  const sub   = dark ? "text-white/50" : "text-black/50";
  const card  = dark
    ? "bg-white/[0.04] border border-white/[0.07]"
    : "bg-white border border-black/[0.06] shadow-sm";
  const tick  = dark ? "rgba(255,255,255,0.4)" : "rgba(0,0,0,0.4)";
  const tip   = {
    backgroundColor: dark ? "#1a1a1a" : "#fff",
    border: `1px solid ${dark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)"}`,
    color: dark ? "#fff" : "#111", borderRadius: 10, fontSize: 12,
  };

  const caMarges    = (rawData as any)?.ca_marges    || {};
  const clients     = (rawData as any)?.clients      || {};
  const topProduits = (rawData as any)?.top_produits?.produits || [];
  const tendances   = (rawData as any)?.tendances    || [];
  const topClients  = clients?.kpi_v10_top_clients?.clients || [];

  const sorted = [...topProduits].sort((a: any, b: any) =>
    sortBy === "ca" ? b.ca_tnd - a.ca_tnd
    : sortBy === "marge" ? b.marge_pct - a.marge_pct
    : b.total_qty_vendue - a.total_qty_vendue
  );
  const maxCA    = Math.max(...topProduits.map((p: any) => p.ca_tnd || 0), 1);
  const concTop3 = topClients.slice(0,3).reduce((s: number, c: any) => s+(c.part_ca_pct||0), 0);

  const catMap: Record<string, number> = {};
  topProduits.forEach((p: any) => {
    const cat = p.category || "Autre";
    catMap[cat] = (catMap[cat] || 0) + (p.ca_tnd || 0);
  });
  const totalCatCA = Object.values(catMap).reduce((a, b) => a + b, 0);
  const cats = Object.entries(catMap)
    .map(([name, ca]) => ({
      name, ca,
      pct: totalCatCA > 0 ? Math.round((ca/totalCatCA)*100) : 0
    }))
    .sort((a, b) => b.ca - a.ca);

  return (
    <div className="space-y-6 pb-6">

      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <p className={`text-[11px] font-bold uppercase tracking-[0.2em] ${sub} mb-1`}>
            BI · Module Ventes
          </p>
          <h1 className={`text-[26px] font-black leading-none ${txt}`}>Dashboard Ventes</h1>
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
        <div className="flex items-center justify-center h-[40vh]">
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
          {/* KPI Cards */}
          <div className="grid grid-cols-4 gap-4">
            <KPICard id="V1" label="CA période" icon={DollarSign} accent dark={dark}
              value={caMarges.kpi_v1_ca_mois?.value} unit="TND"
              change={caMarges.kpi_v1_ca_mois?.change_pct}
              sub={`${caMarges.kpi_v1_ca_mois?.nb_commandes ?? "—"} ventes`} />
            <KPICard id="V2" label="Marge brute" icon={TrendingUp} dark={dark}
              value={caMarges.kpi_v2_marge_brute?.marge_pct} unit="%"
              sub={`${(caMarges.kpi_v2_marge_brute?.value||0).toLocaleString("fr-TN")} TND`} />
            <KPICard id="V3" label="Panier moyen" icon={ShoppingBag} dark={dark}
              value={caMarges.kpi_v3_panier_moyen?.value} unit="TND"
              change={caMarges.kpi_v3_panier_moyen?.change_pct} />
            <KPICard id="V4" label="Taux transf." icon={BarChart2} dark={dark}
              value={caMarges.kpi_v4_taux_transformation?.value} unit="%"
              sub={`${caMarges.kpi_v4_taux_transformation?.nb_confirmees ?? "—"} confirmées`} />
            <KPICard id="V8" label="Clients actifs" icon={Users} dark={dark}
              value={clients.kpi_v8_clients_actifs?.value} unit=""
              change={clients.kpi_v8_clients_actifs?.change_pct} />
            <KPICard id="V9" label="Nouveaux clients" icon={Users} dark={dark}
              value={clients.kpi_v9_nouveaux_clients?.value} unit="" />
            <KPICard id="V11" label="Fidélisation" icon={TrendingUp} dark={dark}
              value={clients.kpi_v11_fidelisation?.value} unit="%"
              sub={`${clients.kpi_v11_fidelisation?.clients_recurrents ?? "—"} récurrents`} />
            <KPICard id="V12" label="Délai paiement" icon={Clock} dark={dark}
              value={clients.kpi_v12_delai_paiement?.value ?? "—"} unit="jours" />
          </div>

          {/* CA & Marge */}
          {tendances.length > 0 && (
            <div className="bg-[#111] rounded-2xl p-5">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <p className="text-[10px] text-white/40 uppercase mb-1">KPI-V1 & V2</p>
                  <h3 className="text-[14px] font-black text-white">CA & Marge brute</h3>
                </div>
                <div className="text-right">
                  <p className="text-[20px] font-black text-[#FFD600]">
                    {(caMarges.kpi_v1_ca_mois?.value||0).toLocaleString("fr-TN")}
                    <span className="text-[11px] text-white/40"> TND</span>
                  </p>
                  {caMarges.kpi_v1_ca_mois?.change_pct !== undefined && (
                    <p className={`text-[11px] font-bold ${
                      caMarges.kpi_v1_ca_mois.change_pct > 0 ? "text-[#22c55e]" : "text-[#ef4444]"
                    }`}>
                      {caMarges.kpi_v1_ca_mois.change_pct > 0 ? "▲" : "▼"}
                      {Math.abs(caMarges.kpi_v1_ca_mois.change_pct)}%
                    </p>
                  )}
                </div>
              </div>
              <ResponsiveContainer width="100%" height={220}>
                <ComposedChart data={tendances}>
                  <defs>
                    <linearGradient id="caG" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#FFD600" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#FFD600" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="mG" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#22c55e" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="month_label"
                    tick={{ fontSize: 10, fill: "rgba(255,255,255,0.35)" }}
                    axisLine={false} tickLine={false} />
                  <YAxis yAxisId="l" tick={{ fontSize: 9, fill: "rgba(255,255,255,0.35)" }}
                    axisLine={false} tickLine={false}
                    tickFormatter={v => `${(v/1000).toFixed(0)}k`} />
                  <YAxis yAxisId="r" orientation="right"
                    tick={{ fontSize: 9, fill: "rgba(255,255,255,0.35)" }}
                    axisLine={false} tickLine={false}
                    tickFormatter={v => `${v}%`} domain={[0,50]} />
                  <Tooltip contentStyle={{
                    backgroundColor:"#1a1a1a", border:"1px solid rgba(255,255,255,0.1)",
                    color:"#fff", borderRadius:10, fontSize:12
                  }} />
                  <Area yAxisId="l" type="monotone" dataKey="ca" name="CA TND"
                    stroke="#FFD600" strokeWidth={2.5} fill="url(#caG)" dot={false} />
                  <Area yAxisId="l" type="monotone" dataKey="marge" name="Marge TND"
                    stroke="#22c55e" strokeWidth={2} fill="url(#mG)" dot={false} />
                  <Line yAxisId="r" type="monotone" dataKey="marge_pct" name="Marge %"
                    stroke="#14b8a6" strokeWidth={1.5} strokeDasharray="4 3" dot={false} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Top Produits */}
          {topProduits.length > 0 && (
            <div className={`${card} rounded-2xl p-5`}>
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-[#FFD600]/10 flex items-center justify-center">
                    <Package size={14} className="text-[#FFD600]" />
                  </div>
                  <div>
                    <h3 className={`text-[14px] font-black ${txt}`}>
                      Top {topProduits.length} Produits Vendus
                    </h3>
                    <p className={`text-[11px] ${sub}`}>
                      {PERIODS.find(p => p.days === period)?.label}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  {(["ca","marge","qty"] as const).map(s => (
                    <button key={s} onClick={() => setSortBy(s)}
                      className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition-all ${
                        sortBy === s
                          ? dark ? "bg-white text-black" : "bg-[#111] text-white"
                          : dark ? "bg-white/10 text-white/60" : "bg-black/[0.06] text-black/60"
                      }`}>
                      {s === "ca" ? "CA" : s === "marge" ? "Marge %" : "Qté"}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className={`border-b ${dark ? "border-white/[0.07]" : "border-black/[0.07]"}`}>
                      {["#","Produit","Cat.","Qté","CA TND","Marge %","Marge TND","Trend","Cmdes"].map(h => (
                        <th key={h} className={`text-left py-2 px-3 text-[10px] font-black uppercase tracking-wider ${sub}`}>
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {sorted.map((p: any, i: number) => (
                      <tr key={p.product_id}
                        className={`border-b ${dark ? "border-white/[0.04]" : "border-black/[0.04]"}`}>
                        <td className="py-3 px-3">
                          <div className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black"
                            style={{
                              background: i < 3 ? "#FFD600" : dark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)",
                              color:      i < 3 ? "#111"    : dark ? "#fff" : "#111",
                            }}>
                            {i < 3 ? <Star size={9} fill="#111" /> : i+1}
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <p className={`text-[13px] font-bold whitespace-nowrap ${txt}`}>{p.name}</p>
                          <code className={`text-[10px] ${sub}`}>{p.reference}</code>
                        </td>
                        <td className="py-3 px-3">
                          <span className="bg-[#dbeafe] text-[#0369a1] text-[11px] font-semibold px-2 py-0.5 rounded-full">
                            {p.category || "—"}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-2">
                            <div className={`w-8 h-1 rounded-full ${dark?"bg-white/10":"bg-black/10"}`}>
                              <div className="h-full rounded-full bg-[#14b8a6]"
                                style={{ width:`${Math.min(100,(p.total_qty_vendue/(topProduits[0]?.total_qty_vendue||1))*100)}%` }} />
                            </div>
                            <span className={`text-[12px] font-bold ${txt}`}>{p.total_qty_vendue}</span>
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <div>
                            <div className={`w-12 h-1 rounded-full mb-1 ${dark?"bg-white/10":"bg-black/10"}`}>
                              <div className="h-full rounded-full bg-[#FFD600]"
                                style={{ width:`${Math.min(100,(p.ca_tnd/maxCA)*100)}%` }} />
                            </div>
                            <span className={`text-[11px] font-black ${txt}`}>
                              {p.ca_tnd?.toLocaleString("fr-TN")} TND
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <span className="text-[13px] font-black" style={{
                            color: p.marge_pct >= 30 ? "#22c55e"
                              : p.marge_pct >= 15 ? "#f59e0b" : "#ef4444"
                          }}>
                            {p.marge_pct?.toFixed(1)}%
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <span className={`text-[12px] font-bold ${
                            p.marge_tnd > 0 ? "text-[#22c55e]" : "text-[#ef4444]"
                          }`}>
                            {p.marge_tnd > 0 ? "+" : ""}
                            {p.marge_tnd?.toLocaleString("fr-TN")} TND
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-1"
                            style={{ color: (p.trend_pct||0) > 0 ? "#22c55e" : "#ef4444" }}>
                            {(p.trend_pct||0) > 0
                              ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
                            <span className="text-[11px] font-bold">
                              {Math.abs(p.trend_pct||0).toFixed(1)}%
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <span className={`text-[12px] font-semibold ${sub}`}>
                            {p.nb_commandes}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Catégories + Nb ventes */}
          {(cats.length > 0 || tendances.length > 0) && (
            <div className="grid grid-cols-2 gap-4">
              {cats.length > 0 && (
                <div className={`${card} rounded-2xl p-5`}>
                  <h3 className={`text-[14px] font-black ${txt} mb-4`}>CA par catégorie</h3>
                  <ResponsiveContainer width="100%" height={160}>
                    <PieChart>
                      <Pie data={cats} dataKey="ca" nameKey="name"
                        cx="50%" cy="50%" outerRadius={65} innerRadius={35} paddingAngle={3}>
                        {cats.map((_, i) => (
                          <Cell key={i} fill={CAT_COLORS[i % CAT_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={tip}
                        formatter={(v: any) => [`${v.toLocaleString("fr-TN")} TND`]} />
                      <Legend iconType="circle" iconSize={7}
                        formatter={v => (
                          <span style={{ fontSize: 11, color: dark ? "#fff8" : "#333" }}>{v}</span>
                        )} />
                    </PieChart>
                  </ResponsiveContainer>
                  {cats.map((c, i) => (
                    <div key={c.name} className="flex items-center gap-2 mb-1.5">
                      <div className="w-2 h-2 rounded-full flex-shrink-0"
                        style={{ background: CAT_COLORS[i % CAT_COLORS.length] }} />
                      <span className={`text-[12px] flex-1 ${txt}`}>{c.name}</span>
                      <span className={`text-[11px] font-bold ${sub}`}>{c.pct}%</span>
                      <span className={`text-[11px] font-bold ${txt}`}>
                        {c.ca.toLocaleString("fr-TN")} TND
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {tendances.length > 0 && (
                <div className={`${card} rounded-2xl p-5`}>
                  <h3 className={`text-[14px] font-black ${txt} mb-4`}>Nb ventes par mois</h3>
                  <ResponsiveContainer width="100%" height={240}>
                    <BarChart data={tendances}>
                      <CartesianGrid strokeDasharray="3 3"
                        stroke={dark?"rgba(255,255,255,0.06)":"rgba(0,0,0,0.06)"} vertical={false} />
                      <XAxis dataKey="month_label"
                        tick={{ fontSize: 10, fill: tick }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 10, fill: tick }}
                        axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={tip} />
                      <Bar dataKey="nb" name="Nb ventes"
                        fill={dark?"#fff":"#111"} radius={[6,6,0,0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          )}

          {/* Top Clients */}
          {topClients.length > 0 && (
            <div className={`${card} rounded-2xl p-5`}>
              <div className="flex items-center gap-3 mb-5">
                <div className="w-8 h-8 rounded-xl bg-[#fce7f3] flex items-center justify-center">
                  <Users size={14} className="text-[#ec4899]" />
                </div>
                <div>
                  <h3 className={`text-[14px] font-black ${txt}`}>Top Clients</h3>
                  <p className={`text-[11px] ${sub}`}>
                    Concentration Top 3 :{" "}
                    <span className={`font-bold ${concTop3 > 60 ? "text-[#f59e0b]" : "text-[#22c55e]"}`}>
                      {concTop3.toFixed(1)}%
                    </span>
                  </p>
                </div>
              </div>

              {topClients.map((c: any, i: number) => (
                <div key={c.client_id || i}
                  className="flex items-center gap-4 p-4 rounded-xl mb-2"
                  style={{
                    border: `1.5px solid ${i === 0 ? "#FFD600" : dark ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.06)"}`,
                    background: i === 0 ? dark ? "rgba(255,214,0,0.05)" : "#fffbeb" : "transparent",
                  }}>
                  <div className="w-9 h-9 rounded-full flex-shrink-0 flex items-center justify-center text-[13px] font-black"
                    style={{
                      background: i === 0 ? "#FFD600" : "#111",
                      color:      i === 0 ? "#111"    : "#fff",
                    }}>
                    {i === 0 ? "★" : i+1}
                  </div>
                  <div className="flex-1">
                    <p className={`text-[13px] font-black ${txt}`}>{c.name}</p>
                    <p className={`text-[11px] ${sub}`}>
                      {c.nb_commandes} ventes ·{" "}
                      {c.panier_moyen?.toLocaleString("fr-TN")} TND/vente
                    </p>
                  </div>
                  <div className="w-28">
                    <div className="flex justify-between text-[10px] mb-1">
                      <span className={sub}>Part CA</span>
                      <span className={`font-bold ${txt}`}>{c.part_ca_pct?.toFixed(1)}%</span>
                    </div>
                    <div className={`h-1.5 rounded-full ${dark?"bg-white/10":"bg-black/10"}`}>
                      <div className="h-full rounded-full"
                        style={{
                          width: `${c.part_ca_pct}%`,
                          background: i === 0 ? "#FFD600" : "#111"
                        }} />
                    </div>
                  </div>
                  <div className="text-right min-w-[90px]">
                    <p className={`text-[16px] font-black ${txt}`}>
                      {c.ca_tnd?.toLocaleString("fr-TN")}
                    </p>
                    <p className={`text-[10px] ${sub}`}>TND</p>
                  </div>
                </div>
              ))}

              {concTop3 > 55 && (
                <div className="bg-[#fef9c3] border border-[#fde68a] rounded-xl p-3 mt-2">
                  <p className="text-[12px] text-[#92400e]">
                    <strong>Concentration élevée :</strong> {concTop3.toFixed(1)}% sur 3 clients.
                    Diversifier le portefeuille.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Aucune donnée */}
          {topProduits.length === 0 && tendances.length === 0 && (
            <div className={`${card} rounded-2xl p-10 text-center`}>
              <p className={`text-[16px] font-bold ${sub} mb-2`}>
                Aucune vente confirmée sur cette période
              </p>
              <p className={`text-[13px] ${sub}`}>
                Les ventes avec statut <code>CONFIRMEE</code> apparaîtront ici
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}