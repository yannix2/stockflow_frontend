"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useCreateSale, useClients, useProducts } from "@/hooks/useSales";
import { Plus, X, CheckCircle, AlertCircle, ShoppingBag, ChevronDown, AlertTriangle } from "lucide-react";

/* ── Font ────────────────────────────────────────────────────── */
const U: React.CSSProperties = {
  fontFamily: "var(--font-sans, 'Inter', system-ui, sans-serif)",
  letterSpacing: "-0.02em",
  fontWeight: 800,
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

export default function AddSaleModal({
  dark,
  onClose,
}: {
  dark: boolean;
  onClose: () => void;
}) {
  const createSale = useCreateSale();

  const [clientId, setClientId] = useState<number | "">("");
  const [paymentMethod, setPaymentMethod] = useState<"ESPECE" | "CARTE_BANCAIRE" | "CHEQUE">("ESPECE");
  const [paymentReference, setPaymentReference] = useState("");
  const [salesLines, setSalesLines] = useState<Array<{ productId: number | ""; quantity: number; price: number }>>([
    { productId: "", quantity: 1, price: 0 },
  ]);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [stockError, setStockError] = useState("");
  const [showConfirm, setShowConfirm] = useState(false);

  const { data: clients } = useClients("");
  const { data: products } = useProducts();

  const selectedClient = (clients ?? []).find((client: any) => client.id === clientId);
  const clientDisplayName = selectedClient
    ? `${selectedClient.prenom ?? ""} ${selectedClient.nom ?? ""}`.trim()
    : "Client non sélectionné";

  const totalAmount = salesLines.reduce((sum, line) => sum + line.quantity * Number(line.price), 0);

  const formatPrice = (value: unknown) => Number(value ?? 0).toFixed(2);

  const handleSalesLineChange = (index: number, field: string, value: any) => {
    const newLines = [...salesLines];

    if (field === "productId") {
      const product = (products ?? []).find((p: any) => p.id === Number(value));
      newLines[index] = {
        ...newLines[index],
        productId: value ? Number(value) : "",
        price: Number(product?.selling_price ?? product?.prix_de_vente ?? product?.price ?? 0),
      };
      setSalesLines(newLines);
      return;
    }

    if (field === "price") return;

    newLines[index] = { ...newLines[index], [field]: value };
    setSalesLines(newLines);
  };

  const addSalesLine = () => {
    setSalesLines([...salesLines, { productId: "", quantity: 1, price: 0 }]);
  };

  const removeSalesLine = (index: number) => {
    if (salesLines.length === 1) return;
    setSalesLines(salesLines.filter((_, i) => i !== index));
  };

  const isFormValid = () => {
    const paymentRefOk = paymentMethod === "ESPECE" || paymentReference.trim().length > 0;
    return (
      clientId !== "" &&
      paymentRefOk &&
      salesLines.every((line) => line.productId !== "" && line.quantity > 0 && line.price > 0)
    );
  };

  const handleSubmit = () => {
    if (!isFormValid()) {
      setError(
        paymentMethod !== "ESPECE" && paymentReference.trim().length === 0
          ? "Veuillez indiquer le numéro de carte ou de chèque."
          : "Veuillez remplir tous les champs obligatoires."
      );
      return;
    }

    setError("");
    setShowConfirm(true);
  };

  const handleConfirm = async () => {
    try {
      setError("");
      setStockError("");
      await createSale.mutateAsync({
        client: clientId ? Number(clientId) : null,
        est_passager: false,
        canal: "BOUTIQUE",
        statut: "CONFIRMEE",
        note: note || undefined,
        date_vente: new Date().toISOString(),
        mode_paiement_choix: paymentMethod,
        lignes: salesLines.map((line) => ({
          produit: Number(line.productId),
          variante: null,
          quantite: line.quantity,
          prix_unitaire: line.price,
        })),
      } as any);
      onClose();
    } catch (e: any) {
      console.error("Erreur lors de la création de vente:", e);
      const data = e?.response?.data;
      console.error("Données d'erreur:", data);
      
      // Extraire le message d'erreur depuis toutes les formes possibles du backend
      const raw =
        data?.message ||
        data?.detail ||
        data?.error ||
        (Array.isArray(data?.non_field_errors) ? data.non_field_errors[0] : null) ||
        (typeof data === "string" ? data : null) ||
        e?.message ||
        "Erreur lors de la création";

      console.error("Message d'erreur extrait:", raw);

      // Détecter si c'est une erreur de stock
      const isStock =
        raw.toLowerCase().includes("stock") ||
        raw.toLowerCase().includes("insuffisant") ||
        raw.toLowerCase().includes("disponible") ||
        raw.toLowerCase().includes("quantit");

      if (isStock) {
        setStockError(raw);
      } else {
        setError(raw);
      }
    } finally {
      setShowConfirm(false);
    }
  };

  return (
    <>
      <Modal onClose={onClose} dark={dark} wide>
      <MHead
        title="Nouvelle vente"
        sub="Créer une transaction de vente"
        icon={<div className="w-10 h-10 bg-[#FFD600] rounded-xl flex items-center justify-center"><ShoppingBag size={18} className="text-black" /></div>}
        onClose={onClose} dark={dark}
      />
      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">

        {/* Client */}
        <div>
          <Lbl dark={dark}>Client <span className="text-[#E24B4A]">*</span></Lbl>
          <div className="relative">
            <select value={clientId} onChange={e => setClientId(e.target.value ? Number(e.target.value) : "")}
              className={`${inpCls(dark)} appearance-none pr-8`}>
              <option value="">Sélectionner un client</option>
              {(clients ?? []).map((client: any) => (
                <option key={client.id} value={client.id}>
                  {client.prenom} {client.nom}
                </option>
              ))}
            </select>
            <ChevronDown size={13} className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none ${dark ? "text-white/40" : "text-black/40"}`} />
          </div>
        </div>

        {/* Mode de paiement */}
        <div>
          <Lbl dark={dark}>Mode de paiement</Lbl>
          <div className="relative">
            <select value={paymentMethod} onChange={e => {
              setPaymentMethod(e.target.value as any);
              if (e.target.value === "ESPECE") setPaymentReference("");
            }}
              className={`${inpCls(dark)} appearance-none pr-8`}>
              <option value="ESPECE">Espèces</option>
              <option value="CARTE_BANCAIRE">Carte bancaire</option>
              <option value="CHEQUE">Chèque</option>
            </select>
            <ChevronDown size={13} className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none ${dark ? "text-white/40" : "text-black/40"}`} />
          </div>
        </div>

        {(paymentMethod === "CARTE_BANCAIRE" || paymentMethod === "CHEQUE") && (
          <div>
            <Lbl dark={dark}>{paymentMethod === "CARTE_BANCAIRE" ? "Numéro de carte" : "Numéro du chèque"} <span className="text-[#E24B4A]">*</span></Lbl>
            <input
              value={paymentReference}
              onChange={e => setPaymentReference(e.target.value)}
              placeholder={paymentMethod === "CARTE_BANCAIRE" ? "4 derniers chiffres ou référence" : "Numéro du chèque"}
              className={inpCls(dark)}
            />
          </div>
        )}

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
            <button onClick={addSalesLine}
              className="text-[11px] font-bold text-[#FFD600] hover:text-yellow-300 transition-colors">
              + Ajouter ligne
            </button>
          </div>
          <div className="space-y-2">
            {salesLines.map((line, i) => (
              <div key={i} className="flex items-center gap-2">
                <div className="relative flex-1">
                  <select value={line.productId || ""}
                    onChange={e => handleSalesLineChange(i, "productId", e.target.value)}
                    className={`${inpCls(dark)} appearance-none pr-8`}>
                    <option value="">Produit...</option>
                    {(products ?? []).map((p: any) => (
                      <option key={p.id} value={p.id}>
                        {p.designation ?? p.nom ?? `Produit #${p.id}`} (prix: {p.selling_price ?? p.prix_de_vente ?? p.price ?? "?"} DT)
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={12} className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none ${dark ? "text-white/40" : "text-black/40"}`} />
                </div>
                <input type="number" min={1} value={line.quantity}
                  onChange={e => handleSalesLineChange(i, "quantity", Number(e.target.value))}
                  className={`w-20 px-3 py-3 text-[13px] rounded-xl border focus:outline-none transition-colors text-center ${
                    dark ? "bg-[#111] border-white/[0.07] text-white focus:border-[#FFD600]/40"
                         : "bg-white border-black/[0.07] text-[#111] focus:border-[#FFD600]/60"
                  }`} />
                {salesLines.length > 1 && (
                  <button onClick={() => removeSalesLine(i)}
                    className="w-9 h-9 rounded-xl border border-[#E24B4A]/20 flex items-center justify-center hover:bg-[#E24B4A]/8 transition-colors flex-shrink-0">
                    <X size={13} className="text-[#E24B4A]" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Total */}
        <div className={`p-4 rounded-xl border ${
          dark ? "bg-white/[0.04] border-white/[0.07]" : "bg-[#f8f8f8] border-black/[0.07]"
        }`}>
          <div className="flex justify-between items-center">
            <span className={`text-[13px] ${dark ? "text-white/60" : "text-[#555]"}`}>Total</span>
            <span style={U} className={`text-[16px] ${dark ? "text-white" : "text-[#111]"}`}>
              {totalAmount.toFixed(2)} DT
            </span>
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
        <button onClick={handleSubmit} disabled={!isFormValid() || createSale.status === "pending"}
          className="flex-1 py-3 rounded-xl bg-[#FFD600] text-black text-[13px] font-bold hover:bg-yellow-300 disabled:opacity-50 flex items-center justify-center gap-2 transition-colors">
          {createSale.status === "pending"
            ? <><span className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />Création...</>
            : <><Plus size={15} />Créer la vente</>}
        </button>
      </MFoot>
    </Modal>

      {/* STOCK ERROR POPUP */}
      <AnimatePresence>
        {stockError && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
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
              {/* header */}
              <div className="px-6 pt-6 pb-4 flex flex-col items-center text-center">
                <div className="w-14 h-14 rounded-2xl bg-[#E24B4A]/10 flex items-center justify-center mb-4">
                  <AlertTriangle size={26} className="text-[#E24B4A]" />
                </div>
                <p className={`text-[17px] font-black tracking-tight mb-1 ${
                  dark ? "text-white" : "text-[#111]"
                }`}>
                  Stock insuffisant
                </p>
                <p className={`text-[13px] leading-relaxed ${
                  dark ? "text-white/50" : "text-[#666]"
                }`}>
                  {stockError}
                </p>
              </div>
              {/* footer */}
              <div className={`px-6 pb-6 pt-2 border-t ${
                dark ? "border-white/[0.07]" : "border-black/[0.06]"
              }`}>
                <button
                  onClick={() => setStockError("")}
                  className="w-full h-11 rounded-xl bg-[#E24B4A] text-white text-[13px] font-bold hover:bg-[#c0392b] transition-colors">
                  Compris
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {showConfirm && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/60 px-4" onClick={() => setShowConfirm(false)}>
          <div className={`w-full max-w-md rounded-3xl shadow-2xl overflow-hidden ${dark ? "bg-[#1a1a1a] text-white" : "bg-white text-[#111]"}`} onClick={(e) => e.stopPropagation()}>
            <div className={`px-6 py-5 border-b ${dark ? "border-white/[0.07]" : "border-black/[0.07]"}`}>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-[#FFD600] rounded-xl flex items-center justify-center">
                  <ShoppingBag size={18} className="text-black" />
                </div>
                <div>
                  <p style={U} className={`text-[15px] ${dark ? "text-white" : "text-[#111]"}`}>Confirmation de vente</p>
                  <p className={`text-[11px] mt-0.5 ${dark ? "text-white/60" : "text-[#333]"}`}>Vérifiez les données avant de confirmer.</p>
                </div>
              </div>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.12em] text-slate-500 mb-2">Client</p>
                <p className={`rounded-2xl border px-4 py-3 ${dark ? "border-white/[0.07] bg-white/5" : "border-black/[0.07] bg-slate-50"}`}>{clientDisplayName}</p>
              </div>

              <div>
                <p className="text-[11px] uppercase tracking-[0.12em] text-slate-500 mb-2">Mode de paiement</p>
                <p className={`rounded-2xl border px-4 py-3 ${dark ? "border-white/[0.07] bg-white/5" : "border-black/[0.07] bg-slate-50"}`}>{paymentMethod === "ESPECE" ? "Espèces" : paymentMethod === "CARTE_BANCAIRE" ? "Carte bancaire" : "Chèque"}</p>
              </div>

              {(paymentMethod === "CARTE_BANCAIRE" || paymentMethod === "CHEQUE") && (
                <div>
                  <p className="text-[11px] uppercase tracking-[0.12em] text-slate-500 mb-2">{paymentMethod === "CARTE_BANCAIRE" ? "Numéro de carte" : "Numéro du chèque"}</p>
                  <p className={`rounded-2xl border px-4 py-3 ${dark ? "border-white/[0.07] bg-white/5" : "border-black/[0.07] bg-slate-50"}`}>{paymentReference || "—"}</p>
                </div>
              )}

              <div>
                <p className="text-[11px] uppercase tracking-[0.12em] text-slate-500 mb-2">Produits</p>
                <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                  {salesLines.map((line, index) => {
                    const product = (products ?? []).find((p: any) => p.id === line.productId);
                    return (
                      <div key={index} className={`rounded-2xl border px-4 py-3 ${dark ? "border-white/[0.07] bg-white/5" : "border-black/[0.07] bg-slate-50"}`}>
                        <div className="flex justify-between text-[13px] font-medium">
                          <span>{product?.designation ?? `Produit #${line.productId}`}</span>
                          <span>{formatPrice(line.quantity * line.price)} DT</span>
                        </div>
                        <div className="mt-2 text-[12px] text-slate-500">Quantité: {line.quantity} · Prix unitaire: {formatPrice(line.price)} DT</div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {note && (
                <div>
                  <p className="text-[11px] uppercase tracking-[0.12em] text-slate-500 mb-2">Note</p>
                  <p className={`rounded-2xl border px-4 py-3 ${dark ? "border-white/[0.07] bg-white/5" : "border-black/[0.07] bg-slate-50"}`}>{note}</p>
                </div>
              )}

              <div className={`rounded-2xl border px-4 py-4 ${dark ? "border-white/[0.07] bg-white/5" : "border-black/[0.07] bg-slate-50"}`}>
                <div className="flex items-center justify-between text-[13px] text-slate-500 mb-1">
                  <span>Total</span>
                  <span>{totalAmount.toFixed(2)} DT</span>
                </div>
              </div>
            </div>

            <div className={`flex gap-3 px-6 py-5 border-t ${dark ? "border-white/[0.07]" : "border-black/[0.07]"}`}>
              <button onClick={() => setShowConfirm(false)}
                className={`flex-1 py-3 rounded-xl border font-bold transition ${dark ? "border-white/[0.07] hover:bg-white/[0.05]" : "border-black/[0.07] hover:bg-slate-100"}`}>Retour</button>
              <button onClick={handleConfirm} disabled={createSale.status === "pending"}
                className="flex-1 py-3 rounded-xl bg-[#FFD600] text-black font-bold hover:bg-yellow-300 disabled:opacity-50">Confirmer</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}