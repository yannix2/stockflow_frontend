"use client";

import { useEffect, useState } from "react";
import { useDarkMode } from "@/hooks/useDarkMode";
import { motion } from "framer-motion";
import {
  ShoppingCart, TrendingUp, CreditCard, Package,
  BarChart2, ExternalLink, RefreshCw,
} from "lucide-react";
import {
  ResponsiveContainer, AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell,
} from "recharts";

const BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

async function fetchAPI(path: string) {
  const res = await fetch(`${BASE}${path}`, { credentials: "include" });
  if (!res.ok) throw new Error(`${res.status}`);
  return res.json();
}
function toArray(v: any): any[] {
  if (Array.isArray(v)) return v;
  if (Array.isArray(v?.results)) return v.results;
  return [];
}
function fmt(v: number) {
  if (!v) return "0";
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
  if (v >= 1_000) return `${(v / 1_000).toFixed(1)}k`;
  return `${Math.round(v)}`;
}
function moisLabel(str: string) {
  const months = ["Jan","Fév","Mar","Avr","Mai","Jun","Jul","Aoû","Sep","Oct","Nov","Déc"];
  const d = new Date(str);
  return isNaN(d.getTime()) ? str : `${months[d.getMonth()]} ${d.getFullYear()}`;
}
function groupByMonth(items: any[], dateField: string, valueField?: string) {
  const map = new Map<string, number>();
  items.forEach((item) => {
    const raw = item[dateField];
    if (!raw) return;
    const key = raw.slice(0, 7); // YYYY-MM
    map.set(key, (map.get(key) ?? 0) + (valueField ? (parseFloat(item[valueField]) || 0) : 1));
  });
  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-6)
    .map(([mois, val]) => ({ mois: moisLabel(mois), val }));
}

const EMBED_URLS: Record<string, string> = {
  stock:     "PLACEHOLDER_STOCK",
  achats:    "PLACEHOLDER_ACHATS",
  ventes:    "PLACEHOLDER_VENTES",
  paiements: "PLACEHOLDER_PAIEMENTS",
};

const DASHBOARDS = [
  { id: "stock",     label: "Stock",     icon: Package,      accent: true  },
  { id: "achats",    label: "Achats",    icon: ShoppingCart, accent: false },
  { id: "ventes",    label: "Ventes",    icon: TrendingUp,   accent: false },
  { id: "paiements", label: "Paiements", icon: CreditCard,   accent: false },
];

const PIE_COLORS = ["#FFD600", "#FF8C00", "#22c55e", "#3b82f6", "#a855f7", "#ef4444"];

const ChartTip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[#111] text-white px-3 py-2 rounded-xl text-[11px] shadow-xl border border-yellow-500/20">
      <p className="font-bold text-yellow-400 mb-1">{label}</p>
      {payload.map((p: any, i: number) => (
        <p key={i}>{p.name} : {fmt(p.value)} {p.unit ?? ""}</p>
      ))}
    </div>
  );
};

export default function BiPage() {
  const dark = useDarkMode();
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(0);
  const [d, setD] = useState<any>({
    commandes: [], ventes: [], paiements: [], factures: [],
  });

  useEffect(() => {
    setLoading(true);
    Promise.allSettled([
      fetchAPI("/api/purchases/purchase-orders/"),
      fetchAPI("/api/sales/ventes/"),
      fetchAPI("/api/payments/"),
      fetchAPI("/api/reports/factures/"),
    ]).then(([cmds, ventes, paiem, factures]) => {
      setD({
        commandes: cmds.status     === "fulfilled" ? toArray(cmds.value)     : [],
        ventes:    ventes.status   === "fulfilled" ? toArray(ventes.value)   : [],
        paiements: paiem.status    === "fulfilled" ? toArray(paiem.value)    : [],
        factures:  factures.status === "fulfilled" ? toArray(factures.value) : [],
      });
      setLoading(false);
    });
  }, [refresh]);

  /* ── KPIs ── */
  const ca = d.ventes.reduce((s: number, v: any) =>
    s + (parseFloat(v.montant_total ?? v.total ?? 0)), 0);

  const valAchats = d.commandes.reduce((s: number, c: any) =>
    s + (parseFloat(c.montant_total ?? c.total ?? 0)), 0);

  const montantEnc = d.paiements
    .filter((p: any) => ["VALIDE", "valide", "paye", "PAYE"].includes(p.statut ?? p.status ?? ""))
    .reduce((s: number, p: any) => s + (parseFloat(p.montant ?? p.amount ?? 0)), 0);

  const nbFactures = d.factures.length;

  /* ── Courbe ventes par mois ── */
  const ventesParMois = groupByMonth(
    d.ventes,
    "date_vente",
    "montant_total"
  );

  /* ── Courbe achats par mois ── */
  const achatsParMois = groupByMonth(
    d.commandes,
    "date_commande",
    "montant_total"
  );

  /* ── Paiements par mode (pie) ── */
  const paiemByMode = (() => {
    const map: Record<string, number> = {};
    d.paiements.forEach((p: any) => {
      const m = p.mode_paiement ?? p.mode ?? p.type ?? "Autre";
      map[m] = (map[m] ?? 0) + (parseFloat(p.montant ?? p.amount ?? 0));
    });
    return Object.entries(map)
      .map(([name, value]) => ({ name, value }))
      .filter(e => e.value > 0)
      .sort((a, b) => b.value - a.value);
  })();

  /* ── Commandes achats par statut (bar) ── */
  const cmdByStatut = (() => {
    const map: Record<string, number> = {};
    d.commandes.forEach((c: any) => {
      const s = c.statut ?? "inconnu";
      map[s] = (map[s] ?? 0) + 1;
    });
    return Object.entries(map).map(([statut, count]) => ({ statut, count }));
  })();

  /* ── theme ── */
  const txt  = dark ? "text-white"    : "text-[#111]";
  const sub  = dark ? "text-white/50" : "text-black/50";
  const card = dark
    ? "bg-white/[0.04] border border-white/[0.07]"
    : "bg-white border border-black/[0.06] shadow-sm";
  const gridC = dark ? "rgba(255,255,255,0.04)" : "#f0f0f0";
  const tickC = dark ? "rgba(255,255,255,0.3)"  : "#9ca3af";

  const ROUTES: Record<string, string> = {
    stock: "/dashboard/stock/stats",
    achats: "/dashboard/purchases/stats",
    ventes: "/dashboard/sales/stats",
    paiements: "/dashboard/paiements/paiementsin/stats",
  };

  function handleOpen(id: string, label: string) {
    const route = ROUTES[id];
    if (!route) {
      alert(`Navigation non configurée pour "${label}"`);
      return;
    }
    window.location.assign(route);
  }

  const Spinner = () => (
    <div className="flex items-center justify-center py-10">
      <div className="w-6 h-6 border-2 border-[#FFD600] border-t-transparent rounded-full animate-spin" />
    </div>
  );

  const KPIS = [
    { label: "CA total",       value: `${fmt(ca)} DT`,         sub: `${d.ventes.length} ventes`,          accent: true  },
    { label: "Valeur achats",  value: `${fmt(valAchats)} DT`,  sub: `${d.commandes.length} commandes`,    accent: false },
    { label: "Encaissé",       value: `${fmt(montantEnc)} DT`, sub: `${d.paiements.length} paiements`,    accent: false },
    { label: "Factures",       value: String(nbFactures),       sub: "émises au total",                    accent: false },
  ];

  return (
    <div className="space-y-6 pb-8">

      {/* ── Header ── */}
      <div className="flex items-start justify-between">
        <div>
          <p className={`text-[11px] font-bold uppercase tracking-[0.15em] ${sub} mb-1`}>Rapports</p>
          <h1 className={`text-[28px] font-black leading-none ${txt} mb-1.5`}>BI & Analytics</h1>
          <p className={`text-[13px] ${sub}`}>Vision financière globale · Dashboards Power BI</p>
        </div>
        <button
          onClick={() => setRefresh(r => r + 1)}
          className={`flex items-center gap-2 px-3 py-2 rounded-xl text-[12px] font-semibold transition-all ${
            dark ? "bg-white/[0.06] text-white/60 hover:text-white" : "bg-black/[0.05] text-black/50 hover:text-black"
          }`}
        >
          <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
          Actualiser
        </button>
      </div>

      {/* ── Quick links ── */}
      <div>
        <p className={`text-[11px] font-bold uppercase tracking-[0.14em] ${sub} mb-3`}>
          Dashboards Power BI
        </p>
        <div className="grid grid-cols-4 gap-3">
          {DASHBOARDS.map((dash, index) => {
            const Icon = dash.icon;
            return (
              <motion.button
                key={dash.id}
                onClick={() => handleOpen(dash.id, dash.label)}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.06, duration: 0.32 }}
                whileHover={{ y: -2, transition: { duration: 0.15 } }}
                className={`rounded-xl overflow-hidden text-left transition-all ${
                  dash.accent ? "bg-[#FFD600] shadow-md shadow-yellow-500/20" : card
                }`}
              >
                <div className={`h-0.5 w-full bg-gradient-to-r from-[#FFD600] to-[#FF8C00] ${dash.accent ? "opacity-0" : ""}`} />
                <div className="px-4 py-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 ${
                      dash.accent ? "bg-black/10" : dark ? "bg-white/[0.07]" : "bg-black/[0.05]"
                    }`}>
                      <Icon size={15} className={dash.accent ? "text-black" : "text-[#FFD600]"} />
                    </div>
                    <div className="min-w-0">
                      <p className={`text-[13px] font-black leading-none ${dash.accent ? "text-black" : txt}`}>
                        {dash.label}
                      </p>
                      <p className={`text-[10px] mt-0.5 ${dash.accent ? "text-black/50" : sub}`}>Power BI</p>
                    </div>
                  </div>
                  <ExternalLink size={13} className={dash.accent ? "text-black/40" : sub} />
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* ── KPIs ── */}
      <div>
        <p className={`text-[11px] font-bold uppercase tracking-[0.14em] ${sub} mb-3`}>
          Indicateurs financiers
        </p>
        <div className="grid grid-cols-4 gap-3">
          {KPIS.map((kpi, i) => (
            <motion.div
              key={kpi.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06 + 0.1, duration: 0.35 }}
              className={`rounded-xl px-4 py-3.5 ${
                kpi.accent ? "bg-[#FFD600] shadow-md shadow-yellow-500/20" : card
              }`}
            >
              <p className={`text-[11px] font-bold mb-1 ${kpi.accent ? "text-black/60" : sub}`}>
                {kpi.label}
              </p>
              <p className={`text-[20px] font-black leading-none mb-1 ${kpi.accent ? "text-black" : txt}`}>
                {loading ? "…" : kpi.value}
              </p>
              <p className={`text-[10px] ${kpi.accent ? "text-black/50" : sub}`}>{kpi.sub}</p>
            </motion.div>
          ))}
        </div>
      </div>

      {/* ── Graphiques row 1 ── */}
      <div className="grid grid-cols-3 gap-4">

        {/* Courbe CA ventes par mois */}
        <motion.div
          initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.4 }}
          className={`col-span-2 ${card} rounded-xl p-5`}
        >
          <p className={`text-[13px] font-black mb-0.5 ${txt}`}>Évolution des ventes</p>
          <p className={`text-[11px] ${sub} mb-4`}>Montant par mois (6 derniers mois)</p>
          {loading ? <Spinner /> : ventesParMois.length === 0 ? (
            <p className={`text-[12px] ${sub} text-center py-8`}>Aucune vente</p>
          ) : (
            <ResponsiveContainer width="100%" height={160}>
              <AreaChart data={ventesParMois} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="vGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#FFD600" stopOpacity={dark ? 0.3 : 0.2} />
                    <stop offset="95%" stopColor="#FFD600" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridC} />
                <XAxis dataKey="mois" tick={{ fontSize: 10, fill: tickC }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: tickC }} axisLine={false} tickLine={false}
                  tickFormatter={(v) => v >= 1000 ? `${(v/1000).toFixed(0)}k` : v} />
                <Tooltip content={<ChartTip />} />
                <Area type="monotone" dataKey="val" name="Ventes" stroke="#FFD600" strokeWidth={2.5}
                  fill="url(#vGrad)" dot={{ fill: "#FFD600", r: 4, strokeWidth: 0 }} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </motion.div>

        {/* Pie paiements par mode */}
        <motion.div
          initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.28, duration: 0.4 }}
          className={`${card} rounded-xl p-5`}
        >
          <p className={`text-[13px] font-black mb-0.5 ${txt}`}>Paiements par mode</p>
          <p className={`text-[11px] ${sub} mb-3`}>Répartition des montants</p>
          {loading ? <Spinner /> : paiemByMode.length === 0 ? (
            <p className={`text-[12px] ${sub} text-center py-8`}>Aucun paiement</p>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={120}>
                <PieChart>
                  <Pie data={paiemByMode} cx="50%" cy="50%" innerRadius={35} outerRadius={55}
                    dataKey="value" nameKey="name" paddingAngle={3}>
                    {paiemByMode.map((_: any, i: number) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip content={<ChartTip />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-1.5 mt-2">
                {paiemByMode.map((p: any, i: number) => (
                  <div key={i} className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <div className="w-2 h-2 rounded-full" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                      <span className={`text-[10px] ${sub}`}>{p.name}</span>
                    </div>
                    <span className={`text-[10px] font-bold ${txt}`}>{fmt(p.value)} DT</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </motion.div>

      </div>

      {/* ── Graphiques row 2 ── */}
      <div className="grid grid-cols-2 gap-4">

        {/* Bar achats par mois */}
        <motion.div
          initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.32, duration: 0.4 }}
          className={`${card} rounded-xl p-5`}
        >
          <p className={`text-[13px] font-black mb-0.5 ${txt}`}>Achats par mois</p>
          <p className={`text-[11px] ${sub} mb-4`}>Montant total des commandes</p>
          {loading ? <Spinner /> : achatsParMois.length === 0 ? (
            <p className={`text-[12px] ${sub} text-center py-8`}>Aucun achat</p>
          ) : (
            <ResponsiveContainer width="100%" height={150}>
              <BarChart data={achatsParMois} margin={{ top: 4, right: 8, left: 0, bottom: 0 }} barSize={24}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridC} />
                <XAxis dataKey="mois" tick={{ fontSize: 10, fill: tickC }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: tickC }} axisLine={false} tickLine={false}
                  tickFormatter={(v) => v >= 1000 ? `${(v/1000).toFixed(0)}k` : v} />
                <Tooltip content={<ChartTip />} />
                <Bar dataKey="val" name="Achats" fill="#FF8C00" radius={[4,4,0,0]} opacity={0.85} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </motion.div>

        {/* Bar commandes par statut */}
        <motion.div
          initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.38, duration: 0.4 }}
          className={`${card} rounded-xl p-5`}
        >
          <p className={`text-[13px] font-black mb-0.5 ${txt}`}>Commandes par statut</p>
          <p className={`text-[11px] ${sub} mb-4`}>Répartition des commandes d'achat</p>
          {loading ? <Spinner /> : cmdByStatut.length === 0 ? (
            <p className={`text-[12px] ${sub} text-center py-8`}>Aucune commande</p>
          ) : (
            <ResponsiveContainer width="100%" height={150}>
              <BarChart data={cmdByStatut} layout="vertical"
                margin={{ top: 0, right: 16, left: 8, bottom: 0 }} barSize={14}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridC} horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 10, fill: tickC }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="statut" tick={{ fontSize: 10, fill: tickC }}
                  axisLine={false} tickLine={false} width={90} />
                <Tooltip content={<ChartTip />} />
                <Bar dataKey="count" name="Commandes" fill="#FFD600" radius={[0,4,4,0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </motion.div>

      </div>

      {/* ── Footer ── */}
      <p className={`text-center text-[11px] ${sub}`}>
        Les dashboards s'ouvrent dans un nouvel onglet · Connexion Power BI requise
      </p>

    </div>
  );
}