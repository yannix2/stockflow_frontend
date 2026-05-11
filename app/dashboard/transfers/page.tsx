"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import { useDarkMode } from "@/hooks/useDarkMode";
import {
  useTransfers, useCreateTransfer, useCancelTransfer,
  useAvailableProducts, useNotifications, useRespondNotification,
} from "@/hooks/useTransfers";
import { useWarehouses } from "@/hooks/useWarehouses";
import {
  ArrowLeftRight, Plus, X, Search,
  XCircle, Bell, CheckCircle, AlertCircle,
  ChevronDown,
} from "lucide-react";

/* ── Font ────────────────────────────────────────────────────── */
const U: React.CSSProperties = {
  fontFamily: "var(--font-sans, 'Inter', system-ui, sans-serif)",
  letterSpacing: "-0.02em",
  fontWeight: 800,
};

/* ── Constants ───────────────────────────────────────────────── */
const TRANSFER_STATUS: Record<string, { label: string; light: string; dark: string }> = {
  draft:     { label: "Brouillon",             light: "bg-black/[0.05] text-[#555] border border-black/[0.07]",        dark: "bg-white/10 text-white/50 border border-white/10"          },
  partially: { label: "Partiellement accepté", light: "bg-[#FFD600]/12 text-[#c49a00] border border-[#FFD600]/20",     dark: "bg-[#FFD600]/12 text-[#c49a00] border border-[#FFD600]/20"  },
  rejected:  { label: "Refusé",                light: "bg-[#E24B4A]/12 text-[#E24B4A] border border-[#E24B4A]/20",     dark: "bg-[#E24B4A]/12 text-[#E24B4A] border border-[#E24B4A]/20"  },
  done:      { label: "Terminé",               light: "bg-[#22c55e]/12 text-[#22c55e] border border-[#22c55e]/20",     dark: "bg-[#22c55e]/12 text-[#22c55e] border border-[#22c55e]/20"  },
};

const DECISION_STATUS: Record<string, { label: string; light: string; dark: string; icon: any }> = {
  pending:   { label: "En attente", light: "bg-[#FFD600]/12 text-[#c49a00] border border-[#FFD600]/20",    dark: "bg-[#FFD600]/12 text-[#c49a00] border border-[#FFD600]/20",   icon: AlertCircle  },
  accepted:  { label: "Accepté",   light: "bg-[#22c55e]/12 text-[#22c55e] border border-[#22c55e]/20",    dark: "bg-[#22c55e]/12 text-[#22c55e] border border-[#22c55e]/20",   icon: CheckCircle  },
  rejected:  { label: "Refusé",    light: "bg-[#E24B4A]/12 text-[#E24B4A] border border-[#E24B4A]/20",    dark: "bg-[#E24B4A]/12 text-[#E24B4A] border border-[#E24B4A]/20",   icon: XCircle      },
  partially: { label: "Partiel",   light: "bg-[#60a5fa]/12 text-[#3b82f6] border border-[#60a5fa]/20",    dark: "bg-[#60a5fa]/12 text-[#60a5fa] border border-[#60a5fa]/20",   icon: AlertCircle  },
};

/* ── Helpers ─────────────────────────────────────────────────── */
function inpCls(dark: boolean) {
  return `w-full px-4 py-3 text-[13px] rounded-xl border transition-colors focus:outline-none ${
    dark
      ? "bg-[#111] border-white/[0.07] text-white placeholder:text-white/30 focus:border-[#FFD600]/40 [&>option]:bg-[#111] [&>option]:text-white"
      : "bg-white border-black/[0.07] text-[#111] placeholder:text-black/30 focus:border-[#FFD600]/60 [&>option]:bg-white [&>option]:text-[#111]"
  }`;
}

function Lbl({ dark, children }: { dark: boolean; children: React.ReactNode }) {
  return (
    <label className={`block text-[10px] font-bold uppercase tracking-[0.12em] mb-2 ${
      dark ? "text-white" : "text-[#111]"
    }`}>
      {children}
    </label>
  );
}

/* ── SelectField ─────────────────────────────────────────────── */
function SelectField({
  value, onChange, children, dark, className = "",
}: {
  value: string; onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  children: React.ReactNode; dark: boolean; className?: string;
}) {
  return (
    <div className={`relative ${className}`}>
      <select value={value} onChange={onChange}
        className={`w-full pl-3 pr-8 py-2.5 text-[12px] rounded-xl border appearance-none focus:outline-none transition-colors ${
          dark
            ? "bg-[#111] border-white/[0.07] text-white [&>option]:bg-[#111] [&>option]:text-white focus:border-[#FFD600]/40"
            : "bg-white border-black/[0.07] text-[#111] [&>option]:bg-white [&>option]:text-[#111] focus:border-[#FFD600]/60"
        }`}>
        {children}
      </select>
      <ChevronDown size={12} className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none ${dark ? "text-white/40" : "text-black/40"}`} />
    </div>
  );
}

/* ── Modal shell ─────────────────────────────────────────────── */
function Modal({ children, onClose, dark, wide = false }: {
  children: React.ReactNode; onClose: () => void; dark: boolean; wide?: boolean;
}) {
  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 backdrop-blur-sm"
      onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        onClick={e => e.stopPropagation()}
        className={`w-full ${wide ? "max-w-lg" : "max-w-md"} mx-4 rounded-2xl shadow-2xl flex flex-col border ${
          dark ? "bg-[#1a1a1a] border-white/[0.07]" : "bg-white border-black/[0.07]"
        }`}
        style={{ maxHeight: "92vh" }}
      >
        {children}
      </motion.div>
    </div>
  );
}

function MHead({ title, sub, icon, onClose, dark }: {
  title: string; sub?: string; icon: React.ReactNode; onClose: () => void; dark: boolean;
}) {
  return (
    <div className={`flex-shrink-0 flex items-center justify-between px-6 py-5 border-b ${
      dark ? "border-white/[0.07]" : "border-black/[0.07]"
    }`}>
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
    <div className={`flex-shrink-0 flex gap-3 px-6 py-4 border-t ${
      dark ? "border-white/[0.07]" : "border-black/[0.07]"
    }`}>
      {children}
    </div>
  );
}

function CancelBtn({ onClick, dark }: { onClick: () => void; dark: boolean }) {
  return (
    <button onClick={onClick}
      className={`flex-1 py-3 rounded-xl border text-[13px] font-bold transition-colors ${
        dark
          ? "border-[#E24B4A]/25 text-white hover:bg-[#E24B4A]/10 hover:text-[#E24B4A] hover:border-[#E24B4A]/40"
          : "border-[#E24B4A]/20 text-[#111] hover:bg-[#E24B4A]/8 hover:text-[#E24B4A] hover:border-[#E24B4A]/35"
      }`}>
      Annuler
    </button>
  );
}

/* ── CreateTransferDialog ────────────────────────────────────── */
function CreateTransferDialog({ onClose, dark }: { onClose: () => void; dark: boolean }) {
  const createTransfer       = useCreateTransfer();
  const { data: warehouses } = useWarehouses();
  const { data: products }   = useAvailableProducts();
  const [destinationId, setDestinationId] = useState("");
  const [note, setNote]   = useState("");
  const [lines, setLines] = useState<{ produit: number; quantity: number }[]>([{ produit: 0, quantity: 1 }]);
  const [error, setError] = useState("");

  function addLine()    { setLines(p => [...p, { produit: 0, quantity: 1 }]); }
  function removeLine(i: number) { setLines(p => p.filter((_, idx) => idx !== i)); }
  function updateLine(i: number, field: "produit" | "quantity", value: number) {
    setLines(p => p.map((l, idx) => idx === i ? { ...l, [field]: value } : l));
  }

  async function handleSubmit() {
    if (!destinationId)                                    { setError("Sélectionnez un entrepôt destination."); return; }
    if (lines.some(l => !l.produit || l.quantity <= 0))   { setError("Remplissez tous les produits et quantités."); return; }
    try {
      await createTransfer.mutateAsync({ destination_warehouse: Number(destinationId), note, lines });
      onClose();
    } catch (err: any) {
      const msg = err?.response?.data;
      setError(typeof msg === "string" ? msg : JSON.stringify(msg) ?? "Erreur.");
    }
  }

  return (
    <Modal onClose={onClose} dark={dark} wide>
      <MHead
        title="Nouveau transfert"
        sub="Déplacer des produits vers un autre entrepôt"
        icon={<div className="w-10 h-10 bg-[#FFD600] rounded-xl flex items-center justify-center"><ArrowLeftRight size={18} className="text-black" /></div>}
        onClose={onClose} dark={dark}
      />
      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">

        {/* Destination */}
        <div>
          <Lbl dark={dark}>Entrepôt destination <span className="text-[#E24B4A]">*</span></Lbl>
          <div className="relative">
            <select value={destinationId} onChange={e => setDestinationId(e.target.value)}
              className={`${inpCls(dark)} appearance-none pr-8`}>
              <option value="">Sélectionner...</option>
              {(warehouses ?? []).map((w: any) => (
                <option key={String(w.id)} value={String(w.id)}>{w.nom} — {w.adresse?.ville}</option>
              ))}
            </select>
            <ChevronDown size={13} className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none ${dark ? "text-white/40" : "text-black/40"}`} />
          </div>
        </div>

        {/* Note */}
        <div>
          <Lbl dark={dark}>Note</Lbl>
          <input value={note} onChange={e => setNote(e.target.value)}
            placeholder="Note optionnelle..." className={inpCls(dark)} />
        </div>

        {/* Produits */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <Lbl dark={dark}>Produits <span className="text-[#E24B4A]">*</span></Lbl>
            <button onClick={addLine}
              className="text-[11px] font-bold text-[#FFD600] hover:text-yellow-300 transition-colors">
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
                    {(products ?? []).map((p: any) => (
                      <option key={p.id} value={p.id}>
                        {p.nom ?? p.name ?? `Produit #${p.id}`} (stock: {p.quantite ?? p.quantity ?? "?"})
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={12} className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none ${dark ? "text-white/40" : "text-black/40"}`} />
                </div>
                <input type="number" min={1} value={line.quantity}
                  onChange={e => updateLine(i, "quantity", Number(e.target.value))}
                  className={`w-20 px-3 py-3 text-[13px] rounded-xl border focus:outline-none transition-colors text-center ${
                    dark ? "bg-[#111] border-white/[0.07] text-white focus:border-[#FFD600]/40"
                         : "bg-white border-black/[0.07] text-[#111] focus:border-[#FFD600]/60"
                  }`} />
                {lines.length > 1 && (
                  <button onClick={() => removeLine(i)}
                    className="w-9 h-9 rounded-xl border border-[#E24B4A]/20 flex items-center justify-center hover:bg-[#E24B4A]/8 transition-colors flex-shrink-0">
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
        <button onClick={handleSubmit} disabled={createTransfer.isPending}
          className="flex-1 py-3 rounded-xl bg-[#FFD600] text-black text-[13px] font-bold hover:bg-yellow-300 disabled:opacity-50 flex items-center justify-center gap-2 transition-colors">
          {createTransfer.isPending
            ? <><span className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />Création...</>
            : <><Plus size={15} />Créer le transfert</>}
        </button>
      </MFoot>
    </Modal>
  );
}

/* ── RespondDialog ───────────────────────────────────────────── */
function RespondDialog({ notification, onClose, dark }: {
  notification: any; onClose: () => void; dark: boolean;
}) {
  const respond = useRespondNotification();
  const [decision, setDecision] = useState<"accepted" | "rejected" | "partially">("accepted");
  const [note, setNote]         = useState("");
  const [quantities, setQuantities] = useState<Record<string, number>>(
    Object.fromEntries((notification.lines ?? []).map((l: any) => [String(l.id), l.quantity]))
  );
  const [error, setError] = useState("");

  const txtMain = dark ? "text-white" : "text-[#111]";
  const txtMut  = dark ? "text-white/60" : "text-[#333]";
  const divCls  = dark ? "border-white/[0.07]" : "border-black/[0.07]";

  async function handleSubmit() {
    try {
      await respond.mutateAsync({
        id: notification.id, decision, note,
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
      <MHead
        title="Répondre au transfert"
        sub={notification.transfer_reference}
        icon={<div className="w-10 h-10 bg-[#FFD600] rounded-xl flex items-center justify-center"><Bell size={18} className="text-black" /></div>}
        onClose={onClose} dark={dark}
      />
      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">

        {/* Info */}
        <div className={`p-4 rounded-xl border space-y-2.5 ${
          dark ? "bg-white/[0.04] border-white/[0.07]" : "bg-[#f8f8f8] border-black/[0.07]"
        }`}>
          {[
            { label: "Source",      value: notification.source_warehouse_nom      },
            { label: "Destination", value: notification.destination_warehouse_nom },
            { label: "Date",        value: new Date(notification.created_at).toLocaleDateString("fr-FR") },
          ].map(({ label, value }) => (
            <div key={label} className="flex justify-between items-center">
              <span className={`text-[12px] ${txtMut}`}>{label}</span>
              <span style={U} className={`text-[12px] ${txtMain}`}>{value}</span>
            </div>
          ))}
        </div>

        {/* Lines */}
        {notification.lines?.length > 0 && (
          <div>
            <Lbl dark={dark}>Produits demandés</Lbl>
            <div className={`rounded-xl border overflow-hidden ${divCls}`}>
              {notification.lines.map((line: any) => (
                <div key={line.id}
                  className={`flex items-center justify-between px-4 py-3 border-b last:border-0 ${
                    dark ? "border-white/[0.05]" : "border-black/[0.04]"
                  }`}>
                  <span style={U} className={`text-[13px] ${txtMain}`}>Produit #{line.produit}</span>
                  {decision === "partially" ? (
                    <div className="flex items-center gap-2">
                      <span className={`text-[11px] ${txtMut}`}>Qté acceptée :</span>
                      <input type="number" min={0} max={line.quantity}
                        value={quantities[String(line.id)] ?? line.quantity}
                        onChange={e => setQuantities(p => ({ ...p, [String(line.id)]: Number(e.target.value) }))}
                        className={`w-16 px-2 py-1.5 text-[12px] rounded-lg border focus:outline-none text-center ${
                          dark ? "bg-[#111] border-white/[0.07] text-white focus:border-[#FFD600]/40"
                               : "bg-white border-black/[0.07] text-[#111] focus:border-[#FFD600]/60"
                        }`} />
                      <span className={`text-[11px] ${txtMut}`}>/ {line.quantity}</span>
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
              { value: "accepted",  label: "Accepter", icon: CheckCircle, active: "bg-[#22c55e]/12 border-[#22c55e]/40 text-[#22c55e]"  },
              { value: "rejected",  label: "Refuser",  icon: XCircle,     active: "bg-[#E24B4A]/12 border-[#E24B4A]/40 text-[#E24B4A]"  },
              { value: "partially", label: "Partiel",  icon: AlertCircle, active: "bg-[#60a5fa]/12 border-[#60a5fa]/40 text-[#60a5fa]"  },
            ].map(({ value, label, icon: Icon, active }) => (
              <button key={value} onClick={() => setDecision(value as any)}
                className={`flex flex-col items-center gap-1.5 py-3 rounded-xl border-2 text-[12px] font-bold transition-all ${
                  decision === value
                    ? active
                    : dark
                      ? "border-white/[0.07] text-white/40 hover:border-white/20"
                      : "border-black/[0.07] text-black/40 hover:border-black/20"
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
      <MFoot dark={dark}>
        <CancelBtn onClick={onClose} dark={dark} />
        <button onClick={handleSubmit} disabled={respond.isPending}
          className="flex-1 py-3 rounded-xl bg-[#FFD600] text-black text-[13px] font-bold hover:bg-yellow-300 disabled:opacity-50 flex items-center justify-center gap-2 transition-colors">
          {respond.isPending
            ? <><span className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />Envoi...</>
            : "Confirmer la décision"}
        </button>
      </MFoot>
    </Modal>
  );
}

/* ══════════════════════════════════════════════════════════════ */
/*  PAGE                                                          */
/* ══════════════════════════════════════════════════════════════ */
export default function TransfersPage() {
  const dark = useDarkMode();

  const [tab, setTab]               = useState<"transferts" | "notifications">("transferts");
  const [search, setSearch]         = useState("");
  const [statusFilter, setStatusFilter]     = useState("");
  const [decisionFilter, setDecisionFilter] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [selected, setSelected]     = useState<any>(null);

  const { data: transfers,     isLoading: transfersLoading, isError: transfersError } = useTransfers();
  const { data: notifications, isLoading: notifLoading,     isError: notifError }     = useNotifications(
    decisionFilter ? { decision: decisionFilter } : undefined
  );
  const cancelTransfer = useCancelTransfer();

  const filteredTransfers = (transfers ?? []).filter((t: any) =>
    (statusFilter === "" || t.status === statusFilter) &&
    (t.reference.toLowerCase().includes(search.toLowerCase()) ||
     t.source_warehouse_nom.toLowerCase().includes(search.toLowerCase()) ||
     t.destination_warehouse_nom.toLowerCase().includes(search.toLowerCase()))
  );

  const pendingCount = (notifications ?? []).filter((n: any) => n.decision === "pending").length;

  /* ── tokens ── */
  const txtMain = dark ? "text-white"    : "text-[#111]";
  const txtSub  = dark ? "text-white/70" : "text-[#333]";
  const txtMut  = dark ? "text-white/50" : "text-[#555]";
  const cardBg  = dark ? "bg-[#1a1a1a] border border-white/[0.07]" : "bg-white border border-black/[0.07] shadow-sm";
  const divider = dark ? "border-white/[0.07]" : "border-black/[0.07]";
  const rowHov  = dark ? "hover:bg-white/[0.04]" : "hover:bg-black/[0.025]";
  const thBg    = dark ? "bg-[#222]" : "bg-[#f8f8f8]";

  const kpis = [
    {
      label: "Total transferts",
      value: transfers?.length ?? 0,
      sub:   "tous statuts",
      icon:  ArrowLeftRight,
      accent: true,
    },
    {
      label: "Terminés",
      value: (transfers ?? []).filter((t: any) => t.status === "done").length,
      sub:   "transferts complétés",
      icon:  CheckCircle,
      accent: false,
    },
    {
      label: "Brouillons",
      value: (transfers ?? []).filter((t: any) => t.status === "draft").length,
      sub:   "en attente d'envoi",
      icon:  ArrowLeftRight,
      accent: false,
    },
    {
      label: "Notifications",
      value: pendingCount,
      sub:   "en attente de réponse",
      icon:  Bell,
      accent: false,
      alert: pendingCount > 0,
    },
  ];

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}
      className="space-y-5">

      {showCreate && typeof window !== "undefined" && createPortal(
        <CreateTransferDialog onClose={() => setShowCreate(false)} dark={dark} />, document.body
      )}
      {selected && typeof window !== "undefined" && createPortal(
        <RespondDialog notification={selected} onClose={() => setSelected(null)} dark={dark} />, document.body
      )}

      {/* ── KPI Cards ── */}
      <div className="grid grid-cols-4 gap-3">
        {kpis.map(({ label, value, sub, icon: Icon, accent, alert }, i) => {
          const isAlert = alert && !accent;
          return (
            <motion.div key={label}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.07, duration: 0.4 }}
              className={`rounded-2xl p-5 flex flex-col gap-3 ${
                accent
                  ? "bg-[#FFD600]"
                  : isAlert
                  ? dark ? "bg-[#E24B4A]/10 border border-[#E24B4A]/20" : "bg-[#E24B4A]/6 border border-[#E24B4A]/15"
                  : cardBg
              }`}
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                accent ? "bg-black/10" : isAlert ? "bg-[#E24B4A]/15" : "bg-[#FFD600]/10"
              }`}>
                <Icon size={18} className={
                  accent ? "text-black" : isAlert ? "text-[#E24B4A]" : "text-[#FFD600]"
                } />
              </div>
              <div>
                <p className={`text-[10px] uppercase tracking-[0.12em] font-semibold mb-1 ${
                  accent ? "text-black/55" : isAlert ? "text-[#E24B4A]/70" : txtMut
                }`}>{label}</p>
                <p style={U} className={`text-[28px] leading-none ${
                  accent ? "text-black" : isAlert ? "text-[#E24B4A]" : txtMain
                }`}>
                  {value}
                </p>
                <p className={`text-[11px] mt-1 ${
                  accent ? "text-black/50" : isAlert ? "text-[#E24B4A]/60" : txtMut
                }`}>{sub}</p>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* ── Main card ── */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.32, duration: 0.4 }}
        className={`${cardBg} rounded-2xl overflow-hidden`}>

        {/* Tabs + filtres */}
        <div className={`flex items-center flex-wrap border-b ${divider}`}>
          <div className="flex">
            {[
              { key: "transferts",    label: "Transferts",    icon: ArrowLeftRight, count: transfers?.length ?? 0,     badge: 0           },
              { key: "notifications", label: "Notifications", icon: Bell,           count: notifications?.length ?? 0, badge: pendingCount },
            ].map(({ key, label, icon: Icon, count, badge }) => (
              <button key={key}
                onClick={() => { setTab(key as any); setSearch(""); setStatusFilter(""); setDecisionFilter(""); }}
                className={`flex items-center gap-2 px-5 py-3.5 text-[13px] font-semibold transition-all border-b-2 ${
                  tab === key ? "border-[#FFD600] text-[#FFD600]" : `border-transparent ${txtMut}`
                }`}>
                <Icon size={14} />
                {label}
                <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                  tab === key ? "bg-[#FFD600] text-black"
                  : dark ? "bg-white/[0.07] text-white/50" : "bg-black/[0.05] text-[#555]"
                }`}>{count}</span>
                {badge > 0 && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded-full font-bold bg-[#E24B4A] text-white">{badge}</span>
                )}
              </button>
            ))}
          </div>

          {/* Filtres */}
          <div className="ml-auto mr-4 flex items-center gap-2 py-2">
            {tab === "transferts" && (
              <>
                <div className="relative">
                  <Search size={13} className={`absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${txtMut}`} />
                  <input type="text" placeholder="Rechercher..." value={search}
                    onChange={e => setSearch(e.target.value)}
                    className={`pl-9 pr-4 py-2.5 text-[12px] rounded-xl border w-40 focus:outline-none transition-colors ${
                      dark
                        ? "bg-[#111] border-white/[0.07] text-white placeholder:text-white/30 focus:border-[#FFD600]/40"
                        : "bg-white border-black/[0.07] text-[#111] placeholder:text-black/30 focus:border-[#FFD600]/60"
                    }`} />
                </div>
                <SelectField dark={dark} value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
                  <option value="">Tous les statuts</option>
                  <option value="draft">Brouillon</option>
                  <option value="done">Terminé</option>
                  <option value="partially">Partiellement accepté</option>
                  <option value="rejected">Refusé</option>
                </SelectField>
                <button onClick={() => setShowCreate(true)}
                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FFD600] text-black text-[12px] font-bold hover:bg-yellow-300 transition-colors">
                  <Plus size={14} /> Nouveau
                </button>
              </>
            )}
            {tab === "notifications" && (
              <SelectField dark={dark} value={decisionFilter} onChange={e => setDecisionFilter(e.target.value)}>
                <option value="">Toutes</option>
                <option value="pending">En attente</option>
                <option value="accepted">Acceptées</option>
                <option value="rejected">Refusées</option>
                <option value="partially">Partielles</option>
              </SelectField>
            )}
          </div>
        </div>

        {/* ── Tab Transferts ── */}
        {tab === "transferts" && (
          <>
            {transfersLoading && (
              <div className="flex items-center justify-center py-16">
                <div className="w-8 h-8 border-2 border-[#FFD600] border-t-transparent rounded-full animate-spin" />
              </div>
            )}
            {transfersError && (
              <div className="flex items-center justify-center py-16 text-[13px] text-[#E24B4A]">
                Impossible de charger les transferts.
              </div>
            )}
            {!transfersLoading && !transfersError && filteredTransfers.length === 0 && (
              <div className="flex flex-col items-center justify-center py-16 gap-3">
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${
                  dark ? "bg-white/[0.05]" : "bg-black/[0.04]"
                }`}>
                  <ArrowLeftRight size={22} className={txtMut} />
                </div>
                <p className={`text-[13px] font-medium ${txtMut}`}>Aucun transfert trouvé</p>
                <button onClick={() => setShowCreate(true)}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FFD600] text-black text-[12px] font-bold hover:bg-yellow-300 transition-colors">
                  <Plus size={13} /> Créer un transfert
                </button>
              </div>
            )}
            {!transfersLoading && !transfersError && filteredTransfers.length > 0 && (
              <table className="w-full">
                <thead>
                  <tr className={`${thBg} border-b ${divider}`}>
                    {["Référence","Source","Destination","Créé par","Date","Statut","Actions"].map(h => (
                      <th key={h} className={`text-left px-5 py-3 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredTransfers.map((t: any, i: number) => {
                    const st = TRANSFER_STATUS[t.status] ?? {
                      label: t.status_display ?? t.status,
                      light: "bg-black/[0.05] text-[#555] border border-black/[0.07]",
                      dark:  "bg-white/10 text-white/50 border border-white/10",
                    };
                    return (
                      <motion.tr key={t.id}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.03 }}
                        className={`border-b ${divider} transition-colors ${rowHov}`}>
                        <td className="px-5 py-3.5">
                          <p style={U} className={`text-[12px] ${txtMut}`}>{t.reference}</p>
                        </td>
                        <td className="px-5 py-3.5">
                          <p style={U} className={`text-[13px] ${txtMain}`}>{t.source_warehouse_nom}</p>
                        </td>
                        <td className="px-5 py-3.5">
                          <p style={U} className={`text-[13px] ${txtMain}`}>{t.destination_warehouse_nom}</p>
                        </td>
                        <td className={`px-5 py-3.5 text-[13px] ${txtSub}`}>{t.created_by?.username ?? "—"}</td>
                        <td className={`px-5 py-3.5 text-[12px] ${txtMut}`}>
                          {new Date(t.created_at).toLocaleDateString("fr-FR")}
                        </td>
                        <td className="px-5 py-3.5">
                          <span className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-bold ${
                            dark ? st.dark : st.light
                          }`}>{st.label}</span>
                        </td>
                        <td className="px-5 py-3.5">
                          {t.status === "draft" && (
                            <button onClick={() => cancelTransfer.mutate(t.id)}
                              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-[#E24B4A]/20 text-[11px] font-semibold text-[#E24B4A] hover:bg-[#E24B4A]/8 transition-colors">
                              <XCircle size={12} /> Annuler
                            </button>
                          )}
                        </td>
                      </motion.tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </>
        )}

        {/* ── Tab Notifications ── */}
        {tab === "notifications" && (
          <>
            {notifLoading && (
              <div className="flex items-center justify-center py-16">
                <div className="w-8 h-8 border-2 border-[#FFD600] border-t-transparent rounded-full animate-spin" />
              </div>
            )}
            {notifError && (
              <div className="flex items-center justify-center py-16 text-[13px] text-[#E24B4A]">
                Impossible de charger les notifications.
              </div>
            )}
            {!notifLoading && !notifError && (notifications ?? []).length === 0 && (
              <div className={`flex items-center justify-center py-16 text-[13px] ${txtMut}`}>
                Aucune notification
              </div>
            )}
            {!notifLoading && !notifError && (notifications ?? []).length > 0 && (
              <table className="w-full">
                <thead>
                  <tr className={`${thBg} border-b ${divider}`}>
                    {["Référence","Source","Destination","Produits","Date","Statut","Action"].map(h => (
                      <th key={h} className={`text-left px-5 py-3 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(notifications ?? []).map((n: any, i: number) => {
                    const st   = DECISION_STATUS[n.decision] ?? {
                      label: n.status_display,
                      light: "bg-black/[0.05] text-[#555] border border-black/[0.07]",
                      dark:  "bg-white/10 text-white/50 border border-white/10",
                      icon:  AlertCircle,
                    };
                    const Icon = st.icon;
                    return (
                      <motion.tr key={n.id}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.03 }}
                        className={`border-b ${divider} transition-colors ${rowHov}`}>
                        <td className="px-5 py-3.5">
                          <p style={U} className={`text-[12px] ${txtMut}`}>{n.transfer_reference}</p>
                        </td>
                        <td className="px-5 py-3.5">
                          <p style={U} className={`text-[13px] ${txtMain}`}>{n.source_warehouse_nom}</p>
                        </td>
                        <td className="px-5 py-3.5">
                          <p style={U} className={`text-[13px] ${txtMain}`}>{n.destination_warehouse_nom}</p>
                        </td>
                        <td className={`px-5 py-3.5 text-[13px] ${txtSub}`}>
                          {n.lines?.length > 0 ? `${n.lines.length} produit${n.lines.length > 1 ? "s" : ""}` : "—"}
                        </td>
                        <td className={`px-5 py-3.5 text-[12px] ${txtMut}`}>
                          {new Date(n.created_at).toLocaleDateString("fr-FR")}
                        </td>
                        <td className="px-5 py-3.5">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                            dark ? st.dark : st.light
                          }`}>
                            <Icon size={11} />{st.label}
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          {n.decision === "pending" && (
                            <button onClick={() => setSelected(n)}
                              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#FFD600] text-black text-[11px] font-bold hover:bg-yellow-300 transition-colors">
                              Répondre
                            </button>
                          )}
                        </td>
                      </motion.tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </>
        )}
      </motion.div>
    </motion.div>
  );
}