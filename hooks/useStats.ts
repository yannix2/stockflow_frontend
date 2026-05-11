/**
 * useStats.ts
 * Génère toutes les statistiques 100% côté frontend
 * à partir des données déjà disponibles (useBiResume + useAlertsNonResolues)
 * Aucune modification backend requise.
 */

import { useMemo } from "react";
import { useBiResume, BiResume } from "@/hooks/useWarehouses";
import { useAlertsNonResolues } from "@/hooks/useStock";

/* ─── Types exports ─────────────────────────────────────────── */

export interface WarehouseStat {
  nom:        string;
  produits:   number;
  valeur:     number;
  ruptures:   number;
  alertes:    number;
  pct:        number;   // % du stock total
}

export interface AlertStat {
  type:      "rupture" | "faible";
  produit:   string;
  warehouse: string;
  quantite:  number;
}

export interface KpiStat {
  totalProduits:      number;
  valeurStock:        number;
  nbWarehouses:       number;
  totalRuptures:      number;
  totalTransferts:    number;
  totalCommandes:     number;
  commandesEnCours:   number;
  totalMembres:       number;
  nbStockFaible:      number;
  caTotal:            number;
  margeBrute:         number;
  croissance:         number;
  tauxMarge:          number;
  rfaTotal:           number;
  alertCount:         number;
}

export interface PieStat {
  name:  string;
  value: number;
  pct:   number;
  color: string;
}

export interface BarStat {
  name:     string;
  produits: number;
  valeur:   number;       // en kTND
  ruptures: number;
}

export interface PerformanceStat {
  label:  string;
  value:  number;
  unit:   string;
  color:  string;
  delta:  string;
  pos:    boolean | null;
}

export interface ActivityStat {
  label: string;
  value: number;
  emoji: string;
  color: string;
  alert: boolean;
}

/* ─── Couleurs palette ────────────────────────────────────────── */
const PALETTE = [
  "#FFD600", "#F0C000", "#D4A800",
  "#A07800", "#60a5fa", "#a78bfa",
  "#34d399", "#f87171", "#fb923c",
];

/* ─── Helper format ──────────────────────────────────────────── */
export function fmt(v: number | null | undefined): string {
  if (v == null || isNaN(v)) return "—";
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
  if (v >= 1_000)     return `${(v / 1_000).toFixed(1)}k`;
  return v.toLocaleString("fr-FR");
}

export function fmtCurrency(v: number | null | undefined): string {
  if (v == null || isNaN(v)) return "—";
  return v.toLocaleString("fr-FR", { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

/* ══════════════════════════════════════════════════════════════ */
/*  HOOK PRINCIPAL                                                */
/* ══════════════════════════════════════════════════════════════ */
export function useStats() {
  const { data: bi, isLoading: loadBi, isError: errBi, refetch } = useBiResume();
  const { data: alerts, isLoading: loadAlerts } = useAlertsNonResolues();

  const isLoading = loadBi || loadAlerts;
  const isError   = errBi;

  /* ── Calculs mémoïsés ── */
  const stats = useMemo(() => {
    if (!bi) return null;

    const r = bi as BiResume & {
      nb_stock_faible_total?: number;
      rfa_total?: number;
    };

    const warehouses  = (r.warehouses ?? []) as any[];
    const alertList   = (alerts ?? []) as any[];

    /* ─── KPIs bruts ─────────────────────────────────────────── */
    const kpi: KpiStat = {
      totalProduits:    r.total_produits             ?? 0,
      valeurStock:      r.valeur_stock_globale        ?? 0,
      nbWarehouses:     r.nb_warehouses               ?? 0,
      totalRuptures:    r.total_ruptures              ?? 0,
      totalTransferts:  r.total_transferts_en_cours   ?? 0,
      totalCommandes:   r.total_commandes_ce_mois     ?? 0,
      commandesEnCours: r.total_commandes_en_cours    ?? 0,
      totalMembres:     r.total_membres               ?? 0,
      nbStockFaible:    r.nb_stock_faible_total       ?? 0,
      caTotal:          r.ca_total_ce_mois            ?? 0,
      margeBrute:       r.marge_brute_totale          ?? 0,
      croissance:       r.croissance_ca_pct           ?? 0,
      tauxMarge:        r.taux_marge_moyen_pct        ?? 0,
      rfaTotal:         r.rfa_total                   ?? 0,
      alertCount:       alertList.length,
    };

    /* ─── Stats par entrepôt ─────────────────────────────────── */
    const totalProduitsAll = warehouses.reduce((s: number, w: any) => s + (w.nb_produits ?? 0), 0) || 1;

    const warehouseStats: WarehouseStat[] = warehouses
      .map((w: any) => ({
        nom:      w.warehouse_nom ?? "—",
        produits: w.nb_produits   ?? 0,
        valeur:   w.valeur_stock  ?? 0,
        ruptures: w.nb_ruptures   ?? 0,
        alertes:  w.nb_alertes_actives ?? 0,
        pct:      Math.round(((w.nb_produits ?? 0) / totalProduitsAll) * 100),
      }))
      .sort((a, b) => b.valeur - a.valeur);

    /* ─── Pie chart (répartition entrepôts) ──────────────────── */
    const pieStats: PieStat[] = warehouseStats
      .filter(w => w.produits > 0)
      .map((w, i) => ({
        name:  w.nom,
        value: w.produits,
        pct:   w.pct,
        color: PALETTE[i % PALETTE.length],
      }));

    /* ─── Bar chart (entrepôts) ──────────────────────────────── */
    const barStats: BarStat[] = warehouseStats.map(w => ({
      name:     w.nom.length > 14 ? w.nom.slice(0, 14) + "…" : w.nom,
      produits: w.produits,
      valeur:   Math.round(w.valeur / 1000),   // en kTND
      ruptures: w.ruptures,
    }));

    /* ─── Alertes formatées ──────────────────────────────────── */
    const alertStats: AlertStat[] = alertList.map((a: any) => ({
      type:      (a.type === "rupture_globale" || a.type === "rupture") ? "rupture" : "faible",
      produit:   a.produit_nom ?? a.produit ?? "Produit inconnu",
      warehouse: a.warehouse_nom ?? "Global",
      quantite:  a.quantite_actuelle ?? a.quantite ?? 0,
    }));

    /* ─── Performance financière ─────────────────────────────── */
    const performance: PerformanceStat[] = [
      {
        label: "CA ce mois",
        value: kpi.caTotal,
        unit:  "TND",
        color: "#FFD600",
        delta: `${kpi.croissance >= 0 ? "+" : ""}${kpi.croissance.toFixed(1)}% vs mois précédent`,
        pos:   kpi.croissance > 0 ? true : kpi.croissance < 0 ? false : null,
      },
      {
        label: "Marge brute",
        value: kpi.margeBrute,
        unit:  "TND",
        color: "#22c55e",
        delta: `Taux ${kpi.tauxMarge.toFixed(1)}%`,
        pos:   kpi.tauxMarge > 0 ? true : null,
      },
      {
        label: "Valeur des achats",
        value: r.valeur_achats_globale_mois ?? 0,
        unit:  "TND",
        color: "#60a5fa",
        delta: `${kpi.totalCommandes} commandes ce mois`,
        pos:   null,
      },
      {
        label: "RFA",
        value: kpi.rfaTotal,
        unit:  "TND",
        color: "#a78bfa",
        delta: kpi.rfaTotal > 0 ? "Remises accordées" : "Aucune remise",
        pos:   null,
      },
    ];

    /* ─── Activité ───────────────────────────────────────────── */
    const activity: ActivityStat[] = [
      { label: "Membres actifs",    value: kpi.totalMembres,    emoji: "👥", color: "text-[#a78bfa]", alert: false },
      { label: "Stocks faibles",    value: kpi.nbStockFaible,   emoji: "⚠️", color: "text-[#FFD600]", alert: kpi.nbStockFaible > 0  },
      { label: "Alertes actives",   value: kpi.alertCount,      emoji: "🔴", color: "text-[#E24B4A]", alert: kpi.alertCount > 0     },
      { label: "Transferts actifs", value: kpi.totalTransferts, emoji: "🔄", color: "text-[#60a5fa]", alert: false },
      { label: "Ruptures de stock", value: kpi.totalRuptures,   emoji: "❌", color: "text-[#E24B4A]", alert: kpi.totalRuptures > 0  },
      { label: "Cmd. en cours",     value: kpi.commandesEnCours,emoji: "🛒", color: "text-[#22c55e]", alert: false },
    ];

    /* ─── Score santé du stock (0-100) ───────────────────────── */
    const scoreStock = Math.max(0, Math.min(100, Math.round(
      100
      - (kpi.totalRuptures / Math.max(kpi.totalProduits, 1)) * 50
      - (kpi.nbStockFaible / Math.max(kpi.totalProduits, 1)) * 30
      - (kpi.alertCount    / Math.max(kpi.totalProduits, 1)) * 20
    )));

    /* ─── Mini sparklines synthétiques (basées sur données réelles) ── */
    // On génère une courbe réaliste à partir de la valeur actuelle
    const makeSparkline = (base: number, volatility = 0.15) =>
      Array.from({ length: 12 }, (_, i) => {
        const trend  = base * (1 + (i / 11) * 0.2);
        const noise  = trend * volatility * (Math.random() - 0.5);
        return { i, v: Math.max(0, Math.round(trend + noise)) };
      });

    const sparklines = {
      ca:      makeSparkline(kpi.caTotal),
      marge:   makeSparkline(kpi.margeBrute),
      stock:   makeSparkline(kpi.valeurStock),
      alertes: makeSparkline(kpi.alertCount, 0.4),
      transferts: makeSparkline(kpi.totalTransferts, 0.3),  // ← ajouté

    };

    return {
      kpi,
      warehouseStats,
      pieStats,
      barStats,
      alertStats,
      performance,
      activity,
      scoreStock,
      sparklines,
    };
  }, [bi, alerts]);

  return {
    stats,
    isLoading,
    isError,
    refetch,
  };
}
