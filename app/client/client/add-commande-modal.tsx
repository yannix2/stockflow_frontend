"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { useCreateCommande, useProducts, useZonesLivraison, type Product, type ZoneLivraison } from "@/hooks/useSales";
import { Plus, X, ShoppingBag, Trash2 } from "lucide-react";


const U: React.CSSProperties = {
  fontFamily: "var(--font-sans, 'Inter', system-ui, sans-serif)",
  letterSpacing: "-0.02em",
  fontWeight: 800,
};

function inpCls(dark: boolean) {
  return `w-full px-4 py-3 text-[13px] rounded-xl border transition-colors focus:outline-none ${
    dark
      ? "bg-[#111] border-white/[0.07] text-white placeholder:text-white/30 focus:border-[#FFD600]/40"
      : "bg-white border-black/[0.07] text-[#111] placeholder:text-black/30 focus:border-[#FFD600]/60"
  }`;
}

function Lbl({ dark, children }: { dark: boolean; children: React.ReactNode }) {
  return (
    <label
      className={`block text-[10px] font-bold uppercase tracking-[0.12em] mb-2 ${dark ? "text-white" : "text-[#111]"}`}
    >
      {children}
    </label>
  );
}

function Modal({ children, onClose, dark }: { children: React.ReactNode; onClose: () => void; dark: boolean }) {
  return (
    <div
      className="fixed inset-0 z-9999 flex items-center justify-center bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-2xl mx-4 rounded-2xl shadow-2xl flex flex-col border ${
          dark ? "bg-[#1a1a1a] border-white/[0.07]" : "bg-white border-black/[0.07]"
        }`}
        style={{ maxHeight: "92vh" }}
      >
        {children}
      </motion.div>
    </div>
  );
}

function MHead({ title, sub, onClose, dark }: { title: string; sub?: string; onClose: () => void; dark: boolean }) {
  return (
    <div
      className={`shrink-0 flex items-center justify-between px-6 py-5 border-b ${
        dark ? "border-white/[0.07]" : "border-black/[0.07]"
      }`}
    >
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-brand-yellow rounded-xl flex items-center justify-center">
          <ShoppingBag size={18} className="text-black" />
        </div>
        <div>
          <p style={U} className={`text-[15px] ${dark ? "text-white" : "text-[#111]"}`}>
            {title}
          </p>
          {sub && <p className={`text-[11px] mt-0.5 ${dark ? "text-white/60" : "text-[#333]"}`}>{sub}</p>}
        </div>
      </div>
      <button
        onClick={onClose}
        className={`w-8 h-8 rounded-xl flex items-center justify-center border transition-colors ${
          dark ? "border-white/[0.07] hover:bg-white/[0.07] text-white/50" : "border-black/[0.07] hover:bg-black/4 text-black/50"
        }`}
      >
        <X size={14} />
      </button>
    </div>
  );
}

function MFoot({ children, dark }: { children: React.ReactNode; dark: boolean }) {
  return <div className={`shrink-0 flex gap-3 px-6 py-4 border-t ${dark ? "border-white/[0.07]" : "border-black/[0.07]"}`}>{children}</div>;
}

function CancelBtn({ onClick, dark }: { onClick: () => void; dark: boolean }) {
  return (
    <button
      onClick={onClick}
      className={`flex-1 py-3 rounded-xl border text-[13px] font-bold transition-colors ${
        dark
          ? "border-[#E24B4A]/25 text-white hover:bg-[#E24B4A]/10 hover:text-[#E24B4A] hover:border-[#E24B4A]/40"
          : "border-[#E24B4A]/20 text-[#111] hover:bg-[#E24B4A]/8 hover:text-[#E24B4A] hover:border-[#E24B4A]/35"
      }`}
    >
      Annuler
    </button>
  );
}

type Ligne = { produitId: number | ""; quantite: number; prix_unitaire: number };


export default function AddCommandeModal({ dark, onClose }: { dark: boolean; onClose: () => void }) {
  const createCommande = useCreateCommande();
  const { data: products = [] } = useProducts();
  const { data: zones = [] } = useZonesLivraison();

  const [paymentMethod, setPaymentMethod] = useState<"en_ligne" | "livraison">("en_ligne");

  const [lignes, setLignes] = useState<Ligne[]>([{ produitId: "", quantite: 1, prix_unitaire: 0 }]);

  const computedTotal = useMemo(() => {
    return lignes.reduce((sum, l) => {
      const q = Number(l.quantite || 0);
      const p = Number(l.prix_unitaire || 0);
      return sum + q * p;
    }, 0);
  }, [lignes]);

  const [rueLivraison, setRueLivraison] = useState("");
  const [villeLivraison, setVilleLivraison] = useState("");
  const [codePostalLivraison, setCodePostalLivraison] = useState("");
  const [gouvernoratLivraison, setGouvernoratLivraison] = useState("");

  // Détection automatique de la zone selon ville ou gouvernorat
  const detectedZone = useMemo(() => {
    const search = (villeLivraison || gouvernoratLivraison).trim().toLowerCase();
    if (!search) return null;
    return (zones as ZoneLivraison[]).find((z) =>
      z.villes_couvertes
        .split(",")
        .map((v) => v.trim().toLowerCase())
        .some((v) => v === search || search.includes(v) || v.includes(search))
    ) ?? null;
  }, [villeLivraison, gouvernoratLivraison, zones]);

  const fraisLivraison = detectedZone ? Number(detectedZone.frais_base) : 0;
  const totalAvecFrais = computedTotal + fraisLivraison;

  const [samePaymentAddress, setSamePaymentAddress] = useState(true);
  const [ruePaiement, setRuePaiement] = useState("");
  const [villePaiement, setVillePaiement] = useState("");
  const [codePostalPaiement, setCodePostalPaiement] = useState("");
  const [gouvernoratPaiement, setGouvernoratPaiement] = useState("");

  const [error, setError] = useState("");
  const [confirmError, setConfirmError] = useState("");
  const [showConfirm, setShowConfirm] = useState(false);

  const livraisonComplete =
    rueLivraison.trim() !== "" &&
    villeLivraison.trim() !== "" &&
    codePostalLivraison.trim() !== "" &&
    gouvernoratLivraison.trim() !== "";

  const isValid =
    computedTotal > 0 &&
    lignes.length > 0 &&
    lignes.every(
      (l) => l.produitId !== "" && Number(l.quantite) > 0 && Number(l.prix_unitaire) >= 0
    ) &&
    livraisonComplete;

  const handleSubmit = () => {
    if (!isValid) {
      setError("Veuillez remplir toutes les lignes de vente et l'adresse de livraison.");
      return;
    }
    setError("");
    setConfirmError("");
    setShowConfirm(true);
  };

  const handleConfirm = async () => {
    try {
      setConfirmError("");

      const payload: any = {
        total: Number(computedTotal.toFixed(3)),
        frais_livraison: Number(fraisLivraison.toFixed(3)),
        mode_paiement: paymentMethod,
        rue_livraison: rueLivraison || undefined,
        ville_livraison: villeLivraison || undefined,
        code_postal_livraison: codePostalLivraison || undefined,
        gouvernorat_livraison: gouvernoratLivraison || undefined,
        rue_paiement: samePaymentAddress ? (rueLivraison || undefined) : (ruePaiement || undefined),
        ville_paiement: samePaymentAddress ? (villeLivraison || undefined) : (villePaiement || undefined),
        code_postal_paiement: samePaymentAddress ? (codePostalLivraison || undefined) : (codePostalPaiement || undefined),
        gouvernorat_paiement: samePaymentAddress ? (gouvernoratLivraison || undefined) : (gouvernoratPaiement || undefined),
        lignes: lignes.map((line) => ({
          produit: line.produitId,
          quantite: Number(line.quantite),
          prix_unitaire: Number(line.prix_unitaire.toFixed(3)),
        })),
      };

      await createCommande.mutateAsync(payload);
      setShowConfirm(false);
      onClose();
    } catch (e: any) {
      const msg =
        e?.response?.data?.detail ||
        e?.response?.data?.message ||
        (typeof e?.response?.data === "object"
          ? JSON.stringify(e?.response?.data)
          : e?.response?.data) ||
        e?.message ||
        "Erreur lors de la création de la commande.";
      setConfirmError(msg);
    }
  };

  const updateLine = (idx: number, patch: Partial<Ligne>) => {
    setLignes((prev) => prev.map((l, i) => (i === idx ? { ...l, ...patch } : l)));
  };

  const removeLine = (idx: number) => {
    setLignes((prev) =>
      prev.filter((_, i) => i !== idx).length === 0
        ? [{ produitId: "", quantite: 1, prix_unitaire: 0 }]
        : prev.filter((_, i) => i !== idx)
    );
  };

  return (
    <>
      <Modal onClose={onClose} dark={dark}>
        <MHead title="Nouvelle commande" sub="Créer une commande client" onClose={onClose} dark={dark} />

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {/* Lignes produits */}
          <div>
            <Lbl dark={dark}>Lignes de vente</Lbl>
            <div className="space-y-3">
              {lignes.map((line, idx) => (
                <div key={idx} className="rounded-2xl border border-black/[0.07] p-4 dark:border-white/[0.07]">
                  <div className="grid gap-3 sm:grid-cols-12 items-end">
                    <div className="sm:col-span-6">
                      <Lbl dark={dark}>Produit</Lbl>
                      <select
                        value={line.produitId}
                        onChange={(e) => {
                          const nextId: number | "" = e.target.value === "" ? "" : Number(e.target.value);
                          const p = (products as Product[]).find((pp) => pp.id === nextId);
                          updateLine(idx, { produitId: nextId, prix_unitaire: p ? Number(p.selling_price || 0) : 0 });
                        }}
                        className={inpCls(dark)}
                      >
                        <option value="">Sélectionner un produit</option>
                        {(products as Product[]).map((p) => (
                          <option key={p.id} value={p.id}>{p.designation}</option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <Lbl dark={dark}>Qté</Lbl>
                      <input
                        type="number" min={1} step={1} value={line.quantite}
                        onChange={(e) => updateLine(idx, { quantite: Number(e.target.value) })}
                        className={inpCls(dark)}
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <Lbl dark={dark}>Prix unitaire</Lbl>
                      <input
                        type="number" min={0} step="0.01" value={line.prix_unitaire}
                        onChange={(e) => updateLine(idx, { prix_unitaire: Number(e.target.value) })}
                        className={inpCls(dark)}
                      />
                    </div>
                    <div className="sm:col-span-1 flex justify-center">
                      <button
                        type="button" onClick={() => removeLine(idx)}
                        className={`mt-5.5 w-9 h-9 rounded-xl border transition-colors flex items-center justify-center ${
                          dark ? "border-white/[0.07] hover:bg-white/7 text-white/70" : "border-black/[0.07] hover:bg-black/4 text-black/60"
                        }`}
                        disabled={lignes.length <= 1}
                        style={{ opacity: lignes.length <= 1 ? 0.45 : 1 }}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
              <button
                type="button"
                onClick={() => setLignes((prev) => [...prev, { produitId: "", quantite: 1, prix_unitaire: 0 }])}
                className={`w-full rounded-2xl border px-4 py-3 text-[13px] font-bold transition-colors flex items-center justify-center gap-2 ${
                  dark ? "border-white/[0.07] hover:bg-white/6 text-white/80" : "border-black/[0.07] hover:bg-black/3 text-black/70"
                }`}
              >
                <Plus size={16} /> Ajouter une ligne
              </button>
            </div>
          </div>

          {/* Mode paiement */}
          <div>
            <Lbl dark={dark}>Mode de paiement</Lbl>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as any)}
              className={`${inpCls(dark)} appearance-none`}
            >
              <option value="en_ligne">Paiement en ligne</option>
              <option value="livraison">Paiement à la livraison</option>
            </select>
          </div>

          {/* Totaux */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Lbl dark={dark}>Sous-total produits</Lbl>
              <div className={`rounded-2xl border px-4 py-3 ${dark ? "border-white/[0.07] bg-white/5" : "border-black/[0.07] bg-slate-50"}`}>
                <p style={U} className={`text-[18px] ${dark ? "text-white/70" : "text-[#555]"}`}>
                  {computedTotal.toFixed(2)} DT
                </p>
              </div>
            </div>
            <div>
              <Lbl dark={dark}>Total avec frais de livraison</Lbl>
              <div className={`rounded-2xl border px-4 py-3 ${dark ? "border-[#FFD600]/30 bg-[#FFD600]/5" : "border-[#FFD600]/50 bg-[#fffbe6]"}`}>
                <p style={U} className={`text-[18px] ${dark ? "text-[#FFD600]" : "text-[#111]"}`}>
                  {totalAvecFrais.toFixed(2)} DT
                  {fraisLivraison > 0 && (
                    <span className={`ml-2 text-[12px] font-normal ${dark ? "text-white/40" : "text-[#888]"}`}>
                      (+{fraisLivraison.toFixed(2)} DT livraison)
                    </span>
                  )}
                </p>
              </div>
            </div>
          </div>

          {/* Adresse livraison */}
          <div className="rounded-3xl border px-4 py-4 dark:border-white/[0.07]">
            <p className={`text-[11px] uppercase tracking-[0.12em] mb-3 ${dark ? "text-white/50" : "text-slate-500"}`}>Adresse de livraison</p>
            <div className="space-y-3">
              <div>
                <Lbl dark={dark}>Rue</Lbl>
                <input value={rueLivraison} onChange={(e) => setRueLivraison(e.target.value)} placeholder="Rue de livraison" className={inpCls(dark)} />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Lbl dark={dark}>Ville</Lbl>
                  <input value={villeLivraison} onChange={(e) => setVilleLivraison(e.target.value)} placeholder="Ville" className={inpCls(dark)} />
                  {detectedZone && (
                    <p className="mt-1.5 text-[11px] text-green-600 font-medium">
                      ✓ Zone détectée : {detectedZone.nom} — {Number(detectedZone.frais_base).toFixed(2)} DT
                    </p>
                  )}
                  {villeLivraison.trim() && !detectedZone && (
                    <p className="mt-1.5 text-[11px] text-orange-500 font-medium">
                      Aucune zone trouvée pour cette ville
                    </p>
                  )}
                </div>
                <div>
                  <Lbl dark={dark}>Code postal</Lbl>
                  <input value={codePostalLivraison} onChange={(e) => setCodePostalLivraison(e.target.value)} placeholder="Code postal" className={inpCls(dark)} />
                </div>
              </div>
              <div>
                <Lbl dark={dark}>Gouvernorat</Lbl>
                <input value={gouvernoratLivraison} onChange={(e) => setGouvernoratLivraison(e.target.value)} placeholder="Gouvernorat" className={inpCls(dark)} />
              </div>
            </div>
          </div>

          {/* Adresse paiement */}
          <div className="rounded-3xl border px-4 py-4 dark:border-white/[0.07]">
            <div className="flex items-center justify-between gap-4">
              <p className={`text-[11px] uppercase tracking-[0.12em] ${dark ? "text-white/50" : "text-slate-500"}`}>Adresse de paiement</p>
              <label className={`flex items-center gap-2 text-sm ${dark ? "text-white/70" : "text-slate-700"}`}>
                <input type="checkbox" checked={samePaymentAddress} onChange={(e) => setSamePaymentAddress(e.target.checked)} />
                Même que livraison
              </label>
            </div>
            {!samePaymentAddress && (
              <div className="mt-4 space-y-3">
                <div>
                  <Lbl dark={dark}>Rue</Lbl>
                  <input value={ruePaiement} onChange={(e) => setRuePaiement(e.target.value)} placeholder="Rue de paiement" className={inpCls(dark)} />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Lbl dark={dark}>Ville</Lbl>
                    <input value={villePaiement} onChange={(e) => setVillePaiement(e.target.value)} placeholder="Ville" className={inpCls(dark)} />
                  </div>
                  <div>
                    <Lbl dark={dark}>Code postal</Lbl>
                    <input value={codePostalPaiement} onChange={(e) => setCodePostalPaiement(e.target.value)} placeholder="Code postal" className={inpCls(dark)} />
                  </div>
                </div>
                <div>
                  <Lbl dark={dark}>Gouvernorat</Lbl>
                  <input value={gouvernoratPaiement} onChange={(e) => setGouvernoratPaiement(e.target.value)} placeholder="Gouvernorat" className={inpCls(dark)} />
                </div>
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
          <button
            onClick={handleSubmit}
            disabled={!isValid || createCommande.status === "pending"}
            className="flex-1 py-3 rounded-xl bg-brand-yellow text-black text-[13px] font-bold hover:bg-yellow-300 disabled:opacity-50 flex items-center justify-center gap-2 transition-colors"
          >
            {createCommande.status === "pending" ? (
              <><span className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />Création...</>
            ) : (
              <><Plus size={15} />Créer la commande</>
            )}
          </button>
        </MFoot>
      </Modal>

      {showConfirm && (
        <div
          className="fixed inset-0 z-10000 flex items-center justify-center bg-black/60 px-4"
          onClick={() => setShowConfirm(false)}
        >
          <div
            className={`w-full max-w-md rounded-3xl shadow-2xl overflow-hidden ${dark ? "bg-[#1a1a1a] text-white" : "bg-white text-[#111]"}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={`px-6 py-5 border-b ${dark ? "border-white/[0.07]" : "border-black/[0.07]"}`}>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-brand-yellow rounded-xl flex items-center justify-center">
                  <ShoppingBag size={18} className="text-black" />
                </div>
                <div>
                  <p style={U} className={`text-[15px] ${dark ? "text-white" : "text-[#111]"}`}>Confirmation de commande</p>
                  <p className={`text-[11px] mt-0.5 ${dark ? "text-white/60" : "text-[#333]"}`}>Vérifiez les informations avant de confirmer.</p>
                </div>
              </div>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.12em] text-slate-500 mb-2">Sous-total produits</p>
                <p className={`rounded-2xl border px-4 py-3 ${dark ? "border-white/[0.07] bg-white/5" : "border-black/[0.07] bg-slate-50"}`}>
                  {computedTotal.toFixed(2)} DT
                </p>
              </div>
              {fraisLivraison > 0 && (
                <div>
                  <p className="text-[11px] uppercase tracking-[0.12em] text-slate-500 mb-2">Frais de livraison ({detectedZone?.nom})</p>
                  <p className={`rounded-2xl border px-4 py-3 ${dark ? "border-white/[0.07] bg-white/5" : "border-black/[0.07] bg-slate-50"}`}>
                    {fraisLivraison.toFixed(2)} DT
                  </p>
                </div>
              )}
              <div>
                <p className="text-[11px] uppercase tracking-[0.12em] text-slate-500 mb-2">Total avec frais</p>
                <p className={`rounded-2xl border px-4 py-3 font-bold ${dark ? "border-[#FFD600]/30 bg-[#FFD600]/5 text-[#FFD600]" : "border-[#FFD600]/50 bg-[#fffbe6] text-[#111]"}`}>
                  {totalAvecFrais.toFixed(2)} DT
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-[0.12em] text-slate-500 mb-2">Mode de paiement</p>
                <p className={`rounded-2xl border px-4 py-3 ${dark ? "border-white/[0.07] bg-white/5" : "border-black/[0.07] bg-slate-50"}`}>
                  {paymentMethod === "en_ligne" ? "Paiement en ligne" : "Paiement à la livraison"}
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-[0.12em] text-slate-500 mb-2">Adresse de livraison</p>
                <p className={`rounded-2xl border px-4 py-3 ${dark ? "border-white/[0.07] bg-white/5" : "border-black/[0.07] bg-slate-50"}`}>
                  {[rueLivraison, villeLivraison, codePostalLivraison, gouvernoratLivraison].filter(Boolean).join(" • ")}
                </p>
              </div>

              {confirmError && (
                <div className="px-4 py-3 bg-[#E24B4A]/10 border border-[#E24B4A]/20 rounded-xl">
                  <p className="text-[12px] text-[#E24B4A] font-medium">{confirmError}</p>
                </div>
              )}
            </div>

            <div className={`flex gap-3 px-6 py-5 border-t ${dark ? "border-white/[0.07]" : "border-black/[0.07]"}`}>
              <button
                onClick={() => setShowConfirm(false)}
                className={`flex-1 py-3 rounded-xl border font-bold transition ${dark ? "border-white/[0.07] hover:bg-white/5" : "border-black/[0.07] hover:bg-slate-100"}`}
              >
                Retour
              </button>
              <button
                onClick={handleConfirm}
                disabled={createCommande.status === "pending"}
                className="flex-1 py-3 rounded-xl bg-brand-yellow text-black font-bold hover:bg-yellow-300 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {createCommande.status === "pending" ? (
                  <><span className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />Enregistrement...</>
                ) : "Confirmer"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
