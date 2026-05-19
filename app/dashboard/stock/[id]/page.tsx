"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { useParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { useDarkMode } from "@/hooks/useDarkMode";
import {
  useStock, useStockResume, useStockMovements,
  useQuickLoss, useUpdateStockSeuil, useAllMovements,
} from "@/hooks/useStock";
import { useWarehouse } from "@/hooks/useWarehouses";

import {
  Package, AlertTriangle, TrendingUp, TrendingDown,
  Settings, X, Search, History, Minus, Plus,
  ChevronDown, ShieldCheck, ArrowLeft, ChevronRight,
  Building2, Users, MapPin,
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

  const parts: string[] = [
    adresse.rue,
    adresse.ville,
    adresse.gouvernorat,
    adresse.pays,
  ]
    .filter((p: unknown): p is string => typeof p === "string" && p.trim().length > 0);

  return parts.join(", ") || "—";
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

/* ── SelectField ── */
function SelectField({ value, onChange, children, dark, className = "" }: {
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
      <ChevronDown size={12} className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none ${dark ? "text-white" : "text-[#111]"}`} />
    </div>
  );
}

function inpCls(dark: boolean) {
  return `px-4 py-3 text-[13px] rounded-xl border focus:outline-none transition-colors ${
    dark
      ? "bg-[#1a1a1a] border-white/[0.07] text-white placeholder:text-white/40 focus:border-[#FFD600]/40"
      : "bg-white border-black/[0.07] text-[#111] placeholder:text-[#111]/40 focus:border-[#FFD600]/60"
  }`;
}

/* ── Modal ── */
function Modal({ children, onClose, dark }: {
  children: React.ReactNode; onClose: () => void; dark: boolean;
}) {
  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 backdrop-blur-sm" onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        onClick={e => e.stopPropagation()}
        className={`w-full max-w-md mx-4 rounded-2xl shadow-2xl overflow-hidden ${
          dark ? "bg-[#0f0f0f] border border-white/[0.07]" : "bg-white border border-black/[0.07]"
        }`}
      >
        {/* Bande logo en haut de chaque modal */}
        <div className="h-0.5 w-full bg-gradient-to-r from-[#fff72e] via-[#FFD600] to-[#deae29]" />
        {children}
      </motion.div>
    </div>
  );
}

function ModalHeader({ title, sub, iconNode, onClose, dark }: {
  title: string; sub?: string; iconNode: React.ReactNode; onClose: () => void; dark: boolean;
}) {
  return (
    <div className={`flex items-center justify-between px-6 py-5 border-b ${dark ? "border-white/[0.07]" : "border-black/[0.06]"}`}>
      <div className="flex items-center gap-3">
        {iconNode}
        <div>
          <p style={U} className={`text-[15px] ${dark ? "text-white" : "text-[#111]"}`}>{title}</p>
          {sub && <p className={`text-[11px] mt-0.5 font-medium ${dark ? "text-white" : "text-[#111]"}`}>{sub}</p>}
        </div>
      </div>
      <button onClick={onClose} className={`w-8 h-8 rounded-xl flex items-center justify-center border transition-colors ${
        dark ? "border-white/[0.07] hover:bg-white/[0.07] text-white" : "border-black/[0.06] hover:bg-black/[0.04] text-[#111]"
      }`}>
        <X size={14} />
      </button>
    </div>
  );
}

function ModalFooter({ children, dark }: { children: React.ReactNode; dark: boolean }) {
  return (
    <div className={`flex gap-3 px-6 py-4 border-t ${dark ? "border-white/[0.07]" : "border-black/[0.06]"}`}>
      {children}
    </div>
  );
}

function CancelBtn({ onClick, dark }: { onClick: () => void; dark: boolean }) {
  return (
    <button onClick={onClick} className={`flex-1 py-3 rounded-xl border text-[13px] font-bold transition-colors ${
      dark ? "border-white/[0.07] text-white hover:bg-white/[0.05]"
           : "border-black/[0.07] text-[#111] hover:bg-black/[0.03]"
    }`}>Annuler</button>
  );
}

/* ── LossDialog ── */
function LossDialog({ stock, onClose, dark }: { stock: any; onClose: () => void; dark: boolean }) {
  const quickLoss = useQuickLoss();
  const [quantite,  setQuantite]  = useState("1");
  const [motif,     setMotif]     = useState("");
  const [pieceFile, setPieceFile] = useState<File | null>(null);
  const [error,     setError]     = useState("");
  const fileRef = { current: null as HTMLInputElement | null };

  const btnQ    = `w-9 h-9 rounded-xl border flex items-center justify-center transition-colors ${dark ? "border-white/[0.07] hover:bg-white/[0.07] text-white" : "border-black/[0.07] hover:bg-black/[0.04] text-[#111]"}`;
  const txtMain = dark ? "text-white" : "text-[#111]";
  const txtMut  = dark ? "text-white" : "text-[#111]";
  const lbl     = `block text-[10px] font-bold uppercase tracking-[0.12em] mb-2 ${dark ? "text-white" : "text-[#111]"}`;

  async function handleSubmit() {
    if (!motif)                             { setError("Le motif est obligatoire.");                return; }
    if (!quantite || Number(quantite) <= 0) { setError("Quantité invalide.");                      return; }
    if (Number(quantite) > stock.quantity)  { setError("Quantité supérieure au stock.");           return; }
    if (!pieceFile)                         { setError("La pièce justificative est obligatoire."); return; }
    const fd = new FormData();
    fd.append("quantite", String(Number(quantite)));
    fd.append("motif", motif);
    fd.append("piece_justificative", pieceFile);
    try { await quickLoss.mutateAsync({ id: stock.id, formData: fd }); onClose(); }
    catch (err: any) {
      const msg = err?.response?.data;
      setError(typeof msg === "string" ? msg : JSON.stringify(msg) ?? "Erreur.");
    }
  }

  return (
    <Modal onClose={onClose} dark={dark}>
      <ModalHeader
        title="Déclarer une perte" sub={stock.produit_nom}
        iconNode={
          <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-[#E24B4A]/10 border border-[#E24B4A]/20">
            <TrendingDown size={17} className="text-[#E24B4A]" />
          </div>
        }
        onClose={onClose} dark={dark}
      />
      <div className="px-6 py-5 space-y-4">
        <div className={`flex items-center justify-between p-4 rounded-xl border ${
          dark ? "bg-[#E24B4A]/5 border-[#E24B4A]/15" : "bg-red-50 border-red-100"
        }`}>
          <div>
            <p style={U} className={`text-[14px] ${txtMain}`}>{stock.produit_nom}</p>
            <p className={`text-[11px] mt-0.5 font-medium ${txtMut}`}>{stock.warehouse_nom ?? "—"}</p>
          </div>
          <div className="text-right">
            <p style={U} className={`text-[20px] ${txtMain}`}>{stock.quantity}</p>
            <p className={`text-[10px] font-medium ${txtMut}`}>unités dispo</p>
          </div>
        </div>
        <div>
          <label className={lbl}>Quantité perdue <span className="text-[#E24B4A]">*</span></label>
          <div className="flex items-center gap-2">
            <button onClick={() => setQuantite(String(Math.max(1, Number(quantite) - 1)))} className={btnQ}>
              <Minus size={14} />
            </button>
            <input type="number" min={1} max={stock.quantity} value={quantite}
              onChange={e => setQuantite(e.target.value)}
              className={`${inpCls(dark)} flex-1 text-center`} />
            <button onClick={() => setQuantite(String(Math.min(stock.quantity, Number(quantite) + 1)))} className={btnQ}>
              <Plus size={14} />
            </button>
          </div>
        </div>
        <div>
          <label className={lbl}>Type de perte <span className="text-[#E24B4A]">*</span></label>
          <SelectField value={motif} onChange={e => setMotif(e.target.value)} dark={dark}>
            <option value="">Sélectionner...</option>
            {["Casse","Perte","Péremption","Vol","Autre"].map(m => <option key={m} value={m}>{m}</option>)}
          </SelectField>
        </div>
        <div>
          <label className={lbl}>Pièce justificative <span className="text-[#E24B4A]">*</span></label>
          <div onClick={() => fileRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-4 cursor-pointer transition-all text-center ${
              pieceFile
                ? "border-[#22c55e]/40 bg-[#22c55e]/5"
                : dark
                  ? "border-white/[0.1] hover:border-[#FFD600]/40 hover:bg-[#FFD600]/5"
                  : "border-black/[0.1] hover:border-[#FFD600]/50 hover:bg-yellow-50"
            }`}>
            {pieceFile ? (
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShieldCheck size={14} className="text-[#22c55e]" />
                  <span className={`text-[12px] font-medium truncate max-w-[200px] ${dark ? "text-[#22c55e]" : "text-green-700"}`}>
                    {pieceFile.name}
                  </span>
                </div>
                <button onClick={e => { e.stopPropagation(); setPieceFile(null); }}
                  className="w-5 h-5 rounded-full bg-[#E24B4A]/15 flex items-center justify-center">
                  <X size={10} className="text-[#E24B4A]" />
                </button>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-1.5">
                <AlertTriangle size={18} className={dark ? "text-white" : "text-[#111]"} />
                <p className={`text-[12px] font-semibold ${txtMut}`}>Cliquez pour joindre un document</p>
                <p className={`text-[10px] font-medium ${dark ? "text-white/60" : "text-[#111]/60"}`}>Photo, scan ou PDF</p>
              </div>
            )}
          </div>
          <input ref={el => { fileRef.current = el; }} type="file" accept="image/*,application/pdf"
            className="hidden" onChange={e => setPieceFile(e.target.files?.[0] ?? null)} />
        </div>
        {error && (
          <div className="px-4 py-3 bg-[#E24B4A]/8 border border-[#E24B4A]/15 rounded-xl">
            <p className="text-[12px] text-[#E24B4A] font-medium">{error}</p>
          </div>
        )}
      </div>
      <ModalFooter dark={dark}>
        <CancelBtn onClick={onClose} dark={dark} />
        <button onClick={handleSubmit} disabled={quickLoss.isPending || !pieceFile || !motif}
          className="flex-1 py-3 rounded-xl bg-[#E24B4A] text-white text-[13px] font-bold hover:bg-red-500 transition-colors disabled:opacity-40 flex items-center justify-center gap-2">
          {quickLoss.isPending
            ? <><span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Enregistrement...</>
            : <><TrendingDown size={15} />Déclarer la perte</>}
        </button>
      </ModalFooter>
    </Modal>
  );
}

/* ── SeuilDialog ── */
function SeuilDialog({ stock, onClose, dark }: { stock: any; onClose: () => void; dark: boolean }) {
  const updateSeuil = useUpdateStockSeuil();
  const [seuil, setSeuil] = useState(String(stock.seuil_alert ?? 0));
  const [error, setError] = useState("");
  const btnQ   = `w-9 h-9 rounded-xl border flex items-center justify-center transition-colors ${dark ? "border-white/[0.07] hover:bg-white/[0.07] text-white" : "border-black/[0.07] hover:bg-black/[0.04] text-[#111]"}`;
  const txtMut = dark ? "text-white" : "text-[#111]";

  async function handleSubmit() {
    if (isNaN(Number(seuil)) || Number(seuil) < 0) { setError("Seuil invalide."); return; }
    try { await updateSeuil.mutateAsync({ id: stock.id, seuil_alert: Number(seuil) }); onClose(); }
    catch { setError("Erreur lors de la sauvegarde."); }
  }

  return (
    <Modal onClose={onClose} dark={dark}>
      <ModalHeader
        title="Seuil d'alerte" sub={stock.produit_nom}
        iconNode={
          <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-[#FFD600]/10 border border-[#FFD600]/20">
            <Settings size={17} className="text-[#c49a00]" />
          </div>
        }
        onClose={onClose} dark={dark}
      />
      <div className="px-6 py-5 space-y-4">
        <div>
          <label className={`block text-[10px] font-bold uppercase tracking-[0.12em] mb-2 ${dark ? "text-white" : "text-[#111]"}`}>
            Nouveau seuil <span className="text-[#FFD600]">*</span>
          </label>
          <div className="flex items-center gap-2">
            <button onClick={() => setSeuil(String(Math.max(0, Number(seuil) - 1)))} className={btnQ}>
              <Minus size={14} />
            </button>
            <input type="number" min={0} value={seuil} onChange={e => setSeuil(e.target.value)}
              className={`${inpCls(dark)} flex-1 text-center`} />
            <button onClick={() => setSeuil(String(Number(seuil) + 1))} className={btnQ}>
              <Plus size={14} />
            </button>
          </div>
          <p className={`text-[11px] mt-2 font-medium ${dark ? "text-white/70" : "text-[#111]/70"}`}>
            Une alerte se déclenchera quand le stock descend en dessous de ce seuil.
          </p>
        </div>
        {error && (
          <div className="px-4 py-3 bg-[#E24B4A]/8 border border-[#E24B4A]/15 rounded-xl">
            <p className="text-[12px] text-[#E24B4A] font-medium">{error}</p>
          </div>
        )}
      </div>
      <ModalFooter dark={dark}>
        <CancelBtn onClick={onClose} dark={dark} />
        <button onClick={handleSubmit} disabled={updateSeuil.isPending}
          className="flex-1 py-3 rounded-xl bg-[#FFD600] text-black text-[13px] font-bold hover:bg-yellow-300 transition-colors disabled:opacity-40 flex items-center justify-center gap-2">
          {updateSeuil.isPending
            ? <><span className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />Sauvegarde...</>
            : "Sauvegarder"}
        </button>
      </ModalFooter>
    </Modal>
  );
}

/* ── ProductDetailDialog ── */
function ProductDetailDialog({ stock, dark, onClose, onLoss, onSeuil }: {
  stock: any; dark: boolean; onClose: () => void; onLoss: () => void; onSeuil: () => void;
}) {
  const { data: movements, isLoading } = useStockMovements(stock.id);
  const txtMain  = dark ? "text-white" : "text-[#111]";
  const txtMut   = dark ? "text-white" : "text-[#111]";
  const divider  = dark ? "border-white/[0.07]" : "border-black/[0.06]";
  const st       = STATUT_CONFIG[stock.statut] ?? STATUT_CONFIG["ok"];
  const last5    = (movements ?? []).slice(0, 5);

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 backdrop-blur-sm" onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        onClick={e => e.stopPropagation()}
        className={`w-full max-w-lg mx-4 rounded-2xl shadow-2xl flex flex-col overflow-hidden ${
          dark ? "bg-[#0f0f0f] border border-white/[0.07]" : "bg-white border border-black/[0.06]"
        }`}
        style={{ maxHeight: "88vh" }}
      >
        {/* Bande logo */}
        <div className="h-0.5 w-full bg-gradient-to-r from-[#fff72e] via-[#FFD600] to-[#deae29]" />

        {/* Header */}
        <div className={`flex items-center justify-between px-6 py-5 border-b ${divider}`}>
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center border ${
              stock.statut === "rupture"
                ? "bg-[#E24B4A]/10 border-[#E24B4A]/20"
                : stock.statut === "faible"
                  ? "bg-[#FFD600]/10 border-[#FFD600]/20"
                  : "bg-[#22c55e]/10 border-[#22c55e]/20"
            }`}>
              <Package size={17} className={
                stock.statut === "rupture" ? "text-[#E24B4A]"
                : stock.statut === "faible" ? "text-[#c49a00]"
                : "text-[#22c55e]"
              } />
            </div>
            <div>
              <p style={U} className={`text-[16px] ${txtMain}`}>{stock.produit_nom}</p>
              <p className={`text-[11px] mt-0.5 font-medium ${txtMut}`}>{stock.warehouse_nom ?? "—"}</p>
            </div>
          </div>
          <button onClick={onClose} className={`w-8 h-8 rounded-xl flex items-center justify-center border transition-colors ${
            dark ? "border-white/[0.07] hover:bg-white/[0.07] text-white" : "border-black/[0.06] hover:bg-black/[0.04] text-[#111]"
          }`}>
            <X size={14} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {/* Statut badge */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`inline-flex px-3 py-1 rounded-full text-[11px] font-bold ${st.cls}`}>{st.label}</span>
            {stock.statut === "rupture" && (
              <span className="text-[11px] text-[#E24B4A] font-medium">— Réapprovisionner immédiatement</span>
            )}
            {stock.statut === "faible" && (
              <span className="text-[11px] text-[#c49a00] font-medium">— Stock sous le seuil d&apos;alerte</span>
            )}
          </div>

          {/* Métriques */}
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: "Quantité totale", value: stock.quantity,           accent: true  },
              { label: "Disponible",      value: stock.available_quantity, accent: false },
              { label: "Réservé",         value: stock.reserved_quantity,  accent: false },
              { label: "Seuil d'alerte",  value: stock.seuil_alert,        accent: false },
            ].map(({ label, value, accent }) => (
              <div key={label} className={`rounded-xl p-4 border ${
                accent
                  ? dark ? "bg-[#FFD600]/8 border-[#FFD600]/15" : "bg-[#FFD600]/10 border-[#FFD600]/20"
                  : dark ? "bg-white/[0.03] border-white/[0.07]" : "bg-[#f7f7f7] border-black/[0.06]"
              }`}>
                <p className={`text-[9px] uppercase tracking-[0.1em] font-bold ${txtMut}`}>{label}</p>
                <p style={U} className={`text-[26px] mt-1 leading-none ${accent ? "text-[#FFD600]" : txtMain}`}>
                  {value ?? "—"}
                </p>
              </div>
            ))}
          </div>

          {/* Valeur */}
          <div className={`flex items-center justify-between p-4 rounded-xl border ${
            dark ? "bg-white/[0.03] border-white/[0.07]" : "bg-[#f7f7f7] border-black/[0.06]"
          }`}>
            <p className={`text-[12px] font-semibold ${txtMut}`}>Valeur totale du stock</p>
            <p style={U} className={`text-[20px] ${txtMain}`}>{fmtDT(stock.valeur_totale ?? 0)}</p>
          </div>

          {/* 5 derniers mouvements */}
          <div>
            <p style={U} className={`text-[13px] mb-3 ${txtMain}`}>5 derniers mouvements</p>
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <div className="w-6 h-6 border-2 border-[#FFD600] border-t-transparent rounded-full animate-spin" />
              </div>
            ) : last5.length === 0 ? (
              <div className={`text-center py-8 text-[12px] font-medium ${txtMut}`}>Aucun mouvement enregistré</div>
            ) : (
              <div className={`rounded-xl border overflow-hidden ${dark ? "border-white/[0.07]" : "border-black/[0.06]"}`}>
                {last5.map((m: any, i: number) => {
                  const isEntree = m.type === "entree";
                  return (
                    <div key={m.id} className={`flex items-center gap-3 px-4 py-3 ${
                      i > 0 ? `border-t ${dark ? "border-white/[0.05]" : "border-black/[0.05]"}` : ""
                    } ${dark ? "hover:bg-white/[0.03]" : "hover:bg-black/[0.02]"} transition-colors`}>
                      <span className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-bold flex-shrink-0 ${
                        isEntree
                          ? "bg-[#22c55e]/12 text-[#22c55e] border border-[#22c55e]/20"
                          : "bg-[#E24B4A]/12 text-[#E24B4A] border border-[#E24B4A]/20"
                      }`}>
                        {isEntree ? "+" : "-"}{m.quantity}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className={`text-[12px] font-semibold truncate ${txtMain}`}>{m.motif_display ?? m.motif}</p>
                        <p className={`text-[10px] font-medium ${txtMut}`}>{m.reference ?? "—"}</p>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p style={U} className={`text-[12px] ${txtMain}`}>{m.quantity_after} u.</p>
                        <p className={`text-[10px] font-medium ${txtMut}`}>
                          {new Date(m.created_at ?? m.timestamp).toLocaleDateString("fr-FR")}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className={`border-t ${divider} p-4 flex gap-2`}>
          <button onClick={() => { onClose(); onLoss(); }}
            className="flex-1 py-2.5 rounded-xl border border-[#E24B4A]/20 bg-[#E24B4A]/5 text-[#E24B4A] text-[12px] font-bold hover:bg-[#E24B4A]/10 transition-colors flex items-center justify-center gap-2">
            <TrendingDown size={14} />Déclarer perte
          </button>
          <button onClick={() => { onClose(); onSeuil(); }}
            className={`flex-1 py-2.5 rounded-xl border text-[12px] font-bold transition-colors flex items-center justify-center gap-2 ${
              dark
                ? "border-white/[0.07] text-white hover:bg-white/[0.05]"
                : "border-black/[0.07] text-[#111] hover:bg-black/[0.03]"
            }`}>
            <Settings size={14} />Modifier seuil
          </button>
        </div>
      </motion.div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════ */
/*  PAGE                                                  */
/* ══════════════════════════════════════════════════════ */
export default function WarehouseStockPage() {
  const dark        = useDarkMode();
  const router      = useRouter();
  const params      = useParams();
  const warehouseId = Number(params.id);

  const { data: warehouse }                 = useWarehouse(warehouseId);
  const { data: stock, isLoading, isError } = useStock({ warehouse: warehouseId });
  const { data: mov5Data, isLoading: mov5Loading } = useAllMovements({
    warehouse_from: warehouseId, page: 1,
  });
  const last5Movements = (mov5Data?.results ?? []).slice(0, 5);

  const [stockSearch,  setStockSearch]  = useState("");
  const [statutFilter, setStatutFilter] = useState("");
  const [prodFilter,   setProdFilter]   = useState("");

  const [viewingProduct, setViewingProduct] = useState<any>(null);
  const [losing,         setLosing]         = useState<any>(null);
  const [seuiling,       setSeuiling]       = useState<any>(null);

  const stockList  = stock ?? [];
  const total      = stockList.length;
  const okCount    = stockList.filter((s: any) => s.statut === "ok").length;
  const faibCount  = stockList.filter((s: any) => s.statut === "faible").length;
  const ruptCount  = stockList.filter((s: any) => s.statut === "rupture").length;
  const valeur     = stockList.reduce((sum: number, s: any) => sum + (s.valeur_totale ?? 0), 0);
  const hasRupture = ruptCount > 0;
  const pctOk      = total > 0 ? Math.round((okCount   / total) * 100) : 0;
  const pctFaib    = total > 0 ? Math.round((faibCount / total) * 100) : 0;
  const pctRupt    = total > 0 ? 100 - pctOk - pctFaib : 0;

  const filteredStock = stockList.filter((s: any) => {
    const q = stockSearch.toLowerCase();
    return (
      s.produit_nom.toLowerCase().includes(q) &&
      (!statutFilter || s.statut === statutFilter) &&
      (!prodFilter   || s.produit_nom === prodFilter)
    );
  });

  const produitOptions: string[] = [...new Set<string>(stockList.map((s: any) => String(s.produit_nom)))];
  const hasStockFilters = stockSearch || statutFilter || prodFilter;
  function resetStockFilters() { setStockSearch(""); setStatutFilter(""); setProdFilter(""); }

  /* tokens */
  const txtMain  = dark ? "text-white" : "text-[#111]";
  const txtMut   = dark ? "text-white" : "text-[#111]";
  const cardBg   = dark
    ? "bg-[#111] border border-white/[0.07]"
    : "bg-white border border-black/[0.07] shadow-sm";
  const divider  = dark ? "border-white/[0.07]"  : "border-black/[0.06]";
  const thBg     = dark ? "bg-[#0f0f0f]"          : "bg-[#fafaf8]";
  const rowHov   = dark ? "hover:bg-white/[0.03]" : "hover:bg-[#fafaf8]";
  const metricBg = dark ? "bg-white/[0.04] border border-white/[0.07]" : "bg-[#f7f7f3] border border-black/[0.06]";

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}
      className="space-y-5"
    >
      {/* Portals */}
      {viewingProduct && typeof window !== "undefined" && createPortal(
        <ProductDetailDialog
          stock={viewingProduct} dark={dark}
          onClose={() => setViewingProduct(null)}
          onLoss={() => { setViewingProduct(null); setLosing(viewingProduct); }}
          onSeuil={() => { setViewingProduct(null); setSeuiling(viewingProduct); }}
        />, document.body
      )}
      {losing   && typeof window !== "undefined" && createPortal(
        <LossDialog  stock={losing}   dark={dark} onClose={() => setLosing(null)}   />, document.body
      )}
      {seuiling && typeof window !== "undefined" && createPortal(
        <SeuilDialog stock={seuiling} dark={dark} onClose={() => setSeuiling(null)} />, document.body
      )}

      {/* ── Breadcrumb ── */}
      <div className="flex items-center gap-2">
        <button onClick={() => router.push("/dashboard/stock")}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-[12px] font-semibold transition-colors ${
            dark
              ? "border-white/[0.07] text-white hover:bg-white/[0.05]"
              : "border-black/[0.07] text-[#111] hover:bg-black/[0.03]"
          }`}>
          <ArrowLeft size={13} />Stock
        </button>
        <ChevronRight size={14} className={txtMut} />
        <span className={`text-[13px] font-semibold ${txtMain}`}>
          {warehouse?.nom ?? `Entrepôt #${warehouseId}`}
        </span>
      </div>

      {/* ── HERO HEADER ── */}
      <div className={`rounded-2xl overflow-hidden border ${dark ? "border-white/[0.07]" : "border-black/[0.06]"}`}>
        {/* Bande dégradé logo */}
        <div className="h-1 w-full bg-gradient-to-r from-[#fff72e] via-[#FFD600] to-[#deae29]" />

        <div className={`p-6 relative overflow-hidden ${dark ? "bg-[#111]" : "bg-white"}`}>
          {/* Glow logo fond */}
          <div style={{
            position: "absolute", bottom: -40, right: -20,
            width: 280, height: 200, borderRadius: "50%",
            background: dark
              ? "radial-gradient(ellipse, rgba(255,247,46,0.07) 0%, rgba(222,174,41,0.03) 55%, transparent 75%)"
              : "radial-gradient(ellipse, rgba(255,247,46,0.22) 0%, rgba(222,174,41,0.08) 55%, transparent 75%)",
            filter: "blur(20px)", pointerEvents: "none",
          }} />

          <div className="relative flex items-start justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-5">
              <div className={`relative w-16 h-16 rounded-2xl flex items-center justify-center flex-shrink-0 overflow-hidden ${
                hasRupture
                  ? "bg-[#E24B4A]/10 border border-[#E24B4A]/20"
                  : dark
                    ? "bg-[#FFD600]/10 border border-[#FFD600]/15"
                    : "bg-[#FFD600]/15 border border-[#FFD600]/25"
              }`}>
                <Building2 size={28} className={hasRupture ? "text-[#E24B4A]" : "text-[#c49a00]"} />
                <div className={`absolute top-1.5 right-1.5 w-2 h-2 rounded-full ${
                  hasRupture ? "bg-[#E24B4A]" : "bg-[#FFD600]"
                }`} />
              </div>

              <div>
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <h1 style={U} className={`text-[22px] ${txtMain}`}>
                    {warehouse?.nom ?? `Entrepôt #${warehouseId}`}
                  </h1>
                  {warehouse?.type_display && (
                    <span className={`text-[10px] px-2 py-0.5 rounded-full border font-bold ${
                      dark ? "border-white/[0.1] text-white" : "border-black/[0.08] text-[#111]"
                    }`}>{warehouse.type_display}</span>
                  )}
                  {warehouse?.statut_display && (
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                      warehouse.statut === "actif"
                        ? "bg-[#22c55e]/10 text-[#22c55e] border border-[#22c55e]/20"
                        : "bg-[#E24B4A]/10 text-[#E24B4A] border border-[#E24B4A]/20"
                    }`}>{warehouse.statut_display}</span>
                  )}
                </div>
                <div className={`flex items-center gap-1.5 text-[11px] font-medium ${txtMut} mb-0.5`}>
                  <MapPin size={11} />
                  <span>{getAdresseLabel(warehouse?.adresse)}</span>
                </div>
                {warehouse?.gerant_nom && (
                  <div className={`flex items-center gap-1.5 text-[11px] font-medium ${txtMut}`}>
                    <Users size={11} />
                    <span>Gérant : <span className="font-bold">{warehouse.gerant_nom}</span></span>
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-col items-end gap-2">
              {hasRupture && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#E24B4A]/10 text-[#E24B4A] border border-[#E24B4A]/20 text-[11px] font-bold">
                  <AlertTriangle size={11} />
                  {ruptCount} rupture{ruptCount > 1 ? "s" : ""}
                </span>
              )}
            </div>
          </div>

          {/* Métriques */}
          <div className="relative grid grid-cols-2 gap-3 mt-5 md:grid-cols-4">
            <div className={`rounded-xl p-4 flex flex-col gap-1 ${
              dark
                ? "bg-[#FFD600]/8 border border-[#FFD600]/15"
                : "bg-[#FFD600]/10 border border-[#FFD600]/20"
            }`}>
              <p className="text-[9px] uppercase tracking-[0.12em] font-bold text-[#c49a00]">Valeur stock</p>
              <p style={U} className="text-[22px] leading-none text-[#FFD600]">{fmtDT(valeur)}</p>
              <p className="text-[10px] text-[#c49a00]/70">dans ce dépôt</p>
            </div>
            <div className={`rounded-xl p-4 flex flex-col gap-1 ${metricBg}`}>
              <p className={`text-[9px] uppercase tracking-[0.12em] font-bold ${txtMut}`}>Produits</p>
              <p style={U} className={`text-[22px] leading-none ${txtMain}`}>{total}</p>
              <p className={`text-[10px] font-medium ${txtMut}`}>{okCount} OK · {faibCount} faible</p>
            </div>
            <div className={`rounded-xl p-4 flex flex-col gap-1 ${metricBg}`}>
              <p className={`text-[9px] uppercase tracking-[0.12em] font-bold ${txtMut}`}>Disponibilité</p>
              <p style={U} className={`text-[22px] leading-none ${
                pctOk >= 80 ? "text-[#22c55e]" : pctOk >= 50 ? "text-[#c49a00]" : "text-[#E24B4A]"
              }`}>{pctOk}%</p>
              <p className={`text-[10px] font-medium ${txtMut}`}>stocks en bon état</p>
            </div>
            <div className={`rounded-xl p-4 flex flex-col gap-1 ${
              hasRupture
                ? dark ? "bg-[#E24B4A]/8 border border-[#E24B4A]/15" : "bg-red-50 border border-red-100"
                : metricBg
            }`}>
              <p className={`text-[9px] uppercase tracking-[0.12em] font-bold ${hasRupture ? "text-[#E24B4A]" : txtMut}`}>
                Ruptures
              </p>
              <p style={U} className={`text-[22px] leading-none ${hasRupture ? "text-[#E24B4A]" : txtMain}`}>
                {ruptCount}
              </p>
              <p className={`text-[10px] font-medium ${hasRupture ? "text-[#E24B4A]/60" : txtMut}`}>
                {hasRupture ? "à réapprovisionner" : "aucune rupture"}
              </p>
            </div>
          </div>

          {/* Progress bar */}
          <div className="relative mt-5">
            <div className="flex justify-between mb-1.5">
              <span className={`text-[10px] font-semibold ${txtMut}`}>Répartition du stock</span>
              <span className={`text-[10px] font-bold ${pctOk >= 70 ? "text-[#22c55e]" : "text-[#c49a00]"}`}>
                {pctOk}% OK
              </span>
            </div>
            <div className={`h-2 rounded-full overflow-hidden ${dark ? "bg-white/[0.06]" : "bg-black/[0.06]"}`}>
              <div className="h-full flex">
                <div style={{ width: `${pctOk}%` }}  className="bg-[#22c55e] transition-all" />
                <div style={{ width: `${pctFaib}%` }} className="bg-[#FFD600] transition-all" />
                <div style={{ width: `${pctRupt}%` }} className="bg-[#E24B4A] transition-all" />
              </div>
            </div>
            <div className="flex gap-4 mt-2">
              {[
                { label: `${okCount} OK`,        color: "bg-[#22c55e]" },
                { label: `${faibCount} Faible`,  color: "bg-[#FFD600]" },
                { label: `${ruptCount} Rupture`, color: "bg-[#E24B4A]" },
              ].map(({ label, color }) => (
                <div key={label} className="flex items-center gap-1.5">
                  <div className={`w-2 h-2 rounded-full ${color}`} />
                  <span className={`text-[11px] font-medium ${txtMut}`}>{label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── 5 DERNIERS MOUVEMENTS ── */}
      <motion.div
        initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.12, duration: 0.35 }}
        className={`${cardBg} rounded-2xl overflow-hidden`}
      >
        {/* Bande logo */}
        <div className="h-0.5 w-full bg-gradient-to-r from-[#fff72e] via-[#FFD600] to-[#deae29]" />

        <div className={`flex items-center justify-between px-5 py-4 border-b ${divider}`}>
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-[#FFD600]/10 border border-[#FFD600]/20 flex items-center justify-center">
              <History size={14} className="text-[#c49a00]" />
            </div>
            <p style={U} className={`text-[14px] ${txtMain}`}>5 derniers mouvements</p>
          </div>
          <button
            onClick={() => router.push(`/dashboard/stock/${warehouseId}/mouvements`)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FFD600]/10 border border-[#FFD600]/20 text-[11px] font-bold text-[#c49a00] hover:bg-[#FFD600]/20 transition-colors"
          >
            Voir tout <ChevronRight size={11} />
          </button>
        </div>

        {mov5Loading ? (
          <div className="flex items-center justify-center py-10">
            <div className="w-7 h-7 border-2 border-[#FFD600] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : last5Movements.length === 0 ? (
          <div className={`flex flex-col items-center justify-center py-10 gap-2 text-[12px] font-medium ${txtMut}`}>
            <History size={20} />
            <p>Aucun mouvement enregistré</p>
          </div>
        ) : (
          <div className={`divide-y ${dark ? "divide-white/[0.05]" : "divide-black/[0.05]"}`}>
            {last5Movements.map((m: any) => {
              const isEntree = m.type === "entree";
              const motif    = MOTIF_CONFIG[m.motif] ?? {
                label: m.motif_display ?? m.motif,
                cls: dark
                  ? "bg-white/[0.06] text-white border border-white/[0.07]"
                  : "bg-black/[0.04] text-[#111] border border-black/[0.06]",
              };
              return (
                <div key={m.id} className={`flex items-center gap-3 px-5 py-3.5 ${rowHov} transition-colors`}>
                  <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold flex-shrink-0 ${
                    isEntree
                      ? "bg-[#22c55e]/10 text-[#22c55e] border border-[#22c55e]/20"
                      : "bg-[#E24B4A]/10 text-[#E24B4A] border border-[#E24B4A]/20"
                  }`}>
                    {isEntree ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
                    {isEntree ? "+" : "-"}{m.quantity}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p style={U} className={`text-[12px] truncate ${txtMain}`}>{m.produit_nom}</p>
                    <span className={`inline-flex mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold ${motif.cls}`}>
                      {motif.label}
                    </span>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p style={U} className={`text-[13px] ${txtMain}`}>{m.quantity_after} u.</p>
                    <p className={`text-[10px] font-medium ${txtMut}`}>
                      {new Date(m.timestamp ?? m.created_at).toLocaleDateString("fr-FR")}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </motion.div>

      {/* ── STOCK TABLE ── */}
      <motion.div
        initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.22, duration: 0.4 }}
        className={`${cardBg} rounded-2xl overflow-hidden`}
      >
        {/* Bande logo */}
        <div className="h-0.5 w-full bg-gradient-to-r from-[#fff72e] via-[#FFD600] to-[#deae29]" />

        {/* Toolbar */}
        <div className={`flex items-center flex-wrap gap-2 border-b ${divider} px-4 py-3`}>
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-[#FFD600]/10 border border-[#FFD600]/20 flex items-center justify-center">
              <Package size={14} className="text-[#c49a00]" />
            </div>
            <p style={U} className={`text-[14px] ${txtMain}`}>Stock de l&apos;entrepôt</p>
            <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
              dark ? "bg-white/[0.07] text-white" : "bg-black/[0.05] text-[#111]"
            }`}>{filteredStock.length}</span>
          </div>
          <div className="ml-auto flex items-center gap-2 flex-wrap">
            <div className="relative">
              <Search size={12} className={`absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${txtMut}`} />
              <input
                type="text" placeholder="Rechercher..." value={stockSearch}
                onChange={e => setStockSearch(e.target.value)}
                className={`pl-8 pr-4 py-2 text-[12px] rounded-xl border w-40 focus:outline-none transition-colors ${
                  dark
                    ? "bg-[#1a1a1a] border-white/[0.07] text-white placeholder:text-white/40 focus:border-[#FFD600]/40"
                    : "bg-[#fafaf8] border-black/[0.07] text-[#111] placeholder:text-[#111]/40 focus:border-[#FFD600]/60"
                }`}
              />
            </div>
            <SelectField dark={dark} value={prodFilter} onChange={e => setProdFilter(e.target.value)}>
              <option value="">Tous les produits</option>
              {produitOptions.map(p => <option key={p} value={p}>{p}</option>)}
            </SelectField>
            <SelectField dark={dark} value={statutFilter} onChange={e => setStatutFilter(e.target.value)}>
              <option value="">Tous les statuts</option>
              <option value="ok">OK</option>
              <option value="faible">Faible</option>
              <option value="rupture">Rupture</option>
            </SelectField>
            {hasStockFilters && (
              <button onClick={resetStockFilters}
                className={`flex items-center gap-1 px-3 py-2 rounded-xl border text-[11px] font-bold transition-colors ${
                  dark
                    ? "border-white/[0.07] text-white hover:bg-white/[0.05]"
                    : "border-black/[0.07] text-[#111] hover:bg-black/[0.03]"
                }`}>
                <X size={10} />Effacer
              </button>
            )}
          </div>
        </div>

        {/* Table */}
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
          <div className={`flex flex-col items-center justify-center py-16 gap-3 ${txtMut}`}>
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
              dark ? "bg-white/[0.04]" : "bg-black/[0.04]"
            }`}>
              <Package size={22} />
            </div>
            <p className="text-[13px] font-medium">Aucun stock trouvé</p>
            {hasStockFilters && (
              <button onClick={resetStockFilters}
                className="text-[12px] text-[#FFD600] underline underline-offset-2 font-semibold">
                Réinitialiser les filtres
              </button>
            )}
          </div>
        )}
        {!isLoading && !isError && filteredStock.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className={`${thBg} border-b ${divider}`}>
                  {["Produit","Quantité","Disponible","Réservé","Valeur","Statut","Actions"].map(h => (
                    <th key={h} className={`text-left px-5 py-3 text-[10px] font-bold uppercase tracking-wider ${txtMut} whitespace-nowrap`}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredStock.map((s: any, i: number) => {
                  const st = STATUT_CONFIG[s.statut] ?? {
                    label: s.statut,
                    cls: dark
                      ? "bg-white/[0.06] text-white border border-white/[0.07]"
                      : "bg-black/[0.04] text-[#111] border border-black/[0.06]",
                  };
                  return (
                    <motion.tr key={s.id}
                      initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.02 }}
                      onClick={() => setViewingProduct(s)}
                      className={`border-b ${divider} transition-colors cursor-pointer ${rowHov}`}
                    >
                      <td className="px-5 py-3.5">
                        <p style={U} className={`text-[13px] ${txtMain}`}>{s.produit_nom}</p>
                        <p className={`text-[10px] mt-0.5 font-medium ${txtMut}`}>seuil : {s.seuil_alert}</p>
                      </td>
                      <td style={U} className={`px-5 py-3.5 text-[16px] ${txtMain}`}>{s.quantity}</td>
                      <td className="px-5 py-3.5">
                        <span className="inline-flex px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#22c55e]/10 text-[#22c55e] border border-[#22c55e]/20">
                          {s.available_quantity}
                        </span>
                      </td>
                      <td className={`px-5 py-3.5 text-[12px] font-semibold ${txtMut}`}>{s.reserved_quantity}</td>
                      <td className={`px-5 py-3.5 text-[13px] font-semibold ${txtMain}`}>
                        {fmtDT(s.valeur_totale ?? 0)}
                      </td>
                      <td className="px-5 py-3.5">
                        <span className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-bold ${st.cls}`}>
                          {st.label}
                        </span>
                      </td>
                      <td className="px-5 py-3.5" onClick={e => e.stopPropagation()}>
                        <div className="flex items-center gap-1.5">
                          <button onClick={() => setLosing(s)} title="Déclarer une perte"
                            className="w-7 h-7 rounded-xl border border-[#E24B4A]/20 bg-[#E24B4A]/5 flex items-center justify-center hover:bg-[#E24B4A]/10 transition-colors">
                            <TrendingDown size={12} className="text-[#E24B4A]" />
                          </button>
                          <button onClick={() => setSeuiling(s)} title="Modifier le seuil"
                            className={`w-7 h-7 rounded-xl border flex items-center justify-center transition-colors ${
                              dark
                                ? "border-white/[0.07] hover:bg-white/[0.05] text-white"
                                : "border-black/[0.07] hover:bg-black/[0.03] text-[#111]"
                            }`}>
                            <Settings size={12} />
                          </button>
                        </div>
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pied de table — trait dégradé logo */}
        <div className="h-px w-full bg-gradient-to-r from-transparent via-[#FFD600]/30 to-transparent" />
      </motion.div>
    </motion.div>
  );
}