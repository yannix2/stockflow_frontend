"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useDarkMode } from "@/hooks/useDarkMode";
import {
  useTransfers, useCreateTransfer, useCancelTransfer,
  useAvailableProducts, useNotifications,
} from "@/hooks/useTransfers";
import { useWarehouses, useAllActiveWarehouses } from "@/hooks/useWarehouses";
import { useCurrentUser } from "@/hooks/useAuth";
import {
  ArrowLeftRight, Plus, X, Search,
  XCircle, Bell, CheckCircle, AlertCircle,
  ChevronDown, ArrowRight, ChevronRight,
} from "lucide-react";

const U: React.CSSProperties = {
  fontFamily: "var(--font-sans, 'Inter', system-ui, sans-serif)",
  letterSpacing: "-0.02em",
  fontWeight: 800,
};

const NOTIF_ROUTE = "/dashboard/transfers/notifications";

const TRANSFER_STATUS: Record<string, { label: string; cls: string; darkCls: string }> = {
  draft:     { label: "Brouillon",             cls: "bg-black/[0.06] text-[#111] border border-black/[0.08]",    darkCls: "bg-white/[0.07] text-white border border-white/[0.1]"       },
  partially: { label: "Partiellement accepté", cls: "bg-[#FFD600]/12 text-[#c49a00] border border-[#FFD600]/20", darkCls: "bg-[#FFD600]/12 text-[#c49a00] border border-[#FFD600]/20" },
  rejected:  { label: "Refusé",                cls: "bg-[#E24B4A]/12 text-[#E24B4A] border border-[#E24B4A]/20", darkCls: "bg-[#E24B4A]/12 text-[#E24B4A] border border-[#E24B4A]/20" },
  done:      { label: "Terminé",               cls: "bg-[#22c55e]/12 text-[#22c55e] border border-[#22c55e]/20", darkCls: "bg-[#22c55e]/12 text-[#22c55e] border border-[#22c55e]/20" },
};

const DECISION_STATUS: Record<string, { label: string; cls: string; darkCls: string; icon: any }> = {
  pending:   { label: "En attente", cls: "bg-[#FFD600]/12 text-[#c49a00] border border-[#FFD600]/20", darkCls: "bg-[#FFD600]/12 text-[#c49a00] border border-[#FFD600]/20", icon: AlertCircle },
  accepted:  { label: "Accepté",   cls: "bg-[#22c55e]/12 text-[#22c55e] border border-[#22c55e]/20", darkCls: "bg-[#22c55e]/12 text-[#22c55e] border border-[#22c55e]/20", icon: CheckCircle },
  rejected:  { label: "Refusé",    cls: "bg-[#E24B4A]/12 text-[#E24B4A] border border-[#E24B4A]/20", darkCls: "bg-[#E24B4A]/12 text-[#E24B4A] border border-[#E24B4A]/20", icon: XCircle     },
  partially: { label: "Partiel",   cls: "bg-[#60a5fa]/12 text-[#3b82f6] border border-[#60a5fa]/20", darkCls: "bg-[#60a5fa]/12 text-[#60a5fa] border border-[#60a5fa]/20", icon: AlertCircle },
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

function SelectField({ value, onChange, children, dark }: {
  value: string; onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  children: React.ReactNode; dark: boolean;
}) {
  return (
    <div className="relative">
      <select value={value} onChange={onChange}
        className={`w-full pl-3 pr-8 py-2.5 text-[12px] rounded-xl border appearance-none focus:outline-none transition-colors ${
          dark
            ? "bg-[#111] border-white/[0.07] text-white [&>option]:bg-[#111] focus:border-[#FFD600]/40"
            : "bg-white border-black/[0.07] text-[#111] [&>option]:bg-white focus:border-[#FFD600]/60"
        }`}>
        {children}
      </select>
      <ChevronDown size={12} className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none ${dark ? "text-white" : "text-[#111]"}`} />
    </div>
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
        className={`w-full ${wide ? "max-w-lg" : "max-w-md"} mx-4 rounded-2xl shadow-2xl flex flex-col overflow-hidden border ${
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
          {sub && <p className={`text-[11px] mt-0.5 font-medium ${dark ? "text-white/50" : "text-[#111]/40"}`}>{sub}</p>}
        </div>
      </div>
      <button onClick={onClose}
        className={`w-8 h-8 rounded-xl flex items-center justify-center border transition-colors ${
          dark ? "border-white/[0.07] hover:bg-white/[0.07] text-white" : "border-black/[0.07] hover:bg-black/[0.04] text-[#111]"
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

function CancelBtn({ onClick, dark }: { onClick: () => void; dark: boolean }) {
  return (
    <button onClick={onClick}
      className={`flex-1 py-3 rounded-xl border text-[13px] font-bold transition-colors ${
        dark ? "border-white/[0.07] text-white hover:bg-white/[0.05]" : "border-black/[0.07] text-[#111] hover:bg-black/[0.03]"
      }`}>
      Annuler
    </button>
  );
}

/* ─── ProductPicker ─── */
function ProductPicker({ products, value, onChange, dark }: {
  products: any[]; value: number; onChange: (id: number) => void; dark: boolean;
}) {
  const [search, setSearch] = useState("");
  const txtMut = dark ? "text-white/50" : "text-[#111]/50";

  const filtered = (products ?? []).filter((p: any) => {
    const q = search.toLowerCase();
    return !q || p.produit_nom.toLowerCase().includes(q) || (p.reference ?? "").toLowerCase().includes(q);
  });

  const selected = (products ?? []).find((p: any) => p.produit_id === value);

  return (
    <div className={`rounded-xl border overflow-hidden ${dark ? "border-white/[0.07]" : "border-black/[0.07]"}`}>
      <div className={`flex items-center gap-2 px-3 py-2 border-b ${dark ? "border-white/[0.07] bg-[#111]" : "border-black/[0.07] bg-[#f8f8f8]"}`}>
        <Search size={12} className={txtMut} />
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Rechercher un produit..."
          className={`flex-1 text-[12px] bg-transparent focus:outline-none ${dark ? "text-white placeholder:text-white/40" : "text-[#111] placeholder:text-[#111]/40"}`}
        />
        {search && (
          <button onClick={() => setSearch("")} className={txtMut}>
            <X size={11} />
          </button>
        )}
      </div>
      {selected && (
        <div className={`flex items-center justify-between px-3 py-2 border-b ${dark ? "border-white/[0.07] bg-[#FFD600]/8" : "border-black/[0.07] bg-yellow-50"}`}>
          <div className="flex-1 min-w-0">
            <p className={`text-[11px] font-bold truncate ${dark ? "text-white" : "text-[#111]"}`}>✓ {selected.produit_nom}</p>
            <p className={`text-[10px] ${txtMut}`}>{selected.reference} · dispo: {selected.available}</p>
          </div>
          <button onClick={() => onChange(0)} className={`ml-2 flex-shrink-0 ${txtMut} hover:text-[#E24B4A]`}>
            <X size={11} />
          </button>
        </div>
      )}
      <div className="max-h-32 overflow-y-auto">
        {filtered.length === 0 ? (
          <div className={`px-3 py-4 text-center text-[12px] font-medium ${txtMut}`}>
            {search ? "Aucun résultat" : "Aucun produit disponible"}
          </div>
        ) : (
          filtered.map((p: any) => (
            <div key={p.produit_id}
              onClick={() => onChange(p.produit_id)}
              className={`flex items-center justify-between px-3 py-2.5 cursor-pointer transition-colors border-b last:border-0 ${dark ? "border-white/[0.05]" : "border-black/[0.04]"} ${
                value === p.produit_id
                  ? dark ? "bg-[#FFD600]/10" : "bg-yellow-50"
                  : dark ? "hover:bg-white/[0.04]" : "hover:bg-black/[0.025]"
              }`}>
              <div className="flex-1 min-w-0">
                <p className={`text-[12px] font-semibold truncate ${dark ? "text-white" : "text-[#111]"}`}>{p.produit_nom}</p>
                <p className={`text-[10px] font-medium ${txtMut}`}>{p.reference} · dispo: {p.available}</p>
              </div>
              {value === p.produit_id && (
                <div className="w-4 h-4 rounded-full bg-[#FFD600] flex items-center justify-center flex-shrink-0 ml-2">
                  <span className="text-black text-[9px] font-black">✓</span>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

/* ─── CreateTransferDialog ─── */
function CreateTransferDialog({ onClose, dark }: { onClose: () => void; dark: boolean }) {
  const createTransfer          = useCreateTransfer();
  const { data: warehouses }    = useWarehouses();
  const { data: allWarehouses } = useAllActiveWarehouses();
  const { data: currentUser }   = useCurrentUser();

  const role            = (currentUser as any)?.role ?? "";
  const userWarehouseId = String((currentUser as any)?.warehouse_id ?? "");

  const isFixedSource = ["GERANT", "RESPONSABLE_DEPOT", "STOCK_MANAGER"].includes(role);
  const isCEO         = role === "COMPANY_CEO" || (currentUser as any)?.is_superuser;

  const [sourceId, setSourceId] = useState(
    isFixedSource && userWarehouseId ? userWarehouseId : ""
  );
  const [destinationId, setDestinationId] = useState("");
  const [note, setNote]   = useState("");
  const [lines, setLines] = useState<{ produit: number; quantity: number }[]>([{ produit: 0, quantity: 1 }]);
  const [error, setError] = useState("");

  const { data: products } = useAvailableProducts(
    destinationId ? Number(destinationId) : undefined
  );

  const productsReady = !!destinationId;

  const sourceWarehouseName = (warehouses ?? []).find(
    (w: any) => String(w.id) === userWarehouseId
  )?.nom ?? "Mon entrepôt";

  function addLine() { setLines(p => [...p, { produit: 0, quantity: 1 }]); }
  function removeLine(i: number) { setLines(p => p.filter((_, idx) => idx !== i)); }
  function updateLine(i: number, field: "produit" | "quantity", value: number) {
    setLines(p => p.map((l, idx) => idx === i ? { ...l, [field]: value } : l));
  }

  async function handleSubmit() {
    if (!sourceId)                                       { setError("Entrepôt source introuvable.");                   return; }
    if (!destinationId)                                  { setError("Sélectionnez un entrepôt donneur.");              return; }
    if (sourceId === destinationId)                      { setError("Source et destination doivent être différents."); return; }
    if (lines.some(l => !l.produit || l.quantity <= 0)) { setError("Remplissez tous les produits et quantités.");     return; }
    try {
      await createTransfer.mutateAsync({
        source_warehouse:      Number(sourceId),
        destination_warehouse: Number(destinationId),
        note,
        lines,
      } as any);
      onClose();
    } catch (err: any) {
      const msg = err?.response?.data;
      setError(typeof msg === "string" ? msg : JSON.stringify(msg) ?? "Erreur.");
    }
  }

  const txtMut = dark ? "text-white/50" : "text-[#111]/50";

  return (
    <Modal onClose={onClose} dark={dark} wide>
      <MHead
        title="Demander un transfert"
        sub="Sélectionnez l'entrepôt qui va vous envoyer les produits"
        icon={<div className="w-10 h-10 bg-[#FFD600] rounded-xl flex items-center justify-center"><ArrowLeftRight size={18} className="text-black" /></div>}
        onClose={onClose} dark={dark}
      />
      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">

        {/* Source */}
        <div>
          <Lbl dark={dark}>Mon entrepôt (demandeur / receveur)</Lbl>
          {isFixedSource ? (
            <div className={`flex items-center gap-3 px-4 py-3 rounded-xl border ${dark ? "bg-white/[0.04] border-white/[0.07]" : "bg-[#f8f8f8] border-black/[0.07]"}`}>
              <div className="w-2 h-2 rounded-full bg-[#FFD600] flex-shrink-0" />
              <p style={U} className={`text-[13px] flex-1 ${dark ? "text-white" : "text-[#111]"}`}>
                {sourceWarehouseName}
              </p>
              <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold flex-shrink-0 ${dark ? "bg-[#FFD600]/12 text-[#c49a00]" : "bg-yellow-100 text-yellow-700"}`}>
                Receveur
              </span>
            </div>
          ) : (
            <div className="relative">
              <select value={sourceId}
                onChange={e => { setSourceId(e.target.value); setError(""); }}
                className={`${inpCls(dark)} appearance-none pr-8`}>
                <option value="">Sélectionner mon entrepôt...</option>
                {(allWarehouses ?? [])
                  .filter((w: any) => String(w.id) !== destinationId)
                  .map((w: any) => (
                    <option key={String(w.id)} value={String(w.id)}>{w.nom} — {w.adresse?.ville}</option>
                  ))}
              </select>
              <ChevronDown size={13} className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none ${dark ? "text-white" : "text-[#111]"}`} />
            </div>
          )}
        </div>

        {/* Destination */}
        <div>
          <Lbl dark={dark}>Entrepôt donneur <span className="text-[#E24B4A]">*</span></Lbl>
          <div className="relative">
            <select value={destinationId}
              onChange={e => { setDestinationId(e.target.value); setLines([{ produit: 0, quantity: 1 }]); setError(""); }}
              className={`${inpCls(dark)} appearance-none pr-8`}>
              <option value="">Sélectionner l'entrepôt donneur...</option>
              {(allWarehouses ?? [])
                .filter((w: any) => String(w.id) !== sourceId)
                .map((w: any) => (
                  <option key={String(w.id)} value={String(w.id)}>{w.nom} — {w.adresse?.ville}</option>
                ))}
            </select>
            <ChevronDown size={13} className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none ${dark ? "text-white" : "text-[#111]"}`} />
          </div>
        </div>

        {/* Note */}
        <div>
          <Lbl dark={dark}>Note</Lbl>
          <input value={note} onChange={e => setNote(e.target.value)} placeholder="Note optionnelle..." className={inpCls(dark)} />
        </div>

        {/* Produits */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <Lbl dark={dark}>Produits <span className="text-[#E24B4A]">*</span></Lbl>
            <button onClick={addLine} disabled={!productsReady}
              className="text-[11px] font-bold text-[#FFD600] hover:text-yellow-300 transition-colors flex items-center gap-1 disabled:opacity-40">
              <Plus size={11} />Ajouter ligne
            </button>
          </div>

          {!productsReady ? (
            <div className={`p-3.5 rounded-xl border text-[12px] font-medium ${
              dark ? "bg-[#FFD600]/6 border-[#FFD600]/15 text-[#c49a00]" : "bg-yellow-50 border-yellow-100 text-yellow-700"
            }`}>
              ⚠️ Sélectionnez d'abord l'entrepôt donneur pour voir ses produits disponibles.
            </div>
          ) : (
            <div className="space-y-3">
              {lines.map((line, i) => (
                <motion.div key={i} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}
                  className={`p-3 rounded-xl border ${dark ? "bg-white/[0.03] border-white/[0.07]" : "bg-[#f8f8f8] border-black/[0.07]"}`}>
                  <div className="flex items-center justify-between mb-2">
                    <p className={`text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>Ligne #{i + 1}</p>
                    {lines.length > 1 && (
                      <button onClick={() => removeLine(i)}
                        className="w-6 h-6 rounded-lg flex items-center justify-center hover:bg-[#E24B4A]/10 transition-colors">
                        <X size={11} className="text-[#E24B4A]" />
                      </button>
                    )}
                  </div>
                  <ProductPicker
                    products={products ?? []}
                    value={line.produit}
                    onChange={id => updateLine(i, "produit", id)}
                    dark={dark}
                  />
                  <div className="mt-2 flex items-center gap-2">
                    <p className={`text-[11px] font-semibold flex-shrink-0 ${dark ? "text-white" : "text-[#111]"}`}>Quantité :</p>
                    <input type="number" min={1} value={line.quantity}
                      onChange={e => updateLine(i, "quantity", Number(e.target.value))}
                      className={`w-24 px-3 py-2 text-[13px] rounded-xl border focus:outline-none transition-colors text-center font-bold ${
                        dark ? "bg-[#111] border-white/[0.07] text-white focus:border-[#FFD600]/40"
                             : "bg-white border-black/[0.07] text-[#111] focus:border-[#FFD600]/60"
                      }`} />
                    {line.produit !== 0 && (
                      <p className={`text-[11px] font-medium ${txtMut}`}>
                        dispo: {(products ?? []).find((p: any) => p.produit_id === line.produit)?.available ?? "—"}
                      </p>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          )}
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
            : <><Plus size={15} />Envoyer la demande</>}
        </button>
      </MFoot>
    </Modal>
  );
}

/* ─── RecentNotificationsBanner ─── */
function RecentNotificationsBanner({ notifications, dark, onViewAll }: {
  notifications: any[]; dark: boolean; onViewAll: () => void;
}) {
  const last5 = [...notifications]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 5);

  if (last5.length === 0) return null;

  const pendingCount = notifications.filter(n => n.decision === "pending").length;
  const txtMain = dark ? "text-white" : "text-[#111]";
  const txtMut  = dark ? "text-white/50" : "text-[#111]/50";
  const divider = dark ? "border-white/[0.06]" : "border-black/[0.06]";
  const cardBg  = dark ? "bg-[#1a1a1a] border border-white/[0.07]" : "bg-white border border-black/[0.07] shadow-sm";

  return (
    <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}
      className={`${cardBg} rounded-2xl overflow-hidden`}>
      <div className="h-0.5 w-full bg-gradient-to-r from-[#fff72e] via-[#FFD600] to-[#deae29]" />
      <div className={`flex items-center justify-between px-5 py-3.5 border-b ${divider}`}>
        <div className="flex items-center gap-2.5">
          <div className="relative">
            <Bell size={15} className="text-[#FFD600]" />
            {pendingCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-[#E24B4A] text-white text-[9px] font-bold flex items-center justify-center leading-none">
                {pendingCount > 9 ? "9+" : pendingCount}
              </span>
            )}
          </div>
          <p style={U} className={`text-[13px] ${txtMain}`}>Dernières notifications</p>
          <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${dark ? "bg-white/[0.07] text-white" : "bg-black/[0.05] text-[#111]"}`}>
            5 récentes
          </span>
        </div>
        <button onClick={onViewAll}
          className="flex items-center gap-1 text-[11px] font-bold text-[#FFD600] hover:text-yellow-300 transition-colors">
          Voir tout <ChevronRight size={13} />
        </button>
      </div>

      {last5.map((n, i) => {
        const st        = DECISION_STATUS[n.decision] ?? { label: n.decision, cls: "", darkCls: "", icon: AlertCircle };
        const Icon      = st.icon;
        const stCls     = dark ? st.darkCls : st.cls;
        const isPending = n.decision === "pending";
        return (
          <motion.div key={n.id}
            initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }}
            className={`flex items-center gap-4 px-5 py-3 ${i < last5.length - 1 ? `border-b ${divider}` : ""} ${
              isPending ? (dark ? "bg-[#FFD600]/[0.025]" : "bg-[#FFFDF0]") : ""
            } transition-colors`}>
            <div className={`flex-shrink-0 w-7 h-7 rounded-lg flex items-center justify-center ${
              isPending ? "bg-[#FFD600]/15" : dark ? "bg-white/[0.06]" : "bg-black/[0.04]"
            }`}>
              <Icon size={13} className={isPending ? "text-[#c49a00]" : dark ? "text-white" : "text-[#111]"} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span style={U} className={`text-[11px] font-mono ${txtMain}`}>{n.transfer_reference}</span>
                <span className={`text-[11px] ${txtMut}`}>·</span>
                <span className={`text-[11px] font-semibold truncate ${txtMain}`}>{n.source_warehouse_nom}</span>
                <ArrowRight size={10} className="text-[#c49a00] flex-shrink-0" />
                <span className={`text-[11px] font-semibold truncate ${txtMain}`}>{n.destination_warehouse_nom}</span>
              </div>
              <p className={`text-[10px] mt-0.5 font-medium ${txtMut}`}>
                {new Date(n.created_at).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })}
                {n.lines?.length > 0 && <> · <span className="font-semibold">{n.lines.length} produit{n.lines.length > 1 ? "s" : ""}</span></>}
              </p>
            </div>
            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold flex-shrink-0 ${stCls}`}>
              <Icon size={9} />{st.label}
            </span>
          </motion.div>
        );
      })}

      {notifications.length > 5 && (
        <div className={`border-t ${divider}`}>
          <button onClick={onViewAll}
            className={`w-full flex items-center justify-center gap-1.5 py-3 text-[11px] font-bold transition-colors ${
              dark ? "text-white hover:bg-white/[0.03]" : "text-[#111] hover:bg-black/[0.02]"
            }`}>
            Voir les {notifications.length} notifications <ChevronRight size={12} />
          </button>
        </div>
      )}
    </motion.div>
  );
}

/* ══════════════════════════════════════════════════════════════ */
export default function TransfersPage() {
  const dark   = useDarkMode();
  const router = useRouter();

  const [search, setSearch]             = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [showCreate, setShowCreate]     = useState(false);

  const { data: transfers,     isLoading: transfersLoading, isError: transfersError } = useTransfers();
  const { data: notifications, isLoading: notifLoading }                              = useNotifications();
  const cancelTransfer = useCancelTransfer();

  const filteredTransfers = (transfers ?? []).filter((t: any) =>
    (statusFilter === "" || t.status === statusFilter) &&
    (t.reference.toLowerCase().includes(search.toLowerCase()) ||
     t.source_warehouse_nom.toLowerCase().includes(search.toLowerCase()) ||
     t.destination_warehouse_nom.toLowerCase().includes(search.toLowerCase()))
  );

  const pendingCount = (notifications ?? []).filter((n: any) => n.decision === "pending").length;

  const txtMain = dark ? "text-white" : "text-[#111]";
  const txtMut  = dark ? "text-white/50" : "text-[#111]/50";
  const cardBg  = dark ? "bg-[#1a1a1a] border border-white/[0.07]" : "bg-white border border-black/[0.07] shadow-sm";
  const divider = dark ? "border-white/[0.07]" : "border-black/[0.07]";
  const rowHov  = dark ? "hover:bg-white/[0.04]" : "hover:bg-[#FFFDF0]";
  const thBg    = dark ? "bg-[#222]" : "bg-[#f8f8f8]";

  const kpis = [
    { label: "Total transferts", value: transfers?.length ?? 0,                                            sub: "tous statuts",          icon: ArrowLeftRight, accent: true,  alert: false },
    { label: "Terminés",         value: (transfers ?? []).filter((t: any) => t.status === "done").length,  sub: "transferts complétés",  icon: CheckCircle,    accent: false, alert: false },
    { label: "Brouillons",       value: (transfers ?? []).filter((t: any) => t.status === "draft").length, sub: "en attente d'envoi",    icon: ArrowLeftRight, accent: false, alert: false },
    { label: "Notifications",    value: pendingCount,                                                       sub: "en attente de réponse", icon: Bell,           accent: false, alert: pendingCount > 0 },
  ];

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }} className="space-y-5">

      {showCreate && typeof window !== "undefined" && createPortal(
        <CreateTransferDialog onClose={() => setShowCreate(false)} dark={dark} />, document.body
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <ArrowLeftRight size={18} className="text-[#FFD600]" />
            <h1 style={U} className={`text-[22px] ${txtMain}`}>Transferts</h1>
          </div>
          <p className={`text-[13px] mt-0.5 font-medium ${txtMut}`}>Gestion des transferts inter-entrepôts</p>
        </div>
        <button onClick={() => setShowCreate(true)}
          className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FFD600] text-black text-[13px] font-bold hover:bg-yellow-300 transition-colors">
          <Plus size={15} />Nouveau transfert
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {kpis.map(({ label, value, sub, icon: Icon, accent, alert }, i) => (
          <motion.div key={label}
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07, duration: 0.4 }}
            className={`rounded-2xl p-5 flex flex-col gap-3 relative overflow-hidden cursor-pointer ${
              accent
                ? "bg-[#FFD600]"
                : alert
                  ? dark ? "bg-[#E24B4A]/10 border border-[#E24B4A]/20" : "bg-[#E24B4A]/6 border border-[#E24B4A]/15"
                  : cardBg
            }`}
            onClick={label === "Notifications" ? () => router.push(NOTIF_ROUTE) : undefined}
          >
            {!accent && (
              <div style={{
                position: "absolute", bottom: -20, right: -10, width: 100, height: 80, borderRadius: "50%",
                background: dark
                  ? "radial-gradient(ellipse, rgba(255,247,46,0.07) 0%, rgba(222,174,41,0.03) 55%, transparent 75%)"
                  : "radial-gradient(ellipse, rgba(255,247,46,0.20) 0%, rgba(222,174,41,0.08) 55%, transparent 75%)",
                filter: "blur(14px)", pointerEvents: "none",
              }} />
            )}
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
              accent ? "bg-black/10" : alert ? "bg-[#E24B4A]/15" : "bg-[#FFD600]/10"
            }`}>
              <Icon size={18} className={accent ? "text-black" : alert ? "text-[#E24B4A]" : "text-[#FFD600]"} />
            </div>
            <div>
              <p className={`text-[10px] uppercase tracking-[0.12em] font-semibold mb-1 ${accent ? "text-black/60" : alert ? "text-[#E24B4A]/80" : txtMut}`}>{label}</p>
              <p style={U} className={`text-[28px] leading-none ${accent ? "text-black" : alert ? "text-[#E24B4A]" : txtMain}`}>{value}</p>
              <p className={`text-[11px] mt-1 font-medium ${accent ? "text-black/50" : alert ? "text-[#E24B4A]/60" : txtMut}`}>{sub}</p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Bandeau notifs */}
      {!notifLoading && (notifications ?? []).length > 0 && (
        <RecentNotificationsBanner
          notifications={notifications ?? []}
          dark={dark}
          onViewAll={() => router.push(NOTIF_ROUTE)}
        />
      )}

      {/* Tableau transferts */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.32, duration: 0.4 }}
        className={`${cardBg} rounded-2xl overflow-hidden`}>
        <div className="h-0.5 w-full bg-gradient-to-r from-[#fff72e] via-[#FFD600] to-[#deae29]" />

        <div className={`flex items-center gap-3 px-5 py-3.5 border-b ${divider}`}>
          <p style={U} className={`text-[13px] flex-1 ${txtMain}`}>
            Liste des transferts
            <span className={`ml-2 text-[11px] font-normal ${txtMut}`}>({filteredTransfers.length})</span>
          </p>
          <div className="relative">
            <Search size={13} className={`absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${txtMut}`} />
            <input type="text" placeholder="Rechercher..." value={search} onChange={e => setSearch(e.target.value)}
              className={`pl-9 pr-4 py-2.5 text-[12px] rounded-xl border w-40 focus:outline-none transition-colors ${
                dark
                  ? "bg-[#111] border-white/[0.07] text-white placeholder:text-white/40 focus:border-[#FFD600]/40"
                  : "bg-white border-black/[0.07] text-[#111] placeholder:text-[#111]/40 focus:border-[#FFD600]/60"
              }`} />
          </div>
          <SelectField dark={dark} value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
            <option value="">Tous les statuts</option>
            <option value="draft">Brouillon</option>
            <option value="done">Terminé</option>
            <option value="partially">Partiellement accepté</option>
            <option value="rejected">Refusé</option>
          </SelectField>
        </div>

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
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${dark ? "bg-white/[0.05]" : "bg-[#FFD600]/10"}`}>
              <ArrowLeftRight size={22} className="text-[#FFD600]" />
            </div>
            <p className={`text-[13px] font-medium ${txtMut}`}>Aucun transfert trouvé</p>
            <button onClick={() => setShowCreate(true)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FFD600] text-black text-[12px] font-bold hover:bg-yellow-300 transition-colors">
              <Plus size={13} />Créer un transfert
            </button>
          </div>
        )}
        {!transfersLoading && !transfersError && filteredTransfers.length > 0 && (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className={`${thBg} border-b ${divider}`}>
                    {["Référence","Trajet","Créé par","Date","Statut","Actions"].map(h => (
                      <th key={h} className={`text-left px-5 py-3 text-[10px] font-bold uppercase tracking-wider ${txtMut} whitespace-nowrap`}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredTransfers.map((t: any, i: number) => {
                    const st    = TRANSFER_STATUS[t.status];
                    const stCls = st ? (dark ? st.darkCls : st.cls) : (dark ? "bg-white/10 text-white border border-white/10" : "bg-black/[0.05] text-[#111] border border-black/[0.07]");
                    const stLbl = st?.label ?? t.status_display ?? t.status;
                    return (
                      <motion.tr key={t.id}
                        initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }}
                        className={`border-b ${divider} transition-colors ${rowHov}`}>
                        <td className="px-5 py-4">
                          <p style={U} className={`text-[12px] font-mono ${txtMain}`}>{t.reference}</p>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            <span className={`text-[12px] font-semibold ${txtMain}`}>{t.source_warehouse_nom}</span>
                            <div className="w-6 h-6 rounded-full bg-[#FFD600]/15 flex items-center justify-center flex-shrink-0">
                              <ArrowRight size={11} className="text-[#c49a00]" />
                            </div>
                            <span className={`text-[12px] font-semibold ${txtMain}`}>{t.destination_warehouse_nom}</span>
                          </div>
                        </td>
                        <td className={`px-5 py-4 text-[13px] font-medium ${txtMut}`}>{t.created_by?.username ?? "—"}</td>
                        <td className={`px-5 py-4 text-[12px] font-medium ${txtMut}`}>{new Date(t.created_at).toLocaleDateString("fr-FR")}</td>
                        <td className="px-5 py-4">
                          <span className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-bold ${stCls}`}>{stLbl}</span>
                        </td>
                        <td className="px-5 py-4">
                          {t.status === "draft" && (
                            <button onClick={() => cancelTransfer.mutate(t.id)}
                              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-[#E24B4A]/20 text-[11px] font-bold text-[#E24B4A] hover:bg-[#E24B4A]/10 transition-colors">
                              <XCircle size={12} />Annuler
                            </button>
                          )}
                        </td>
                      </motion.tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="h-px w-full bg-gradient-to-r from-transparent via-[#FFD600]/30 to-transparent" />
          </>
        )}
      </motion.div>
    </motion.div>
  );
}