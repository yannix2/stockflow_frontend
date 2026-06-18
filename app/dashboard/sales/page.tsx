"use client";

import { useEffect, useMemo, useState, useRef } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { useDarkMode } from "@/hooks/useDarkMode";
import { useSales, useCreateSalePayment } from "@/hooks/useSales";
import {
  Search, ShoppingBag, Clock, TrendingUp, CreditCard,
  Plus, X, SlidersHorizontal, ArrowUpDown, Upload, Image as ImageIcon,
  ExternalLink,
} from "lucide-react";
import AddSaleModal from "./add-sale-modal";
import { useRouter } from "next/navigation";

const U: React.CSSProperties = {
  fontFamily: "'Syne', 'Space Grotesk', var(--font-sans, system-ui, sans-serif)",
  letterSpacing: "-0.04em",
  fontWeight: 800,
};

function fmtDT(val: number | string) {
  const n = Number(val);
  if (!n) return "0 DT";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M DT`;
  if (n >= 1_000)     return `${(n / 1_000).toFixed(1)}k DT`;
  return `${n.toFixed(2)} DT`;
}

function getSaleTotal(o: any)     { return Number(o.montant_total ?? 0); }
function getSaleRemaining(o: any) { return Math.max(0, Number(o.montant_a_payer ?? 0)); }

const STATUT_COLORS: Record<string, { light: string; dark: string; dot: string }> = {
  EN_ATTENTE: { light: "bg-[#f59e0b]/12 text-[#f59e0b] border border-[#f59e0b]/20", dark: "bg-[#f59e0b]/12 text-[#f59e0b] border border-[#f59e0b]/20", dot: "#f59e0b" },
  CONFIRMEE:  { light: "bg-[#22c55e]/12 text-[#22c55e] border border-[#22c55e]/20", dark: "bg-[#22c55e]/12 text-[#22c55e] border border-[#22c55e]/20", dot: "#22c55e" },
  ANNULEE:    { light: "bg-[#E24B4A]/12 text-[#E24B4A] border border-[#E24B4A]/20", dark: "bg-[#E24B4A]/12 text-[#E24B4A] border border-[#E24B4A]/20", dot: "#E24B4A" },
};

const CANAL_COLORS: Record<string, string> = {
  BOUTIQUE: "bg-[#6366f1]/10 text-[#6366f1] border-[#6366f1]/20",
  EN_LIGNE: "bg-[#60a5fa]/10 text-[#3b82f6] border-[#60a5fa]/20",
};

const MODE_COLORS: Record<string, string> = {
  ESPECE:        "bg-[#22c55e]/10 text-[#22c55e] border-[#22c55e]/20",
  ESPECES:       "bg-[#22c55e]/10 text-[#22c55e] border-[#22c55e]/20",
  CARTE_BANCAIRE:"bg-[#6366f1]/10 text-[#6366f1] border-[#6366f1]/20",
  CHEQUE:        "bg-[#f59e0b]/10 text-[#f59e0b] border-[#f59e0b]/20",
};

const MODES_PAIEMENT = [
  { value: "ESPECE",         label: "Espèces",       payment: "ESPECES"        },
  { value: "CARTE_BANCAIRE", label: "Carte bancaire", payment: "CARTE_BANCAIRE" },
  { value: "CHEQUE",         label: "Chèque",         payment: "CHEQUE"         },
];

type SortKey = "date" | "montant" | "restant";
type SortDir = "asc" | "desc";

/* ══════════════════════════════════════════════════════
   MODAL COMPLÉTER PAIEMENT
══════════════════════════════════════════════════════ */
function CompleterPaiementModal({
  vente, dark, onClose,
}: {
  vente: any; dark: boolean; onClose: () => void;
}) {
  const createSalePayment = useCreateSalePayment();
  const fileInputRef      = useRef<HTMLInputElement>(null);

  const [modePaiement,    setModePaiement]    = useState(MODES_PAIEMENT[0]);
  const [typeReglement,   setTypeReglement]   = useState<"TOTAL" | "PARTIEL">("TOTAL");
  const [montantPartiel,  setMontantPartiel]  = useState(getSaleRemaining(vente).toFixed(3));
  const [montantFocus,    setMontantFocus]    = useState(false);
  const [numeroReference, setNumeroReference] = useState("");
  const [chequePhoto,     setChequePhoto]     = useState<File | null>(null);
  const [chequePreview,   setChequePreview]   = useState<string | null>(null);
  const [error,           setError]           = useState("");
  const [isPending,       setIsPending]       = useState(false);

  const restant = getSaleRemaining(vente);

  function handleChequePhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setChequePhoto(file);
    const reader = new FileReader();
    reader.onload = ev => setChequePreview(ev.target?.result as string);
    reader.readAsDataURL(file);
    setError("");
  }

  function removeChequePhoto() {
    setChequePhoto(null);
    setChequePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  const isValid = () => {
    if (modePaiement.value === "CHEQUE") {
      if (!numeroReference.trim()) return false;
      if (!chequePhoto)            return false;
    }
    if (modePaiement.value === "CARTE_BANCAIRE" && !numeroReference.trim()) return false;
    if (typeReglement === "PARTIEL" && Number(montantPartiel) <= 0) return false;
    return true;
  };

  async function handleConfirm() {
    setError("");
    const montantFinal = typeReglement === "TOTAL" ? restant : Number(montantPartiel);

    if (typeReglement === "PARTIEL") {
      if (montantFinal <= 0)                              { setError("Montant invalide."); return; }
      if (parseFloat((montantFinal - restant).toFixed(3)) > 0.001) { setError(`Max : ${fmtDT(restant)}.`); return; }
    }

    setIsPending(true);
    try {
      if (modePaiement.value === "CHEQUE" && chequePhoto) {
        const formData = new FormData();
        formData.append("vente_id",         String(vente.id));
        formData.append("payment_type",     typeReglement === "TOTAL" ? "TOTAL" : "PARTIAL");
        formData.append("montant",          String(montantFinal));
        formData.append("mode_paiement",    "CHEQUE");
        formData.append("numero_reference", numeroReference.trim());
        formData.append("piece_jointe",     chequePhoto, chequePhoto.name);

        const token = localStorage.getItem("token") ?? localStorage.getItem("auth_token") ?? "";
        const res   = await fetch("/api/sales/payments/create/", {
          method:  "POST",
          headers: token ? { Authorization: `Token ${token}` } : {},
          body:    formData,
        });
        if (!res.ok) {
          const err     = await res.json().catch(() => ({}));
          const message = err?.error ?? err?.message ?? err?.detail ?? `Erreur HTTP ${res.status}`;
          throw Object.assign(new Error(String(message)), { response: { data: err } });
        }
      } else {
        await createSalePayment.mutateAsync({
          vente_id:         vente.id,
          payment_type:     typeReglement === "TOTAL" ? "TOTAL" : "PARTIAL",
          montant:          montantFinal,
          mode_paiement:    modePaiement.payment as any,
          numero_reference: numeroReference.trim() || undefined,
        });
      }
      onClose();
    } catch (e: any) {
      const data = e?.response?.data;
      const raw  =
        data?.error ?? data?.message ?? data?.detail ??
        (typeof data === "object" && data !== null && Object.keys(data).length > 0
          ? Object.entries(data).map(([k, v]) => `${k}: ${Array.isArray(v) ? v[0] : v}`).join(" | ")
          : null) ??
        e?.message ?? "Erreur inattendue.";
      setError(String(raw));
    } finally {
      setIsPending(false);
    }
  }

  const txtMain = dark ? "text-white"    : "text-[#111]";
  const txtMut  = dark ? "text-white/60" : "text-[#111]/50";
  const divCls  = dark ? "border-white/[0.07]" : "border-black/[0.07]";
  const rowBg   = dark ? "bg-white/[0.04] border-white/[0.07]" : "bg-[#f8f8f8] border-black/[0.07]";
  const inpCls  = `w-full px-4 py-3 text-[13px] rounded-xl border transition-colors focus:outline-none ${
    dark
      ? "bg-[#111] border-white/[0.07] text-white placeholder:text-white/40 focus:border-[#FFD600]/40"
      : "bg-white border-black/[0.07] text-[#111] placeholder:text-[#111]/40 focus:border-[#FFD600]/60"
  }`;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 backdrop-blur-sm"
      onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        onClick={e => e.stopPropagation()}
        className={`w-full max-w-md mx-4 rounded-2xl shadow-2xl flex flex-col overflow-hidden border ${
          dark ? "bg-[#1a1a1a] border-white/[0.07]" : "bg-white border-black/[0.07]"
        }`}
        style={{ maxHeight: "92vh" }}>
        <div className="h-0.5 w-full bg-gradient-to-r from-[#fff72e] via-[#FFD600] to-[#deae29] flex-shrink-0" />

        {/* Header */}
        <div className={`flex-shrink-0 flex items-center justify-between px-6 py-5 border-b ${divCls}`}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#FFD600] rounded-xl flex items-center justify-center">
              <CreditCard size={17} className="text-black" />
            </div>
            <div>
              <p style={U} className={`text-[15px] ${txtMain}`}>Compléter le paiement</p>
              <p className={`text-[11px] mt-0.5 font-medium ${txtMut}`}>{vente.ref_vente}</p>
            </div>
          </div>
          <button onClick={onClose} className={`w-8 h-8 rounded-xl flex items-center justify-center border transition-colors ${
            dark ? "border-white/[0.07] hover:bg-white/[0.07] text-white" : "border-black/[0.07] hover:bg-black/[0.04] text-[#111]"
          }`}><X size={14} /></button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">

          {/* Résumé */}
          <div className={`p-4 rounded-xl border space-y-2 ${rowBg}`}>
            <p style={U} className={`text-[12px] mb-2 ${txtMain}`}>Résumé</p>
            {[
              { label: "Client",    value: vente.client_details?.nom_complet ?? vente.nom_passager ?? "Passager" },
              { label: "Total",     value: fmtDT(getSaleTotal(vente)) },
              { label: "Déjà payé", value: fmtDT(vente.montant_paye) },
            ].map(({ label, value }) => (
              <div key={label} className="flex justify-between items-center">
                <span className={`text-[12px] font-medium ${txtMut}`}>{label}</span>
                <span style={U} className={`text-[12px] ${txtMain}`}>{value}</span>
              </div>
            ))}
            <div className={`flex justify-between items-center pt-2 border-t ${divCls}`}>
              <span className={`text-[12px] font-bold ${txtMut}`}>Restant</span>
              <span style={U} className="text-[14px] text-[#E24B4A]">{fmtDT(restant)}</span>
            </div>
          </div>

          {/* Mode paiement */}
          <div>
            <p className={`text-[10px] font-bold uppercase tracking-[0.12em] mb-2 ${txtMut}`}>
              Mode de paiement <span className="text-[#E24B4A]">*</span>
            </p>
            <div className="grid grid-cols-3 gap-2">
              {MODES_PAIEMENT.map(m => (
                <button key={m.value}
                  onClick={() => {
                    setModePaiement(m);
                    setNumeroReference("");
                    setChequePhoto(null);
                    setChequePreview(null);
                    if (fileInputRef.current) fileInputRef.current.value = "";
                    setError("");
                  }}
                  className={`py-2.5 rounded-xl text-[11px] font-bold border-2 transition-all ${
                    modePaiement.value === m.value
                      ? "border-[#FFD600] bg-[#FFD600] text-black"
                      : dark
                        ? "border-white/[0.07] text-white hover:border-white/20"
                        : "border-black/[0.07] text-[#111] hover:border-black/20"
                  }`}>{m.label}</button>
              ))}
            </div>
          </div>

          {/* Chèque */}
          {modePaiement.value === "CHEQUE" && (
            <>
              <div>
                <p className={`text-[10px] font-bold uppercase tracking-[0.12em] mb-2 ${txtMut}`}>
                  Numéro de chèque <span className="text-[#E24B4A]">*</span>
                </p>
                <input value={numeroReference}
                  onChange={e => { setNumeroReference(e.target.value); setError(""); }}
                  placeholder="N° du chèque..." className={inpCls} />
              </div>
              <div>
                <p className={`text-[10px] font-bold uppercase tracking-[0.12em] mb-2 ${txtMut}`}>
                  Photo du chèque <span className="text-[#E24B4A]">*</span>
                </p>
                {chequePreview ? (
                  <div className="relative rounded-xl overflow-hidden border border-[#FFD600]/40">
                    <img src={chequePreview} alt="Chèque" className="w-full max-h-40 object-cover" />
                    <button onClick={removeChequePhoto}
                      className="absolute top-2 right-2 w-7 h-7 rounded-full bg-[#E24B4A] flex items-center justify-center shadow-lg">
                      <X size={13} className="text-white" />
                    </button>
                    <div className="absolute bottom-0 left-0 right-0 px-3 py-2 bg-black/60">
                      <p className="text-[11px] text-white font-medium truncate">{chequePhoto?.name}</p>
                    </div>
                  </div>
                ) : (
                  <button onClick={() => fileInputRef.current?.click()}
                    className={`w-full rounded-xl border-2 border-dashed py-6 flex flex-col items-center gap-2 transition-colors ${
                      dark
                        ? "border-white/[0.12] hover:border-[#FFD600]/40 hover:bg-[#FFD600]/5"
                        : "border-black/[0.12] hover:border-[#FFD600]/60 hover:bg-[#FFD600]/5"
                    }`}>
                    <div className="w-10 h-10 rounded-xl bg-[#FFD600]/10 flex items-center justify-center">
                      <ImageIcon size={18} className="text-[#FFD600]" />
                    </div>
                    <div className="text-center">
                      <p style={U} className={`text-[12px] ${txtMain}`}>Cliquer pour ajouter</p>
                      <p className={`text-[10px] mt-0.5 ${txtMut}`}>JPG, PNG, WEBP — max 5 Mo</p>
                    </div>
                    <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold ${
                      dark ? "bg-white/[0.07] text-white" : "bg-black/[0.05] text-[#111]"
                    }`}>
                      <Upload size={11} />Parcourir
                    </div>
                  </button>
                )}
                <input ref={fileInputRef} type="file" accept="image/*" className="hidden"
                  onChange={handleChequePhoto} />
              </div>
            </>
          )}

          {/* Carte */}
          {modePaiement.value === "CARTE_BANCAIRE" && (
            <div>
              <p className={`text-[10px] font-bold uppercase tracking-[0.12em] mb-2 ${txtMut}`}>
                Numéro de transaction <span className="text-[#E24B4A]">*</span>
              </p>
              <input value={numeroReference}
                onChange={e => { setNumeroReference(e.target.value); setError(""); }}
                placeholder="Réf. transaction..." className={inpCls} />
            </div>
          )}

          {/* Type règlement */}
          <div>
            <p className={`text-[10px] font-bold uppercase tracking-[0.12em] mb-2 ${txtMut}`}>
              Type de règlement <span className="text-[#E24B4A]">*</span>
            </p>
            <div className="grid grid-cols-2 gap-2">
              {[
                { value: "TOTAL",   label: "Paiement total",   sub: fmtDT(restant) },
                { value: "PARTIEL", label: "Paiement partiel", sub: "Montant à définir" },
              ].map(t => (
                <button key={t.value}
                  onClick={() => { setTypeReglement(t.value as any); setError(""); }}
                  className={`py-3 px-4 rounded-xl text-left border-2 transition-all ${
                    typeReglement === t.value
                      ? "border-[#FFD600] bg-[#FFD600]"
                      : dark ? "border-white/[0.07] hover:border-white/20" : "border-black/[0.07] hover:border-black/20"
                  }`}>
                  <p style={U} className={`text-[12px] ${typeReglement === t.value ? "text-black" : txtMain}`}>{t.label}</p>
                  <p className={`text-[10px] mt-0.5 ${typeReglement === t.value ? "text-black/60" : txtMut}`}>{t.sub}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Montant partiel */}
          {typeReglement === "PARTIEL" && (
            <div>
              <p className={`text-[10px] font-bold uppercase tracking-[0.12em] mb-2 ${txtMut}`}>
                Montant à payer <span className="text-[#E24B4A]">*</span>
              </p>
              <input
                type={montantFocus ? "number" : "text"}
                step="0.001" min={0.001}
                value={montantFocus ? montantPartiel : fmtDT(Number(montantPartiel) || 0)}
                onFocus={() => setMontantFocus(true)}
                onBlur={() => setMontantFocus(false)}
                onChange={e => { setMontantPartiel(e.target.value); setError(""); }}
                className={inpCls}
              />
              <p className={`text-[10px] mt-1.5 font-medium ${txtMut}`}>
                Max : <span className="text-[#FFD600] font-bold">{fmtDT(restant)}</span>
              </p>
            </div>
          )}

          {error && (
            <div className="px-4 py-3 bg-[#E24B4A]/10 border border-[#E24B4A]/20 rounded-xl">
              <p className="text-[12px] text-[#E24B4A] font-medium">{error}</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className={`flex-shrink-0 flex gap-3 px-6 py-4 border-t ${divCls}`}>
          <button onClick={onClose} disabled={isPending}
            className={`flex-1 py-3 rounded-xl border text-[13px] font-bold transition-colors disabled:opacity-40 ${
              dark ? "border-white/[0.07] text-white hover:bg-white/[0.05]" : "border-black/[0.07] text-[#111] hover:bg-black/[0.03]"
            }`}>Annuler</button>
          <button onClick={handleConfirm} disabled={isPending || !isValid()}
            className="flex-1 py-3 rounded-xl bg-[#FFD600] text-black text-[13px] font-bold hover:bg-yellow-300 disabled:opacity-50 flex items-center justify-center gap-2 transition-colors">
            {isPending
              ? <><span className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />En cours...</>
              : <><CreditCard size={15} />Confirmer</>}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════
   PAGE PRINCIPALE
══════════════════════════════════════════════════════ */
export default function SalesPage() {
  const dark = useDarkMode();

  // URL Power BI ventes (à remplacer par votre rapport)
  const POWERBI_SALES_URL = "https://app.powerbi.com/view?r=eyJrIjoiOGQ2NTI0MjMtZTNjMC00ZTgzLTg0Y2QtMjRhMTliOWFiMWQwIiwidCI6ImRiZDY2NjRkLTRlYjktNDZlYi05OWQ4LTVjNDNiYTE1M2M2MSIsImMiOjl9&pageName=627db055207120372490";

  const { data: sales = [], isLoading } = useSales({});

  const [search,      setSearch]      = useState("");

  const router = useRouter();

  const [statut,      setStatut]      = useState("");

  const [canal,       setCanal]       = useState("");
  const [modePaie,    setModePaie]    = useState("");
  const [dateDebut,   setDateDebut]   = useState("");
  const [dateFin,     setDateFin]     = useState("");
  const [montantMin,  setMontantMin]  = useState("");
  const [montantMax,  setMontantMax]  = useState("");
  const [sortKey,     setSortKey]     = useState<SortKey>("date");
  const [sortDir,     setSortDir]     = useState<SortDir>("desc");
  const [showFilters, setShowFilters] = useState(false);
  const [isAddOpen,   setIsAddOpen]   = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [payingVente, setPayingVente] = useState<any>(null);  // ← vente à compléter
  const PAGE_SIZE = 15;

  const activeFilters = [statut, canal, modePaie, dateDebut, dateFin, montantMin, montantMax].filter(Boolean).length;

  function resetFilters() {
    setStatut(""); setCanal(""); setModePaie(""); setDateDebut("");
    setDateFin(""); setMontantMin(""); setMontantMax(""); setSearch("");
  }

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortDir(d => d === "asc" ? "desc" : "asc");
    else { setSortKey(key); setSortDir("desc"); }
  }

  useEffect(() => { setCurrentPage(1); }, [search, statut, canal, modePaie, dateDebut, dateFin, montantMin, montantMax]);

  const filtered = useMemo(() => {
    let list = [...sales];
    if (search) {
      const s = search.toLowerCase();
      list = list.filter((o: any) =>
        (o.ref_vente ?? "").toLowerCase().includes(s) ||
        (o.client_details?.nom_complet ?? "").toLowerCase().includes(s) ||
        (o.nom_passager ?? "").toLowerCase().includes(s)
      );
    }
    if (statut)     list = list.filter((o: any) => o.statut === statut);
    if (canal)      list = list.filter((o: any) => o.canal === canal);
    if (modePaie)   list = list.filter((o: any) => (o.mode_paiement_choix ?? "") === modePaie);
    if (dateDebut)  list = list.filter((o: any) => o.date_vente && new Date(o.date_vente) >= new Date(dateDebut));
    if (dateFin)    list = list.filter((o: any) => o.date_vente && new Date(o.date_vente) <= new Date(dateFin + "T23:59:59"));
    if (montantMin) list = list.filter((o: any) => getSaleTotal(o) >= Number(montantMin));
    if (montantMax) list = list.filter((o: any) => getSaleTotal(o) <= Number(montantMax));
    list.sort((a: any, b: any) => {
      let va: number, vb: number;
      if (sortKey === "date")         { va = new Date(a.date_vente ?? 0).getTime(); vb = new Date(b.date_vente ?? 0).getTime(); }
      else if (sortKey === "montant") { va = getSaleTotal(a); vb = getSaleTotal(b); }
      else                            { va = getSaleRemaining(a); vb = getSaleRemaining(b); }
      return sortDir === "asc" ? va - vb : vb - va;
    });
    return list;
  }, [sales, search, statut, canal, modePaie, dateDebut, dateFin, montantMin, montantMax, sortKey, sortDir]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const pageStart = filtered.length > 0 ? (currentPage - 1) * PAGE_SIZE + 1 : 0;
  const pageEnd   = Math.min(currentPage * PAGE_SIZE, filtered.length);

  const totalCA      = sales.reduce((s: number, o: any) => s + getSaleTotal(o), 0);
  const enAttente    = sales.filter((o: any) => o.statut === "EN_ATTENTE").length;
  const totalRestant = sales.reduce((s: number, o: any) => s + getSaleRemaining(o), 0);

  const txtMain   = dark ? "text-white"    : "text-[#111]";
  const txtMut    = dark ? "text-white/60" : "text-[#111]/50";
  const cardBg    = dark ? "bg-[#1a1a1a] border border-white/[0.07]" : "bg-white border border-black/[0.07] shadow-sm";
  const divider   = dark ? "border-white/[0.07]" : "border-black/[0.07]";
  const rowHov    = dark ? "hover:bg-white/[0.04]" : "hover:bg-[#FFFDF0]";
  const thBg      = dark ? "bg-[#222]" : "bg-[#f8f8f8]";
  const filterInp = `px-3 py-2 text-[12px] rounded-xl border focus:outline-none transition-colors ${
    dark
      ? "bg-[#111] border-white/[0.07] text-white placeholder:text-white/30 focus:border-[#FFD600]/40 [&>option]:bg-[#111]"
      : "bg-white border-black/[0.07] text-[#111] placeholder:text-[#111]/30 focus:border-[#FFD600]/60 [&>option]:bg-white"
  }`;

  const kpis = [
    { label: "Chiffre d'affaires",  value: fmtDT(totalCA),     sub: `${sales.length} ventes`,   icon: TrendingUp, accent: true  },
    { label: "En attente",          value: String(enAttente),   sub: "commandes en attente",     icon: Clock,      accent: false },
    { label: "Restant à encaisser", value: fmtDT(totalRestant), sub: "montant non réglé",        icon: CreditCard, accent: false },
  ];

  const SortBtn = ({ col }: { col: SortKey }) => (
    <button onClick={() => toggleSort(col)} className="ml-1 opacity-40 hover:opacity-100 transition-opacity">
      <ArrowUpDown size={10} className={sortKey === col ? "opacity-100 text-[#FFD600]" : ""} />
    </button>
  );

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }} className="space-y-5">

      <AnimatePresence>
        {isAddOpen   && <AddSaleModal dark={dark} onClose={() => setIsAddOpen(false)} />}
        {payingVente && (
          <CompleterPaiementModal
            vente={payingVente} dark={dark}
            onClose={() => setPayingVente(null)}
          />
        )}
      </AnimatePresence>

      {/* Header */}
      <div className="flex items-center justify-end flex-wrap gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          <button
            type="button"
            onClick={() => router.push("/dashboard/sales/stats")}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border text-[13px] font-bold transition-colors bg-transparent hover:bg-[#FFD600]/10 border-transparent hover:border-[#FFD600]/40"
          >
            <ExternalLink size={15} className={dark ? "text-white" : "text-[#111]"} />
            Voir stat ventes
          </button>







        <button onClick={() => setIsAddOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FFD600] text-black text-[13px] font-bold hover:bg-yellow-300 transition-colors">
          <Plus size={14} />Nouvelle vente
        </button>
      </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {kpis.map(({ label, value, sub, icon: Icon, accent }, i) => (
          <motion.div key={label}
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07, duration: 0.4 }}
            className={`rounded-2xl p-5 flex flex-col gap-3 relative overflow-hidden ${accent ? "bg-[#FFD600]" : cardBg}`}>
            {!accent && (
              <div style={{
                position: "absolute", bottom: -20, right: -10, width: 100, height: 80, borderRadius: "50%",
                background: dark
                  ? "radial-gradient(ellipse, rgba(255,247,46,0.07) 0%, transparent 75%)"
                  : "radial-gradient(ellipse, rgba(255,247,46,0.20) 0%, transparent 75%)",
                filter: "blur(14px)", pointerEvents: "none",
              }} />
            )}
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${accent ? "bg-black/10" : "bg-[#FFD600]/10"}`}>
              <Icon size={18} className={accent ? "text-black" : "text-[#FFD600]"} />
            </div>
            <div>
              <p className={`text-[10px] uppercase tracking-[0.12em] font-semibold mb-1 ${accent ? "text-black/60" : txtMut}`}>{label}</p>
              <p style={U} className={`text-[28px] leading-none ${accent ? "text-black" : txtMain}`}>{value}</p>
              <p className={`text-[11px] mt-1 font-medium ${accent ? "text-black/50" : txtMut}`}>{sub}</p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Table card */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.28, duration: 0.4 }}
        className={`${cardBg} rounded-2xl overflow-hidden`}>
        <div className="h-0.5 w-full bg-gradient-to-r from-[#fff72e] via-[#FFD600] to-[#deae29]" />

        {/* Toolbar */}
        <div className={`flex items-center gap-3 px-5 py-4 border-b flex-wrap ${divider}`}>
          <p style={U} className={`text-[15px] ${txtMain}`}>
            Ventes <span className="text-[#FFD600]">({filtered.length})</span>
          </p>
          <div className="relative">
            <Search size={13} className={`absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${txtMut}`} />
            <input type="text" placeholder="Réf., client…" value={search}
              onChange={e => setSearch(e.target.value)}
              className={`${filterInp} pl-9 pr-8 w-52`} />
            {search && (
              <button onClick={() => setSearch("")} className={`absolute right-3 top-1/2 -translate-y-1/2 ${txtMut} hover:text-[#E24B4A]`}>
                <X size={11} />
              </button>
            )}
          </div>
          <button onClick={() => setShowFilters(v => !v)}
            className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-[12px] font-bold transition-colors ${
              showFilters
                ? "bg-[#FFD600] border-[#FFD600] text-black"
                : dark ? "border-white/[0.07] text-white hover:bg-white/[0.05]" : "border-black/[0.07] text-[#111] hover:bg-black/[0.03]"
            }`}>
            <SlidersHorizontal size={13} />
            Filtres
            {activeFilters > 0 && (
              <span className={`w-4 h-4 rounded-full text-[10px] font-black flex items-center justify-center ${
                showFilters ? "bg-black text-[#FFD600]" : "bg-[#FFD600] text-black"
              }`}>{activeFilters}</span>
            )}
          </button>
          {activeFilters > 0 && (
            <button onClick={resetFilters}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E24B4A]/30 text-[#E24B4A] text-[12px] font-bold hover:bg-[#E24B4A]/10 transition-colors">
              <X size={12} />Réinitialiser
            </button>
          )}
        </div>

        {/* Filtres panel */}
        <AnimatePresence>
          {showFilters && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }} className="overflow-hidden">
              <div className={`px-5 py-4 border-b grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 ${divider} ${
                dark ? "bg-white/[0.02]" : "bg-[#fafafa]"
              }`}>
                <div className="flex flex-col gap-1">
                  <label className={`text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>Statut</label>
                  <select value={statut} onChange={e => setStatut(e.target.value)} className={filterInp}>
                    <option value="">Tous</option>
                    <option value="EN_ATTENTE">En attente</option>
                    <option value="CONFIRMEE">Confirmée</option>
                    <option value="ANNULEE">Annulée</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1">
                  <label className={`text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>Canal</label>
                  <select value={canal} onChange={e => setCanal(e.target.value)} className={filterInp}>
                    <option value="">Tous</option>
                    <option value="BOUTIQUE">Boutique</option>
                    <option value="EN_LIGNE">En ligne</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1">
                  <label className={`text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>Mode paiement</label>
                  <select value={modePaie} onChange={e => setModePaie(e.target.value)} className={filterInp}>
                    <option value="">Tous</option>
                    <option value="ESPECE">Espèces</option>
                    <option value="CARTE_BANCAIRE">Carte</option>
                    <option value="CHEQUE">Chèque</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1">
                  <label className={`text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>Date début</label>
                  <input type="date" value={dateDebut} onChange={e => setDateDebut(e.target.value)}
                    className={`${filterInp} [color-scheme:${dark ? "dark" : "light"}]`} />
                </div>
                <div className="flex flex-col gap-1">
                  <label className={`text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>Date fin</label>
                  <input type="date" value={dateFin} onChange={e => setDateFin(e.target.value)}
                    className={`${filterInp} [color-scheme:${dark ? "dark" : "light"}]`} />
                </div>
                <div className="flex flex-col gap-1">
                  <label className={`text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>Montant min</label>
                  <input type="number" min={0} placeholder="0" value={montantMin}
                    onChange={e => setMontantMin(e.target.value)} className={filterInp} />
                </div>
                <div className="flex flex-col gap-1">
                  <label className={`text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>Montant max</label>
                  <input type="number" min={0} placeholder="∞" value={montantMax}
                    onChange={e => setMontantMax(e.target.value)} className={filterInp} />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {isLoading && (
          <div className="flex items-center justify-center py-16">
            <div className="w-8 h-8 border-2 border-[#FFD600] border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {!isLoading && filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${dark ? "bg-white/[0.05]" : "bg-[#FFD600]/10"}`}>
              <ShoppingBag size={22} className="text-[#FFD600]" />
            </div>
            <p className={`text-[13px] font-medium ${txtMut}`}>Aucune vente trouvée</p>
            {activeFilters > 0 && (
              <button onClick={resetFilters} className="text-[12px] text-[#FFD600] font-bold hover:underline">
                Réinitialiser les filtres
              </button>
            )}
          </div>
        )}

        {!isLoading && filtered.length > 0 && (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1100px]">
                <thead>
                  <tr className={`${thBg} border-b ${divider}`}>
                    <th className={`text-left px-5 py-3 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>Référence</th>
                    <th className={`text-left px-5 py-3 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>Client</th>
                    <th className={`text-left px-5 py-3 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>
                      <span className="flex items-center">Date <SortBtn col="date" /></span>
                    </th>
                    <th className={`text-left px-5 py-3 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>
                      <span className="flex items-center">Montant <SortBtn col="montant" /></span>
                    </th>
                    <th className={`text-left px-5 py-3 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>Payé</th>
                    <th className={`text-left px-5 py-3 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>
                      <span className="flex items-center">Restant <SortBtn col="restant" /></span>
                    </th>
                    <th className={`text-left px-5 py-3 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>Canal</th>
                    <th className={`text-left px-5 py-3 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>Statut</th>
                    <th className={`text-left px-5 py-3 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>Mode</th>
                    <th className={`text-left px-5 py-3 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {paginated.map((o: any, i: number) => {
                    const sc       = STATUT_COLORS[o.statut] ?? { light: "bg-black/[0.05] text-[#111] border border-black/[0.07]", dark: "bg-white/10 text-white border border-white/10", dot: "#9CA3AF" };
                    const canalCls = CANAL_COLORS[o.canal] ?? "";
                    const modeCls  = MODE_COLORS[o.mode_paiement_choix ?? ""] ?? (dark ? "bg-white/10 text-white border-white/10" : "bg-black/[0.05] text-[#111] border-black/[0.07]");
                    const restant  = getSaleRemaining(o);
                    const client   = o.client_details?.nom_complet ?? o.nom_passager ?? "Passager";
                    // ✅ Bouton visible si restant > 0 ET vente confirmée
                    const canPay   = restant > 0 && o.statut === "CONFIRMEE";

                    return (
                      <motion.tr key={o.id}
                        initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.02 }}
                        className={`border-b ${divider} transition-colors ${rowHov}`}>

                        <td className="px-5 py-3.5">
                          <Link href={`/dashboard/ventes/${o.id}`} style={U}
                            className="text-[12px] font-mono text-[#FFD600] underline underline-offset-2 hover:text-yellow-300 transition-colors">
                            {o.ref_vente}
                          </Link>
                        </td>

                        <td className="px-5 py-3.5">
                          {o.client ? (
                            <Link href={`/dashboard/clients/${o.client}`} style={U}
                              className="text-[13px] text-[#FFD600] underline underline-offset-2 hover:text-yellow-300 transition-colors">
                              {client}
                            </Link>
                          ) : (
                            <span style={U} className={`text-[13px] ${txtMut}`}>{client}</span>
                          )}
                        </td>

                        <td className={`px-5 py-3.5 text-[12px] font-medium ${txtMut}`}>
                          {o.date_vente ? new Date(o.date_vente).toLocaleDateString("fr-FR") : "—"}
                        </td>

                        <td className="px-5 py-3.5">
                          <p style={U} className={`text-[13px] ${txtMain}`}>{fmtDT(getSaleTotal(o))}</p>
                        </td>

                        <td className="px-5 py-3.5">
                          <p style={U} className="text-[13px] text-[#22c55e]">{fmtDT(o.montant_paye)}</p>
                        </td>

                        <td className="px-5 py-3.5">
                          {restant > 0
                            ? <p style={U} className="text-[13px] text-[#E24B4A]">{fmtDT(restant)}</p>
                            : <p style={U} className="text-[13px] text-[#22c55e]">—</p>
                          }
                        </td>

                        <td className="px-5 py-3.5">
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold border ${canalCls}`}>
                            {o.canal === "BOUTIQUE" ? "Boutique" : "En ligne"}
                          </span>
                        </td>

                        <td className="px-5 py-3.5">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${dark ? sc.dark : sc.light}`}>
                            <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: sc.dot }} />
                            {o.statut_display ?? o.statut}
                          </span>
                        </td>

                        <td className="px-5 py-3.5">
                          {o.mode_paiement_choix ? (
                            <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold border capitalize ${modeCls}`}>
                              {o.mode_paiement_choix === "ESPECE" ? "Espèces" :
                               o.mode_paiement_choix === "CARTE_BANCAIRE" ? "Carte" : "Chèque"}
                            </span>
                          ) : (
                            <span className={`text-[12px] ${txtMut}`}>—</span>
                          )}
                        </td>

                        {/* ✅ Bouton Compléter paiement */}
                        <td className="px-5 py-3.5">
                          {canPay ? (
                            <button onClick={() => setPayingVente(o)}
                              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FFD600] text-black text-[11px] font-bold hover:bg-yellow-300 transition-colors whitespace-nowrap">
                              <CreditCard size={11} />Compléter
                            </button>
                          ) : (
                            <span className={`text-[12px] ${txtMut}`}>—</span>
                          )}
                        </td>
                      </motion.tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="h-px w-full bg-gradient-to-r from-transparent via-[#FFD600]/30 to-transparent" />

            {/* Pagination */}
            <div className={`flex items-center justify-between px-5 py-4 border-t ${divider}`}>
              <p className={`text-[12px] font-medium ${txtMut}`}>
                {pageStart}–{pageEnd} sur {filtered.length} ventes
              </p>
              {pageCount > 1 && (
                <div className="flex items-center gap-2">
                  <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1}
                    className={`px-3 py-2 rounded-xl border text-[12px] font-bold transition-colors disabled:opacity-40 ${
                      dark ? "border-white/[0.07] text-white hover:bg-white/[0.05]" : "border-black/[0.07] text-[#111] hover:bg-black/[0.03]"
                    }`}>←</button>
                  <span className={`text-[12px] font-medium ${txtMut}`}>{currentPage} / {pageCount}</span>
                  <button onClick={() => setCurrentPage(p => Math.min(pageCount, p + 1))} disabled={currentPage === pageCount}
                    className={`px-3 py-2 rounded-xl border text-[12px] font-bold transition-colors disabled:opacity-40 ${
                      dark ? "border-white/[0.07] text-white hover:bg-white/[0.05]" : "border-black/[0.07] text-[#111] hover:bg-black/[0.03]"
                    }`}>→</button>
                </div>
              )}
            </div>
          </>
        )}
      </motion.div>
    </motion.div>
  );
}