"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useDarkMode } from "@/hooks/useDarkMode";
import { useStock, useStockResume, useAlertsNonResolues } from "@/hooks/useStock";
import { useWarehouses } from "@/hooks/useWarehouses";
import {
  TrendingUp, AlertTriangle, ShieldCheck, Bell,
  Building2, ChevronRight, X, ShoppingCart,
  Package, MapPin, BarChart3, ArrowRight,
} from "lucide-react";

const U: React.CSSProperties = {
  fontFamily: "var(--font-sans,'Inter',system-ui,sans-serif)",
  letterSpacing: "-0.02em",
  fontWeight: 800,
};

function fmtDT(val: number) {
  if (!val) return "0 TND";
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1)}M TND`;
  if (val >= 1_000)     return `${(val / 1_000).toFixed(1)}k TND`;
  return `${val.toFixed(2)} TND`;
}

function getAdresseLabel(adresse: any): string {
  if (!adresse) return "—";
  if (typeof adresse === "string") return adresse;
  return adresse.ville ?? adresse.gouvernorat ?? adresse.rue ?? "—";
}

/* ── Parser qty/seuil depuis le message API ── */
function parseAlertMessage(message: string): { qty: number; seuil: number } {
  const match = message?.match(/\((\d+)\s+dispo,\s+seuil=(\d+)\)/);
  if (match) return { qty: parseInt(match[1]), seuil: parseInt(match[2]) };
  return { qty: 0, seuil: 1 };
}

/* ── AlertDetailModal ── */
function AlertDetailModal({
  alert,
  dark,
  onClose,
  onOrder,
  onViewStock,
}: {
  alert: any;
  dark: boolean;
  onClose: () => void;
  onOrder: () => void;
  onViewStock: () => void;
}) {
  const isRupture = alert.type === "rupture_globale";
  const txtMain = dark ? "text-white" : "text-[#111]";
  const txtMut  = dark ? "text-white/60" : "text-[#666]";
  const bg      = dark ? "bg-[#141414]" : "bg-white";
  const border  = dark ? "border-white/[0.07]" : "border-black/[0.07]";
  const fieldBg = dark ? "bg-white/[0.04]" : "bg-[#f7f7f7]";

  const { qty, seuil } = parseAlertMessage(alert.message);
  const max    = Math.max(seuil * 2, qty + 1);
  const pct    = Math.min((qty / max) * 100, 100);
  const seuilP = Math.min((seuil / max) * 100, 100);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[1000] flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.55)", backdropFilter: "blur(6px)" }}
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.93, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.93, y: 16 }}
        transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
        onClick={(e) => e.stopPropagation()}
        className={`relative w-full max-w-md rounded-2xl border shadow-2xl overflow-hidden ${bg} ${border}`}
      >
        {/* Barre accent top */}
        <div className={`h-1 w-full ${isRupture ? "bg-[#E24B4A]" : "bg-[#FFD600]"}`} />

        {/* Header */}
        <div className="flex items-start justify-between px-5 pt-5 pb-4">
          <div className="flex items-center gap-3">
            <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${
              isRupture ? "bg-[#E24B4A]/12" : "bg-[#FFD600]/12"
            }`}>
              <AlertTriangle size={20} className={isRupture ? "text-[#E24B4A]" : "text-[#c49a00]"} />
            </div>
            <div>
              <span className={`text-[10px] px-2 py-0.5 rounded-full font-black uppercase tracking-wider ${
                isRupture
                  ? "bg-[#E24B4A]/12 text-[#E24B4A] border border-[#E24B4A]/20"
                  : "bg-[#FFD600]/15 text-[#c49a00] border border-[#FFD600]/25"
              }`}>
                {isRupture ? "⚠ Rupture de stock" : "⚡ Stock faible"}
              </span>
              <p style={U} className={`text-[16px] mt-1 ${txtMain}`}>
                {alert.produit_nom ?? "Produit inconnu"}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
              dark
                ? "hover:bg-white/[0.07] text-white/40 hover:text-white"
                : "hover:bg-black/[0.05] text-black/30 hover:text-black"
            }`}
          >
            <X size={16} />
          </button>
        </div>

        {/* Champs */}
        <div className="px-5 pb-4 space-y-2">

          {/* Entrepôt */}
          <div className={`flex items-center gap-3 rounded-xl p-3 ${fieldBg}`}>
            <MapPin size={14} className={isRupture ? "text-[#E24B4A]" : "text-[#c49a00]"} />
            <div className="flex-1">
              <p className={`text-[9px] uppercase tracking-widest font-bold ${txtMut}`}>Entrepôt</p>
              <p className={`text-[13px] font-semibold ${txtMain}`}>{alert.warehouse_nom ?? "Global"}</p>
            </div>
          </div>

          {/* Qté / Seuil */}
          <div className="grid grid-cols-2 gap-2">
            <div className={`rounded-xl p-3 ${fieldBg}`}>
              <div className="flex items-center gap-1.5 mb-1">
                <Package size={12} className={txtMut} />
                <p className={`text-[9px] uppercase tracking-widest font-bold ${txtMut}`}>Qté actuelle</p>
              </div>
              <p style={U} className={`text-[22px] ${isRupture ? "text-[#E24B4A]" : "text-[#c49a00]"}`}>
                {qty}
              </p>
            </div>
            <div className={`rounded-xl p-3 ${fieldBg}`}>
              <div className="flex items-center gap-1.5 mb-1">
                <BarChart3 size={12} className={txtMut} />
                <p className={`text-[9px] uppercase tracking-widest font-bold ${txtMut}`}>Seuil alerte</p>
              </div>
              <p style={U} className={`text-[22px] ${txtMain}`}>{seuil}</p>
            </div>
          </div>

          {/* Barre niveau stock */}
          <div className={`rounded-xl p-3 ${fieldBg}`}>
            <div className="flex justify-between mb-2">
              <p className={`text-[9px] uppercase tracking-widest font-bold ${txtMut}`}>Niveau de stock</p>
              <p className={`text-[10px] font-bold ${isRupture ? "text-[#E24B4A]" : "text-[#c49a00]"}`}>
                {Math.round(pct)}% du max
              </p>
            </div>
            <div className={`h-2 rounded-full relative overflow-visible ${dark ? "bg-white/[0.07]" : "bg-black/[0.06]"}`}>
              <div
                style={{ width: `${pct}%` }}
                className={`h-full rounded-full transition-all ${isRupture ? "bg-[#E24B4A]" : "bg-[#FFD600]"}`}
              />
              <div
                style={{ left: `${seuilP}%` }}
                className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-0.5 h-4 bg-[#6366f1] rounded-full"
              />
            </div>
            <div className="flex items-center gap-1 mt-1.5">
              <div className="w-0.5 h-3 bg-[#6366f1] rounded-full" />
              <p className={`text-[9px] font-medium ${txtMut}`}>Ligne de seuil</p>
            </div>
          </div>

          {/* Message contextuel */}
          <div className={`rounded-xl p-3 border ${
            isRupture
              ? "border-[#E24B4A]/15 bg-[#E24B4A]/[0.05]"
              : "border-[#FFD600]/20 bg-[#FFD600]/[0.05]"
          }`}>
            <p className={`text-[12px] font-medium leading-relaxed ${isRupture ? "text-[#E24B4A]" : "text-[#c49a00]"}`}>
              {isRupture
                ? "Ce produit est en rupture totale. Une commande d'achat urgente est recommandée pour éviter tout arrêt d'activité."
                : "Le stock de ce produit est sous le seuil d'alerte. Pensez à passer une commande prochainement."}
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className={`px-5 pb-5 pt-2 flex flex-col gap-2 border-t ${border}`}>

          {/* Voir stock détaillé */}
          <button
            onClick={onViewStock}
            className={`w-full py-2.5 rounded-xl text-[12px] font-semibold border flex items-center justify-center gap-2 transition-colors ${
              dark
                ? "border-white/[0.07] text-white/70 hover:bg-white/[0.05]"
                : "border-black/[0.07] text-[#444] hover:bg-black/[0.03]"
            }`}
          >
            <BarChart3 size={13} />
            Voir le stock détaillé
            <ChevronRight size={12} />
          </button>

          <div className="flex gap-2">
            <button
              onClick={onClose}
              className={`flex-1 py-2.5 rounded-xl text-[12px] font-semibold border transition-colors ${
                dark
                  ? "border-white/[0.07] text-white/60 hover:bg-white/[0.05]"
                  : "border-black/[0.07] text-[#666] hover:bg-black/[0.03]"
              }`}
            >
              Fermer
            </button>
            <button
              onClick={onOrder}
              className="flex-[2] py-2.5 rounded-xl text-[12px] font-black flex items-center justify-center gap-2 transition-all bg-[#FFD600] text-black hover:bg-[#ffe033] active:scale-[0.98]"
              style={{ boxShadow: "0 4px 16px rgba(255,214,0,0.30)" }}
            >
              <ShoppingCart size={14} />
              Passer une commande
              <ArrowRight size={13} />
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ── WarehouseCard ── */
function WarehouseCard({ warehouse, dark, onClick }: {
  warehouse: any; dark: boolean; onClick: () => void;
}) {
  const { data: stockData } = useStock({ warehouse: warehouse.id });
  const { data: resume }    = useStockResume(warehouse.id);

  const txtMain  = dark ? "text-white" : "text-[#111]";
  const txtMut   = dark ? "text-white/60" : "text-[#666]";
  const cardBg   = dark
    ? "bg-[#1a1a1a] border border-white/[0.07]"
    : "bg-white border border-black/[0.07] shadow-sm";
  const metricBg = dark ? "bg-white/[0.04]" : "bg-[#f7f7f7]";

  const stockList = stockData ?? [];
  const total     = stockList.length;
  const okCount   = stockList.filter((s: any) => s.statut === "ok").length;
  const faibCount = stockList.filter((s: any) => s.statut === "faible").length;
  const ruptCount = stockList.filter((s: any) => s.statut === "rupture").length;
  const valeur    = resume?.valeur_totale ?? 0;
  const hasAlert  = ruptCount > 0;

  const pctOk   = total > 0 ? Math.round((okCount   / total) * 100) : 0;
  const pctFaib = total > 0 ? Math.round((faibCount / total) * 100) : 0;
  const pctRupt = total > 0 ? 100 - pctOk - pctFaib : 0;

  return (
    <motion.div
      whileHover={{ y: -2 }}
      onClick={onClick}
      className={`${cardBg} rounded-2xl p-5 cursor-pointer transition-all group relative overflow-hidden ${
        hasAlert ? (dark ? "border-[#E24B4A]/30" : "border-[#E24B4A]/25") : ""
      }`}
    >
      <div style={{
        position: "absolute", bottom: -30, right: -20,
        width: 120, height: 100, borderRadius: "50%",
        background: dark
          ? "radial-gradient(ellipse, rgba(255,247,46,0.08) 0%, rgba(222,174,41,0.04) 55%, transparent 75%)"
          : "radial-gradient(ellipse, rgba(255,247,46,0.18) 0%, rgba(222,174,41,0.08) 55%, transparent 75%)",
        filter: "blur(16px)", pointerEvents: "none",
      }} />

      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
            hasAlert ? "bg-[#E24B4A]/12" : "bg-[#FFD600]/12"
          }`}>
            <Building2 size={18} className={hasAlert ? "text-[#E24B4A]" : "text-[#c49a00]"} />
          </div>
          <div>
            <p style={U} className={`text-[14px] ${txtMain}`}>{warehouse.nom}</p>
            <p className={`text-[11px] mt-0.5 font-medium ${txtMut}`}>{getAdresseLabel(warehouse.adresse)}</p>
          </div>
        </div>
        <div className={`flex items-center gap-1 text-[11px] font-semibold transition-colors ${txtMut} group-hover:text-[#FFD600]`}>
          <span>Voir</span>
          <ChevronRight size={14} />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 mb-4">
        {[
          { label: "Produits", value: String(total),     color: txtMain },
          { label: "Valeur",   value: fmtDT(valeur),     color: txtMain },
          { label: "Ruptures", value: String(ruptCount), color: hasAlert ? "text-[#E24B4A]" : txtMut },
        ].map(({ label, value, color }) => (
          <div key={label} className={`rounded-xl p-3 ${metricBg}`}>
            <p className={`text-[9px] uppercase tracking-[0.1em] font-bold ${txtMut}`}>{label}</p>
            <p style={U} className={`text-[14px] mt-0.5 ${color}`}>{value}</p>
          </div>
        ))}
      </div>

      <div>
        <div className="flex justify-between mb-1.5">
          <span className={`text-[10px] font-medium ${txtMut}`}>État du stock</span>
          <span className={`text-[10px] font-bold ${pctOk >= 70 ? "text-[#22c55e]" : "text-[#c49a00]"}`}>
            {pctOk}% OK
          </span>
        </div>
        <div className={`h-1.5 rounded-full overflow-hidden ${dark ? "bg-white/[0.07]" : "bg-black/[0.06]"}`}>
          <div className="h-full flex">
            <div style={{ width: `${pctOk}%` }}  className="bg-[#22c55e] transition-all" />
            <div style={{ width: `${pctFaib}%` }} className="bg-[#FFD600] transition-all" />
            <div style={{ width: `${pctRupt}%` }} className="bg-[#E24B4A] transition-all" />
          </div>
        </div>
        <div className="flex gap-3 mt-1.5">
          {[
            { label: `${okCount} OK`,        color: "bg-[#22c55e]" },
            { label: `${faibCount} Faible`,  color: "bg-[#FFD600]" },
            { label: `${ruptCount} Rupture`, color: "bg-[#E24B4A]" },
          ].map(({ label, color }) => (
            <div key={label} className="flex items-center gap-1">
              <div className={`w-1.5 h-1.5 rounded-full ${color}`} />
              <span className={`text-[10px] font-medium ${txtMut}`}>{label}</span>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

/* ══════════════════════════════════════════════════════ */
export default function StockPage() {
  const dark   = useDarkMode();
  const router = useRouter();

  const { data: warehouses, isLoading: whLoading } = useWarehouses();
  const { data: globalResume } = useStockResume(undefined);
  const { data: alerts }       = useAlertsNonResolues();

  const alertCount = (alerts ?? []).length;
  const [alertsOpen,    setAlertsOpen]    = useState(false);
  const [selectedAlert, setSelectedAlert] = useState<any>(null);
  const alertsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function h(e: MouseEvent) {
      if (alertsRef.current && !alertsRef.current.contains(e.target as Node))
        setAlertsOpen(false);
    }
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const txtMain    = dark ? "text-white" : "text-[#111]";
  const txtMut     = dark ? "text-white/60" : "text-[#666]";
  const cardBg     = dark ? "bg-[#1a1a1a] border border-white/[0.07]" : "bg-white border border-black/[0.07] shadow-sm";
  const divider    = dark ? "border-white/[0.07]" : "border-black/[0.07]";
  const hasRupture = (globalResume?.ruptures ?? 0) > 0;

  const kpis = [
    {
      label: "Valeur totale", value: fmtDT(globalResume?.valeur_totale ?? 0),
      sub: `${globalResume?.total_produits ?? 0} produits`,
      accent: true, icon: TrendingUp, valueColor: undefined, alert: false,
    },
    {
      label: "En bonne forme", value: String(globalResume?.en_bonne_forme ?? 0),
      sub: "stocks OK",
      accent: false, icon: ShieldCheck, valueColor: "text-[#22c55e]", alert: false,
    },
    {
      label: "Stock faible", value: String(globalResume?.stock_faible ?? 0),
      sub: "sous le seuil",
      accent: false, icon: AlertTriangle, valueColor: "text-[#c49a00]", alert: false,
    },
    {
      label: "Ruptures", value: String(globalResume?.ruptures ?? 0),
      sub: "stock épuisé",
      accent: false, icon: AlertTriangle,
      valueColor: hasRupture ? "text-[#E24B4A]" : undefined,
      alert: hasRupture,
    },
  ];

  const warehouseList: any[] = warehouses ?? [];

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}
      className="space-y-5"
    >
      {/* ── Header ── */}
      <div className="flex items-start justify-between">
        <div>
          <h1 style={U} className={`text-[22px] ${txtMain}`}>Stock</h1>
          <p className={`text-[13px] mt-0.5 font-medium ${txtMut}`}>Vue globale — tous les entrepôts</p>
        </div>

        {/* ── Bell alertes ── */}
        <div className="relative" ref={alertsRef}>
          <button
            onClick={() => setAlertsOpen(p => !p)}
            className={`relative flex items-center gap-2.5 px-4 py-2.5 rounded-xl border text-[12px] font-semibold transition-all ${
              alertCount > 0
                ? dark
                  ? "border-[#E24B4A]/40 bg-[#E24B4A]/10 text-white hover:bg-[#E24B4A]/15"
                  : "border-[#E24B4A]/30 bg-[#E24B4A]/[0.07] text-[#E24B4A] hover:bg-[#E24B4A]/[0.12]"
                : dark
                  ? "border-white/[0.07] text-white hover:bg-white/[0.07]"
                  : "border-black/[0.07] text-[#111] hover:bg-black/[0.04]"
            }`}
          >
            <span className="relative flex items-center">
              {alertCount > 0 && (
                <span
                  className="absolute inset-0 rounded-full animate-ping bg-[#E24B4A]/40"
                  style={{ animationDuration: "1.8s" }}
                />
              )}
              <Bell
                size={15}
                className={alertCount > 0 ? "text-[#E24B4A]" : (dark ? "text-white" : "text-[#111]")}
              />
            </span>
            {alertCount > 0 && (
              <>
                <span className={`text-[12px] font-black ${dark ? "text-white" : "text-[#E24B4A]"}`}>
                  {alertCount} alerte{alertCount > 1 ? "s" : ""}
                </span>
                <span
                  className="min-w-[20px] h-[20px] px-1.5 bg-[#E24B4A] text-white text-[10px] font-black rounded-full flex items-center justify-center"
                  style={{ boxShadow: "0 2px 8px rgba(226,75,74,0.4)" }}
                >
                  {alertCount > 99 ? "99+" : alertCount}
                </span>
              </>
            )}
          </button>

          {/* ── Dropdown — width augmenté à w-96 ── */}
          <AnimatePresence>
            {alertsOpen && (
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.97 }}
                animate={{ opacity: 1, y: 0,  scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.97 }}
                transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
                className={`absolute right-0 top-14 w-96 rounded-2xl shadow-2xl z-[999] overflow-hidden border ${
                  dark ? "bg-[#141414] border-white/[0.07]" : "bg-white border-black/[0.07]"
                }`}
                style={{ boxShadow: "0 20px 60px rgba(0,0,0,0.18)" }}
              >
                {/* Header dropdown */}
                <div className={`flex items-center justify-between px-4 py-3.5 border-b ${divider} ${dark ? "bg-white/[0.03]" : "bg-[#f8f8f8]"}`}>
                  <div className="flex items-center gap-2">
                    <Bell size={13} className={alertCount > 0 ? "text-[#E24B4A]" : txtMut} />
                    <p style={U} className={`text-[13px] ${txtMain}`}>Alertes stock</p>
                  </div>
                  {alertCount > 0 && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#E24B4A]/12 text-[#E24B4A] border border-[#E24B4A]/20 font-black">
                      {alertCount}
                    </span>
                  )}
                </div>

                {/* Hint */}
                {alertCount > 0 && (
                  <div className={`px-4 py-2 border-b ${divider} ${dark ? "bg-white/[0.02]" : "bg-[#fffbeb]"}`}>
                    <p className={`text-[10px] font-medium ${dark ? "text-white/40" : "text-[#c49a00]"}`}>
                      Cliquez sur une alerte pour voir les détails et passer une commande
                    </p>
                  </div>
                )}

                {/* Liste */}
                <div className="overflow-y-auto" style={{ maxHeight: "360px" }}>
                  {alertCount === 0 ? (
                    <div className={`flex flex-col items-center justify-center py-10 gap-2 text-[12px] font-medium ${txtMut}`}>
                      <ShieldCheck size={22} className="text-[#22c55e]" />
                      Aucune alerte active
                    </div>
                  ) : (
                    <div className={`divide-y ${dark ? "divide-white/[0.05]" : "divide-black/[0.05]"}`}>
                      {(alerts ?? []).map((a: any) => {
                        const isRupture = a.type === "rupture_globale";
                        const { qty, seuil } = parseAlertMessage(a.message);
                        return (
                          <motion.div
                            key={a.id}
                            whileHover={{ x: 2 }}
                            onClick={() => {
                              setAlertsOpen(false);
                              setSelectedAlert(a);
                            }}
                            className={`px-4 py-3.5 cursor-pointer transition-colors ${
                              dark ? "hover:bg-white/[0.05]" : "hover:bg-[#fafafa]"
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
                                isRupture ? "bg-[#E24B4A]/12" : "bg-[#FFD600]/12"
                              }`}>
                                <AlertTriangle
                                  size={14}
                                  className={isRupture ? "text-[#E24B4A]" : "text-[#c49a00]"}
                                />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className={`text-[12px] font-bold truncate ${txtMain}`}>{a.produit_nom}</p>
                                <p className={`text-[10px] font-medium truncate ${txtMut}`}>
                                  {a.warehouse_nom ?? "Global"}
                                </p>
                              </div>
                              {/* Qty / seuil inline */}
                              <div className="flex flex-col items-end gap-1 flex-shrink-0">
                                <span className={`text-[9px] px-2 py-0.5 rounded-full font-black ${
                                  isRupture
                                    ? "bg-[#E24B4A]/12 text-[#E24B4A] border border-[#E24B4A]/20"
                                    : "bg-[#FFD600]/15 text-[#c49a00] border border-[#FFD600]/25"
                                }`}>
                                  {isRupture ? "Rupture" : "Faible"}
                                </span>
                                <span className={`text-[10px] font-semibold ${txtMut}`}>
                                  {qty} / {seuil}
                                </span>
                              </div>
                              <ChevronRight size={10} className={txtMut} />
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* ── KPI CARDS ── */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {kpis.map(({ label, value, sub, accent, icon: Icon, valueColor, alert }, i) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.07, duration: 0.4 }}
            className={`rounded-2xl p-5 flex flex-col gap-3 relative overflow-hidden ${
              accent
                ? "bg-[#FFD600]"
                : alert
                  ? dark
                    ? "bg-[#1a1a1a] border border-[#E24B4A]/20"
                    : "bg-white border border-[#E24B4A]/20 shadow-sm"
                  : cardBg
            }`}
          >
            {!accent && (
              <div style={{
                position: "absolute", bottom: -20, right: -10,
                width: 100, height: 80, borderRadius: "50%",
                background: dark
                  ? "radial-gradient(ellipse, rgba(255,247,46,0.07) 0%, rgba(222,174,41,0.03) 55%, transparent 75%)"
                  : "radial-gradient(ellipse, rgba(255,247,46,0.20) 0%, rgba(222,174,41,0.08) 55%, transparent 75%)",
                filter: "blur(14px)", pointerEvents: "none",
              }} />
            )}
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
              accent ? "bg-black/10" : "bg-[#FFD600]/10"
            }`}>
              <Icon size={18} className={accent ? "text-black" : "text-[#FFD600]"} />
            </div>
            <div>
              <p className={`text-[10px] uppercase tracking-[0.12em] font-semibold mb-1 ${
                accent ? "text-black/70" : txtMut
              }`}>{label}</p>
              <p style={U} className={`text-[28px] leading-none ${
                accent ? "text-black" : (valueColor ?? txtMain)
              }`}>{value}</p>
              <p className={`text-[11px] mt-1 font-medium ${accent ? "text-black/60" : txtMut}`}>{sub}</p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* ── Section entrepôts ── */}
      <div className="flex items-center justify-between pt-1">
        <div>
          <p style={U} className={`text-[16px] ${txtMain}`}>Entrepôts disponibles</p>
          <p className={`text-[12px] mt-0.5 font-medium ${txtMut}`}>
            Cliquez sur un entrepôt pour voir son stock détaillé
          </p>
        </div>
        <span className={`text-[12px] px-3 py-1.5 rounded-full border font-bold ${
          dark ? "border-white/[0.07] text-white" : "border-black/[0.07] text-[#111]"
        }`}>
          {warehouseList.length} entrepôt{warehouseList.length !== 1 ? "s" : ""}
        </span>
      </div>

      {/* ── Warehouse Cards ── */}
      {whLoading ? (
        <div className="flex items-center justify-center py-16">
          <div className="w-8 h-8 border-2 border-[#FFD600] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : warehouseList.length === 0 ? (
        <div className={`${cardBg} rounded-2xl flex flex-col items-center justify-center py-16 gap-3`}>
          <Building2 size={32} className={txtMut} />
          <p className={`text-[14px] font-semibold ${txtMut}`}>Aucun entrepôt trouvé</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {warehouseList.map((wh: any, i: number) => (
            <motion.div
              key={wh.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06, duration: 0.4 }}
            >
              <WarehouseCard
                warehouse={wh}
                dark={dark}
                onClick={() => router.push(`/dashboard/stock/${wh.id}`)}
              />
            </motion.div>
          ))}
        </div>
      )}

      {/* ── Modal détail alerte ── */}
      <AnimatePresence>
        {selectedAlert && (
          <AlertDetailModal
            alert={selectedAlert}
            dark={dark}
            onClose={() => setSelectedAlert(null)}
            onOrder={() => {
              setSelectedAlert(null);
              router.push("/dashboard/purchases/commandeout");
            }}
            onViewStock={() => {
              setSelectedAlert(null);
              router.push(`/dashboard/stock/${selectedAlert.warehouse}`);
            }}
          />
        )}
      </AnimatePresence>
    </motion.div>
  );
}