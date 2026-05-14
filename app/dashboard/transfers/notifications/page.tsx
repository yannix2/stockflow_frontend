"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import { useDarkMode } from "@/hooks/useDarkMode";
import { useNotifications, useRespondNotification } from "@/hooks/useTransfers";
import {
  Bell, ArrowLeft, CheckCircle, XCircle, AlertCircle,
  ArrowRight, Package, ChevronDown, X, Filter,
  Search, RefreshCw,
} from "lucide-react";

const U: React.CSSProperties = {
  fontFamily: "var(--font-sans, 'Inter', system-ui, sans-serif)",
  letterSpacing: "-0.02em",
  fontWeight: 800,
};

const DECISION_STATUS: Record<string, { label: string; cls: string; darkCls: string; icon: any; color: string }> = {
  pending:   { label: "En attente", cls: "bg-[#FFD600]/12 text-[#c49a00] border border-[#FFD600]/20",  darkCls: "bg-[#FFD600]/12 text-[#c49a00] border border-[#FFD600]/20",  icon: AlertCircle, color: "#c49a00"  },
  accepted:  { label: "Accepté",   cls: "bg-[#22c55e]/12 text-[#22c55e] border border-[#22c55e]/20",  darkCls: "bg-[#22c55e]/12 text-[#22c55e] border border-[#22c55e]/20",  icon: CheckCircle, color: "#22c55e" },
  rejected:  { label: "Refusé",    cls: "bg-[#E24B4A]/12 text-[#E24B4A] border border-[#E24B4A]/20",  darkCls: "bg-[#E24B4A]/12 text-[#E24B4A] border border-[#E24B4A]/20",  icon: XCircle,     color: "#E24B4A" },
  partially: { label: "Partiel",   cls: "bg-[#60a5fa]/12 text-[#3b82f6] border border-[#60a5fa]/20",  darkCls: "bg-[#60a5fa]/12 text-[#60a5fa] border border-[#60a5fa]/20",  icon: AlertCircle, color: "#60a5fa" },
};

function inpCls(dark: boolean) {
  return `w-full px-4 py-3 text-[13px] rounded-xl border transition-colors focus:outline-none ${
    dark
      ? "bg-[#111] border-white/[0.07] text-white placeholder:text-white/40 focus:border-[#FFD600]/40 [&>option]:bg-[#111]"
      : "bg-white border-black/[0.07] text-[#111] placeholder:text-[#111]/40 focus:border-[#FFD600]/60 [&>option]:bg-white"
  }`;
}

function Lbl({ dark, children }: { dark: boolean; children: React.ReactNode }) {
  return (
    <label className={`block text-[10px] font-bold uppercase tracking-[0.12em] mb-2 ${dark ? "text-white" : "text-[#111]"}`}>
      {children}
    </label>
  );
}

/* ── Modal ── */
function Modal({ children, onClose, dark }: { children: React.ReactNode; onClose: () => void; dark: boolean }) {
  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 backdrop-blur-sm" onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        onClick={e => e.stopPropagation()}
        className={`w-full max-w-md mx-4 rounded-2xl shadow-2xl flex flex-col overflow-hidden border ${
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

/* ── RespondDialog ── */
function RespondDialog({ notification, onClose, dark }: {
  notification: any; onClose: () => void; dark: boolean;
}) {
  const respond = useRespondNotification();
  const [decision, setDecision]     = useState<"accepted" | "rejected" | "partially">("accepted");
  const [note, setNote]             = useState("");
  const [quantities, setQuantities] = useState<Record<string, number>>(
    Object.fromEntries((notification.lines ?? []).map((l: any) => [String(l.id), l.quantity]))
  );
  const [error, setError] = useState("");

  const txtMain = dark ? "text-white" : "text-[#111]";
  const txtMut  = dark ? "text-white" : "text-[#111]";
  const divCls  = dark ? "border-white/[0.07]" : "border-black/[0.07]";

  async function handleSubmit() {
    try {
      await respond.mutateAsync({
        id: notification.id,
        decision,
        note,
        ...(decision === "partially" ? { quantities } : {}),
      });
      onClose();
    } catch (err: any) {
      const msg = err?.response?.data;
      setError(typeof msg === "string" ? msg : JSON.stringify(msg) ?? "Erreur.");
    }
  }

  return (
    <Modal onClose={onClose} dark={dark}>
      <div className={`flex-shrink-0 flex items-center justify-between px-6 py-5 border-b ${divCls}`}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[#FFD600] rounded-xl flex items-center justify-center">
            <Bell size={18} className="text-black" />
          </div>
          <div>
            <p style={U} className={`text-[15px] ${txtMain}`}>Répondre au transfert</p>
            <p className={`text-[11px] mt-0.5 font-mono font-medium ${txtMut}`}>{notification.transfer_reference}</p>
          </div>
        </div>
        <button onClick={onClose}
          className={`w-8 h-8 rounded-xl flex items-center justify-center border transition-colors ${
            dark ? "border-white/[0.07] hover:bg-white/[0.07] text-white" : "border-black/[0.07] hover:bg-black/[0.04] text-[#111]"
          }`}>
          <X size={14} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
        {/* Trajet */}
        <div className={`p-4 rounded-xl border ${dark ? "bg-white/[0.03] border-white/[0.07]" : "bg-[#fafaf8] border-black/[0.07]"}`}>
          <div className="flex items-center justify-between gap-3">
            <div className="flex-1 text-center">
              <p className={`text-[9px] uppercase tracking-[0.12em] font-bold mb-1 ${txtMut}`}>Source</p>
              <p style={U} className={`text-[13px] ${txtMain}`}>{notification.source_warehouse_nom}</p>
            </div>
            <div className="w-8 h-8 rounded-full bg-[#FFD600]/15 border border-[#FFD600]/25 flex items-center justify-center flex-shrink-0">
              <ArrowRight size={14} className="text-[#c49a00]" />
            </div>
            <div className="flex-1 text-center">
              <p className={`text-[9px] uppercase tracking-[0.12em] font-bold mb-1 ${txtMut}`}>Destination</p>
              <p style={U} className={`text-[13px] ${txtMain}`}>{notification.destination_warehouse_nom}</p>
            </div>
          </div>
          <div className={`mt-3 pt-3 border-t ${divCls} flex justify-center`}>
            <p className={`text-[11px] font-medium ${txtMut}`}>
              {new Date(notification.created_at).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}
            </p>
          </div>
        </div>

        {/* Produits */}
        {notification.lines?.length > 0 && (
          <div>
            <Lbl dark={dark}>Produits demandés</Lbl>
            <div className={`rounded-xl border overflow-hidden ${divCls}`}>
              {notification.lines.map((line: any, i: number) => (
                <div key={line.id}
                  className={`flex items-center justify-between px-4 py-3 ${
                    i > 0 ? `border-t ${dark ? "border-white/[0.05]" : "border-black/[0.04]"}` : ""
                  }`}>
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-[#FFD600]/10 border border-[#FFD600]/20 flex items-center justify-center flex-shrink-0">
                      <Package size={12} className="text-[#c49a00]" />
                    </div>
                    <div>
                      <span style={U} className={`text-[13px] ${txtMain}`}>Produit #{line.produit}</span>
                      {line.produit_nom && <p className={`text-[10px] font-medium ${txtMut}`}>{line.produit_nom}</p>}
                    </div>
                  </div>
                  {decision === "partially" ? (
                    <div className="flex items-center gap-2">
                      <span className={`text-[11px] font-medium ${txtMut}`}>Qté acceptée :</span>
                      <input type="number" min={0} max={line.quantity}
                        value={quantities[String(line.id)] ?? line.quantity}
                        onChange={e => setQuantities(p => ({ ...p, [String(line.id)]: Number(e.target.value) }))}
                        className={`w-16 px-2 py-1.5 text-[12px] rounded-lg border focus:outline-none text-center ${
                          dark ? "bg-[#111] border-white/[0.07] text-white focus:border-[#FFD600]/40"
                               : "bg-white border-black/[0.07] text-[#111] focus:border-[#FFD600]/60"
                        }`} />
                      <span className={`text-[11px] font-medium ${txtMut}`}>/ {line.quantity}</span>
                    </div>
                  ) : (
                    <span className="inline-flex px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#FFD600]/12 text-[#c49a00] border border-[#FFD600]/20">
                      {line.quantity} unités
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Décision */}
        <div>
          <Lbl dark={dark}>Décision <span className="text-[#E24B4A]">*</span></Lbl>
          <div className="grid grid-cols-3 gap-2">
            {[
              { value: "accepted",  label: "Accepter", icon: CheckCircle, active: "bg-[#22c55e]/12 border-[#22c55e]/40 text-[#22c55e]" },
              { value: "rejected",  label: "Refuser",  icon: XCircle,     active: "bg-[#E24B4A]/12 border-[#E24B4A]/40 text-[#E24B4A]" },
              { value: "partially", label: "Partiel",  icon: AlertCircle, active: "bg-[#60a5fa]/12 border-[#60a5fa]/40 text-[#60a5fa]" },
            ].map(({ value, label, icon: Icon, active }) => (
              <button key={value} onClick={() => setDecision(value as any)}
                className={`flex flex-col items-center gap-1.5 py-3 rounded-xl border-2 text-[12px] font-bold transition-all ${
                  decision === value
                    ? active
                    : dark ? "border-white/[0.07] text-white hover:border-white/20" : "border-black/[0.07] text-[#111] hover:border-black/20"
                }`}>
                <Icon size={17} />
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Note */}
        <div>
          <Lbl dark={dark}>Note</Lbl>
          <input value={note} onChange={e => setNote(e.target.value)}
            placeholder="Note optionnelle..." className={inpCls(dark)} />
        </div>

        {error && (
          <div className="px-4 py-3 bg-[#E24B4A]/10 border border-[#E24B4A]/20 rounded-xl">
            <p className="text-[12px] text-[#E24B4A] font-medium">{error}</p>
          </div>
        )}
      </div>

      <div className={`flex-shrink-0 flex gap-3 px-6 py-4 border-t ${divCls}`}>
        <button onClick={onClose}
          className={`flex-1 py-3 rounded-xl border text-[13px] font-bold transition-colors ${
            dark ? "border-white/[0.07] text-white hover:bg-white/[0.05]" : "border-black/[0.07] text-[#111] hover:bg-black/[0.03]"
          }`}>
          Annuler
        </button>
        <button onClick={handleSubmit} disabled={respond.isPending}
          className="flex-1 py-3 rounded-xl bg-[#FFD600] text-black text-[13px] font-bold hover:bg-yellow-300 disabled:opacity-50 flex items-center justify-center gap-2 transition-colors">
          {respond.isPending
            ? <><span className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />Envoi...</>
            : "Confirmer la décision"}
        </button>
      </div>
    </Modal>
  );
}

/* ── NotificationCard ── */
function NotificationCard({ n, dark, onRespond }: { n: any; dark: boolean; onRespond: (n: any) => void }) {
  const st = DECISION_STATUS[n.decision] ?? {
    label: n.decision, cls: "", darkCls: "", icon: AlertCircle, color: "#999",
  };
  const Icon      = st.icon;
  const stCls     = dark ? st.darkCls : st.cls;
  const isPending = n.decision === "pending";
  const txtMain   = dark ? "text-white" : "text-[#111]";
  const txtMut    = dark ? "text-white" : "text-[#111]";
  const divider   = dark ? "border-white/[0.06]" : "border-black/[0.05]";

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      className={`rounded-2xl overflow-hidden border transition-shadow ${
        isPending
          ? dark
            ? "bg-[#1a1a1a] border-[#FFD600]/20 shadow-[0_0_0_1px_rgba(255,214,0,0.08)]"
            : "bg-[#FFFEF5] border-[#FFD600]/30 shadow-sm"
          : dark
            ? "bg-[#1a1a1a] border-white/[0.07]"
            : "bg-white border-black/[0.07] shadow-sm"
      }`}
    >
      <div className="h-0.5 w-full" style={{
        background: isPending
          ? "linear-gradient(90deg, #fff72e, #FFD600, #deae29)"
          : `linear-gradient(90deg, ${st.color}40, ${st.color}80, ${st.color}40)`,
      }} />

      <div className="p-5 space-y-4">
        {/* Référence + date + badge */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <p style={U} className={`text-[12px] font-mono ${txtMain}`}>{n.transfer_reference}</p>
            <p className={`text-[11px] mt-0.5 font-medium ${txtMut}`}>
              {new Date(n.created_at).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}
            </p>
          </div>
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold flex-shrink-0 ${stCls}`}>
            <Icon size={11} />{st.label}
          </span>
        </div>

        {/* Trajet */}
        <div className={`flex items-center gap-3 p-3 rounded-xl border ${dark ? "bg-white/[0.03] border-white/[0.06]" : "bg-[#fafaf8] border-black/[0.05]"}`}>
          <div className="flex-1 min-w-0">
            <p className={`text-[9px] uppercase tracking-[0.1em] font-bold mb-0.5 ${txtMut}`}>Source</p>
            <p style={U} className={`text-[12px] truncate ${txtMain}`}>{n.source_warehouse_nom}</p>
          </div>
          <div className="w-8 h-8 rounded-full bg-[#FFD600]/15 flex items-center justify-center flex-shrink-0">
            <ArrowRight size={13} className="text-[#c49a00]" />
          </div>
          <div className="flex-1 min-w-0 text-right">
            <p className={`text-[9px] uppercase tracking-[0.1em] font-bold mb-0.5 ${txtMut}`}>Destination</p>
            <p style={U} className={`text-[12px] truncate ${txtMain}`}>{n.destination_warehouse_nom}</p>
          </div>
        </div>

        {/* Produits */}
        {n.lines?.length > 0 && (
          <div className={`rounded-xl border overflow-hidden ${divider}`}>
            <div className={`px-3 py-2 border-b ${divider} ${dark ? "bg-white/[0.03]" : "bg-[#f8f8f8]"}`}>
              <p className={`text-[9px] uppercase tracking-[0.1em] font-bold ${txtMut}`}>
                Produits — {n.lines.length} article{n.lines.length > 1 ? "s" : ""}
              </p>
            </div>
            {n.lines.map((line: any, i: number) => (
              <div key={line.id}
                className={`flex items-center justify-between px-3 py-2.5 ${
                  i > 0 ? `border-t ${dark ? "border-white/[0.04]" : "border-black/[0.04]"}` : ""
                }`}>
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-md bg-[#FFD600]/10 border border-[#FFD600]/15 flex items-center justify-center flex-shrink-0">
                    <Package size={11} className="text-[#c49a00]" />
                  </div>
                  <div>
                    <span className={`text-[12px] font-semibold ${txtMain}`}>Produit #{line.produit}</span>
                    {line.produit_nom && <p className={`text-[10px] font-medium ${txtMut}`}>{line.produit_nom}</p>}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {line.accepted_quantity != null && line.accepted_quantity !== line.quantity && (
                    <span className={`text-[11px] font-medium line-through ${txtMut}`}>{line.quantity}</span>
                  )}
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#FFD600]/12 text-[#c49a00] border border-[#FFD600]/20">
                    {line.accepted_quantity ?? line.quantity} unités
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Note */}
        {n.note && (
          <div className={`px-3 py-2.5 rounded-xl border text-[12px] italic font-medium ${
            dark ? "bg-white/[0.03] border-white/[0.06] text-white" : "bg-[#fafaf8] border-black/[0.05] text-[#111]"
          }`}>
            "{n.note}"
          </div>
        )}
      </div>

      {/* CTA Répondre */}
      {isPending && (
        <div className="px-5 pb-5">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onRespond(n)}
            className="w-full py-3 rounded-xl bg-[#FFD600] text-black text-[13px] font-bold hover:bg-yellow-300 transition-colors flex items-center justify-center gap-2">
            <Bell size={14} />
            Répondre à ce transfert
          </motion.button>
        </div>
      )}
    </motion.div>
  );
}

/* ══════════════════════════════════════════════════════════════ */
export default function NotificationsPage() {
  const dark   = useDarkMode();
  const router = useRouter();

  const [decisionFilter, setDecisionFilter] = useState("");
  const [search, setSearch]                 = useState("");
  const [selected, setSelected]             = useState<any>(null);

  const { data: notifications, isLoading, isError, refetch, isFetching } = useNotifications(
    decisionFilter ? { decision: decisionFilter } : undefined
  );

  const filtered = (notifications ?? []).filter((n: any) =>
    n.transfer_reference.toLowerCase().includes(search.toLowerCase()) ||
    n.source_warehouse_nom.toLowerCase().includes(search.toLowerCase()) ||
    n.destination_warehouse_nom.toLowerCase().includes(search.toLowerCase())
  );

  const pendingCount = (notifications ?? []).filter((n: any) => n.decision === "pending").length;
  const totalCount   = (notifications ?? []).length;

  const txtMain = dark ? "text-white" : "text-[#111]";
  const txtMut  = dark ? "text-white" : "text-[#111]";
  const cardBg  = dark ? "bg-[#1a1a1a] border border-white/[0.07]" : "bg-white border border-black/[0.07] shadow-sm";
  const divider = dark ? "border-white/[0.07]" : "border-black/[0.07]";

  const groupedByDecision: Record<string, any[]> = {};
  filtered.forEach((n: any) => {
    if (!groupedByDecision[n.decision]) groupedByDecision[n.decision] = [];
    groupedByDecision[n.decision].push(n);
  });
  const orderedKeys = ["pending", "accepted", "partially", "rejected"].filter(k => groupedByDecision[k]?.length > 0);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }} className="space-y-6">

      {selected && typeof window !== "undefined" && createPortal(
        <RespondDialog notification={selected} onClose={() => setSelected(null)} dark={dark} />, document.body
      )}

      {/* ── Header ── */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <button onClick={() => router.push("/dashboard/transfers")}
            className={`w-9 h-9 rounded-xl flex items-center justify-center border transition-colors flex-shrink-0 ${
              dark ? "border-white/[0.07] hover:bg-white/[0.06] text-white" : "border-black/[0.07] hover:bg-black/[0.04] text-[#111]"
            }`}>
            <ArrowLeft size={15} />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <Bell size={18} className="text-[#FFD600]" />
              <h1 style={U} className={`text-[22px] ${txtMain}`}>Notifications de transfert</h1>
              {pendingCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E24B4A] text-white">
                  {pendingCount} en attente
                </span>
              )}
            </div>
            <p className={`text-[13px] mt-0.5 font-medium ${txtMut}`}>
              {totalCount} notification{totalCount !== 1 ? "s" : ""} au total
            </p>
          </div>
        </div>
        <button onClick={() => refetch()} disabled={isFetching}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-[12px] font-bold transition-colors disabled:opacity-40 ${
            dark ? "border-white/[0.07] text-white hover:bg-white/[0.05]" : "border-black/[0.07] text-[#111] hover:bg-black/[0.03]"
          }`}>
          <RefreshCw size={13} className={isFetching ? "animate-spin" : ""} />
          Actualiser
        </button>
      </div>

      {/* ── KPI Cards ── */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          {
            label: "Total", value: totalCount, icon: Bell,
            cls: "bg-[#FFD600]", iconCls: "bg-black/10", iCls: "text-black",
            vCls: "text-black", lCls: "text-black/60",
          },
          {
            label: "En attente", value: pendingCount, icon: AlertCircle,
            cls: dark ? "bg-[#E24B4A]/10 border border-[#E24B4A]/20" : "bg-[#E24B4A]/6 border border-[#E24B4A]/15",
            iconCls: "bg-[#E24B4A]/15", iCls: "text-[#E24B4A]",
            vCls: "text-[#E24B4A]", lCls: "text-[#E24B4A]/70",
          },
          {
            label: "Acceptées",
            value: (notifications ?? []).filter((n: any) => n.decision === "accepted").length,
            icon: CheckCircle,
            cls: cardBg, iconCls: "bg-[#22c55e]/10", iCls: "text-[#22c55e]",
            vCls: txtMain, lCls: txtMut,
          },
          {
            label: "Refusées",
            value: (notifications ?? []).filter((n: any) => n.decision === "rejected").length,
            icon: XCircle,
            cls: cardBg, iconCls: "bg-[#60a5fa]/10", iCls: "text-[#60a5fa]",
            vCls: txtMain, lCls: txtMut,
          },
        ].map(({ label, value, icon: Icon, cls, iconCls, iCls, vCls, lCls }, i) => (
          <motion.div key={label}
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
            className={`rounded-2xl p-5 flex flex-col gap-3 relative overflow-hidden ${cls}`}>
            {label !== "Total" && (
              <div style={{
                position: "absolute", bottom: -20, right: -10, width: 100, height: 80, borderRadius: "50%",
                background: dark
                  ? "radial-gradient(ellipse, rgba(255,247,46,0.07) 0%, rgba(222,174,41,0.03) 55%, transparent 75%)"
                  : "radial-gradient(ellipse, rgba(255,247,46,0.20) 0%, rgba(222,174,41,0.08) 55%, transparent 75%)",
                filter: "blur(14px)", pointerEvents: "none",
              }} />
            )}
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${iconCls}`}>
              <Icon size={16} className={iCls} />
            </div>
            <div>
              <p className={`text-[10px] uppercase tracking-[0.12em] font-semibold mb-1 ${lCls}`}>{label}</p>
              <p style={U} className={`text-[26px] leading-none ${vCls}`}>{value}</p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* ── Filtres + liste ── */}
      <div className={`${cardBg} rounded-2xl overflow-hidden`}>
        <div className="h-0.5 w-full bg-gradient-to-r from-[#fff72e] via-[#FFD600] to-[#deae29]" />

        <div className={`flex flex-wrap items-center gap-3 px-5 py-4 border-b ${divider}`}>
          <Filter size={13} className="text-[#FFD600] flex-shrink-0" />
          <p style={U} className={`text-[12px] flex-shrink-0 ${txtMain}`}>Filtrer</p>

          <div className="relative">
            <select value={decisionFilter} onChange={e => setDecisionFilter(e.target.value)}
              className={`pl-3 pr-8 py-2.5 text-[12px] rounded-xl border appearance-none focus:outline-none transition-colors ${
                dark ? "bg-[#111] border-white/[0.07] text-white [&>option]:bg-[#111] focus:border-[#FFD600]/40"
                     : "bg-white border-black/[0.07] text-[#111] [&>option]:bg-white focus:border-[#FFD600]/60"
              }`}>
              <option value="">Tous les statuts</option>
              <option value="pending">En attente</option>
              <option value="accepted">Acceptées</option>
              <option value="rejected">Refusées</option>
              <option value="partially">Partielles</option>
            </select>
            <ChevronDown size={12} className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none ${dark ? "text-white" : "text-[#111]"}`} />
          </div>

          <div className="relative flex-1 min-w-[180px]">
            <Search size={13} className={`absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${txtMut}`} />
            <input type="text" placeholder="Référence, entrepôt..." value={search} onChange={e => setSearch(e.target.value)}
              className={`pl-9 pr-4 py-2.5 text-[12px] rounded-xl border w-full focus:outline-none transition-colors ${
                dark ? "bg-[#111] border-white/[0.07] text-white placeholder:text-white/40 focus:border-[#FFD600]/40"
                     : "bg-white border-black/[0.07] text-[#111] placeholder:text-[#111]/40 focus:border-[#FFD600]/60"
              }`} />
          </div>

          <p className={`text-[11px] font-medium ml-auto ${txtMut}`}>
            {filtered.length} résultat{filtered.length !== 1 ? "s" : ""}
          </p>
        </div>

        {isLoading && (
          <div className="flex items-center justify-center py-20">
            <div className="w-8 h-8 border-2 border-[#FFD600] border-t-transparent rounded-full animate-spin" />
          </div>
        )}
        {isError && (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <XCircle size={28} className="text-[#E24B4A]" />
            <p className="text-[13px] text-[#E24B4A] font-medium">Impossible de charger les notifications.</p>
            <button onClick={() => refetch()}
              className="px-4 py-2 rounded-xl bg-[#E24B4A]/10 border border-[#E24B4A]/20 text-[12px] font-bold text-[#E24B4A] hover:bg-[#E24B4A]/20 transition-colors">
              Réessayer
            </button>
          </div>
        )}
        {!isLoading && !isError && filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${dark ? "bg-white/[0.05]" : "bg-[#FFD600]/10"}`}>
              <Bell size={22} className="text-[#FFD600]" />
            </div>
            <p className={`text-[13px] font-medium ${txtMut}`}>Aucune notification trouvée</p>
            {(search || decisionFilter) && (
              <button onClick={() => { setSearch(""); setDecisionFilter(""); }}
                className="text-[11px] font-bold text-[#FFD600] hover:text-yellow-300 transition-colors">
                Réinitialiser les filtres
              </button>
            )}
          </div>
        )}

        {!isLoading && !isError && filtered.length > 0 && (
          <div className="p-5 space-y-6">
            <AnimatePresence>
              {orderedKeys.map(key => {
                const group = groupedByDecision[key];
                const st    = DECISION_STATUS[key];
                const Icon  = st?.icon ?? AlertCircle;
                return (
                  <div key={key}>
                    <div className="flex items-center gap-2 mb-3">
                      <Icon size={13} style={{ color: st?.color ?? "#999" }} />
                      <p style={U} className={`text-[11px] uppercase tracking-[0.1em] ${txtMut}`}>
                        {st?.label ?? key}
                      </p>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                        dark ? "bg-white/[0.07] text-white" : "bg-black/[0.05] text-[#111]"
                      }`}>{group.length}</span>
                      <div className={`flex-1 h-px ${dark ? "bg-white/[0.06]" : "bg-black/[0.05]"}`} />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                      <AnimatePresence>
                        {group.map((n: any) => (
                          <NotificationCard key={n.id} n={n} dark={dark} onRespond={setSelected} />
                        ))}
                      </AnimatePresence>
                    </div>
                  </div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>
    </motion.div>
  );
}