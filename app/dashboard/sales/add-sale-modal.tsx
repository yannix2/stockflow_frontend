"use client";

import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useCreateSale, useCreateSalePayment, useClients, useProducts } from "@/hooks/useSales";
import {
  X, ShoppingBag, ChevronDown, AlertTriangle, CreditCard, User, Upload, Image as ImageIcon, Search,
} from "lucide-react";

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

function inpCls(dark: boolean) {
  return `w-full px-4 py-3 text-[13px] rounded-xl border transition-colors focus:outline-none ${
    dark
      ? "bg-[#111] border-white/[0.07] text-white placeholder:text-white/40 focus:border-[#FFD600]/40 [&>option]:bg-[#111] [&>option]:text-white"
      : "bg-white border-black/[0.07] text-[#111] placeholder:text-[#111]/40 focus:border-[#FFD600]/60 [&>option]:bg-white [&>option]:text-[#111]"
  }`;
}

function Lbl({ dark, children }: { dark: boolean; children: React.ReactNode }) {
  return (
    <label className={`block text-[10px] font-bold uppercase tracking-[0.12em] mb-2 ${
      dark ? "text-white" : "text-[#111]"
    }`}>{children}</label>
  );
}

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
        className={`w-full ${wide ? "max-w-xl" : "max-w-md"} mx-4 rounded-2xl shadow-2xl flex flex-col overflow-hidden border ${
          dark ? "bg-[#1a1a1a] border-white/[0.07]" : "bg-white border-black/[0.07]"
        }`}
        style={{ maxHeight: "92vh" }}>
        <div className="h-0.5 w-full bg-gradient-to-r from-[#fff72e] via-[#FFD600] to-[#deae29] flex-shrink-0" />
        {children}
      </motion.div>
    </div>
  );
}

const MODES_PAIEMENT = [
  { value: "ESPECE",         label: "Espèces",       payment: "ESPECES"        },
  { value: "CARTE_BANCAIRE", label: "Carte bancaire", payment: "CARTE_BANCAIRE" },
  { value: "CHEQUE",         label: "Chèque",         payment: "CHEQUE"         },
];

function toDatetimeLocal(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/* ─── ProductPicker ─── */
function ProductPicker({ products, value, onChange, dark }: {
  products: any[]; value: number | ""; onChange: (id: number | "", price: number) => void; dark: boolean;
}) {
  const [search, setSearch] = useState("");
  const txtMut = dark ? "text-white/50" : "text-[#111]/50";

  const filtered = (products ?? []).filter((p: any) => {
    const q = search.toLowerCase();
    return !q ||
      (p.designation ?? p.nom ?? "").toLowerCase().includes(q) ||
      (p.reference ?? "").toLowerCase().includes(q);
  });

  const selected = (products ?? []).find((p: any) => p.id === value);

  return (
    <div className={`rounded-xl border overflow-hidden flex-1 ${dark ? "border-white/[0.07]" : "border-black/[0.07]"}`}>
      {/* Barre de recherche */}
      <div className={`flex items-center gap-2 px-3 py-2 border-b ${dark ? "border-white/[0.07] bg-[#111]" : "border-black/[0.07] bg-[#f8f8f8]"}`}>
        <Search size={12} className={txtMut} />
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Rechercher un produit..."
          className={`flex-1 text-[12px] bg-transparent focus:outline-none ${dark ? "text-white placeholder:text-white/40" : "text-[#111] placeholder:text-[#111]/40"}`}
        />
        {search && (
          <button onClick={() => setSearch("")} className={txtMut}><X size={11} /></button>
        )}
      </div>
      {/* Sélection actuelle */}
      {selected && (
        <div className={`flex items-center justify-between px-3 py-2 border-b ${dark ? "border-white/[0.07] bg-[#FFD600]/8" : "border-black/[0.07] bg-yellow-50"}`}>
          <div className="flex-1 min-w-0">
            <p className={`text-[11px] font-bold truncate ${dark ? "text-white" : "text-[#111]"}`}>
              ✓ {selected.designation ?? selected.nom ?? `Produit #${selected.id}`}
            </p>
            <p className={`text-[10px] ${txtMut}`}>{selected.reference} · {fmtDT(selected.selling_price ?? 0)}</p>
          </div>
          <button onClick={() => onChange("", 0)} className={`ml-2 flex-shrink-0 ${txtMut} hover:text-[#E24B4A]`}>
            <X size={11} />
          </button>
        </div>
      )}
      {/* Liste */}
      <div className="max-h-36 overflow-y-auto">
        {filtered.length === 0 ? (
          <div className={`px-3 py-4 text-center text-[12px] font-medium ${txtMut}`}>
            {search ? "Aucun résultat" : "Aucun produit disponible"}
          </div>
        ) : (
          filtered.map((p: any) => (
            <div key={p.id}
              onClick={() => { onChange(p.id, Number(p.selling_price ?? 0)); setSearch(""); }}
              className={`flex items-center justify-between px-3 py-2.5 cursor-pointer transition-colors border-b last:border-0 ${dark ? "border-white/[0.05]" : "border-black/[0.04]"} ${
                value === p.id
                  ? dark ? "bg-[#FFD600]/10" : "bg-yellow-50"
                  : dark ? "hover:bg-white/[0.04]" : "hover:bg-black/[0.025]"
              }`}>
              <div className="flex-1 min-w-0">
                <p className={`text-[12px] font-semibold truncate ${dark ? "text-white" : "text-[#111]"}`}>
                  {p.designation ?? p.nom ?? `Produit #${p.id}`}
                </p>
                <p className={`text-[10px] font-medium ${txtMut}`}>
                  {p.reference} · {fmtDT(p.selling_price ?? 0)}
                </p>
              </div>
              {value === p.id && (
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

/* ─── ClientPicker ─── */
function ClientPicker({ clients, value, onChange, dark }: {
  clients: any[]; value: number | ""; onChange: (id: number | "") => void; dark: boolean;
}) {
  const [search, setSearch] = useState("");
  const txtMut = dark ? "text-white/50" : "text-[#111]/50";

  const filtered = (clients ?? []).filter((c: any) => {
    const q = search.toLowerCase();
    return !q ||
      (c.nom ?? "").toLowerCase().includes(q) ||
      (c.prenom ?? "").toLowerCase().includes(q) ||
      (c.nom_complet ?? "").toLowerCase().includes(q) ||
      (c.telephone ?? "").includes(q);
  });

  const selected = (clients ?? []).find((c: any) => c.id === value);

  return (
    <div className={`rounded-xl border overflow-hidden ${dark ? "border-white/[0.07]" : "border-black/[0.07]"}`}>
      <div className={`flex items-center gap-2 px-3 py-2 border-b ${dark ? "border-white/[0.07] bg-[#111]" : "border-black/[0.07] bg-[#f8f8f8]"}`}>
        <Search size={12} className={txtMut} />
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Rechercher un client..."
          className={`flex-1 text-[12px] bg-transparent focus:outline-none ${dark ? "text-white placeholder:text-white/40" : "text-[#111] placeholder:text-[#111]/40"}`}
        />
        {search && (
          <button onClick={() => setSearch("")} className={txtMut}><X size={11} /></button>
        )}
      </div>
      {selected && (
        <div className={`flex items-center justify-between px-3 py-2 border-b ${dark ? "border-white/[0.07] bg-[#FFD600]/8" : "border-black/[0.07] bg-yellow-50"}`}>
          <div className="flex-1 min-w-0">
            <p className={`text-[11px] font-bold truncate ${dark ? "text-white" : "text-[#111]"}`}>
              ✓ {selected.nom_complet ?? `${selected.prenom} ${selected.nom}`}
            </p>
            {selected.telephone && <p className={`text-[10px] ${txtMut}`}>{selected.telephone}</p>}
          </div>
          <button onClick={() => onChange("")} className={`ml-2 flex-shrink-0 ${txtMut} hover:text-[#E24B4A]`}>
            <X size={11} />
          </button>
        </div>
      )}
      <div className="max-h-36 overflow-y-auto">
        {filtered.length === 0 ? (
          <div className={`px-3 py-4 text-center text-[12px] font-medium ${txtMut}`}>
            {search ? "Aucun résultat" : "Aucun client disponible"}
          </div>
        ) : (
          filtered.map((c: any) => (
            <div key={c.id}
              onClick={() => { onChange(c.id); setSearch(""); }}
              className={`flex items-center justify-between px-3 py-2.5 cursor-pointer transition-colors border-b last:border-0 ${dark ? "border-white/[0.05]" : "border-black/[0.04]"} ${
                value === c.id
                  ? dark ? "bg-[#FFD600]/10" : "bg-yellow-50"
                  : dark ? "hover:bg-white/[0.04]" : "hover:bg-black/[0.025]"
              }`}>
              <div className="flex-1 min-w-0">
                <p className={`text-[12px] font-semibold truncate ${dark ? "text-white" : "text-[#111]"}`}>
                  {c.nom_complet ?? `${c.prenom} ${c.nom}`}
                </p>
                {c.telephone && <p className={`text-[10px] font-medium ${txtMut}`}>{c.telephone}</p>}
              </div>
              {value === c.id && (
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

export default function AddSaleModal({ dark, onClose }: { dark: boolean; onClose: () => void }) {
  const createSale        = useCreateSale();
  const createSalePayment = useCreateSalePayment();
  const { data: clients  } = useClients("");
  const { data: products } = useProducts();

  /* ── Step 1 ── */
  const [clientId,    setClientId]    = useState<number | "">("");
  const [estPassager, setEstPassager] = useState(false);
  const [nomPassager, setNomPassager] = useState("");
  const [note,        setNote]        = useState("");
  const [lignes,      setLignes]      = useState([
    { productId: "" as number | "", quantity: 1, price: 0 },
  ]);
  const [formError, setFormError] = useState("");

  /* ── Step 2 ── */
  const [showConfirm,     setShowConfirm]     = useState(false);
  const [modePaiement,    setModePaiement]    = useState(MODES_PAIEMENT[0]);
  const [typeReglement,   setTypeReglement]   = useState<"TOTAL" | "PARTIEL">("TOTAL");
  const [montantPartiel,  setMontantPartiel]  = useState("");
  const [montantFocus,    setMontantFocus]    = useState(false);
  const [numeroReference, setNumeroReference] = useState("");
  const [chequePhoto,     setChequePhoto]     = useState<File | null>(null);
  const [chequePreview,   setChequePreview]   = useState<string | null>(null);
  const [confirmError,    setConfirmError]    = useState("");
  const [stockError,      setStockError]      = useState("");
  const [isPending,       setIsPending]       = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const totalAmount = lignes.reduce((s, l) => s + l.quantity * Number(l.price), 0);

  const handleLigneChange = (i: number, field: string, value: any) => {
    const next = [...lignes];
    if (field === "productId") {
      next[i] = { ...next[i], productId: value.id, price: value.price };
    } else {
      next[i] = { ...next[i], [field]: value };
    }
    setLignes(next);
  };

  function handleChequePhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setChequePhoto(file);
    const reader = new FileReader();
    reader.onload = ev => setChequePreview(ev.target?.result as string);
    reader.readAsDataURL(file);
    setConfirmError("");
  }

  function removeChequePhoto() {
    setChequePhoto(null);
    setChequePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  const isFormValid = () =>
    (estPassager ? nomPassager.trim().length > 0 : clientId !== "") &&
    lignes.every(l => l.productId !== "" && l.quantity > 0 && l.price > 0);

  const isConfirmValid = () => {
    if (modePaiement.value === "CHEQUE") {
      if (!numeroReference.trim()) return false;
      if (!chequePhoto)            return false;
    }
    if (modePaiement.value === "CARTE_BANCAIRE" && !numeroReference.trim()) return false;
    if (typeReglement === "PARTIEL" && Number(montantPartiel) <= 0) return false;
    return true;
  };

  function handleNext() {
    if (!isFormValid()) { setFormError("Veuillez remplir tous les champs obligatoires."); return; }
    setFormError("");
    setMontantPartiel(totalAmount.toFixed(3));
    setConfirmError("");
    setShowConfirm(true);
  }

  async function handleConfirm() {
    setConfirmError("");
    if (modePaiement.value === "CHEQUE") {
      if (!numeroReference.trim()) { setConfirmError("Le numéro de chèque est obligatoire."); return; }
      if (!chequePhoto)            { setConfirmError("La photo du chèque est obligatoire."); return; }
    }
    if (modePaiement.value === "CARTE_BANCAIRE" && !numeroReference.trim()) {
      setConfirmError("Le numéro de transaction est obligatoire."); return;
    }
    const montantFinal = typeReglement === "TOTAL" ? totalAmount : Number(montantPartiel);
    if (typeReglement === "PARTIEL") {
      if (montantFinal <= 0) { setConfirmError("Montant invalide."); return; }
      if (parseFloat((montantFinal - totalAmount).toFixed(3)) > 0.001) {
        setConfirmError(`Montant supérieur au total (${fmtDT(totalAmount)}).`); return;
      }
    }
    setIsPending(true);
    try {
      const vente = await createSale.mutateAsync({
        client:              estPassager ? null : (clientId ? Number(clientId) : null),
        est_passager:        estPassager,
        nom_passager:        estPassager ? nomPassager : "",
        telephone_passager:  "",
        email_passager:      "",
        canal:               "BOUTIQUE",
        statut:              "CONFIRMEE",
        mode_paiement_choix: modePaiement.value as any,
        note:                note || "",
        date_vente:          toDatetimeLocal(new Date()),
        lignes: lignes.map(l => ({
          produit: Number(l.productId), variante: null, quantite: l.quantity, prix_unitaire: l.price,
        })),
      });
      const venteId = vente?.id ?? vente?.vente?.id;
      if (venteId && montantFinal > 0) {
        if (modePaiement.value === "CHEQUE" && chequePhoto) {
          const formData = new FormData();
          formData.append("vente_id",         String(venteId));
          formData.append("payment_type",     typeReglement === "TOTAL" ? "TOTAL" : "PARTIAL");
          formData.append("montant",          String(montantFinal));
          formData.append("mode_paiement",    "CHEQUE");
          formData.append("numero_reference", numeroReference.trim());
          formData.append("piece_jointe",     chequePhoto, chequePhoto.name);
          const token = localStorage.getItem("token") ?? localStorage.getItem("auth_token") ?? "";
          const res   = await fetch("/api/sales/payments/create/", {
            method: "POST", headers: token ? { Authorization: `Token ${token}` } : {}, body: formData,
          });
          if (!res.ok) {
            const err     = await res.json().catch(() => ({}));
            const message = err?.error ?? err?.message ?? err?.detail ?? `Erreur HTTP ${res.status}`;
            throw Object.assign(new Error(String(message)), { response: { data: err } });
          }
        } else {
          await createSalePayment.mutateAsync({
            vente_id:         venteId,
            payment_type:     typeReglement === "TOTAL" ? "TOTAL" : "PARTIAL",
            montant:          montantFinal,
            mode_paiement:    modePaiement.payment as any,
            numero_reference: numeroReference.trim() || undefined,
          });
        }
      }
      onClose();
    } catch (e: any) {
      const data = e?.response?.data;
      const raw  =
        data?.error ?? data?.message ?? data?.detail ??
        (Array.isArray(data?.non_field_errors) ? data.non_field_errors[0] : null) ??
        (typeof data === "object" && data !== null && Object.keys(data).length > 0
          ? Object.entries(data).map(([k, v]) => `${k}: ${Array.isArray(v) ? v[0] : v}`).join(" | ") : null) ??
        (typeof data === "string" ? data : null) ??
        e?.message ?? "Erreur inattendue.";
      const isStock = typeof raw === "string" && (
        raw.toLowerCase().includes("stock") ||
        raw.toLowerCase().includes("insuffisant") ||
        raw.toLowerCase().includes("disponible")
      );
      if (isStock) { setStockError(String(raw)); setShowConfirm(false); }
      else          { setConfirmError(String(raw)); }
    } finally {
      setIsPending(false);
    }
  }

  const txtMain = dark ? "text-white"    : "text-[#111]";
  const txtMut  = dark ? "text-white/60" : "text-[#111]/50";
  const divCls  = dark ? "border-white/[0.07]" : "border-black/[0.07]";
  const rowBg   = dark ? "bg-white/[0.04] border-white/[0.07]" : "bg-[#f8f8f8] border-black/[0.07]";

  return (
    <>
      {/* ══════════════ STEP 1 ══════════════ */}
      <Modal onClose={onClose} dark={dark} wide>
        <div className={`flex-shrink-0 flex items-center justify-between px-6 py-5 border-b ${divCls}`}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#FFD600] rounded-xl flex items-center justify-center">
              <ShoppingBag size={18} className="text-black" />
            </div>
            <div>
              <p style={U} className={`text-[15px] ${txtMain}`}>Nouvelle vente</p>
              <p className={`text-[11px] mt-0.5 font-medium ${txtMut}`}>Étape 1 — Produits & client</p>
            </div>
          </div>
          <button onClick={onClose} className={`w-8 h-8 rounded-xl flex items-center justify-center border transition-colors ${
            dark ? "border-white/[0.07] hover:bg-white/[0.07] text-white" : "border-black/[0.07] hover:bg-black/[0.04] text-[#111]"
          }`}><X size={14} /></button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">

          {/* Toggle passager */}
          <div className={`flex items-center justify-between p-4 rounded-xl border ${
            dark ? "bg-[#FFD600]/6 border-[#FFD600]/15" : "bg-yellow-50 border-yellow-100"
          }`}>
            <div className="flex items-center gap-2">
              <User size={15} className="text-[#FFD600]" />
              <p style={U} className={`text-[13px] ${txtMain}`}>Client passager</p>
            </div>
            <button onClick={() => { setEstPassager(v => !v); setClientId(""); setNomPassager(""); }}
              className={`w-11 h-6 rounded-full transition-colors relative flex-shrink-0 ${
                estPassager ? "bg-[#FFD600]" : dark ? "bg-white/20" : "bg-black/20"
              }`}>
              <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${
                estPassager ? "translate-x-5" : "translate-x-0.5"
              }`} />
            </button>
          </div>

          {/* Client */}
          {estPassager ? (
            <div>
              <Lbl dark={dark}>Nom du passager <span className="text-[#E24B4A]">*</span></Lbl>
              <input value={nomPassager} onChange={e => setNomPassager(e.target.value)}
                placeholder="Nom et prénom..." className={inpCls(dark)} />
            </div>
          ) : (
            <div>
              <Lbl dark={dark}>Client <span className="text-[#E24B4A]">*</span></Lbl>
              <ClientPicker
                clients={clients ?? []}
                value={clientId}
                onChange={id => setClientId(id)}
                dark={dark}
              />
            </div>
          )}

          {/* Produits */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <Lbl dark={dark}>Produits <span className="text-[#E24B4A]">*</span></Lbl>
              <button onClick={() => setLignes(l => [...l, { productId: "", quantity: 1, price: 0 }])}
                className="text-[11px] font-bold text-[#FFD600] hover:text-yellow-300 transition-colors">
                + Ajouter ligne
              </button>
            </div>
            <div className="space-y-3">
              {lignes.map((l, i) => (
                <div key={i} className={`p-3 rounded-xl border ${dark ? "bg-white/[0.03] border-white/[0.07]" : "bg-[#f8f8f8] border-black/[0.07]"}`}>
                  <div className="flex items-center justify-between mb-2">
                    <p className={`text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>Ligne #{i + 1}</p>
                    {lignes.length > 1 && (
                      <button onClick={() => setLignes(l => l.filter((_, j) => j !== i))}
                        className="w-6 h-6 rounded-lg flex items-center justify-center hover:bg-[#E24B4A]/10 transition-colors">
                        <X size={11} className="text-[#E24B4A]" />
                      </button>
                    )}
                  </div>
                  <ProductPicker
                    products={products ?? []}
                    value={l.productId}
                    onChange={(id, price) => handleLigneChange(i, "productId", { id, price })}
                    dark={dark}
                  />
                  <div className="mt-2 flex items-center gap-2">
                    <p className={`text-[11px] font-semibold flex-shrink-0 ${dark ? "text-white" : "text-[#111]"}`}>Quantité :</p>
                    <input type="number" min={1} value={l.quantity}
                      onChange={e => handleLigneChange(i, "quantity", Number(e.target.value))}
                      className={`w-24 px-3 py-2 text-[13px] rounded-xl border focus:outline-none transition-colors text-center font-bold ${
                        dark ? "bg-[#111] border-white/[0.07] text-white focus:border-[#FFD600]/40"
                             : "bg-white border-black/[0.07] text-[#111] focus:border-[#FFD600]/60"
                      }`} />
                    {l.productId !== "" && (
                      <p className={`text-[11px] font-medium ${txtMut}`}>
                        = {fmtDT(l.quantity * l.price)}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Note */}
          <div>
            <Lbl dark={dark}>Note</Lbl>
            <input value={note} onChange={e => setNote(e.target.value)}
              placeholder="Note optionnelle..." className={inpCls(dark)} />
          </div>

          {/* Total */}
          <div className="p-4 bg-[#FFD600] rounded-xl">
            <div className="flex justify-between items-center">
              <span className="text-[12px] text-black/60 uppercase tracking-wider font-semibold">Total</span>
              <span style={U} className="text-[20px] text-black">{fmtDT(totalAmount)}</span>
            </div>
          </div>

          {formError && (
            <div className="px-4 py-3 bg-[#E24B4A]/10 border border-[#E24B4A]/20 rounded-xl">
              <p className="text-[12px] text-[#E24B4A] font-medium">{formError}</p>
            </div>
          )}
        </div>

        <div className={`flex-shrink-0 flex gap-3 px-6 py-4 border-t ${divCls}`}>
          <button onClick={onClose} className={`flex-1 py-3 rounded-xl border text-[13px] font-bold transition-colors ${
            dark ? "border-white/[0.07] text-white hover:bg-white/[0.05]" : "border-black/[0.07] text-[#111] hover:bg-black/[0.03]"
          }`}>Annuler</button>
          <button onClick={handleNext} disabled={!isFormValid()}
            className="flex-1 py-3 rounded-xl bg-[#FFD600] text-black text-[13px] font-bold hover:bg-yellow-300 disabled:opacity-50 flex items-center justify-center gap-2 transition-colors">
            <CreditCard size={15} />Continuer →
          </button>
        </div>
      </Modal>

      {/* ══════════════ STEP 2 ══════════════ */}
      <AnimatePresence>
        {showConfirm && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/70 backdrop-blur-sm"
            onClick={() => setShowConfirm(false)}>
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={e => e.stopPropagation()}
              className={`w-full max-w-md mx-4 rounded-2xl shadow-2xl flex flex-col overflow-hidden border ${
                dark ? "bg-[#1a1a1a] border-white/[0.07]" : "bg-white border-black/[0.07]"
              }`}
              style={{ maxHeight: "92vh" }}>
              <div className="h-0.5 w-full bg-gradient-to-r from-[#fff72e] via-[#FFD600] to-[#deae29] flex-shrink-0" />
              <div className={`flex-shrink-0 flex items-center justify-between px-6 py-5 border-b ${divCls}`}>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-[#FFD600] rounded-xl flex items-center justify-center">
                    <CreditCard size={17} className="text-black" />
                  </div>
                  <div>
                    <p style={U} className={`text-[15px] ${txtMain}`}>Paiement</p>
                    <p className={`text-[11px] mt-0.5 font-medium ${txtMut}`}>Étape 2 — Règlement de la vente</p>
                  </div>
                </div>
                <button onClick={() => setShowConfirm(false)}
                  className={`w-8 h-8 rounded-xl flex items-center justify-center border transition-colors ${
                    dark ? "border-white/[0.07] hover:bg-white/[0.07] text-white" : "border-black/[0.07] hover:bg-black/[0.04] text-[#111]"
                  }`}><X size={14} /></button>
              </div>

              <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
                {/* Résumé */}
                <div className={`p-4 rounded-xl border space-y-2 ${rowBg}`}>
                  <p style={U} className={`text-[12px] mb-2 ${txtMain}`}>Résumé</p>
                  {[
                    {
                      label: "Client",
                      value: estPassager
                        ? nomPassager
                        : (() => {
                            const c = (clients ?? []).find((c: any) => c.id === clientId);
                            return c?.nom_complet ?? (c ? `${c.prenom} ${c.nom}` : `Client ${clientId}`);
                          })(),
                    },
                    { label: "Produits",  value: `${lignes.length} ligne${lignes.length > 1 ? "s" : ""}` },
                    { label: "Total TTC", value: fmtDT(totalAmount) },
                  ].map(({ label, value }) => (
                    <div key={label} className="flex justify-between items-center">
                      <span className={`text-[12px] font-medium ${txtMut}`}>{label}</span>
                      <span style={U} className={`text-[12px] ${txtMain}`}>{value}</span>
                    </div>
                  ))}
                </div>

                {/* Détail produits */}
                <div>
                  <p className={`text-[10px] font-bold uppercase tracking-[0.12em] mb-2 ${txtMut}`}>
                    Produits ({lignes.length})
                  </p>
                  <div className={`rounded-xl border overflow-hidden ${divCls}`}>
                    {lignes.map((l, i) => {
                      const p = (products ?? []).find((p: any) => p.id === l.productId);
                      return (
                        <div key={i} className={`flex justify-between items-center px-4 py-2.5 ${
                          i < lignes.length - 1 ? `border-b ${divCls}` : ""
                        } ${dark ? "hover:bg-white/[0.03]" : "hover:bg-[#FFFDF0]"}`}>
                          <div>
                            <p style={U} className={`text-[12px] ${txtMain}`}>
                              {p?.designation ?? `Produit #${l.productId}`}
                            </p>
                            <p className={`text-[11px] ${txtMut}`}>Qté: {l.quantity} × {fmtDT(l.price)}</p>
                          </div>
                          <p style={U} className={`text-[12px] ${txtMain}`}>{fmtDT(l.quantity * l.price)}</p>
                        </div>
                      );
                    })}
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
                          setConfirmError("");
                        }}
                        className={`py-2.5 rounded-xl text-[11px] font-bold border-2 transition-all ${
                          modePaiement.value === m.value
                            ? "border-[#FFD600] bg-[#FFD600] text-black"
                            : dark ? "border-white/[0.07] text-white hover:border-white/20"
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
                        onChange={e => { setNumeroReference(e.target.value); setConfirmError(""); }}
                        placeholder="N° du chèque..." className={inpCls(dark)} />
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
                            dark ? "border-white/[0.12] hover:border-[#FFD600]/40 hover:bg-[#FFD600]/5"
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
                      <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleChequePhoto} />
                    </div>
                  </>
                )}

                {/* Carte bancaire */}
                {modePaiement.value === "CARTE_BANCAIRE" && (
                  <div>
                    <p className={`text-[10px] font-bold uppercase tracking-[0.12em] mb-2 ${txtMut}`}>
                      Numéro de transaction <span className="text-[#E24B4A]">*</span>
                    </p>
                    <input value={numeroReference}
                      onChange={e => { setNumeroReference(e.target.value); setConfirmError(""); }}
                      placeholder="Réf. transaction..." className={inpCls(dark)} />
                  </div>
                )}

                {/* Type règlement */}
                <div>
                  <p className={`text-[10px] font-bold uppercase tracking-[0.12em] mb-2 ${txtMut}`}>
                    Type de règlement <span className="text-[#E24B4A]">*</span>
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { value: "TOTAL",   label: "Paiement total",   sub: fmtDT(totalAmount) },
                      { value: "PARTIEL", label: "Paiement partiel", sub: "Montant à définir" },
                    ].map(t => (
                      <button key={t.value}
                        onClick={() => { setTypeReglement(t.value as any); setConfirmError(""); }}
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
                      type={montantFocus ? "number" : "text"} step="0.001" min={0.001}
                      value={montantFocus ? montantPartiel : fmtDT(Number(montantPartiel) || 0)}
                      onFocus={() => setMontantFocus(true)} onBlur={() => setMontantFocus(false)}
                      onChange={e => { setMontantPartiel(e.target.value); setConfirmError(""); }}
                      className={inpCls(dark)} />
                    <p className={`text-[10px] mt-1.5 font-medium ${txtMut}`}>
                      Max : <span className="text-[#FFD600] font-bold">{fmtDT(totalAmount)}</span>
                    </p>
                  </div>
                )}

                {confirmError && (
                  <div className="px-4 py-3 bg-[#E24B4A]/10 border border-[#E24B4A]/20 rounded-xl">
                    <p className="text-[12px] text-[#E24B4A] font-medium">{confirmError}</p>
                  </div>
                )}
              </div>

              <div className={`flex-shrink-0 flex gap-3 px-6 py-4 border-t ${divCls}`}>
                <button onClick={() => setShowConfirm(false)} disabled={isPending}
                  className={`flex-1 py-3 rounded-xl border text-[13px] font-bold transition-colors disabled:opacity-40 ${
                    dark ? "border-white/[0.07] text-white hover:bg-white/[0.05]" : "border-black/[0.07] text-[#111] hover:bg-black/[0.03]"
                  }`}>← Retour</button>
                <button onClick={handleConfirm} disabled={isPending || !isConfirmValid()}
                  className="flex-1 py-3 rounded-xl bg-[#FFD600] text-black text-[13px] font-bold hover:bg-yellow-300 disabled:opacity-50 flex items-center justify-center gap-2 transition-colors">
                  {isPending
                    ? <><span className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />En cours...</>
                    : <><ShoppingBag size={15} />Confirmer la vente</>}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ══════════════ STOCK ERROR ══════════════ */}
      <AnimatePresence>
        {stockError && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[10001] flex items-center justify-center bg-black/60 backdrop-blur-sm px-4"
            onClick={() => setStockError("")}>
            <motion.div
              initial={{ scale: 0.92, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.92, opacity: 0 }}
              onClick={e => e.stopPropagation()}
              className={`w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden ${
                dark ? "bg-[#1a1a1a] border border-white/[0.07]" : "bg-white border border-black/[0.07]"
              }`}>
              <div className="h-0.5 w-full bg-[#E24B4A]" />
              <div className="px-6 pt-6 pb-4 flex flex-col items-center text-center">
                <div className="w-14 h-14 rounded-2xl bg-[#E24B4A]/10 flex items-center justify-center mb-4">
                  <AlertTriangle size={26} className="text-[#E24B4A]" />
                </div>
                <p style={U} className={`text-[17px] mb-2 ${dark ? "text-white" : "text-[#111]"}`}>Stock insuffisant</p>
                <p className={`text-[13px] leading-relaxed ${dark ? "text-white/50" : "text-[#666]"}`}>{stockError}</p>
              </div>
              <div className={`px-6 pb-6 pt-2 border-t ${dark ? "border-white/[0.07]" : "border-black/[0.06]"}`}>
                <button onClick={() => setStockError("")}
                  className="w-full h-11 rounded-xl bg-[#E24B4A] text-white text-[13px] font-bold hover:bg-[#c0392b] transition-colors">
                  Compris
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}