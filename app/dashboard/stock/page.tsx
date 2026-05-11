"use client";

import { useState, useRef, useEffect, JSXElementConstructor, ReactElement, ReactNode, ReactPortal } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { useDarkMode } from "@/hooks/useDarkMode";
import {
  useStock, useStockResume, useStockMovements,
  useQuickLoss, useUpdateStockSeuil,
  useAlertsNonResolues, useAllMovements,
} from "@/hooks/useStock";
import { useWarehouses } from "@/hooks/useWarehouses";
import {
  Package, AlertTriangle, TrendingUp, TrendingDown,
  Settings, X, Search, Bell, History,
  Minus, Plus, ChevronDown, ShieldCheck,
} from "lucide-react";

/* ── Font — même que dashboard ───────────────────────────────── */
const U: React.CSSProperties = {
  fontFamily: "var(--font-sans, 'Inter', system-ui, sans-serif)",
  letterSpacing: "-0.02em",
  fontWeight: 800,
};

/* ── Helpers ─────────────────────────────────────────────────── */
function fmtDT(val: number) {
  if (!val) return "0 TND";
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1)}M TND`;
  if (val >= 1_000)     return `${(val / 1_000).toFixed(1)}k TND`;
  return `${val.toFixed(2)} TND`;
}

const STATUT_CONFIG: Record<string, { label: string; cls: string }> = {
  ok:      { label: "OK",      cls: "bg-[#22c55e]/12 text-[#22c55e] border border-[#22c55e]/20" },
  faible:  { label: "Faible",  cls: "bg-[#FFD600]/12 text-[#c49a00] border border-[#FFD600]/20" },
  rupture: { label: "Rupture", cls: "bg-[#E24B4A]/12 text-[#E24B4A] border border-[#E24B4A]/20" },
};

const MOTIF_CONFIG: Record<string, { label: string; cls: string }> = {
  achat:          { label: "Achat fournisseur", cls: "bg-[#22c55e]/12 text-[#22c55e] border border-[#22c55e]/20"  },
  vente:          { label: "Vente",             cls: "bg-[#60a5fa]/12 text-[#60a5fa] border border-[#60a5fa]/20"  },
  vente_en_ligne: { label: "Vente en ligne",    cls: "bg-[#a78bfa]/12 text-[#a78bfa] border border-[#a78bfa]/20" },
  transfert:      { label: "Transfert",         cls: "bg-[#FFD600]/12 text-[#c49a00] border border-[#FFD600]/20"  },
  perte:          { label: "Perte / Casse",     cls: "bg-[#E24B4A]/12 text-[#E24B4A] border border-[#E24B4A]/20" },
  ajustement:     { label: "Ajustement",        cls: "bg-white/10 text-white/50 border border-white/10"           },
  retour:         { label: "Retour",            cls: "bg-[#fb923c]/12 text-[#fb923c] border border-[#fb923c]/20"  },
  reservation:    { label: "Réservation",       cls: "bg-[#38bdf8]/12 text-[#38bdf8] border border-[#38bdf8]/20" },
};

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
            ? "bg-[#1a1a1a] border-white/[0.07] text-white [&>option]:bg-[#1a1a1a] focus:border-[#FFD600]/40"
            : "bg-white border-black/[0.07] text-[#111] [&>option]:bg-white focus:border-[#FFD600]/60"
        }`}>
        {children}
      </select>
      <ChevronDown size={12} className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none ${
        dark ? "text-white/30" : "text-black/30"
      }`} />
    </div>
  );
}

/* ── Input cls ───────────────────────────────────────────────── */
function inpCls(dark: boolean) {
  return `px-4 py-3 text-[13px] rounded-xl border focus:outline-none transition-colors ${
    dark
      ? "bg-[#1a1a1a] border-white/[0.07] text-white placeholder:text-white/30 focus:border-[#FFD600]/40"
      : "bg-white border-black/[0.07] text-[#111] placeholder:text-black/30 focus:border-[#FFD600]/60"
  }`;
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
        className={`w-full ${wide ? "max-w-lg" : "max-w-md"} mx-4 rounded-2xl shadow-2xl ${
          dark
            ? "bg-[#1a1a1a] border border-white/[0.07]"
            : "bg-white border border-black/[0.07]"
        }`}
      >
        {children}
      </motion.div>
    </div>
  );
}

function ModalHeader({ title, sub, iconNode, onClose, dark }: {
  title: string; sub?: string; iconNode: React.ReactNode;
  onClose: () => void; dark: boolean;
}) {
  const div = dark ? "border-white/[0.07]" : "border-black/[0.07]";
  return (
    <div className={`flex items-center justify-between px-6 py-5 border-b ${div}`}>
      <div className="flex items-center gap-3">
        {iconNode}
        <div>
          <p style={U} className={`text-[15px] ${dark ? "text-white" : "text-[#111]"}`}>{title}</p>
          {sub && <p className={`text-[11px] mt-0.5 ${dark ? "text-white/50" : "text-[#555]"}`}>{sub}</p>}
        </div>
      </div>
      <button onClick={onClose}
        className={`w-8 h-8 rounded-xl flex items-center justify-center border transition-colors ${
          dark
            ? "border-white/[0.07] hover:bg-white/[0.07] text-white/50"
            : "border-black/[0.07] hover:bg-black/[0.04] text-black/50"
        }`}>
        <X size={14} />
      </button>
    </div>
  );
}

function ModalFooter({ children, dark }: { children: React.ReactNode; dark: boolean }) {
  return (
    <div className={`flex gap-3 px-6 py-4 border-t ${dark ? "border-white/[0.07]" : "border-black/[0.07]"}`}>
      {children}
    </div>
  );
}

function CancelBtn({ onClick, dark }: { onClick: () => void; dark: boolean }) {
  return (
    <button onClick={onClick}
      className={`flex-1 py-3 rounded-xl border text-[13px] font-bold transition-colors ${
        dark
          ? "border-[#E24B4A]/25 text-white/60 hover:bg-[#E24B4A]/10 hover:text-[#E24B4A] hover:border-[#E24B4A]/40"
          : "border-[#E24B4A]/20 text-[#555] hover:bg-[#E24B4A]/8 hover:text-[#E24B4A] hover:border-[#E24B4A]/35"
      }`}>
      Annuler
    </button>
  );
}

/* ── AlertDetailDialog ───────────────────────────────────────── */
function AlertDetailDialog({ alert, onClose, dark }: {
  alert: any; onClose: () => void; dark: boolean;
}) {
  const router    = useRouter();
  const isRupture = alert.type === "rupture_globale";
  const txtMain   = dark ? "text-white" : "text-[#111]";
  const txtSub    = dark ? "text-white/50" : "text-[#555]";

  return (
    <Modal onClose={onClose} dark={dark}>
      <ModalHeader
        title="Détail alerte" sub={alert.produit_nom}
        iconNode={
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
            isRupture ? "bg-[#E24B4A]/12" : "bg-[#FFD600]/12"
          }`}>
            <AlertTriangle size={17} className={isRupture ? "text-[#E24B4A]" : "text-[#c49a00]"} />
          </div>
        }
        onClose={onClose} dark={dark}
      />
      <div className="px-6 py-5 space-y-3">
        <span className={`inline-flex px-3 py-1 rounded-full text-[11px] font-bold ${
          isRupture
            ? "bg-[#E24B4A]/12 text-[#E24B4A] border border-[#E24B4A]/20"
            : "bg-[#FFD600]/12 text-[#c49a00] border border-[#FFD600]/20"
        }`}>
          {isRupture ? "🔴 Rupture globale" : "🟡 Stock faible"}
        </span>
        <div className={`p-4 rounded-xl border space-y-2.5 ${
          dark ? "bg-white/[0.04] border-white/[0.07]" : "bg-[#f8f8f8] border-black/[0.07]"
        }`}>
          {[
            { label: "Produit",  value: alert.produit_nom },
            { label: "Entrepôt", value: alert.warehouse_nom ?? "Tous les entrepôts" },
            { label: "Type",     value: alert.type_display },
            { label: "Date",     value: new Date(alert.created_at).toLocaleDateString("fr-FR") },
          ].map(({ label, value }) => (
            <div key={label} className="flex justify-between items-center">
              <span className={`text-[12px] ${txtSub}`}>{label}</span>
              <span style={U} className={`text-[12px] ${txtMain}`}>{value}</span>
            </div>
          ))}
        </div>
        <div className={`p-3 rounded-xl border text-[12px] ${
          isRupture
            ? "bg-[#E24B4A]/8 border-[#E24B4A]/15 text-[#E24B4A]"
            : "bg-[#FFD600]/8 border-[#FFD600]/15 text-[#c49a00]"
        }`}>{alert.message}</div>
        <div className={`p-3 rounded-xl border text-[11px] ${
          dark
            ? "bg-[#60a5fa]/8 border-[#60a5fa]/15 text-[#60a5fa]"
            : "bg-blue-50 border-blue-100 text-blue-700"
        }`}>
          💡 Pour résoudre cette alerte, passez une commande d&apos;achat pour réapprovisionner.
        </div>
      </div>
      <ModalFooter dark={dark}>
        <button onClick={onClose}
          className={`flex-1 py-2.5 rounded-xl border text-[13px] font-semibold transition-colors ${
            dark
              ? "border-white/[0.07] text-white/60 hover:bg-white/[0.07]"
              : "border-black/[0.07] text-[#555] hover:bg-black/[0.04]"
          }`}>
          Fermer
        </button>
        <button onClick={() => { onClose(); router.push("/dashboard/purchases"); }}
          className="flex-1 py-2.5 rounded-xl bg-[#FFD600] text-black text-[13px] font-bold hover:bg-yellow-300 transition-colors">
          🛒 Passer une commande
        </button>
      </ModalFooter>
    </Modal>
  );
}

/* ── LossDialog ──────────────────────────────────────────────── */
function LossDialog({ stock, onClose, dark }: {
  stock: any; onClose: () => void; dark: boolean;
}) {
  const quickLoss = useQuickLoss();
  const [quantite,  setQuantite]  = useState("1");
  const [motif,     setMotif]     = useState("");
  const [pieceFile, setPieceFile] = useState<File | null>(null);
  const [error,     setError]     = useState("");
  const fileRef = useRef<HTMLInputElement | null>(null);

  const btnQ  = `w-9 h-9 rounded-xl border flex items-center justify-center transition-colors ${
    dark ? "border-white/[0.07] hover:bg-white/[0.07]" : "border-black/[0.07] hover:bg-black/[0.04]"
  }`;
  const txtMain = dark ? "text-white" : "text-[#111]";
  const txtMut  = dark ? "text-white/50" : "text-[#555]";
  const lbl     = `block text-[10px] font-bold uppercase tracking-[0.12em] mb-2 ${
    dark ? "text-white" : "text-[#111]"
  }`;

  async function handleSubmit() {
    if (!motif)                             { setError("Le motif est obligatoire.");                return; }
    if (!quantite || Number(quantite) <= 0) { setError("Quantité invalide.");                      return; }
    if (Number(quantite) > stock.quantity)  { setError("Quantité supérieure au stock.");           return; }
    if (!pieceFile)                         { setError("La pièce justificative est obligatoire."); return; }

    const formData = new FormData();
    formData.append("quantite",            String(Number(quantite)));
    formData.append("motif",               motif);
    formData.append("piece_justificative", pieceFile);

    try {
      await quickLoss.mutateAsync({ id: stock.id, formData });
      onClose();
    } catch (err: any) {
      const msg = err?.response?.data;
      setError(typeof msg === "string" ? msg : JSON.stringify(msg) ?? "Erreur.");
    }
  }

  return (
    <Modal onClose={onClose} dark={dark}>
      <ModalHeader
        title="Déclarer une perte" sub={stock.produit_nom}
        iconNode={
          <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-[#E24B4A]/12">
            <TrendingDown size={17} className="text-[#E24B4A]" />
          </div>
        }
        onClose={onClose} dark={dark}
      />
      <div className="px-6 py-5 space-y-4">

        {/* Info produit */}
        <div className={`flex items-center justify-between p-4 rounded-xl border ${
          dark ? "bg-[#E24B4A]/6 border-[#E24B4A]/15" : "bg-red-50 border-red-100"
        }`}>
          <div>
            <p style={U} className={`text-[14px] ${txtMain}`}>{stock.produit_nom}</p>
            <p className={`text-[11px] mt-0.5 ${txtMut}`}>{stock.warehouse_nom ?? "—"}</p>
          </div>
          <div className="text-right">
            <p style={U} className={`text-[16px] ${txtMain}`}>{stock.quantity}</p>
            <p className={`text-[10px] ${txtMut}`}>unités disponibles</p>
          </div>
        </div>

        {/* Quantité */}
        <div>
          <label className={lbl}>Quantité perdue <span className="text-[#E24B4A]">*</span></label>
          <div className="flex items-center gap-2">
            <button onClick={() => setQuantite(String(Math.max(1, Number(quantite) - 1)))} className={btnQ}>
              <Minus size={14} className={dark ? "text-white/50" : "text-[#555]"} />
            </button>
            <input type="number" min={1} max={stock.quantity} value={quantite}
              onChange={e => setQuantite(e.target.value)}
              className={`${inpCls(dark)} flex-1 text-center`} />
            <button onClick={() => setQuantite(String(Math.min(stock.quantity, Number(quantite) + 1)))} className={btnQ}>
              <Plus size={14} className={dark ? "text-white/50" : "text-[#555]"} />
            </button>
          </div>
        </div>

        {/* Type de perte */}
        <div>
          <label className={lbl}>Type de perte <span className="text-[#E24B4A]">*</span></label>
          <SelectField value={motif} onChange={e => setMotif(e.target.value)} dark={dark}>
            <option value="">Sélectionner...</option>
            {["Casse","Perte","Péremption","Vol","Autre"].map(m => (
              <option key={m} value={m}>{m}</option>
            ))}
          </SelectField>
        </div>

        {/* Pièce justificative */}
        <div>
          <label className={lbl}>
            Pièce justificative <span className="text-[#E24B4A]">*</span>
          </label>
          <div
            onClick={() => fileRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-4 cursor-pointer transition-colors text-center ${
              pieceFile
                ? "border-[#22c55e]/40 bg-[#22c55e]/6"
                : dark
                ? "border-white/[0.15] hover:border-[#FFD600]/40 hover:bg-[#FFD600]/5"
                : "border-black/[0.12] hover:border-[#FFD600]/60 hover:bg-yellow-50"
            }`}
          >
            {pieceFile ? (
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShieldCheck size={14} className="text-[#22c55e]" />
                  <span className={`text-[12px] font-medium truncate max-w-[200px] ${
                    dark ? "text-[#22c55e]" : "text-green-700"
                  }`}>
                    {pieceFile.name}
                  </span>
                </div>
                <button
                  onClick={e => { e.stopPropagation(); setPieceFile(null); }}
                  className="w-5 h-5 rounded-full bg-[#E24B4A]/15 flex items-center justify-center hover:bg-[#E24B4A]/25 transition-colors">
                  <X size={10} className="text-[#E24B4A]" />
                </button>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-1.5">
                <AlertTriangle size={18} className={dark ? "text-white/30" : "text-black/30"} />
                <p className={`text-[12px] font-semibold ${txtMut}`}>
                  Cliquez pour joindre un document
                </p>
                <p className={`text-[10px] ${dark ? "text-white/20" : "text-black/25"}`}>
                  Photo, scan ou PDF — JPG, PNG, PDF
                </p>
              </div>
            )}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*,application/pdf"
            className="hidden"
            onChange={e => setPieceFile(e.target.files?.[0] ?? null)}
          />
        </div>

        {error && (
          <div className="px-4 py-3 bg-[#E24B4A]/10 border border-[#E24B4A]/20 rounded-xl">
            <p className="text-[12px] text-[#E24B4A] font-medium">{error}</p>
          </div>
        )}
      </div>
      <ModalFooter dark={dark}>
        <CancelBtn onClick={onClose} dark={dark} />
        <button
          onClick={handleSubmit}
          disabled={quickLoss.isPending || !pieceFile || !motif}
          className="flex-1 py-3 rounded-xl bg-[#E24B4A] text-white text-[13px] font-bold hover:bg-red-600 transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
          {quickLoss.isPending
            ? <><span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Enregistrement...</>
            : <><TrendingDown size={15} />Déclarer la perte</>}
        </button>
      </ModalFooter>
    </Modal>
  );
}

/* ── SeuilDialog ─────────────────────────────────────────────── */
function SeuilDialog({ stock, onClose, dark }: {
  stock: any; onClose: () => void; dark: boolean;
}) {
  const updateSeuil = useUpdateStockSeuil();
  const [seuil, setSeuil] = useState(String(stock.seuil_alert));
  const [error, setError] = useState("");

  async function handleSubmit() {
    if (isNaN(Number(seuil)) || Number(seuil) < 0) { setError("Seuil invalide."); return; }
    try {
      await updateSeuil.mutateAsync({ id: stock.id, seuil_alert: Number(seuil) });
      onClose();
    } catch { setError("Erreur lors de la sauvegarde."); }
  }

  const btnQ = `w-9 h-9 rounded-xl border flex items-center justify-center transition-colors ${
    dark ? "border-white/[0.07] hover:bg-white/[0.07]" : "border-black/[0.07] hover:bg-black/[0.04]"
  }`;
  const txtSub = dark ? "text-white/50" : "text-[#555]";

  return (
    <Modal onClose={onClose} dark={dark}>
      <ModalHeader
        title="Seuil d'alerte" sub={stock.produit_nom}
        iconNode={
          <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-[#FFD600]/12">
            <Settings size={17} className="text-[#c49a00]" />
          </div>
        }
        onClose={onClose} dark={dark}
      />
      <div className="px-6 py-5 space-y-4">
        <div>
          <label className={`block text-[10px] font-bold uppercase tracking-[0.12em] mb-2 ${txtSub}`}>
            Nouveau seuil <span className="text-[#FFD600]">*</span>
          </label>
          <div className="flex items-center gap-2">
            <button onClick={() => setSeuil(String(Math.max(0, Number(seuil) - 1)))} className={btnQ}>
              <Minus size={14} className={dark ? "text-white/50" : "text-[#555]"} />
            </button>
            <input type="number" min={0} value={seuil} onChange={e => setSeuil(e.target.value)}
              className={`${inpCls(dark)} flex-1 text-center`} />
            <button onClick={() => setSeuil(String(Number(seuil) + 1))} className={btnQ}>
              <Plus size={14} className={dark ? "text-white/50" : "text-[#555]"} />
            </button>
          </div>
          <p className={`text-[11px] mt-2 ${dark ? "text-white/40" : "text-[#666]"}`}>
            Une alerte se déclenchera quand le stock descend en dessous de ce seuil.
          </p>
        </div>
        {error && (
          <div className="px-4 py-3 bg-[#E24B4A]/10 border border-[#E24B4A]/20 rounded-xl">
            <p className="text-[12px] text-[#E24B4A] font-medium">{error}</p>
          </div>
        )}
      </div>
      <ModalFooter dark={dark}>
        <CancelBtn onClick={onClose} dark={dark} />
        <button onClick={handleSubmit} disabled={updateSeuil.isPending}
          className="flex-1 py-3 rounded-xl bg-[#FFD600] text-black text-[13px] font-bold hover:bg-yellow-300 transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
          {updateSeuil.isPending
            ? <><span className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />Sauvegarde...</>
            : "Sauvegarder"}
        </button>
      </ModalFooter>
    </Modal>
  );
}

/* ── MovementsDialog ─────────────────────────────────────────── */
function MovementsDialog({ stock, onClose, dark }: {
  stock: any; onClose: () => void; dark: boolean;
}) {
  const { data: movements, isLoading } = useStockMovements(stock.id);
  const txtMain = dark ? "text-white" : "text-[#111]";
  const txtSub  = dark ? "text-white/50" : "text-[#555]";
  const div     = dark ? "divide-white/[0.05]" : "divide-black/[0.05]";

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className={`w-full max-w-lg mx-4 rounded-2xl shadow-2xl flex flex-col ${
          dark ? "bg-[#1a1a1a] border border-white/[0.07]" : "bg-white border border-black/[0.07]"
        }`}
        style={{ maxHeight: "85vh" }}
      >
        <ModalHeader
          title="Historique"
          sub={`${stock.produit_nom} · ${stock.warehouse_nom}`}
          iconNode={
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
              dark ? "bg-white/[0.07]" : "bg-[#111]"
            }`}>
              <History size={17} className="text-white" />
            </div>
          }
          onClose={onClose} dark={dark}
        />
        <div className="flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="flex items-center justify-center py-16">
              <div className="w-7 h-7 border-2 border-[#FFD600] border-t-transparent rounded-full animate-spin" />
            </div>
          ) : !movements || movements.length === 0 ? (
            <div className={`flex items-center justify-center py-16 text-[13px] ${txtSub}`}>
              Aucun mouvement enregistré
            </div>
          ) : (
            <div className={`divide-y ${div}`}>
              {movements.map((m: any) => (
                <div key={m.id}
                  className={`flex items-center gap-3 px-5 py-4 transition-colors ${
                    dark ? "hover:bg-white/[0.04]" : "hover:bg-black/[0.025]"
                  }`}>
                  <span className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-bold flex-shrink-0 ${
                    m.type === "entree"
                      ? "bg-[#22c55e]/12 text-[#22c55e] border border-[#22c55e]/20"
                      : "bg-[#E24B4A]/12 text-[#E24B4A] border border-[#E24B4A]/20"
                  }`}>
                    {m.type === "entree" ? "+" : "-"}{m.quantity}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className={`text-[13px] font-semibold truncate ${txtMain}`}>
                      {m.motif_display ?? m.motif}
                    </p>
                    <p className={`text-[11px] ${txtSub}`}>{m.reference ?? "—"}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p style={U} className={`text-[13px] ${txtMain}`}>{m.quantity_after} unités</p>
                    <p className={`text-[11px] ${txtSub}`}>
                      {new Date(m.created_at).toLocaleDateString("fr-FR")}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════ */
/*  PAGE                                                          */
/* ══════════════════════════════════════════════════════════════ */
export default function StockPage() {
  const dark = useDarkMode();
  const { data: warehouses } = useWarehouses();

  const [tab, setTab]                         = useState<"stock" | "mouvements">("stock");
  const [warehouseFilter, setWarehouseFilter] = useState<number | undefined>(undefined);
  const [statutFilter, setStatutFilter]       = useState("");
  const [search, setSearch]                   = useState("");
  const [typeFilter, setTypeFilter]           = useState("");
  const [motifFilter, setMotifFilter]         = useState("");
  const [dateFilter, setDateFilter]           = useState("");
  const [movPage, setMovPage]                 = useState(1);
  const [alertsOpen, setAlertsOpen]           = useState(false);
  const alertsRef = useRef<HTMLDivElement>(null);

  const { data: stock, isLoading, isError } = useStock({
    warehouse: warehouseFilter,
    statut: statutFilter || undefined,
  });
  const { data: resume }   = useStockResume(warehouseFilter);
  const { data: alerts }   = useAlertsNonResolues();
  const { data: movData, isLoading: movLoading } = useAllMovements({
    type:       typeFilter || undefined,
    motif:      motifFilter || undefined,
    page:       movPage,
    date_debut: dateFilter || undefined,
    date_fin:   dateFilter || undefined,
  });

  const movements     = movData?.results ?? [];
  const movCount      = movData?.count ?? 0;
  const movNext       = !!movData?.next;
  const movPrev       = !!movData?.previous;
  const movTotal      = Math.ceil(movCount / 20);
  const alertCount    = (alerts ?? []).length;
  const hasMovFilters = typeFilter || motifFilter || dateFilter;

  const [losing, setLosing]             = useState<any>(null);
  const [seuiling, setSeuiling]         = useState<any>(null);
  const [viewing, setViewing]           = useState<any>(null);
  const [viewingAlert, setViewingAlert] = useState<any>(null);

  function resetMovFilters() {
    setTypeFilter(""); setMotifFilter(""); setDateFilter(""); setMovPage(1); setSearch("");
  }

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (alertsRef.current && !alertsRef.current.contains(e.target as Node))
        setAlertsOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const filteredStock = (stock ?? []).filter((s: any) =>
    s.produit_nom.toLowerCase().includes(search.toLowerCase()) ||
    (s.warehouse_nom ?? "").toLowerCase().includes(search.toLowerCase())
  );
  const filteredMovements = movements.filter((m: any) =>
    (m.produit_nom ?? "").toLowerCase().includes(search.toLowerCase()) ||
    (m.warehouse_to_nom ?? "").toLowerCase().includes(search.toLowerCase()) ||
    (m.warehouse_from_nom ?? "").toLowerCase().includes(search.toLowerCase()) ||
    (m.fournisseur_nom ?? "").toLowerCase().includes(search.toLowerCase())
  );

  /* ── tokens ── */
  const txtMain = dark ? "text-white"    : "text-[#111]";
  const txtSub  = dark ? "text-white/70" : "text-[#333]";
  const txtMut  = dark ? "text-white/50" : "text-[#555]";
  const cardBg  = dark
    ? "bg-[#1a1a1a] border border-white/[0.07]"
    : "bg-white border border-black/[0.07] shadow-sm";
  const divider = dark ? "border-white/[0.07]" : "border-black/[0.07]";
  const rowHov  = dark ? "hover:bg-white/[0.04]" : "hover:bg-black/[0.025]";
  const thBg    = dark ? "bg-[#222]" : "bg-[#f8f8f8]";
  const hasRupture = (resume?.ruptures ?? 0) > 0;

  /* ── KPI cards — sans sparkline, sans bordures internes ── */
  const kpis = [
    {
      label: "Valeur totale",
      value: fmtDT(resume?.valeur_totale ?? 0),
      sub: `${resume?.total_produits ?? 0} produits`,
      accent: true,
      icon: TrendingUp,
      valueColor: undefined as string | undefined,
      alert: false,
    },
    {
      label: "En bonne forme",
      value: String(resume?.en_bonne_forme ?? 0),
      sub: "stocks OK",
      accent: false,
      icon: ShieldCheck,
      valueColor: "text-[#22c55e]",
      alert: false,
    },
    {
      label: "Stock faible",
      value: String(resume?.stock_faible ?? 0),
      sub: "sous le seuil",
      accent: false,
      icon: AlertTriangle,
      valueColor: "text-[#c49a00]",
      alert: false,
    },
    {
      label: "Ruptures",
      value: String(resume?.ruptures ?? 0),
      sub: "stock épuisé",
      accent: false,
      icon: AlertTriangle,
      valueColor: hasRupture ? "text-[#E24B4A]" : undefined,
      alert: hasRupture,
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
      className="space-y-5"
    >
      {/* Portals */}
      {losing       && typeof window !== "undefined" && createPortal(<LossDialog       stock={losing}        dark={dark} onClose={() => setLosing(null)}       />, document.body)}
      {seuiling     && typeof window !== "undefined" && createPortal(<SeuilDialog      stock={seuiling}      dark={dark} onClose={() => setSeuiling(null)}     />, document.body)}
      {viewing      && typeof window !== "undefined" && createPortal(<MovementsDialog  stock={viewing}       dark={dark} onClose={() => setViewing(null)}      />, document.body)}
      {viewingAlert && typeof window !== "undefined" && createPortal(<AlertDetailDialog alert={viewingAlert} dark={dark} onClose={() => setViewingAlert(null)} />, document.body)}

      {/* ══ KPI CARDS — sans lignes, sans sparklines ══════════ */}
      <div className="grid grid-cols-4 gap-3">
        {kpis.map(({ label, value, sub, accent, icon: Icon, valueColor, alert }, i) => (
          <motion.div key={label}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.07, duration: 0.4 }}
            className={`rounded-2xl p-5 flex flex-col gap-3 ${
              accent
                ? "bg-[#FFD600]"
                : alert
                ? dark
                  ? "bg-[#1a1a1a] border border-[#E24B4A]/20"
                  : "bg-white border border-[#E24B4A]/20 shadow-sm"
                : cardBg
            }`}
          >
            {/* Icon */}
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
              accent ? "bg-black/10" : "bg-[#FFD600]/10"
            }`}>
              <Icon size={18} className={accent ? "text-black" : "text-[#FFD600]"} />
            </div>

            {/* Value */}
            <div>
              <p className={`text-[10px] uppercase tracking-[0.12em] font-semibold mb-1 ${
                accent ? "text-black/55" : txtMut
              }`}>{label}</p>
              <p style={U} className={`text-[28px] leading-none ${
                accent ? "text-black" : (valueColor ?? txtMain)
              }`}>{value}</p>
              <p className={`text-[11px] mt-1 ${accent ? "text-black/50" : txtMut}`}>{sub}</p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* ══ MAIN CARD ══════════════════════════════════════════ */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.32, duration: 0.4 }}
        className={`${cardBg} rounded-2xl overflow-hidden`}
      >
        {/* ── Tabs + filtres ── */}
        <div className={`flex items-center flex-wrap border-b ${divider}`}>
          <div className="flex">
            {[
              { key: "stock",      label: "Stock",      icon: Package, count: filteredStock.length },
              { key: "mouvements", label: "Mouvements", icon: History, count: movCount },
            ].map(({ key, label, icon: Icon, count }) => (
              <button key={key}
                onClick={() => { setTab(key as any); setSearch(""); }}
                className={`flex items-center gap-2 px-5 py-3.5 text-[13px] font-semibold transition-all border-b-2 ${
                  tab === key
                    ? "border-[#FFD600] text-[#FFD600]"
                    : `border-transparent ${txtMut}`
                }`}>
                <Icon size={14} />
                {label}
                <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                  tab === key
                    ? "bg-[#FFD600] text-black"
                    : dark ? "bg-white/[0.07] text-white/40" : "bg-black/[0.05] text-black/40"
                }`}>{count}</span>
              </button>
            ))}
          </div>

          <div className="ml-auto mr-4 flex items-center gap-2 flex-wrap py-2">
            {/* Search */}
            <div className="relative">
              <Search size={13} className={`absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${txtMut}`} />
              <input type="text" placeholder="Rechercher..." value={search}
                onChange={e => setSearch(e.target.value)}
                className={`pl-9 pr-4 py-2.5 text-[12px] rounded-xl border w-44 focus:outline-none transition-colors ${
                  dark
                    ? "bg-[#1a1a1a] border-white/[0.07] text-white placeholder:text-white/30 focus:border-[#FFD600]/40"
                    : "bg-white border-black/[0.07] text-[#111] placeholder:text-black/30 focus:border-[#FFD600]/60"
                }`} />
            </div>

            {tab === "stock" && (
              <>
                <SelectField dark={dark}
                  value={String(warehouseFilter ?? "")}
                  onChange={e => setWarehouseFilter(e.target.value ? Number(e.target.value) : undefined)}>
                  <option value="">Tous les entrepôts</option>
                  {(warehouses ?? []).map((w: { id: any; nom: string | number | bigint | boolean | ReactElement<unknown, string | JSXElementConstructor<any>> | Iterable<ReactNode> | ReactPortal | Promise<string | number | bigint | boolean | ReactPortal | ReactElement<unknown, string | JSXElementConstructor<any>> | Iterable<ReactNode> | null | undefined> | null | undefined; }) => (
                    <option key={String(w.id)} value={String(w.id)}>{w.nom}</option>
                  ))}
                </SelectField>
                <SelectField dark={dark} value={statutFilter}
                  onChange={e => setStatutFilter(e.target.value)}>
                  <option value="">Tous les statuts</option>
                  <option value="ok">OK</option>
                  <option value="faible">Faible</option>
                  <option value="rupture">Rupture</option>
                </SelectField>
              </>
            )}

            {tab === "mouvements" && (
              <>
                <SelectField dark={dark} value={typeFilter}
                  onChange={e => { setTypeFilter(e.target.value); setMovPage(1); }}>
                  <option value="">Tous les types</option>
                  <option value="entree">Entrées</option>
                  <option value="sortie">Sorties</option>
                </SelectField>
                <SelectField dark={dark} value={motifFilter}
                  onChange={e => { setMotifFilter(e.target.value); setMovPage(1); }}>
                  <option value="">Tous les motifs</option>
                  {Object.entries(MOTIF_CONFIG).map(([k, v]) => (
                    <option key={k} value={k}>{v.label}</option>
                  ))}
                </SelectField>
                <input type="date" value={dateFilter}
                  onChange={e => { setDateFilter(e.target.value); setMovPage(1); }}
                  className={`px-3 py-2.5 text-[12px] rounded-xl border focus:outline-none transition-colors ${
                    dark
                      ? "bg-[#1a1a1a] border-white/[0.07] text-white focus:border-[#FFD600]/40 [color-scheme:dark]"
                      : "bg-white border-black/[0.07] text-[#111] focus:border-[#FFD600]/60 [color-scheme:light]"
                  }`} />
                {hasMovFilters && (
                  <button onClick={resetMovFilters}
                    className={`px-3 py-2.5 rounded-xl border text-[11px] font-bold transition-colors ${
                      dark
                        ? "border-white/[0.07] text-white/40 hover:bg-white/[0.07]"
                        : "border-black/[0.07] text-black/40 hover:bg-black/[0.04]"
                    }`}>✕</button>
                )}
              </>
            )}

            {/* Bell */}
            <div className="relative" ref={alertsRef}>
              <button onClick={() => setAlertsOpen(p => !p)}
                className={`relative flex items-center gap-1.5 px-3 py-2.5 rounded-xl border text-[12px] font-semibold transition-colors ${
                  dark
                    ? "border-white/[0.07] text-white/60 hover:bg-white/[0.07]"
                    : "border-black/[0.07] text-[#555] hover:bg-black/[0.04]"
                }`}>
                <Bell size={14} />
                {alertCount > 0 && (
                  <span className="min-w-[18px] h-[18px] px-1 bg-[#E24B4A] text-white text-[10px] font-black rounded-full flex items-center justify-center">
                    {alertCount}
                  </span>
                )}
              </button>

              {alertsOpen && (
                <div className={`absolute right-0 top-12 w-72 rounded-2xl shadow-2xl z-[999] overflow-hidden border ${
                  dark ? "bg-[#1a1a1a] border-white/[0.07]" : "bg-white border-black/[0.07]"
                }`}>
                  <div className={`flex items-center justify-between px-4 py-3 border-b ${divider} ${
                    dark ? "bg-white/[0.03]" : "bg-[#f8f8f8]"
                  }`}>
                    <p style={U} className={`text-[13px] ${txtMain}`}>Alertes stock</p>
                    {alertCount > 0 && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-[#E24B4A]/12 text-[#E24B4A] border border-[#E24B4A]/20 font-bold">
                        {alertCount}
                      </span>
                    )}
                  </div>
                  <div className="overflow-y-auto" style={{ maxHeight: "280px" }}>
                    {alertCount === 0 ? (
                      <div className={`flex flex-col items-center justify-center py-8 gap-2 text-[12px] ${txtMut}`}>
                        <ShieldCheck size={20} className="text-[#22c55e]" />
                        Aucune alerte
                      </div>
                    ) : (
                      <div className={`divide-y ${dark ? "divide-white/[0.05]" : "divide-black/[0.05]"}`}>
                        {(alerts ?? []).map((a: any) => {
                          const isRupture = a.type === "rupture_globale";
                          return (
                            <div key={a.id}
                              onClick={() => { setViewingAlert(a); setAlertsOpen(false); }}
                              className={`px-4 py-3 cursor-pointer transition-colors ${
                                dark ? "hover:bg-white/[0.05]" : "hover:bg-black/[0.025]"
                              }`}>
                              <div className="flex items-start gap-2.5">
                                <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${
                                  isRupture ? "bg-[#E24B4A]/12" : "bg-[#FFD600]/12"
                                }`}>
                                  <AlertTriangle size={12} className={
                                    isRupture ? "text-[#E24B4A]" : "text-[#c49a00]"
                                  } />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className={`text-[12px] font-semibold truncate ${txtMain}`}>
                                    {a.produit_nom}
                                  </p>
                                  <p className={`text-[10px] ${txtMut}`}>
                                    {a.warehouse_nom ?? "Global"}
                                  </p>
                                </div>
                                <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold flex-shrink-0 ${
                                  isRupture
                                    ? "bg-[#E24B4A]/12 text-[#E24B4A] border border-[#E24B4A]/20"
                                    : "bg-[#FFD600]/12 text-[#c49a00] border border-[#FFD600]/20"
                                }`}>{isRupture ? "Rupture" : "Faible"}</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── Tab Stock ── */}
        {tab === "stock" && (
          <>
            {isLoading && (
              <div className="flex items-center justify-center py-16">
                <div className="w-8 h-8 border-2 border-[#FFD600] border-t-transparent rounded-full animate-spin" />
              </div>
            )}
            {isError && (
              <div className="flex items-center justify-center py-16 text-[13px] text-[#E24B4A]">
                Impossible de charger le stock.
              </div>
            )}
            {!isLoading && !isError && filteredStock.length === 0 && (
              <div className={`flex items-center justify-center py-16 text-[13px] ${txtMut}`}>
                Aucun stock trouvé
              </div>
            )}
            {!isLoading && !isError && filteredStock.length > 0 && (
              <table className="w-full">
                <thead>
                  <tr className={`${thBg} border-b ${divider}`}>
                    {["Produit","Entrepôt","Quantité","Disponible","Réservé","Valeur","Seuil","Statut","Actions"].map(h => (
                      <th key={h} className={`text-left px-5 py-3 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredStock.map((s: any, i: number) => {
                    const st = STATUT_CONFIG[s.statut] ?? {
                      label: s.statut,
                      cls: "bg-white/10 text-white/50 border border-white/10",
                    };
                    return (
                      <motion.tr key={s.id}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.025 }}
                        className={`border-b ${divider} transition-colors ${rowHov}`}>
                        <td style={U} className={`px-5 py-3.5 text-[13px] ${txtMain}`}>{s.produit_nom}</td>
                        <td className={`px-5 py-3.5 text-[12px] ${txtSub}`}>{s.warehouse_nom ?? "—"}</td>
                        <td style={U} className={`px-5 py-3.5 text-[16px] ${txtMain}`}>{s.quantity}</td>
                        <td className="px-5 py-3.5">
                          <span className="inline-flex px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#22c55e]/12 text-[#22c55e] border border-[#22c55e]/20">
                            {s.available_quantity}
                          </span>
                        </td>
                        <td className={`px-5 py-3.5 text-[12px] ${txtSub}`}>{s.reserved_quantity}</td>
                        <td className={`px-5 py-3.5 text-[13px] font-semibold ${txtMain}`}>{fmtDT(s.valeur_totale)}</td>
                        <td className={`px-5 py-3.5 text-[12px] ${txtSub}`}>{s.seuil_alert}</td>
                        <td className="px-5 py-3.5">
                          <span className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-bold ${st.cls}`}>
                            {st.label}
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-1.5">
                            <button onClick={() => setViewing(s)} title="Historique"
                              className={`w-7 h-7 rounded-xl border flex items-center justify-center transition-colors ${
                                dark ? "border-white/[0.07] hover:bg-white/[0.07]" : "border-black/[0.07] hover:bg-black/[0.04]"
                              }`}>
                              <History size={12} className={txtMut} />
                            </button>
                            <button onClick={() => setLosing(s)} title="Déclarer une perte"
                              className="w-7 h-7 rounded-xl border border-[#E24B4A]/20 flex items-center justify-center hover:bg-[#E24B4A]/8 transition-colors">
                              <TrendingDown size={12} className="text-[#E24B4A]" />
                            </button>
                            <button onClick={() => setSeuiling(s)} title="Modifier le seuil"
                              className={`w-7 h-7 rounded-xl border flex items-center justify-center transition-colors ${
                                dark ? "border-white/[0.07] hover:bg-white/[0.07]" : "border-black/[0.07] hover:bg-black/[0.04]"
                              }`}>
                              <Settings size={12} className={txtMut} />
                            </button>
                          </div>
                        </td>
                      </motion.tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </>
        )}

        {/* ── Tab Mouvements ── */}
        {tab === "mouvements" && (
          <>
            {dateFilter && (
              <div className={`flex items-center gap-2 px-5 py-2.5 border-b text-[12px] ${
                dark ? "bg-[#FFD600]/6 border-[#FFD600]/15" : "bg-yellow-50 border-yellow-100"
              }`}>
                <span className={dark ? "text-[#c49a00] font-medium" : "text-yellow-700 font-medium"}>
                  Date filtrée :
                </span>
                <span className="px-2 py-0.5 rounded-full bg-[#FFD600] text-black font-bold text-[11px]">
                  {new Date(dateFilter).toLocaleDateString("fr-FR")}
                </span>
                <span className={txtMut}>— {movCount} résultats</span>
                <button onClick={() => { setDateFilter(""); setMovPage(1); }}
                  className={`ml-auto text-[11px] font-semibold ${txtMut} hover:text-[#E24B4A] transition-colors`}>
                  ✕ Effacer
                </button>
              </div>
            )}
            {movLoading && (
              <div className="flex items-center justify-center py-16">
                <div className="w-8 h-8 border-2 border-[#FFD600] border-t-transparent rounded-full animate-spin" />
              </div>
            )}
            {!movLoading && filteredMovements.length === 0 && (
              <div className={`flex flex-col items-center justify-center py-16 gap-2 text-[13px] ${txtMut}`}>
                <p>Aucun mouvement trouvé</p>
                {hasMovFilters && (
                  <button onClick={resetMovFilters}
                    className="text-[12px] text-[#FFD600] underline underline-offset-2">
                    Réinitialiser les filtres
                  </button>
                )}
              </div>
            )}
            {!movLoading && filteredMovements.length > 0 && (
              <table className="w-full">
                <thead>
                  <tr className={`${thBg} border-b ${divider}`}>
                    {["Date","Produit","Type","Motif","Quantité","De","Vers","Par","Note"].map(h => (
                      <th key={h} className={`text-left px-5 py-3 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredMovements.map((m: any) => {
                    const motif    = MOTIF_CONFIG[m.motif] ?? {
                      label: m.motif_display ?? m.motif,
                      cls: "bg-white/10 text-white/50 border border-white/10",
                    };
                    const isEntree = m.type === "entree";
                    return (
                      <tr key={m.id}
                        className={`border-b ${divider} transition-colors ${rowHov}`}>
                        <td className={`px-5 py-3.5 text-[11px] ${txtSub} whitespace-nowrap`}>
                          {new Date(m.timestamp).toLocaleDateString("fr-FR")}
                          <br />
                          <span className={`text-[10px] ${txtMut}`}>
                            {new Date(m.timestamp).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
                          </span>
                        </td>
                        <td style={U} className={`px-5 py-3.5 text-[13px] ${txtMain}`}>{m.produit_nom}</td>
                        <td className="px-5 py-3.5">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                            isEntree
                              ? "bg-[#22c55e]/12 text-[#22c55e] border border-[#22c55e]/20"
                              : "bg-[#E24B4A]/12 text-[#E24B4A] border border-[#E24B4A]/20"
                          }`}>
                            {isEntree ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
                            {m.type_display}
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          <span className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-bold ${motif.cls}`}>
                            {motif.label}
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          <span style={U} className={`text-[15px] ${isEntree ? "text-[#22c55e]" : "text-[#E24B4A]"}`}>
                            {isEntree ? "+" : "-"}{m.quantity}
                          </span>
                        </td>
                        <td className={`px-5 py-3.5 text-[12px] ${txtSub}`}>
                          {m.warehouse_from_nom ?? (m.fournisseur_nom ?? "—")}
                        </td>
                        <td className={`px-5 py-3.5 text-[12px] ${txtSub}`}>{m.warehouse_to_nom ?? "—"}</td>
                        <td className={`px-5 py-3.5 text-[12px] ${txtSub}`}>{m.performed_by_nom ?? "—"}</td>
                        <td className={`px-5 py-3.5 text-[11px] ${txtMut} max-w-[120px] truncate`}>{m.notes ?? "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}

            {/* Pagination */}
            {movCount > 20 && (
              <div className={`flex items-center justify-between px-5 py-3.5 border-t ${divider} ${
                dark ? "bg-white/[0.02]" : "bg-[#f8f8f8]"
              }`}>
                <p className={`text-[12px] ${txtSub}`}>
                  Page <span style={U} className={txtMain}>{movPage}</span> sur{" "}
                  <span style={U} className={txtMain}>{movTotal}</span>
                  <span className={`ml-2 ${txtMut}`}>({movCount} mouvements)</span>
                </p>
                <div className="flex items-center gap-2">
                  <button onClick={() => setMovPage(p => Math.max(1, p - 1))} disabled={!movPrev}
                    className={`px-3 py-1.5 rounded-xl border text-[12px] font-semibold transition-colors disabled:opacity-40 ${
                      dark
                        ? "border-white/[0.07] text-white/60 hover:bg-white/[0.07]"
                        : "border-black/[0.07] text-[#555] hover:bg-black/[0.04]"
                    }`}>← Précédent</button>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: Math.min(5, movTotal) }, (_, i) => {
                      let page: number;
                      if (movTotal <= 5)               page = i + 1;
                      else if (movPage <= 3)            page = i + 1;
                      else if (movPage >= movTotal - 2) page = movTotal - 4 + i;
                      else                              page = movPage - 2 + i;
                      return (
                        <button key={page} onClick={() => setMovPage(page)}
                          className={`w-8 h-8 rounded-xl text-[12px] font-bold transition-colors ${
                            page === movPage
                              ? "bg-[#FFD600] text-black"
                              : dark
                              ? "border border-white/[0.07] text-white/50 hover:bg-white/[0.07]"
                              : "border border-black/[0.07] text-[#555] hover:bg-black/[0.04]"
                          }`}>
                          {page}
                        </button>
                      );
                    })}
                  </div>
                  <button onClick={() => setMovPage(p => p + 1)} disabled={!movNext}
                    className={`px-3 py-1.5 rounded-xl border text-[12px] font-semibold transition-colors disabled:opacity-40 ${
                      dark
                        ? "border-white/[0.07] text-white/60 hover:bg-white/[0.07]"
                        : "border-black/[0.07] text-[#555] hover:bg-black/[0.04]"
                    }`}>Suivant →</button>
                </div>
              </div>
            )}
          </>
        )}
      </motion.div>
    </motion.div>
  );
}