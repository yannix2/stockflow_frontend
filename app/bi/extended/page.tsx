"use client";

import { useState } from "react";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer,
} from "recharts";
import {
  Package, Warehouse, TrendingUp, TrendingDown,
  ArrowUpRight, ArrowDownRight, BarChart2, Star,
  Activity, ChevronRight, RefreshCw,
} from "lucide-react";
import { useExtendedDashboard } from "../hooks/useBIData";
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

function TT({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[#111] rounded-xl px-4 py-3">
      <p className="text-[11px] text-white/40 mb-1">{label}</p>
      {payload.map((p: any, i: number) => (
        <p key={i} className="text-[12px] font-bold text-[#FFD600]">
          {p.name}: {typeof p.value === "number"
            ? p.value.toLocaleString("fr-TN") : p.value ?? "—"}
        </p>
      ))}
    </div>
  );
}

export default function ExtendedPage() {
  const dark = useDarkMode();
  const [period, setPeriod]             = useState(30);
  const [showAllWarehouses, setShowAll] = useState(false);
  const [expandedOp, setExpandedOp]     = useState<string | null>(null);

  const { productsData, warehousesData, opKpisData,
    loading, error, reload } = useExtendedDashboard(period);

  const txt   = dark ? "text-white"    : "text-[#111]";
  const sub   = dark ? "text-white/50" : "text-black/50";
  const card  = dark
    ? "bg-white/[0.04] border border-white/[0.07]"
    : "bg-white border border-black/[0.06] shadow-sm";
  const tick  = dark ? "rgba(255,255,255,0.4)" : "rgba(0,0,0,0.4)";

  const products   = (productsData  as any)?.top_products || [];
  const warehouses = (warehousesData as any)?.warehouses   || [];
  const opKpis     = (opKpisData    as any)?.kpis          || {};
  const opKpisList = Object.values(opKpis) as any[];

  const totalCA      = warehouses.reduce((s: number, w: any) => s + (w.ca_sorties_tnd || 0), 0);
  const maxVal       = Math.max(...products.map((p: any) => p.valeur_sortie_tnd || 0), 1);
  const dangerCount  = products.filter((p: any) => p.status === "danger").length;
  const warningCount = products.filter((p: any) => p.status === "warning").length;
  const displayedWH  = showAllWarehouses ? warehouses : warehouses.slice(0, 5);

  const fluxData = warehouses.slice(0, 6).map((w: any) => ({
    m: (w.name || "").slice(0, 8),
    e: w.valeur_entrees_tnd || 0,
    s: w.ca_sorties_tnd     || 0,
  }));

  return (
    <div className="space-y-6 pb-6">

      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <p className={`text-[11px] font-bold uppercase tracking-[0.2em] ${sub} mb-1`}>
            BI · Top Produits & Entrepôts
          </p>
          <h1 className={`text-[26px] font-black leading-none ${txt}`}>Dashboard Étendu</h1>
          <p className={`text-[12px] mt-1 ${sub}`}>
            Données réelles · {PERIODS.find(p => p.days === period)?.label}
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
          {/* Résumé 4 cards */}
          <div className="grid grid-cols-4 gap-4">
            <div className="bg-[#FFD600] rounded-2xl p-5">
              <p className="text-[26px] font-black text-black leading-none mb-1">
                {(totalCA/1000).toFixed(0)}k
                <span className="text-[13px] font-normal ml-1">TND</span>
              </p>
              <p className="text-[12px] font-bold text-black/70">CA total réseau</p>
              <p className="text-[10px] text-black/45 mt-1">
                {PERIODS.find(p => p.days === period)?.label} · {warehouses.length} entrepôts
              </p>
            </div>
            <div className="bg-[#111] rounded-2xl p-5">
              <p className="text-[26px] font-black text-white leading-none mb-1">
                {warehouses.length}
              </p>
              <p className="text-[12px] font-bold text-white/70">Entrepôts actifs</p>
              <p className="text-[10px] text-white/35 mt-1">
                {products.length} produits suivis
              </p>
            </div>
            <div className={`rounded-2xl p-5 ${
              dangerCount > 0 ? "bg-[#fee2e2]" : "bg-[#dcfce7]"
            }`}>
              <p className={`text-[26px] font-black leading-none mb-1 ${
                dangerCount > 0 ? "text-[#ef4444]" : "text-[#22c55e]"
              }`}>{dangerCount}</p>
              <p className={`text-[12px] font-bold ${
                dangerCount > 0 ? "text-[#ef4444]" : "text-[#22c55e]"
              }`}>Produits critiques</p>
              <p className={`text-[10px] mt-1 ${
                dangerCount > 0 ? "text-[#b91c1c]" : "text-[#15803d]"
              }`}>Couverture &lt; 7 jours</p>
            </div>
            <div className={`rounded-2xl p-5 ${
              warningCount > 0
                ? "bg-[#fef9c3] border border-[#fde68a]"
                : dark ? "bg-white/[0.04] border border-white/[0.07]"
                       : "bg-white border border-black/[0.06] shadow-sm"
            }`}>
              <p className={`text-[26px] font-black leading-none mb-1 ${
                warningCount > 0 ? "text-[#f59e0b]" : sub
              }`}>{warningCount}</p>
              <p className={`text-[12px] font-bold ${
                warningCount > 0 ? "text-[#f59e0b]" : sub
              }`}>En vigilance</p>
              <p className={`text-[10px] mt-1 ${
                warningCount > 0 ? "text-[#a16207]" : sub
              }`}>Couverture 7–15 jours</p>
            </div>
          </div>

          {/* Flux + Entrepôts */}
          <div className="grid grid-cols-3 gap-4">

            {/* Flux chart */}
            <div className="bg-[#111] rounded-2xl p-5">
              <p className="text-[10px] text-white/40 uppercase mb-1">Flux entrepôts</p>
              <h3 className="text-[14px] font-black text-white mb-4">Entrées vs Sorties</h3>
              {fluxData.length === 0
                ? <p className="text-[13px] text-white/40">Aucune donnée</p>
                : (
                  <ResponsiveContainer width="100%" height={200}>
                    <AreaChart data={fluxData}>
                      <defs>
                        <linearGradient id="eg" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#FFD600" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#FFD600" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="sg" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="rgba(255,255,255,0.6)" stopOpacity={0.2} />
                          <stop offset="95%" stopColor="rgba(255,255,255,0)" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                      <XAxis dataKey="m"
                        tick={{ fontSize: 10, fill: "rgba(255,255,255,0.4)" }}
                        axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 9, fill: "rgba(255,255,255,0.4)" }}
                        axisLine={false} tickLine={false}
                        tickFormatter={v => `${(v/1000).toFixed(0)}k`} />
                      <Tooltip content={<TT />} />
                      <Area type="monotone" dataKey="e" name="Entrées TND"
                        stroke="#FFD600" strokeWidth={2} fill="url(#eg)" dot={false} />
                      <Area type="monotone" dataKey="s" name="Sorties TND"
                        stroke="rgba(255,255,255,0.6)" strokeWidth={2}
                        fill="url(#sg)" dot={false} />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
            </div>

            {/* Entrepôts */}
            <div className={`col-span-2 ${card} rounded-2xl p-5`}>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-[#dbeafe] flex items-center justify-center">
                    <Warehouse size={14} className="text-[#3b82f6]" />
                  </div>
                  <div>
                    <h3 className={`text-[14px] font-black ${txt}`}>Performance Entrepôts</h3>
                    <p className={`text-[11px] ${sub}`}>
                      {showAllWarehouses
                        ? `Tous les ${warehouses.length} entrepôts`
                        : "Top 5 · classés par CA"}
                    </p>
                  </div>
                </div>
                {warehouses.length > 5 && (
                  <button onClick={() => setShowAll(s => !s)}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all ${
                      showAllWarehouses
                        ? dark ? "bg-white/10 text-white/60" : "bg-black/10 text-black/60"
                        : "bg-[#111] text-white"
                    }`}>
                    {showAllWarehouses ? "Réduire" : `Voir tout (${warehouses.length})`}
                  </button>
                )}
              </div>

              {warehouses.length === 0
                ? <p className={`text-[13px] ${sub}`}>Aucun entrepôt actif</p>
                : displayedWH.map((wh: any) => {
                  const partCA = totalCA > 0 ? (wh.ca_sorties_tnd / totalCA) * 100 : 0;
                  const fp     = wh.flux_net_valeur >= 0;
                  const bordColor = wh.status === "danger" ? "#fecaca"
                    : wh.status === "warning" ? "#fde68a"
                    : dark ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.06)";
                  return (
                    <div key={wh.warehouse_id}
                      className="rounded-xl p-3 mb-2"
                      style={{
                        border: `1.5px solid ${bordColor}`,
                        background: wh.rank === 1
                          ? dark ? "rgba(255,214,0,0.05)" : "#fffbeb"
                          : "transparent"
                      }}>
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center text-[12px] font-black"
                          style={{
                            background: wh.rank === 1 ? "#FFD600" : "#111",
                            color:      wh.rank === 1 ? "#111"    : "#fff",
                          }}>
                          {wh.rank === 1 ? "★" : wh.rank}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1.5">
                            <p className={`text-[13px] font-bold ${txt}`}>{wh.name}</p>
                            <Badge status={wh.status} />
                            {wh.rank === 1 && (
                              <span className="bg-[#FFD600] text-black text-[9px] font-black px-2 py-0.5 rounded-full">
                                BEST CA
                              </span>
                            )}
                          </div>
                          <div className={`h-1 rounded-full ${dark ? "bg-white/10" : "bg-black/10"}`}>
                            <div className="h-full rounded-full transition-all"
                              style={{
                                width: `${Math.min(100, partCA)}%`,
                                background: wh.rank === 1 ? "#FFD600" : "#111"
                              }} />
                          </div>
                          <p className={`text-[10px] mt-1 ${sub}`}>
                            {partCA.toFixed(1)}% du CA réseau
                          </p>
                        </div>
                        <div className="text-right min-w-[80px]">
                          <p className={`text-[14px] font-black ${txt}`}>
                            {(wh.ca_sorties_tnd/1000).toFixed(1)}k TND
                          </p>
                          <div className="flex items-center gap-1 justify-end"
                            style={{ color: (wh.ca_trend_pct||0) > 0 ? "#22c55e" : "#ef4444" }}>
                            {(wh.ca_trend_pct||0) > 0
                              ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
                            <span className="text-[10px] font-bold">
                              {Math.abs(wh.ca_trend_pct||0).toFixed(1)}%
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className={`flex gap-4 mt-2 pt-2 ${
                        dark ? "border-t border-white/[0.06]" : "border-t border-black/[0.06]"
                      }`}>
                        {[
                          { l:"Flux net", v:`${fp?"+":""}${((wh.flux_net_valeur||0)/1000).toFixed(1)}k TND`, c:fp?"#22c55e":"#ef4444" },
                          { l:"Ruptures", v:`${wh.nb_ruptures||0} (${(wh.taux_rupture_pct||0).toFixed(1)}%)`, c:(wh.nb_ruptures||0)>5?"#ef4444":(wh.nb_ruptures||0)>0?"#f59e0b":"#22c55e" },
                          { l:"Mouvements", v:`${wh.nb_mouvements_total||0}`, c:undefined },
                          { l:"Produits", v:`${wh.nb_produits||0}`, c:undefined },
                        ].map(m => (
                          <div key={m.l}>
                            <p className={`text-[9px] uppercase font-bold ${sub} mb-0.5`}>{m.l}</p>
                            <p className={`text-[11px] font-black ${m.c ? "" : txt}`}
                              style={m.c ? { color: m.c } : {}}>{m.v}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}

              {!showAllWarehouses && warehouses.length > 5 && (
                <div className={`rounded-xl p-3 text-center ${
                  dark ? "bg-white/[0.04]" : "bg-black/[0.03]"
                }`}>
                  <p className={`text-[12px] ${sub}`}>
                    +{warehouses.length - 5} entrepôts masqués ·{" "}
                    <span className="text-[#FFD600] font-bold cursor-pointer"
                      onClick={() => setShowAll(true)}>Voir tout</span>
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Top Produits */}
          <div className={`${card} rounded-2xl p-5`}>
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-[#FFD600]/10 flex items-center justify-center">
                  <Package size={14} className="text-[#FFD600]" />
                </div>
                <div>
                  <h3 className={`text-[14px] font-black ${txt}`}>
                    Top {products.length} Produits les plus sortis
                  </h3>
                  <p className={`text-[11px] ${sub}`}>
                    {PERIODS.find(p => p.days === period)?.label}
                  </p>
                </div>
              </div>
              {dangerCount > 0 && (
                <div className="bg-[#fee2e2] border border-[#fecaca] rounded-xl px-3 py-1.5">
                  <p className="text-[11px] text-[#ef4444] font-bold">
                    ⚠ {dangerCount} produits critiques
                  </p>
                </div>
              )}
            </div>

            {products.length === 0
              ? <p className={`text-[13px] ${sub}`}>Aucun mouvement sur cette période</p>
              : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className={`border-b ${dark ? "border-white/[0.07]" : "border-black/[0.07]"}`}>
                        {["#","Produit","Réf","Cat.","Qté","Valeur","Stock","Couverture","Trend","Statut"].map(h => (
                          <th key={h} className={`text-left py-2 px-3 text-[10px] font-black uppercase tracking-wider ${sub}`}>
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {products.map((p: any) => (
                        <tr key={p.product_id}
                          className={`border-b ${dark ? "border-white/[0.04]" : "border-black/[0.04]"}`}>
                          <td className="py-3 px-3">
                            <div className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black"
                              style={{
                                background: p.rank <= 3 ? "#FFD600" : dark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)",
                                color:      p.rank <= 3 ? "#111"    : dark ? "#fff" : "#111",
                              }}>
                              {p.rank <= 3 ? <Star size={9} fill="#111" /> : p.rank}
                            </div>
                          </td>
                          <td className="py-3 px-3">
                            <p className={`text-[13px] font-bold whitespace-nowrap ${txt}`}>{p.name}</p>
                          </td>
                          <td className="py-3 px-3">
                            <code className={`text-[10px] px-1.5 py-0.5 rounded ${
                              dark ? "bg-white/10 text-white/60" : "bg-black/[0.06] text-black/50"
                            }`}>{p.reference}</code>
                          </td>
                          <td className="py-3 px-3">
                            <span className="bg-[#dbeafe] text-[#0369a1] text-[11px] font-semibold px-2 py-0.5 rounded-full">
                              {p.category || "—"}
                            </span>
                          </td>
                          <td className="py-3 px-3">
                            <div className="flex items-center gap-2">
                              <div className={`w-10 h-1 rounded-full ${dark ? "bg-white/10" : "bg-black/10"}`}>
                                <div className="h-full rounded-full bg-[#FFD600]"
                                  style={{ width: `${Math.min(100, (p.total_qty_sortie/(products[0]?.total_qty_sortie||1))*100)}%` }} />
                              </div>
                              <span className={`text-[12px] font-bold ${txt}`}>
                                {p.total_qty_sortie?.toLocaleString()}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-3">
                            <div>
                              <div className={`w-14 h-1 rounded-full mb-1 ${dark ? "bg-white/10" : "bg-black/10"}`}>
                                <div className="h-full rounded-full bg-[#111] dark:bg-white"
                                  style={{ width: `${Math.min(100,(p.valeur_sortie_tnd/maxVal)*100)}%`,
                                    background: dark ? "#fff" : "#111" }} />
                              </div>
                              <span className={`text-[11px] font-black ${txt}`}>
                                {(p.valeur_sortie_tnd||0).toLocaleString("fr-TN")} TND
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-3">
                            <span className={`text-[13px] font-bold ${
                              (p.stock_disponible||0) < 30 ? "text-[#ef4444]" : txt
                            }`}>
                              {p.stock_disponible ?? "—"}
                            </span>
                          </td>
                          <td className="py-3 px-3">
                            <span className="text-[12px] font-black px-2 py-1 rounded-full"
                              style={{
                                background: p.couverture_jours < 7   ? "#fee2e2"
                                           : p.couverture_jours < 15 ? "#fef9c3" : "#dcfce7",
                                color:      p.couverture_jours < 7   ? "#b91c1c"
                                           : p.couverture_jours < 15 ? "#a16207" : "#15803d",
                              }}>
                              {p.couverture_jours === 999 ? "∞" : `${p.couverture_jours}j`}
                            </span>
                          </td>
                          <td className="py-3 px-3">
                            <div className="flex items-center gap-1"
                              style={{ color: (p.trend_vs_prev_period||0) > 0 ? "#22c55e" : "#ef4444" }}>
                              {(p.trend_vs_prev_period||0) > 0
                                ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
                              <span className="text-[11px] font-bold">
                                {Math.abs(p.trend_vs_prev_period||0).toFixed(1)}%
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-3">
                            <Badge status={p.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
          </div>

          {/* KPIs Opérationnels */}
          {opKpisList.length > 0 && (
            <div className={`${card} rounded-2xl p-5`}>
              <div className="flex items-center gap-3 mb-5">
                <div className="w-8 h-8 rounded-xl bg-[#dcfce7] flex items-center justify-center">
                  <Activity size={14} className="text-[#22c55e]" />
                </div>
                <div>
                  <h3 className={`text-[14px] font-black ${txt}`}>KPIs Opérationnels</h3>
                  <p className={`text-[11px] ${sub}`}>Cliquer pour l&apos;analyse</p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                {opKpisList.map((kpi: any) => {
                  if (!kpi?.id) return null;
                  const isOpen = expandedOp === kpi.id;
                  const sc: Record<string,string> = {
                    ok:"#22c55e", warning:"#f59e0b", danger:"#ef4444", info:"#3b82f6"
                  };
                  const color = sc[kpi.status] || "#6b7280";
                  return (
                    <div key={kpi.id}
                      onClick={() => setExpandedOp(isOpen ? null : kpi.id)}
                      className={`rounded-xl p-4 cursor-pointer transition-all ${
                        dark ? "bg-white/[0.04] hover:bg-white/[0.07]"
                             : "bg-black/[0.02] hover:bg-black/[0.04]"
                      }`}
                      style={{ borderLeft: `3px solid ${color}` }}>
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <p className={`text-[9px] font-black uppercase ${sub} mb-0.5`}>{kpi.id}</p>
                          <p className={`text-[12px] font-bold ${txt}`}>{kpi.label}</p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Badge status={kpi.status || "info"} />
                          <ChevronRight size={12} className={sub}
                            style={{ transform: isOpen ? "rotate(90deg)" : "none", transition: "0.2s" }} />
                        </div>
                      </div>
                      <div className="flex items-end gap-1.5">
                        <span className={`text-[22px] font-black leading-none ${txt}`}>
                          {kpi.value !== null && kpi.value !== undefined
                            ? typeof kpi.value === "number"
                              ? Math.abs(kpi.value) >= 1000
                                ? `${kpi.value<0?"-":""}${(Math.abs(kpi.value)/1000).toFixed(0)}k`
                                : kpi.value % 1 !== 0 ? kpi.value.toFixed(1) : kpi.value
                              : kpi.value
                            : "—"}
                        </span>
                        <span className={`text-[11px] mb-0.5 ${sub}`}>{kpi.unit}</span>
                      </div>
                      {isOpen && (kpi.interpretation || kpi.decision) && (
                        <div className={`mt-3 pt-3 flex flex-col gap-2 ${
                          dark ? "border-t border-white/[0.06]" : "border-t border-black/[0.06]"
                        }`}>
                          {kpi.interpretation && (
                            <p className={`text-[11px] leading-relaxed ${sub}`}>
                              📊 {kpi.interpretation}
                            </p>
                          )}
                          {kpi.decision && (
                            <div className="rounded-lg p-2"
                              style={{ background: color+"15", border:`1px solid ${color}30` }}>
                              <p className={`text-[11px] font-semibold ${txt}`}>
                                ✅ {kpi.decision}
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}