"use client";

import { useState, useRef } from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import { useDarkMode } from "@/hooks/useDarkMode";
import { useSearchParams, useRouter } from "next/navigation";

// Next router

import {
  usePurchaseOrders, useCreatePurchaseOrder,
  useSuppliers, useChangerStatut,
  usePurchaseOrder, useRecevoirCommande,
  usePurchasesByCommande, usePaiementsByCommande,
} from "@/hooks/usePurchases";
import { useCurrentUser } from "@/hooks/useAuth";
import { useStock } from "@/hooks/useStock";
import { useWarehouses } from "@/hooks/useWarehouses";

import {
  ShoppingCart, Plus, X, Search,
  Package, TrendingUp, Clock, CheckCircle,
  Eye, AlertTriangle, Upload, Ban, ChevronDown,
  ExternalLink,

} from "lucide-react";

const U: React.CSSProperties = {
  fontFamily: "var(--font-sans, 'Inter', system-ui, sans-serif)",
  letterSpacing: "-0.02em",
  fontWeight: 800,
};
const POWERBI_URL = "https://app.powerbi.com/reportEmbed?reportId=95921972-b5f2-4089-ac53-0eb392b8b958&autoAuth=true&ctid=dbd6664d-4eb9-46eb-99d8-5c43ba153c61";
function fmtDT(val: number | string) {
  const n = Number(val);
  if (!n) return "0 DT";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M DT`;
  if (n >= 1_000)     return `${(n / 1_000).toFixed(1)}k DT`;
  return `${n.toFixed(2)} DT`;
}

const ADMIN_TRANSITIONS: Record<string, string[]> = {
  en_attente:      ["annulee"],
  en_preparation:  ["annulee"],
  en_pointage:     [],
  confirmee:       [],
  en_livraison:    [],
  attente_livreur: [],
  livre:           [],
  recue:           [],
  annulee:         [],
  refusee:         [],
};
const STATUTS_RECEVABLES = ["en_livraison", "livre"];

const STATUT_CONFIG: Record<string, { label: string; light: string; dark: string; dot: string }> = {
  en_attente:      { label: "En attente",      light: "bg-black/[0.05] text-[#555] border border-black/[0.07]",         dark: "bg-white/10 text-white/50 border border-white/10",          dot: "#9CA3AF" },
  en_preparation:  { label: "En préparation",  light: "bg-[#60a5fa]/12 text-[#3b82f6] border border-[#60a5fa]/20",      dark: "bg-[#60a5fa]/12 text-[#60a5fa] border border-[#60a5fa]/20", dot: "#3B82F6" },
  en_pointage:     { label: "En pointage",     light: "bg-purple-100 text-purple-700 border border-purple-200",         dark: "bg-purple-500/15 text-purple-400 border border-purple-500/20",dot: "#8B5CF6" },
  confirmee:       { label: "Confirmée",       light: "bg-[#FFD600]/12 text-[#c49a00] border border-[#FFD600]/20",      dark: "bg-[#FFD600]/12 text-[#c49a00] border border-[#FFD600]/20",  dot: "#FFD600" },
  attente_livreur: { label: "Attente livreur", light: "bg-[#fb923c]/12 text-[#fb923c] border border-[#fb923c]/20",      dark: "bg-[#fb923c]/12 text-[#fb923c] border border-[#fb923c]/20",  dot: "#F97316" },
  en_livraison:    { label: "En livraison",    light: "bg-[#38bdf8]/12 text-[#0ea5e9] border border-[#38bdf8]/20",      dark: "bg-[#38bdf8]/12 text-[#38bdf8] border border-[#38bdf8]/20",  dot: "#0EA5E9" },
  livre:           { label: "Livré",           light: "bg-[#22c55e]/12 text-[#22c55e] border border-[#22c55e]/20",      dark: "bg-[#22c55e]/12 text-[#22c55e] border border-[#22c55e]/20",  dot: "#22C55E" },
  recue:           { label: "Reçue",           light: "bg-[#FFD600] text-black",                                        dark: "bg-[#FFD600] text-black",                                    dot: "#FFD600" },
  annulee:         { label: "Annulée",         light: "bg-[#E24B4A]/12 text-[#E24B4A] border border-[#E24B4A]/20",      dark: "bg-[#E24B4A]/12 text-[#E24B4A] border border-[#E24B4A]/20",  dot: "#EF4444" },
  refusee:         { label: "Refusée",         light: "bg-[#E24B4A]/12 text-[#E24B4A] border border-[#E24B4A]/20",      dark: "bg-[#E24B4A]/12 text-[#E24B4A] border border-[#E24B4A]/20",  dot: "#EF4444" },
};

function getAdminActions(statut: string) {
  return {
    canCancel:    ADMIN_TRANSITIONS[statut]?.includes("annulee") ?? false,
    canReceive:   STATUTS_RECEVABLES.includes(statut),
    hasAnyAction: (ADMIN_TRANSITIONS[statut]?.includes("annulee") ?? false) || STATUTS_RECEVABLES.includes(statut),
  };
}

function getAdminStatusInfo(statut: string): { message: string; type: "info"|"warning"|"success"|"neutral" } {
  const map: Record<string, { message: string; type: "info"|"warning"|"success"|"neutral" }> = {
    en_attente:      { message: "En attente de traitement. Vous pouvez annuler.",                type: "neutral" },
    en_preparation:  { message: "Le fournisseur prépare la commande. Vous pouvez annuler.",      type: "info"    },
    en_pointage:     { message: "En cours de pointage. Aucune action admin.",                    type: "neutral" },
    confirmee:       { message: "Commande confirmée. En attente du fournisseur.",                type: "info"    },
    attente_livreur: { message: "En attente d'un livreur. Aucune action admin.",                 type: "neutral" },
    en_livraison:    { message: "En cours de livraison. Vous pouvez réceptionner.",              type: "info"    },
    livre:           { message: "Livré. Vous pouvez réceptionner avec facture.",                 type: "success" },
    recue:           { message: "Commande réceptionnée. Stock entré.",                           type: "success" },
    annulee:         { message: "Commande annulée.",                                             type: "warning" },
    refusee:         { message: "Commande refusée par le fournisseur.",                          type: "warning" },
  };
  return map[statut] ?? { message: "", type: "neutral" };
}

function inpCls(dark: boolean) {
  return `w-full px-4 py-3 text-[13px] rounded-xl border transition-colors focus:outline-none ${
    dark
      ? "bg-[#111] border-white/[0.07] text-white placeholder:text-white/30 focus:border-[#FFD600]/40 [&>option]:bg-[#111] [&>option]:text-white"
      : "bg-white border-black/[0.07] text-[#111] placeholder:text-black/30 focus:border-[#FFD600]/60 [&>option]:bg-white [&>option]:text-[#111]"
  }`;
}

function Lbl({ dark, children }: { dark: boolean; children: React.ReactNode }) {
  return (
    <label className={`block text-[10px] font-bold uppercase tracking-[0.12em] mb-2 ${dark ? "text-white" : "text-[#111]"}`}>
      {children}
    </label>
  );
}

function Modal({ children, onClose, dark, wide = false }: {
  children: React.ReactNode; onClose: () => void; dark: boolean; wide?: boolean;
}) {
  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 backdrop-blur-sm" onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        onClick={e => e.stopPropagation()}
        className={`w-full ${wide ? "max-w-2xl" : "max-w-md"} mx-4 rounded-2xl shadow-2xl flex flex-col border ${
          dark ? "bg-[#1a1a1a] border-white/[0.07]" : "bg-white border-black/[0.07]"
        }`}
        style={{ maxHeight: "92vh" }}
      >
        <div className="h-0.5 w-full bg-gradient-to-r from-[#fff72e] via-[#FFD600] to-[#deae29] flex-shrink-0" />
        {children}
      </motion.div>
    </div>
  );
}

function MHead({ title, sub, icon, onClose, dark }: {
  title: string; sub?: string; icon: React.ReactNode; onClose: () => void; dark: boolean;
}) {
  return (
    <div className={`flex-shrink-0 flex items-center justify-between px-6 py-5 border-b ${dark ? "border-white/[0.07]" : "border-black/[0.07]"}`}>
      <div className="flex items-center gap-3">
        {icon}
        <div>
          <p style={U} className={`text-[15px] ${dark ? "text-white" : "text-[#111]"}`}>{title}</p>
          {sub && <p className={`text-[11px] mt-0.5 ${dark ? "text-white/60" : "text-[#333]"}`}>{sub}</p>}
        </div>
      </div>
      <button onClick={onClose}
        className={`w-8 h-8 rounded-xl flex items-center justify-center border transition-colors ${
          dark ? "border-white/[0.07] hover:bg-white/[0.07] text-white/50"
               : "border-black/[0.07] hover:bg-black/[0.04] text-black/50"
        }`}>
        <X size={14} />
      </button>
    </div>
  );
}

function MFoot({ children, dark }: { children: React.ReactNode; dark: boolean }) {
  return (
    <div className={`flex-shrink-0 flex gap-3 px-6 py-4 border-t ${dark ? "border-white/[0.07]" : "border-black/[0.07]"}`}>
      {children}
    </div>
  );
}

function CancelBtn({ onClick, dark, label = "Annuler" }: { onClick: () => void; dark: boolean; label?: string }) {
  return (
    <button onClick={onClick}
      className={`flex-1 py-3 rounded-xl border text-[13px] font-bold transition-colors ${
        dark
          ? "border-[#E24B4A]/25 text-white hover:bg-[#E24B4A]/10 hover:text-[#E24B4A] hover:border-[#E24B4A]/40"
          : "border-[#E24B4A]/20 text-[#111] hover:bg-[#E24B4A]/8 hover:text-[#E24B4A] hover:border-[#E24B4A]/35"
      }`}>
      {label}
    </button>
  );
}

function CloseBtn({ onClick, dark }: { onClick: () => void; dark: boolean }) {
  return (
    <button onClick={onClick}
      className={`flex-1 py-3 rounded-xl border text-[13px] font-bold transition-colors ${
        dark ? "border-white/[0.07] text-white hover:bg-white/[0.07]"
             : "border-black/[0.07] text-[#111] hover:bg-black/[0.04]"
      }`}>
      Fermer
    </button>
  );
}

function AchatDetailModal({ achats, onClose, dark }: { achats: any[]; onClose: () => void; dark: boolean }) {
  const txtMain = dark ? "text-white" : "text-[#111]";
  const txtMut  = dark ? "text-white/50" : "text-[#555]";
  const divCls  = dark ? "border-white/[0.07]" : "border-black/[0.07]";
  const thBg    = dark ? "bg-[#222]" : "bg-[#f8f8f8]";
  const rowHov  = dark ? "hover:bg-white/[0.04]" : "hover:bg-black/[0.025]";
  return (
    <Modal onClose={onClose} dark={dark} wide>
      <MHead title="Bons d'achat"
        sub={`${achats.length} achat${achats.length > 1 ? "s" : ""} lié${achats.length > 1 ? "s" : ""}`}
        icon={<div className="w-10 h-10 bg-[#FFD600]/12 rounded-xl flex items-center justify-center"><ShoppingCart size={17} className="text-[#c49a00]" /></div>}
        onClose={onClose} dark={dark} />
      <div className="flex-1 overflow-y-auto">
        <table className="w-full">
          <thead>
            <tr className={`${thBg} border-b ${divCls}`}>
              {["Référence","Montant payé","Frais transport","Date"].map(h => (
                <th key={h} className={`text-left px-5 py-3 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {achats.map((a: any) => (
              <tr key={a.id} className={`border-b ${divCls} transition-colors ${rowHov}`}>
                <td className="px-5 py-3.5"><p style={U} className={`text-[12px] ${txtMut}`}>{a.reference ?? a.code ?? `#${a.id}`}</p></td>
                <td className="px-5 py-3.5"><p style={U} className={`text-[13px] ${txtMain}`}>{fmtDT(a.montant_paye ?? a.montant ?? 0)}</p></td>
                <td className={`px-5 py-3.5 text-[13px] ${txtMut}`}>{fmtDT(a.frais_transport ?? 0)}</td>
                <td className={`px-5 py-3.5 text-[12px] ${txtMut}`}>{a.created_at ? new Date(a.created_at).toLocaleDateString("fr-FR") : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <MFoot dark={dark}><CloseBtn onClick={onClose} dark={dark} /></MFoot>
    </Modal>
  );
}

function PaiementDetailModal({ paiements, onClose, dark }: { paiements: any[]; onClose: () => void; dark: boolean }) {
  const txtMain = dark ? "text-white" : "text-[#111]";
  const txtMut  = dark ? "text-white/50" : "text-[#555]";
  const divCls  = dark ? "border-white/[0.07]" : "border-black/[0.07]";
  const thBg    = dark ? "bg-[#222]" : "bg-[#f8f8f8]";
  const rowHov  = dark ? "hover:bg-white/[0.04]" : "hover:bg-black/[0.025]";
  const total   = paiements.reduce((s: number, p: any) => s + Number(p.montant ?? 0), 0);
  return (
    <Modal onClose={onClose} dark={dark} wide>
      <MHead title="Paiements"
        sub={`${paiements.length} paiement${paiements.length > 1 ? "s" : ""} · Total ${fmtDT(total)}`}
        icon={<div className="w-10 h-10 bg-[#22c55e]/12 rounded-xl flex items-center justify-center"><CheckCircle size={17} className="text-[#22c55e]" /></div>}
        onClose={onClose} dark={dark} />
      <div className="flex-1 overflow-y-auto">
        <table className="w-full">
          <thead>
            <tr className={`${thBg} border-b ${divCls}`}>
              {["Référence","Montant","Mode","Note","Date"].map(h => (
                <th key={h} className={`text-left px-5 py-3 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {paiements.map((p: any) => (
              <tr key={p.id} className={`border-b ${divCls} transition-colors ${rowHov}`}>
                <td className="px-5 py-3.5"><p style={U} className={`text-[12px] ${txtMut}`}>{p.reference ?? `#${p.id}`}</p></td>
                <td className="px-5 py-3.5"><p style={U} className={`text-[13px] ${txtMain}`}>{fmtDT(p.montant)}</p></td>
                <td className="px-5 py-3.5">
                  <span className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-bold ${
                    dark ? "bg-[#60a5fa]/10 text-[#60a5fa] border border-[#60a5fa]/20"
                         : "bg-[#60a5fa]/8 text-[#3b82f6] border border-[#60a5fa]/20"
                  }`}>{p.mode_paiement_display ?? p.mode_paiement ?? "—"}</span>
                </td>
                <td className={`px-5 py-3.5 text-[12px] ${txtMut}`}>{p.note || "—"}</td>
                <td className={`px-5 py-3.5 text-[12px] ${txtMut}`}>{p.created_at ? new Date(p.created_at).toLocaleDateString("fr-FR") : "—"}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className={`${thBg} border-t ${divCls}`}>
              <td colSpan={4} className={`px-5 py-3 text-[12px] font-bold ${txtMut}`}>Total</td>
              <td className="px-5 py-3"><p style={U} className="text-[14px] text-[#22c55e]">{fmtDT(total)}</p></td>
            </tr>
          </tfoot>
        </table>
      </div>
      <MFoot dark={dark}><CloseBtn onClick={onClose} dark={dark} /></MFoot>
    </Modal>
  );
}

function AchatCell({ commandeId, dark }: { commandeId: number; dark: boolean }) {
  const { data: achats } = usePurchasesByCommande(commandeId);
  const [show, setShow]  = useState(false);
  const txtMut = dark ? "text-white/50" : "text-[#555]";
  if (!achats || achats.length === 0) return <span className={`text-[11px] italic ${txtMut}`}>—</span>;
  return (
    <>
      <div className="flex flex-col gap-1">
        {achats.map((a: any) => (
          <button key={a.id} onClick={() => setShow(true)}
            className={`inline-flex px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
              dark ? "bg-white/[0.07] border-white/[0.07] text-white hover:text-[#FFD600] hover:border-[#FFD600]/40"
                   : "bg-black/[0.04] border-black/[0.07] text-[#111] hover:text-[#c49a00] hover:border-[#FFD600]/40"
            }`}>
            {a.reference ?? a.code ?? `#${a.id}`}
          </button>
        ))}
      </div>
      {show && typeof window !== "undefined" && createPortal(
        <AchatDetailModal achats={achats} onClose={() => setShow(false)} dark={dark} />, document.body
      )}
    </>
  );
}

function PaiementCell({ commandeId, dark }: { commandeId: number; dark: boolean }) {
  const { data: paiements } = usePaiementsByCommande(commandeId, { enabled: !!commandeId && commandeId > 0 });
  const [show, setShow] = useState(false);
  const txtMut = dark ? "text-white/50" : "text-[#555]";
  if (!paiements || paiements.length === 0) return <span className={`text-[11px] italic ${txtMut}`}>—</span>;
  return (
    <>
      <div className="flex flex-col gap-1">
        {paiements.map((p: any) => (
          <button key={p.id} onClick={() => setShow(true)}
            className={`inline-flex px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
              dark ? "bg-[#22c55e]/10 border-[#22c55e]/20 text-[#22c55e] hover:bg-[#22c55e]/15"
                   : "bg-[#22c55e]/8 border-[#22c55e]/20 text-[#22c55e] hover:bg-[#22c55e]/12"
            }`}>
            {p.reference ?? `#${p.id}`}
          </button>
        ))}
      </div>
      {show && typeof window !== "undefined" && createPortal(
        <PaiementDetailModal paiements={paiements} onClose={() => setShow(false)} dark={dark} />, document.body
      )}
    </>
  );
}

function OrderDetailDialog({ orderId, onClose, dark }: { orderId: number; onClose: () => void; dark: boolean }) {
  const { data: order, isLoading } = usePurchaseOrder(orderId);
  const txtMain = dark ? "text-white" : "text-[#111]";
  const txtMut  = dark ? "text-white/60" : "text-[#333]";
  const divCls  = dark ? "border-white/[0.07]" : "border-black/[0.07]";
  const rowBg   = dark ? "bg-white/[0.04] border-white/[0.07]" : "bg-[#f8f8f8] border-black/[0.07]";
  const thBg    = dark ? "bg-[#222] border-white/[0.07]" : "bg-[#f8f8f8] border-black/[0.07]";
  return (
    <Modal onClose={onClose} dark={dark} wide>
      <MHead
        title={order?.code ?? "Commande"}
        sub={order ? `${order.fournisseur_nom} · ${order.depot_nom}` : undefined}
        icon={<div className={`w-10 h-10 rounded-xl flex items-center justify-center ${dark ? "bg-white/10" : "bg-[#111]"}`}><ShoppingCart size={17} className="text-white" /></div>}
        onClose={onClose} dark={dark}
      />
      <div className="flex-1 overflow-y-auto px-6 py-5">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="w-7 h-7 border-2 border-[#FFD600] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : !order ? null : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className={`p-3 rounded-xl border ${rowBg}`}>
                <p className={`text-[10px] uppercase tracking-wider mb-1.5 ${txtMut}`}>Statut</p>
                {(() => {
                  const st = STATUT_CONFIG[order.statut] ?? { label: order.statut_display, light: "bg-black/[0.05] text-[#555]", dark: "bg-white/10 text-white/50", dot: "#9CA3AF" };
                  return (
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${dark ? st.dark : st.light}`}>
                      <span className="w-1.5 h-1.5 rounded-full" style={{ background: st.dot }} />
                      {order.statut_display}
                    </span>
                  );
                })()}
              </div>
              <div className={`p-3 rounded-xl border ${rowBg}`}>
                <p className={`text-[10px] uppercase tracking-wider mb-1.5 ${txtMut}`}>Date commande</p>
                <p style={U} className={`text-[13px] ${txtMain}`}>{new Date(order.date_commande).toLocaleDateString("fr-FR")}</p>
              </div>
            </div>
            {(() => {
              const info = getAdminStatusInfo(order.statut);
              if (!info.message) return null;
              const cls: Record<string, string> = {
                info:    dark ? "bg-[#60a5fa]/8 border-[#60a5fa]/20 text-[#60a5fa]" : "bg-blue-50 border-blue-200 text-blue-800",
                warning: dark ? "bg-[#E24B4A]/8 border-[#E24B4A]/20 text-[#E24B4A]" : "bg-red-50 border-red-200 text-red-800",
                success: dark ? "bg-[#22c55e]/8 border-[#22c55e]/20 text-[#22c55e]" : "bg-green-50 border-green-200 text-green-800",
                neutral: dark ? "bg-white/[0.04] border-white/[0.07] text-white/50"  : "bg-[#f8f8f8] border-black/[0.07] text-[#555]",
              };
              return <div className={`p-3 border rounded-xl text-[12px] font-medium ${cls[info.type]}`}>{info.message}</div>;
            })()}
            <div className="p-4 bg-[#FFD600] rounded-xl">
              <div className="grid grid-cols-3 gap-3">
                {[
                  { label: "Montant HT",         value: fmtDT(order.montant_ht)  },
                  { label: `TVA (${order.tva}%)`, value: fmtDT(order.montant_tva) },
                  { label: "Total TTC",           value: fmtDT(order.montant_ttc), big: true },
                ].map(({ label, value, big }) => (
                  <div key={label}>
                    <p className="text-[10px] text-black/60 uppercase tracking-wider mb-1">{label}</p>
                    <p style={U} className={`text-black ${big ? "text-[16px]" : "text-[13px]"}`}>{value}</p>
                  </div>
                ))}
              </div>
            </div>
            {(Number(order.frais_transport) > 0 || Number(order.frais_supplementaires) > 0) && (
              <div className="grid grid-cols-2 gap-3">
                {Number(order.frais_transport) > 0 && (
                  <div className={`p-3 rounded-xl border ${rowBg}`}>
                    <p className={`text-[10px] uppercase tracking-wider mb-1 ${txtMut}`}>Frais transport</p>
                    <p style={U} className={`text-[13px] ${txtMain}`}>{fmtDT(order.frais_transport)}</p>
                  </div>
                )}
                {Number(order.frais_supplementaires) > 0 && (
                  <div className={`p-3 rounded-xl border ${rowBg}`}>
                    <p className={`text-[10px] uppercase tracking-wider mb-1 ${txtMut}`}>Frais supplémentaires</p>
                    <p style={U} className={`text-[13px] ${txtMain}`}>{fmtDT(order.frais_supplementaires)}</p>
                  </div>
                )}
              </div>
            )}
            <div>
              <p className={`text-[10px] font-bold uppercase tracking-[0.12em] mb-2 ${dark ? "text-white" : "text-[#111]"}`}>Produits ({order.lignes?.length ?? 0})</p>
              <div className={`rounded-xl border overflow-hidden ${divCls}`}>
                <table className="w-full">
                  <thead>
                    <tr className={`border-b ${thBg}`}>
                      {["Produit","Qté","Prix achat","Total"].map(h => (
                        <th key={h} className={`text-left px-4 py-2 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {(order.lignes ?? []).map((l: any) => (
                      <tr key={l.id} className={`border-b last:border-0 transition-colors ${dark ? "border-white/[0.05] hover:bg-white/[0.04]" : "border-black/[0.04] hover:bg-black/[0.025]"}`}>
                        <td style={U} className={`px-4 py-2.5 text-[12px] ${txtMain}`}>{l.produit_nom}</td>
                        <td className={`px-4 py-2.5 text-[12px] ${txtMut}`}>{l.quantite}</td>
                        <td className={`px-4 py-2.5 text-[12px] ${txtMut}`}>{fmtDT(l.prix_achat)}</td>
                        <td style={U} className={`px-4 py-2.5 text-[12px] ${txtMain}`}>{fmtDT(l.montant_total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            {order.note && (
              <div className={`p-3 rounded-xl border ${rowBg}`}>
                <p className={`text-[10px] uppercase tracking-wider mb-1 ${txtMut}`}>Note</p>
                <p className={`text-[13px] ${txtMain}`}>{order.note}</p>
              </div>
            )}
            {order.note_fournisseur && (
              <div className={`p-3 rounded-xl border ${dark ? "bg-[#FFD600]/6 border-[#FFD600]/15" : "bg-yellow-50 border-yellow-200"}`}>
                <p className="text-[10px] text-[#c49a00] uppercase tracking-wider mb-1">Note fournisseur</p>
                <p className={`text-[13px] ${txtMain}`}>{order.note_fournisseur}</p>
              </div>
            )}
            <div className={`p-3 rounded-xl border space-y-2 ${rowBg}`}>
              <p style={U} className={`text-[12px] mb-1 ${txtMain}`}>Traçabilité</p>
              {[
                { label: "Passé par", value: order.passe_par_nom ?? "—" },
                { label: "Créée le",  value: new Date(order.created_at).toLocaleDateString("fr-FR") },
              ].map(({ label, value }) => (
                <div key={label} className="flex justify-between">
                  <span className={`text-[12px] ${txtMut}`}>{label}</span>
                  <span style={U} className={`text-[12px] ${txtMain}`}>{value}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
      <MFoot dark={dark}><CloseBtn onClick={onClose} dark={dark} /></MFoot>
    </Modal>
  );
}

function AnnulationDialog({ order, onClose, dark }: { order: any; onClose: () => void; dark: boolean }) {
  const changerStatut     = useChangerStatut();
  const [error, setError] = useState("");
  const txtMain = dark ? "text-white" : "text-[#111]";
  const txtMut  = dark ? "text-white/60" : "text-[#333]";
  async function handleAnnuler() {
    try {
      await changerStatut.mutateAsync({ id: order.id, statut: "annulee" });
      onClose();
    } catch (err: any) {
      const msg = err?.response?.data;
      setError(typeof msg === "string" ? msg : JSON.stringify(msg) ?? "Erreur.");
    }
  }
  return (
    <Modal onClose={onClose} dark={dark}>
      <MHead title="Annuler la commande" sub={order.code}
        icon={<div className="w-10 h-10 bg-[#E24B4A]/12 rounded-xl flex items-center justify-center"><Ban size={17} className="text-[#E24B4A]" /></div>}
        onClose={onClose} dark={dark} />
      <div className="px-6 py-5 space-y-4">
        <div className={`p-3.5 rounded-xl border ${dark ? "bg-[#E24B4A]/8 border-[#E24B4A]/20" : "bg-red-50 border-red-100"}`}>
          <p className={`text-[12px] font-bold mb-1 ${dark ? "text-[#E24B4A]" : "text-red-700"}`}>Action irréversible</p>
          <p className={`text-[12px] ${dark ? "text-[#E24B4A]/80" : "text-red-600"}`}>La commande <strong>{order.code}</strong> passera à "Annulée".</p>
        </div>
        <div className={`p-3.5 rounded-xl border space-y-2 ${dark ? "bg-white/[0.04] border-white/[0.07]" : "bg-[#f8f8f8] border-black/[0.07]"}`}>
          {[{ label: "Fournisseur", value: order.fournisseur_nom }, { label: "Montant TTC", value: fmtDT(order.montant_ttc) }].map(({ label, value }) => (
            <div key={label} className="flex justify-between">
              <span className={`text-[12px] ${txtMut}`}>{label}</span>
              <span style={U} className={`text-[12px] ${txtMain}`}>{value}</span>
            </div>
          ))}
        </div>
        {error && <div className="px-4 py-3 bg-[#E24B4A]/10 border border-[#E24B4A]/20 rounded-xl"><p className="text-[12px] text-[#E24B4A] font-medium">{error}</p></div>}
      </div>
      <MFoot dark={dark}>
        <CancelBtn onClick={onClose} dark={dark} label="Retour" />
        <button onClick={handleAnnuler} disabled={changerStatut.isPending}
          className="flex-1 py-3 rounded-xl bg-[#E24B4A] text-white text-[13px] font-bold hover:bg-red-600 disabled:opacity-50 flex items-center justify-center gap-2 transition-colors">
          {changerStatut.isPending
            ? <><span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Annulation...</>
            : "Confirmer l'annulation"}
        </button>
      </MFoot>
    </Modal>
  );
}

function ReceptionDialog({ order, onClose, dark }: { order: any; onClose: () => void; dark: boolean }) {
  const recevoirCommande                          = useRecevoirCommande();
  const [facturePhoto,       setFacturePhoto]     = useState<File | null>(null);
  const [bonLivraisonPhoto,  setBonLivraisonPhoto] = useState<File | null>(null);
  const factureRef = useRef<HTMLInputElement | null>(null);
  const bonRef     = useRef<HTMLInputElement | null>(null);
  const [error, setError] = useState("");
  const txtMain = dark ? "text-white" : "text-[#111]";
  const txtMut  = dark ? "text-white/60" : "text-[#333]";

  async function handleSubmit() {
    if (!facturePhoto) { setError("La facture est obligatoire."); return; }
    const formData = new FormData();
    formData.append("facture_photo", facturePhoto);
    if (bonLivraisonPhoto) formData.append("bon_livraison_photo", bonLivraisonPhoto);
    try {
      await recevoirCommande.mutateAsync({ id: order.id, formData });
      onClose();
    } catch (err: any) {
      const msg = err?.response?.data?.detail ?? err?.response?.data;
      setError(typeof msg === "string" ? msg : JSON.stringify(msg) ?? "Erreur.");
    }
  }

  function FileZone({ label, required, file, setFile, inputRef }: {
    label: string; required?: boolean; file: File | null;
    setFile: (f: File | null) => void; inputRef: React.RefObject<HTMLInputElement | null>;
  }) {
    return (
      <div>
        <Lbl dark={dark}>{label} {required && <span className="text-[#E24B4A]">*</span>}</Lbl>
        <div onClick={() => inputRef.current?.click()}
          className={`border-2 border-dashed rounded-xl p-4 cursor-pointer transition-colors text-center ${
            file ? "border-[#22c55e]/40 bg-[#22c55e]/6"
                 : dark ? "border-white/[0.15] hover:border-[#FFD600]/40 hover:bg-[#FFD600]/5"
                        : "border-black/[0.12] hover:border-[#FFD600]/60 hover:bg-yellow-50"
          }`}>
          {file ? (
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle size={14} className="text-[#22c55e]" />
                <span className={`text-[12px] font-medium truncate max-w-[200px] ${dark ? "text-[#22c55e]" : "text-green-700"}`}>{file.name}</span>
              </div>
              <button onClick={e => { e.stopPropagation(); setFile(null); }}
                className="w-5 h-5 rounded-full bg-[#E24B4A]/15 flex items-center justify-center hover:bg-[#E24B4A]/25 transition-colors">
                <X size={10} className="text-[#E24B4A]" />
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-1.5">
              <Upload size={18} className={dark ? "text-white/30" : "text-black/30"} />
              <p className={`text-[12px] ${txtMut}`}>Cliquez pour sélectionner</p>
              <p className={`text-[10px] ${dark ? "text-white/20" : "text-black/25"}`}>JPG, PNG, PDF</p>
            </div>
          )}
        </div>
        <input ref={inputRef} type="file" accept="image/*,application/pdf" className="hidden"
          onChange={e => setFile(e.target.files?.[0] ?? null)} />
      </div>
    );
  }

  return (
    <Modal onClose={onClose} dark={dark}>
      <MHead title="Réceptionner" sub={`${order.code} · Stock auto`}
        icon={<div className="w-10 h-10 bg-[#FFD600] rounded-xl flex items-center justify-center"><Package size={17} className="text-black" /></div>}
        onClose={onClose} dark={dark} />
      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
        <div className={`p-3.5 rounded-xl border text-[12px] ${dark ? "bg-[#60a5fa]/8 border-[#60a5fa]/20 text-[#60a5fa]" : "bg-blue-50 border-blue-200 text-blue-800"}`}>
          La réception entre le stock automatiquement. La facture est <strong>obligatoire</strong>.
        </div>
        <div className={`p-3.5 rounded-xl border space-y-2 ${dark ? "bg-white/[0.04] border-white/[0.07]" : "bg-[#f8f8f8] border-black/[0.07]"}`}>
          {[
            { label: "Fournisseur", value: order.fournisseur_nom },
            { label: "Dépôt",       value: order.depot_nom },
            { label: "Montant TTC", value: fmtDT(order.montant_ttc) },
          ].map(({ label, value }) => (
            <div key={label} className="flex justify-between">
              <span className={`text-[12px] ${txtMut}`}>{label}</span>
              <span style={U} className={`text-[12px] ${txtMain}`}>{value}</span>
            </div>
          ))}
        </div>
        <FileZone label="Facture" required file={facturePhoto} setFile={setFacturePhoto} inputRef={factureRef} />
        <FileZone label="Bon de livraison" file={bonLivraisonPhoto} setFile={setBonLivraisonPhoto} inputRef={bonRef} />
        {error && (
          <div className="flex items-start gap-2 p-3 bg-[#E24B4A]/10 border border-[#E24B4A]/20 rounded-xl">
            <AlertTriangle size={13} className="text-[#E24B4A] flex-shrink-0 mt-0.5" />
            <p className="text-[12px] text-[#E24B4A] font-medium">{error}</p>
          </div>
        )}
      </div>
      <MFoot dark={dark}>
        <CancelBtn onClick={onClose} dark={dark} />
        <button onClick={handleSubmit} disabled={recevoirCommande.isPending || !facturePhoto}
          className="flex-1 py-3 rounded-xl bg-[#FFD600] text-black text-[13px] font-bold hover:bg-yellow-300 disabled:opacity-50 flex items-center justify-center gap-2 transition-colors">
          {recevoirCommande.isPending
            ? <><span className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />Réception...</>
            : <><Package size={15} />Réceptionner</>}
        </button>
      </MFoot>
    </Modal>
  );
}

/* ─── CreateOrderDialog ─── */
function CreateOrderDialog({ onClose, dark }: { onClose: () => void; dark: boolean }) {
  const createOrder           = useCreatePurchaseOrder();
  const { data: suppliers }   = useSuppliers({ is_active: true });
  const { data: stock }       = useStock();
  const { data: warehouses }  = useWarehouses();
  const { data: currentUser } = useCurrentUser();

  const role            = (currentUser as any)?.role ?? "";
  const userWarehouseId = (currentUser as any)?.warehouse_id;
  const isFixedDepot    = ["GERANT", "RESPONSABLE_DEPOT", "STOCK_MANAGER"].includes(role);

  const [form, setForm] = useState({
    fournisseur: "",
    depot:       isFixedDepot && userWarehouseId ? String(userWarehouseId) : "",
    tva:         "19",
    note:        "",
  });
  const [lines, setLines] = useState<{ produit: number; quantite: number }[]>([{ produit: 0, quantite: 1 }]);
  const [error, setError] = useState("");

  const produits = Array.from(
    new Map((stock ?? []).map((st: any) => [st.produit, { id: st.produit, nom: st.produit_nom }])).values()
  );

  const depotName = (warehouses ?? []).find(
    (w: any) => String(w.id) === String(userWarehouseId)
  )?.nom ?? "Mon entrepôt";

  function addLine() { setLines(p => [...p, { produit: 0, quantite: 1 }]); }
  function removeLine(i: number) { setLines(p => p.filter((_, idx) => idx !== i)); }
  function updateLine(i: number, field: "produit" | "quantite", value: number) {
    setLines(p => p.map((l, idx) => idx === i ? { ...l, [field]: value } : l));
  }

  async function handleSubmit() {
    if (!form.fournisseur)                               { setError("Sélectionnez un fournisseur."); return; }
    if (!form.depot)                                     { setError("Sélectionnez un dépôt."); return; }
    if (lines.some(l => !l.produit || l.quantite <= 0)) { setError("Remplissez tous les produits et quantités."); return; }
    try {
      await createOrder.mutateAsync({
        fournisseur: Number(form.fournisseur),
        depot:       Number(form.depot),
        tva:         Number(form.tva),
        note:        form.note,
        lignes:      lines,
      });
      onClose();
    } catch (err: any) {
      const msg = err?.response?.data;
      setError(typeof msg === "string" ? msg : JSON.stringify(msg) ?? "Erreur.");
    }
  }

  return (
    <Modal onClose={onClose} dark={dark} wide>
      <MHead title="Nouvelle commande" sub="Commande d'achat fournisseur"
        icon={<div className="w-10 h-10 bg-[#FFD600] rounded-xl flex items-center justify-center"><ShoppingCart size={18} className="text-black" /></div>}
        onClose={onClose} dark={dark} />
      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">

        {/* Fournisseur */}
        <div>
          <Lbl dark={dark}>Fournisseur <span className="text-[#E24B4A]">*</span></Lbl>
          <div className="relative">
            <select value={form.fournisseur}
              onChange={e => setForm(p => ({ ...p, fournisseur: e.target.value }))}
              className={`${inpCls(dark)} appearance-none pr-8`}>
              <option value="">Sélectionner...</option>
              {(suppliers ?? []).map((sup: any) => (
                <option key={String(sup.id)} value={String(sup.id)}>{sup.nom} ({sup.code})</option>
              ))}
            </select>
            <ChevronDown size={13} className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none ${dark ? "text-white/40" : "text-black/40"}`} />
          </div>
        </div>

        {/* Dépôt */}
        <div>
          <Lbl dark={dark}>Dépôt de destination <span className="text-[#E24B4A]">*</span></Lbl>
          {isFixedDepot ? (
            <div className={`flex items-center gap-3 px-4 py-3 rounded-xl border ${dark ? "bg-white/[0.04] border-white/[0.07]" : "bg-[#f8f8f8] border-black/[0.07]"}`}>
              <div className="w-2 h-2 rounded-full bg-[#FFD600] flex-shrink-0" />
              <p style={U} className={`text-[13px] flex-1 ${dark ? "text-white" : "text-[#111]"}`}>{depotName}</p>
              <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold flex-shrink-0 ${dark ? "bg-[#FFD600]/12 text-[#c49a00]" : "bg-yellow-100 text-yellow-700"}`}>
                Mon entrepôt
              </span>
            </div>
          ) : (
            <div className="relative">
              <select value={form.depot}
                onChange={e => setForm(p => ({ ...p, depot: e.target.value }))}
                className={`${inpCls(dark)} appearance-none pr-8`}>
                <option value="">Sélectionner un dépôt...</option>
                {(warehouses ?? []).map((w: any) => (
                  <option key={String(w.id)} value={String(w.id)}>{w.nom} — {w.adresse?.ville}</option>
                ))}
              </select>
              <ChevronDown size={13} className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none ${dark ? "text-white/40" : "text-black/40"}`} />
            </div>
          )}
        </div>

        {/* TVA + Note */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Lbl dark={dark}>TVA (%)</Lbl>
            <input type="number" value={form.tva}
              onChange={e => setForm(p => ({ ...p, tva: e.target.value }))}
              className={inpCls(dark)} />
          </div>
          <div>
            <Lbl dark={dark}>Note</Lbl>
            <input value={form.note}
              onChange={e => setForm(p => ({ ...p, note: e.target.value }))}
              placeholder="Note optionnelle..." className={inpCls(dark)} />
          </div>
        </div>

        {/* Produits */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <Lbl dark={dark}>Produits <span className="text-[#E24B4A]">*</span></Lbl>
            <button onClick={addLine} className="text-[11px] font-bold text-[#FFD600] hover:text-yellow-300 transition-colors">
              + Ajouter ligne
            </button>
          </div>
          <div className="space-y-2">
            {lines.map((line, i) => (
              <div key={i} className="flex items-center gap-2">
                <div className="relative flex-1">
                  <select value={line.produit || ""}
                    onChange={e => updateLine(i, "produit", Number(e.target.value))}
                    className={`${inpCls(dark)} appearance-none pr-8`}>
                    <option value="">Produit...</option>
                    {produits.map((p: any) => (
                      <option key={p.id} value={p.id}>{p.nom}</option>
                    ))}
                  </select>
                  <ChevronDown size={12} className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none ${dark ? "text-white/40" : "text-black/40"}`} />
                </div>
                <input type="number" min={1} value={line.quantite}
                  onChange={e => updateLine(i, "quantite", Number(e.target.value))}
                  className={`w-20 px-3 py-3 text-[13px] rounded-xl border focus:outline-none text-center transition-colors ${
                    dark ? "bg-[#111] border-white/[0.07] text-white focus:border-[#FFD600]/40"
                         : "bg-white border-black/[0.07] text-[#111] focus:border-[#FFD600]/60"
                  }`} />
                {lines.length > 1 && (
                  <button onClick={() => removeLine(i)}
                    className="w-9 h-9 rounded-xl border border-[#E24B4A]/20 flex items-center justify-center hover:bg-[#E24B4A]/8 flex-shrink-0 transition-colors">
                    <X size={13} className="text-[#E24B4A]" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {error && (
          <div className="px-4 py-3 bg-[#E24B4A]/10 border border-[#E24B4A]/20 rounded-xl">
            <p className="text-[12px] text-[#E24B4A] font-medium">{error}</p>
          </div>
        )}
      </div>
      <MFoot dark={dark}>
        <CancelBtn onClick={onClose} dark={dark} />
        <button onClick={handleSubmit} disabled={createOrder.isPending}
          className="flex-1 py-3 rounded-xl bg-[#FFD600] text-black text-[13px] font-bold hover:bg-yellow-300 disabled:opacity-50 flex items-center justify-center gap-2 transition-colors">
          {createOrder.isPending
            ? <><span className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />Création...</>
            : <><Plus size={15} />Créer la commande</>}
        </button>
      </MFoot>
    </Modal>
  );
}

/* ══════════════════════════════════════════════════════════════
   PAGE
══════════════════════════════════════════════════════════════ */
export default function PurchasesPage() {
  const dark           = useDarkMode();
  const router         = useRouter();

  const { data: user } = useCurrentUser();
  const searchParams   = useSearchParams();

  const warehouseFromUrl = searchParams.get("warehouse");
  const isRestricted     = ["GERANT","RESPONSABLE","RESPONSABLE_DEPOT","GESTIONNAIRE_STOCK"].includes(user?.role ?? "");
  const userWarehouseId  = (user as any)?.warehouse_id;

  const depotFilter: string | undefined = warehouseFromUrl
    ? warehouseFromUrl
    : isRestricted && userWarehouseId
      ? String(userWarehouseId)
      : undefined;

  const [search,          setSearch]          = useState("");
  const [statutFilter,    setStatutFilter]    = useState("");
  const [showCreateOrder, setShowCreateOrder] = useState(false);
  const [viewingOrder,    setViewingOrder]    = useState<number | null>(null);
  const [annulationOrder, setAnnulationOrder] = useState<any>(null);
  const [receptionOrder,  setReceptionOrder]  = useState<any>(null);

  const { data: orders, isLoading } = usePurchaseOrders({
    statut: statutFilter || undefined,
    depot:  depotFilter,
  });

  const filtered = (orders ?? []).filter((o: any) =>
    o.code.toLowerCase().includes(search.toLowerCase()) ||
    o.fournisseur_nom.toLowerCase().includes(search.toLowerCase()) ||
    (o.depot_nom ?? "").toLowerCase().includes(search.toLowerCase())
  );

  const valeur_total = (orders ?? []).reduce((sum: number, o: any) => sum + Number(o.montant_ttc ?? 0), 0);
  const recues       = (orders ?? []).filter((o: any) => o.statut === "recue").length;
  const en_cours     = (orders ?? []).filter((o: any) =>
    ["en_preparation","en_pointage","confirmee","attente_livreur","en_livraison"].includes(o.statut)
  ).length;
  const en_attente   = (orders ?? []).filter((o: any) => o.statut === "en_attente").length;

  const txtMain = dark ? "text-white"    : "text-[#111]";
  const txtSub  = dark ? "text-white/70" : "text-[#333]";
  const txtMut  = dark ? "text-white/50" : "text-[#555]";
  const cardBg  = dark ? "bg-[#1a1a1a] border border-white/[0.07]" : "bg-white border border-black/[0.07] shadow-sm";
  const divider = dark ? "border-white/[0.07]" : "border-black/[0.07]";
  const rowHov  = dark ? "hover:bg-white/[0.04]" : "hover:bg-black/[0.025]";
  const thBg    = dark ? "bg-[#222]" : "bg-[#f8f8f8]";

  const kpis = [
    { label: "Valeur totale", value: fmtDT(valeur_total), sub: `${orders?.length ?? 0} commandes`, icon: TrendingUp,  accent: true  },
    { label: "Reçues",        value: String(recues),       sub: "réceptions complètes",             icon: CheckCircle, accent: false },
    { label: "En cours",      value: String(en_cours),     sub: "en traitement",                    icon: Clock,       accent: false },
    { label: "En attente",    value: String(en_attente),   sub: "à traiter",                        icon: Package,     accent: false },
  ];

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }} className="space-y-5">
      <div className="flex items-center justify-end w-full gap-3">
  {/* Bouton nouvelle commande */}
  <button
    onClick={() => setShowCreateOrder(true)}
    className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FFD600] text-black text-[12px] font-bold hover:bg-yellow-300 transition-colors"
  >
    <Plus size={14} /> Nouvelle commande
  </button>

  {/* Stat achat (Power BI) */}
  <button
    onClick={() => router.push("/dashboard/purchases/stats")}
    className="flex items-center gap-2.5 h-11 px-5 rounded-2xl bg-[#FFD600] hover:bg-[#e6c200] border border-[#FFD600] text-black text-[13px] font-bold transition-all duration-200 shadow-sm"
    style={{
      boxShadow: "0 6px 18px rgba(255,214,0,0.18)",
    }}
  >
    <ExternalLink size={15} />
    Voir stat achat
  </button>

</div>
      {showCreateOrder  && typeof window !== "undefined" && createPortal(<CreateOrderDialog  onClose={() => setShowCreateOrder(false)}  dark={dark} />, document.body)}
      {viewingOrder     && typeof window !== "undefined" && createPortal(<OrderDetailDialog  orderId={viewingOrder} onClose={() => setViewingOrder(null)} dark={dark} />, document.body)}
      {annulationOrder  && typeof window !== "undefined" && createPortal(<AnnulationDialog   order={annulationOrder} onClose={() => setAnnulationOrder(null)} dark={dark} />, document.body)}
      {receptionOrder   && typeof window !== "undefined" && createPortal(<ReceptionDialog    order={receptionOrder}  onClose={() => setReceptionOrder(null)}  dark={dark} />, document.body)}

      {/* Bandeau entrepôt filtré */}
      {warehouseFromUrl && (
        <div className={`flex items-center gap-3 px-4 py-3 rounded-xl border ${
          dark ? "bg-[#FFD600]/8 border-[#FFD600]/20" : "bg-yellow-50 border-yellow-100"
        }`}>
          <ShoppingCart size={15} className="text-[#c49a00] flex-shrink-0" />
          <p className={`text-[12px] font-semibold ${dark ? "text-white" : "text-[#111]"}`}>
            Commandes filtrées pour <span className="text-[#c49a00]">Entrepôt #{warehouseFromUrl}</span>
          </p>
          <a
            href="/dashboard/purchases"
            className="ml-auto text-[11px] font-bold text-[#c49a00] hover:text-[#FFD600] underline underline-offset-2 transition-colors"
          >
            Voir tout
          </a>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-4 gap-3 flex-1">
        {kpis.map(({ label, value, sub, icon: Icon, accent }, i) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.07, duration: 0.4 }}
            className={`rounded-2xl p-5 flex flex-col gap-3 ${accent ? "bg-[#FFD600]" : cardBg}`}
          >
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${accent ? "bg-black/10" : "bg-[#FFD600]/10"}`}>
              <Icon size={18} className={accent ? "text-black" : "text-[#FFD600]"} />
            </div>
            <div>
              <p className={`text-[10px] uppercase tracking-[0.12em] font-semibold mb-1 ${accent ? "text-black/55" : txtMut}`}>{label}</p>
              <p style={U} className={`text-[28px] leading-none ${accent ? "text-black" : txtMain}`}>{value}</p>
              <p className={`text-[11px] mt-1 ${accent ? "text-black/50" : txtMut}`}>{sub}</p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Table */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.32, duration: 0.4 }}
        className={`${cardBg} rounded-2xl overflow-hidden`}
      >

        <div className="h-0.5 w-full bg-gradient-to-r from-[#fff72e] via-[#FFD600] to-[#deae29]" />

        <div className={`flex items-center gap-3 px-5 py-4 border-b flex-wrap ${divider}`}>
          <p style={U} className={`text-[15px] ${txtMain}`}>
            Commandes d'achat <span className="text-[#FFD600]">({filtered.length})</span>
          </p>
          <div className="relative">
            <Search size={13} className={`absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${txtMut}`} />
            <input type="text" placeholder="Rechercher..." value={search}
              onChange={e => setSearch(e.target.value)}
              className={`pl-9 pr-4 py-2.5 text-[12px] rounded-xl border w-44 focus:outline-none transition-colors ${
                dark ? "bg-[#111] border-white/[0.07] text-white placeholder:text-white/30 focus:border-[#FFD600]/40"
                     : "bg-white border-black/[0.07] text-[#111] placeholder:text-black/30 focus:border-[#FFD600]/60"
              }`} />
          </div>
          <div className="relative">
            <select value={statutFilter} onChange={e => setStatutFilter(e.target.value)}
              className={`pl-3 pr-8 py-2.5 text-[12px] rounded-xl border appearance-none focus:outline-none transition-colors ${
                dark ? "bg-[#111] border-white/[0.07] text-white [&>option]:bg-[#111] focus:border-[#FFD600]/40"
                     : "bg-white border-black/[0.07] text-[#111] [&>option]:bg-white focus:border-[#FFD600]/60"
              }`}>
              <option value="">Tous les statuts</option>
              {Object.entries(STATUT_CONFIG).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>
            <ChevronDown size={12} className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none ${dark ? "text-white/40" : "text-black/40"}`} />
          </div>
         


        </div>

        {isLoading && (
          <div className="flex items-center justify-center py-16">
            <div className="w-8 h-8 border-2 border-[#FFD600] border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {!isLoading && filtered.length === 0 && (
          <div className={`flex items-center justify-center py-16 text-[13px] ${txtMut}`}>
            Aucune commande trouvée
          </div>
        )}

        {!isLoading && filtered.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px]">
              <thead>
                <tr className={`${thBg} border-b ${divider}`}>
                  {["Code","Fournisseur","Dépôt","Produits","Montant TTC","Date","Statut","Achat","Paiement","Actions"].map(h => (
                    <th key={h} className={`text-left px-4 py-3 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((o: any, i: number) => {
                  const st = STATUT_CONFIG[o.statut] ?? {
                    label: o.statut_display,
                    light: "bg-black/[0.05] text-[#555] border border-black/[0.07]",
                    dark:  "bg-white/10 text-white/50 border border-white/10",
                    dot:   "#9CA3AF",
                  };
                  const actions = getAdminActions(o.statut);
                  const isRecue = o.statut === "recue";
                  return (
                    <motion.tr key={o.id}
                      initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.03 }}
                      className={`border-b ${divider} transition-colors cursor-pointer ${rowHov}`}
                      onClick={() => setViewingOrder(o.id)}>
                      <td className="px-4 py-3.5"><p style={U} className={`text-[12px] ${txtMut}`}>{o.code}</p></td>
                      <td className="px-4 py-3.5"><p style={U} className={`text-[13px] ${txtMain}`}>{o.fournisseur_nom}</p></td>
                      <td className={`px-4 py-3.5 text-[13px] ${txtSub}`}>{o.depot_nom}</td>
                      <td className={`px-4 py-3.5 text-[13px] ${txtSub}`}>{o.nb_produits}</td>
                      <td className="px-4 py-3.5"><p style={U} className={`text-[13px] ${txtMain}`}>{fmtDT(o.montant_ttc)}</p></td>
                      <td className={`px-4 py-3.5 text-[12px] ${txtMut}`}>{new Date(o.date_commande).toLocaleDateString("fr-FR")}</td>
                      <td className="px-4 py-3.5">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${dark ? st.dark : st.light}`}>
                          <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: st.dot }} />
                          {st.label}
                        </span>
                      </td>
                      <td className="px-4 py-3.5" onClick={e => e.stopPropagation()}>
                        {isRecue ? <AchatCell commandeId={o.id} dark={dark} /> : <span className={`text-[11px] italic ${txtMut}`}>—</span>}
                      </td>
                      <td className="px-4 py-3.5" onClick={e => e.stopPropagation()}>
                        {isRecue ? <PaiementCell commandeId={o.id} dark={dark} /> : <span className={`text-[11px] italic ${txtMut}`}>—</span>}
                      </td>
                      <td className="px-4 py-3.5" onClick={e => e.stopPropagation()}>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <button onClick={() => setViewingOrder(o.id)}
                            className={`w-7 h-7 rounded-xl border flex items-center justify-center transition-colors ${
                              dark ? "border-white/[0.07] hover:bg-white/[0.07]" : "border-black/[0.07] hover:bg-black/[0.04]"
                            }`}>
                            <Eye size={12} className={txtMut} />
                          </button>
                          {actions.canCancel && (
                            <button onClick={() => setAnnulationOrder(o)}
                              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-[#E24B4A]/20 text-[11px] font-semibold text-[#E24B4A] hover:bg-[#E24B4A]/8 transition-colors">
                              <Ban size={10} />Annuler
                            </button>
                          )}
                          {actions.canReceive && (
                            <button onClick={() => setReceptionOrder(o)}
                              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#FFD600] text-black text-[11px] font-bold hover:bg-yellow-300 transition-colors">
                              <Package size={10} />Réceptionner
                            </button>
                          )}
                          {!actions.hasAnyAction && !["recue","annulee","refusee"].includes(o.statut) && (
                            <span className={`text-[11px] italic ${dark ? "text-white/20" : "text-black/25"}`}>Fournisseur</span>
                          )}
                        </div>
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <div className="h-px w-full bg-gradient-to-r from-transparent via-[#FFD600]/30 to-transparent" />
      </motion.div>
    </motion.div>
  );
}