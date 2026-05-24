"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  LayoutDashboard, ShoppingCart, BarChart2,
  Building2, AlertTriangle, Package, Bell,
  Lightbulb, RefreshCw, TrendingUp, Clock,
} from "lucide-react";
import { useDarkMode } from "@/hooks/useDarkMode";
import { useCurrentUser } from "@/hooks/useAuth";

const BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

function getHello() {
  const h = new Date().getHours();
  if (h < 12) return "Bonjour";
  if (h < 18) return "Bon après-midi";
  return "Bonsoir";
}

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

export default function HomePage() {
  const dark           = useDarkMode();
  const { data: user } = useCurrentUser();
  const [data, setData]       = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(0);

  const txt  = dark ? "text-white"    : "text-[#111]";
  const sub  = dark ? "text-white/50" : "text-black/50";
  const card = dark
    ? "bg-white/[0.04] border border-white/[0.07]"
    : "bg-white border border-black/[0.06] shadow-sm";
  const divC = dark ? "border-white/[0.06]" : "border-black/[0.06]";

  useEffect(() => {
    setLoading(true);
    Promise.allSettled([
      fetchAPI("/api/alerts/non_resolues/"),
      fetchAPI("/api/stock/"),
      fetchAPI("/api/warehouses/"),
      fetchAPI("/api/purchases/purchase-orders/"),
      fetchAPI("/api/bi/kpis/"),
      fetchAPI("/api/sales/ventes/"),
    ]).then(([alerts, stock, warehouses, commandes, kpis, ventes]) => {
      setData({
        alerts:     alerts.status     === "fulfilled" ? toArray(alerts.value)     : [],
        stock:      stock.status      === "fulfilled" ? toArray(stock.value)      : [],
        warehouses: warehouses.status === "fulfilled" ? toArray(warehouses.value) : [],
        commandes:  commandes.status  === "fulfilled" ? toArray(commandes.value)  : [],
        kpis:       kpis.status       === "fulfilled" ? kpis.value                : null,
        ventes:     ventes.status     === "fulfilled" ? toArray(ventes.value)     : [],
      });
      setLoading(false);
    });
  }, [refresh]);

  const alertCount = data?.alerts?.length ?? 0;
  const stockList  = data?.stock     ?? [];
  const commandes  = data?.commandes ?? [];
  const warehouses = data?.warehouses ?? [];
  const ventes     = data?.ventes    ?? [];

  const ruptures   = stockList.filter((s: any) => (s.quantity ?? s.quantite ?? 0) <= 0).length;
  const totalStock = stockList.length;

  const pendingCmdes = commandes.filter((c: any) =>
    ["en_attente", "confirmee", "attente_livreur", "en_livraison"].includes(c.statut)
  ).length;

  const whCount = warehouses.filter((w: any) => w.status === "actif").length;

  const ventesAttente   = ventes.filter((v: any) => v.statut === "EN_ATTENTE").length;
  const ventesConfirmee = ventes.filter((v: any) => v.statut === "CONFIRMEE").length;
  const totalVentes     = ventes.length;

  const stockValue = data?.kpis?.kpis?.stock_value?.value ?? 0;
  const firstName  = user?.prenom || user?.username || "vous";

  const stockStatus = ruptures > 5 ? "danger" : ruptures > 0 ? "warning" : "ok";
  const alertStatus = alertCount > 10 ? "danger" : alertCount > 0 ? "warning" : "ok";
  const venteStatus = ventesAttente > 3 ? "warning" : "ok";

  const recentActivity = [
    ...(data?.alerts ?? []).slice(0, 2).map((a: any) => ({
      color: "#FFD600",
      text:  `Alerte — ${a.produit?.designation || a.produit_name || "produit"}`,
      time:  "récent",
      href:  "/dashboard/stock",
    })),
    ...commandes.filter((c: any) => c.statut === "recue").slice(0, 2).map((c: any) => ({
      color: "#22c55e",
      text:  `Commande ${c.code} reçue`,
      time:  "récent",
      href:  "/dashboard/purchases",
    })),
    ...commandes.filter((c: any) => c.statut === "en_livraison").slice(0, 1).map((c: any) => ({
      color: "#3b82f6",
      text:  `Commande ${c.code} en livraison`,
      time:  "en cours",
      href:  "/dashboard/purchases/livraisons",
    })),
    ...ventes.filter((v: any) => v.statut === "CONFIRMEE").slice(0, 1).map((v: any) => ({
      color: "#6366f1",
      text:  `Vente ${v.ref_vente} confirmée`,
      time:  "récent",
      href:  "/dashboard/ventes",
    })),
  ].slice(0, 5);

  const tipText = alertCount > 0
    ? `${alertCount} alertes stock non résolues. Consultez les KPIs CEO pour identifier les entrepôts critiques.`
    : ruptures > 0
      ? `${ruptures} produit${ruptures !== 1 ? "s" : ""} en rupture. Passez une commande auprès de vos fournisseurs.`
      : ventesAttente > 0
        ? `${ventesAttente} vente${ventesAttente !== 1 ? "s" : ""} en attente de confirmation. Traitez-les depuis le module ventes.`
        : "Tout est en ordre ! Consultez le dashboard BI pour analyser les tendances et anticiper les besoins.";

  function Badge({ status }: { status: string }) {
    const m: Record<string, string> = {
      ok:      "bg-[#dcfce7] text-[#15803d]",
      warning: "bg-[#fef9c3] text-[#a16207]",
      danger:  "bg-[#fee2e2] text-[#b91c1c]",
    };
    const l: Record<string, string> = {
      ok: "OK", warning: "Attention", danger: "Critique"
    };
    return (
      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${m[status] || m.ok}`}>
        {l[status] || "OK"}
      </span>
    );
  }

  // ── Accès rapide ─────────────────────────────────────────
  const QUICK = [
    {
      href: "/dashboard/stock",
      icon: Package,
      label: "Stock",
      desc: `${totalStock} produits`,
      accent: true,
    },
    {
      href: "/dashboard/purchases",
      icon: ShoppingCart,
      label: "Commandes",
      desc: `${pendingCmdes} en cours`,
      accent: false,
    },
    {
      href: "/dashboard/bi",
      icon: BarChart2,
      label: "BI & Analytics",
      desc: "Indicateurs clés",
      accent: false,
    },
    {
      href: "/dashboard/warehouses",
      icon: Building2,
      label: "Entrepôts",
      desc: `${whCount} actif${whCount !== 1 ? "s" : ""}`,
      accent: false,
    },
  ];

  // ── Lignes stock ─────────────────────────────────────────
  const STOCK_ROWS = [
    {
      icon: Package,
      bg: "#dcfce7", ic: "#15803d",
      label: "Produits en stock",
      desc:  `${totalStock} ligne${totalStock !== 1 ? "s" : ""} de stock`,
      status: "ok",
      href: "/dashboard/stock",
    },
    {
      icon: AlertTriangle,
      bg: "#fee2e2", ic: "#b91c1c",
      label: "Ruptures de stock",
      desc:  `${ruptures} produit${ruptures !== 1 ? "s" : ""} à qty ≤ 0`,
      status: stockStatus,
      href: "/dashboard/stock",
    },
    {
      icon: Bell,
      bg: "#fef9c3", ic: "#a16207",
      label: "Alertes actives",
      desc:  `${alertCount} non résolue${alertCount !== 1 ? "s" : ""}`,
      status: alertStatus,
      href: "/dashboard/stock",
    },
    {
      icon: Building2,
      bg: "#dbeafe", ic: "#1d4ed8",
      label: "Entrepôts actifs",
      desc:  `${whCount} dépôt${whCount !== 1 ? "s" : ""} opérationnel${whCount !== 1 ? "s" : ""}`,
      status: "ok",
      href: "/dashboard/warehouses",
    },
  ];

  // ── Lignes ventes ─────────────────────────────────────────
  const VENTES_ROWS = [
    {
      icon: TrendingUp,
      bg: "#dcfce7", ic: "#15803d",
      label: "Ventes confirmées",
      desc:  `${ventesConfirmee} vente${ventesConfirmee !== 1 ? "s" : ""} validée${ventesConfirmee !== 1 ? "s" : ""}`,
      status: "ok",
      href:  "/dashboard/ventes",
    },
    {
      icon: Clock,
      bg: "#fef9c3", ic: "#a16207",
      label: "Ventes en attente",
      desc:  `${ventesAttente} en attente de confirmation`,
      status: venteStatus,
      href:  "/dashboard/ventes",
    },
    {
      icon: ShoppingCart,
      bg: "#e0f2fe", ic: "#0369a1",
      label: "Commandes en cours",
      desc:  `${pendingCmdes} commande${pendingCmdes !== 1 ? "s" : ""} ouvertes`,
      status: pendingCmdes > 5 ? "warning" : "ok",
      href:  "/dashboard/purchases",
    },
    {
      icon: BarChart2,
      bg: "#ede9fe", ic: "#7c3aed",
      label: "Total ventes",
      desc:  `${totalVentes} vente${totalVentes !== 1 ? "s" : ""} au total`,
      status: "ok",
      href:  "/dashboard/ventes",
    },
  ];

  return (
    <div className="space-y-6 pb-8 max-w-5xl">

      {/* ── Greeting ── */}
      <div className="flex items-start justify-between">
        <div>
          <p className={`text-[11px] font-bold uppercase tracking-[0.15em] ${sub} mb-1`}>
            {getHello()}
          </p>
          <h1 className={`text-[28px] font-black leading-none ${txt} mb-2`}>
            {getHello()}, {firstName}
          </h1>
          <p className={`text-[13px] ${sub}`}>
            Voici un résumé de l&apos;activité StockFlow aujourd&apos;hui.
          </p>
        </div>
        <button onClick={() => setRefresh(r => r + 1)}
          className={`flex items-center gap-2 px-3 py-2 rounded-xl text-[12px] font-semibold transition-all ${
            dark
              ? "bg-white/[0.06] text-white/60 hover:text-white"
              : "bg-black/[0.05] text-black/50 hover:text-black"
          }`}>
          <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
          Actualiser
        </button>
      </div>

      {/* ── Alert banner ── */}
      {alertCount > 0 && (
        <div className="flex items-center gap-3 bg-[#fef9c3] border border-[#fde68a] rounded-xl px-4 py-3">
          <AlertTriangle size={16} className="text-[#a16207] flex-shrink-0" />
          <p className="flex-1 text-[13px] text-[#7a5c00]">
            <strong className="font-semibold text-[#5a4400]">
              {alertCount} alerte{alertCount !== 1 ? "s" : ""} stock active{alertCount !== 1 ? "s" : ""}
            </strong>
            {" "}— certains produits sont en rupture ou sous le seuil d&apos;alerte.
          </p>
          <Link href="/dashboard/stock"
            className="bg-[#FFD600] text-black text-[12px] font-bold px-3 py-1.5 rounded-lg whitespace-nowrap hover:bg-yellow-300 transition-colors">
            Voir les alertes
          </Link>
        </div>
      )}

      {/* ── Accès rapide ── */}
      <div>
        <p className={`text-[11px] font-bold uppercase tracking-[0.14em] ${sub} mb-3`}>
          Accès rapide
        </p>
        <div className="grid grid-cols-4 gap-3">
          {QUICK.map(q => {
            const Icon = q.icon;
            return (
              <Link key={q.href} href={q.href}
                className={`block rounded-xl p-4 transition-all hover:scale-[1.02] ${
                  q.accent
                    ? "bg-[#FFD600]"
                    : dark
                      ? "bg-white/[0.04] border border-white/[0.07] hover:border-[#FFD600]/40"
                      : "bg-white border border-black/[0.06] shadow-sm hover:border-[#FFD600]"
                }`}>
                <Icon size={20} className={`mb-3 ${q.accent ? "text-black" : "text-[#FFD600]"}`} />
                <p className={`text-[13px] font-bold mb-0.5 ${q.accent ? "text-black" : txt}`}>
                  {q.label}
                </p>
                <p className={`text-[11px] ${q.accent ? "text-black/50" : sub}`}>
                  {loading ? "..." : q.desc}
                </p>
              </Link>
            );
          })}
        </div>
      </div>

      {/* ── 3 cols ── */}
      <div className="grid grid-cols-3 gap-4">

        {/* Stock */}
        <div className={`${card} rounded-xl p-5`}>
          <div className="flex items-center justify-between mb-4">
            <p className={`text-[14px] font-bold ${txt}`}>Stock</p>
            <Link href="/dashboard/stock"
              className={`text-[12px] ${sub} hover:underline`}>
              Voir →
            </Link>
          </div>
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="w-6 h-6 border-2 border-[#FFD600] border-t-transparent rounded-full animate-spin" />
            </div>
          ) : STOCK_ROWS.map((row, i) => {
            const Icon = row.icon;
            return (
              <Link key={i} href={row.href}
                className={`flex items-center gap-3 py-2.5 hover:opacity-80 transition-opacity ${
                  i < STOCK_ROWS.length - 1 ? `border-b ${divC}` : ""
                }`}>
                <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
                  style={{ background: row.bg }}>
                  <Icon size={13} style={{ color: row.ic }} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`text-[12px] font-semibold ${txt} truncate`}>{row.label}</p>
                  <p className={`text-[10px] ${sub}`}>{row.desc}</p>
                </div>
                <Badge status={row.status} />
              </Link>
            );
          })}
        </div>

        {/* Ventes & Commandes */}
        <div className={`${card} rounded-xl p-5`}>
          <div className="flex items-center justify-between mb-4">
            <p className={`text-[14px] font-bold ${txt}`}>Ventes & Commandes</p>
            <Link href="/dashboard/ventes"
              className={`text-[12px] ${sub} hover:underline`}>
              Voir →
            </Link>
          </div>
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="w-6 h-6 border-2 border-[#FFD600] border-t-transparent rounded-full animate-spin" />
            </div>
          ) : VENTES_ROWS.map((row, i) => {
            const Icon = row.icon;
            return (
              <Link key={i} href={row.href}
                className={`flex items-center gap-3 py-2.5 hover:opacity-80 transition-opacity ${
                  i < VENTES_ROWS.length - 1 ? `border-b ${divC}` : ""
                }`}>
                <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
                  style={{ background: row.bg }}>
                  <Icon size={13} style={{ color: row.ic }} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`text-[12px] font-semibold ${txt} truncate`}>{row.label}</p>
                  <p className={`text-[10px] ${sub}`}>{row.desc}</p>
                </div>
                <Badge status={row.status} />
              </Link>
            );
          })}
        </div>

        {/* Activité récente */}
        <div className={`${card} rounded-xl p-5`}>
          <div className="flex items-center justify-between mb-4">
            <p className={`text-[14px] font-bold ${txt}`}>Activité récente</p>
            <Link href="/dashboard/purchases"
              className={`text-[12px] ${sub} hover:underline`}>
              Voir →
            </Link>
          </div>
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="w-6 h-6 border-2 border-[#FFD600] border-t-transparent rounded-full animate-spin" />
            </div>
          ) : recentActivity.length === 0 ? (
            <p className={`text-[12px] ${sub} text-center py-6`}>
              Aucune activité récente
            </p>
          ) : recentActivity.map((a, i) => (
            <Link key={i} href={a.href}
              className={`flex items-center gap-2.5 py-2.5 hover:opacity-80 transition-opacity ${
                i < recentActivity.length - 1 ? `border-b ${divC}` : ""
              }`}>
              <div className="w-2 h-2 rounded-full flex-shrink-0"
                style={{ background: a.color }} />
              <p className={`flex-1 text-[12px] ${txt} leading-snug`}>{a.text}</p>
              <span className={`text-[10px] ${sub} whitespace-nowrap`}>{a.time}</span>
            </Link>
          ))}
        </div>
      </div>

      {/* ── Tip du jour ── */}
      <div className="bg-[#111] rounded-xl p-5 flex items-start gap-4">
        <div className="w-9 h-9 rounded-xl bg-[#FFD600]/10 flex items-center justify-center flex-shrink-0 mt-0.5">
          <Lightbulb size={17} className="text-[#FFD600]" />
        </div>
        <div className="flex-1">
          <p className="text-[14px] font-bold text-white mb-1">Conseil du jour</p>
          <p className="text-[13px] text-white/50 leading-relaxed">{tipText}</p>
          <Link
            href={
              alertCount > 0     ? "/dashboard/stock"
              : ventesAttente > 0 ? "/dashboard/ventes"
              : "/dashboard/stock"
            }
            className="text-[12px] text-[#FFD600] mt-2 inline-block hover:underline">
            {alertCount > 0
              ? "Voir les alertes stock →"
              : ventesAttente > 0
                ? "Voir les ventes →"
                : "Voir le stock →"}
          </Link>
        </div>
        {stockValue > 0 && (
          <Link href="/dashboard/stock" className="text-right flex-shrink-0 hover:opacity-80 transition-opacity">
            <p className="text-[10px] text-white/30 uppercase tracking-wider mb-1">
              Valeur stock
            </p>
            <p className="text-[20px] font-black text-[#FFD600] leading-none">
              {(stockValue / 1000).toFixed(0)}k
            </p>
            <p className="text-[10px] text-white/30">TND</p>
          </Link>
        )}
        {totalVentes > 0 && (
          <Link href="/dashboard/ventes" className="text-right flex-shrink-0 hover:opacity-80 transition-opacity">
            <p className="text-[10px] text-white/30 uppercase tracking-wider mb-1">
              Ventes totales
            </p>
            <p className="text-[20px] font-black text-white leading-none">
              {totalVentes}
            </p>
            <p className="text-[10px] text-white/30">
              {ventesConfirmee} confirmées
            </p>
          </Link>
        )}
      </div>

    </div>
  );
}