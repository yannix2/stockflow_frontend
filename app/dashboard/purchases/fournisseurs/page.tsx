"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import { useDarkMode } from "@/hooks/useDarkMode";
import { useCurrentUser } from "@/hooks/useAuth";
import { useSuppliers, useCreateSupplier, useUpdateSupplier, useUsersFournisseurDispo, useProducts } from "@/hooks/usePurchases";
import {
  Building2, Plus, X, Search, Phone, Mail, MapPin,
  Pencil, Users, CheckCircle, Copy, Check,
} from "lucide-react";

const U: React.CSSProperties = {
  fontFamily: "'Syne', 'Space Grotesk', var(--font-sans, system-ui, sans-serif)",
  letterSpacing: "-0.04em",
  fontWeight: 800,
};

function inpCls(dark: boolean) {
  return `w-full px-4 py-3 text-[13px] rounded-xl border transition-colors focus:outline-none ${
    dark
      ? "bg-[#111] border-white/[0.07] text-white placeholder:text-white/40 focus:border-[#FFD600]/40"
      : "bg-white border-black/[0.07] text-[#111] placeholder:text-[#111]/40 focus:border-[#FFD600]/60"
  }`;
}

function Lbl({ dark, children }: { dark: boolean; children: React.ReactNode }) {
  return (
    <label className={`block text-[10px] font-bold uppercase tracking-[0.12em] mb-2 ${
      dark ? "text-white/60" : "text-[#111]/50"
    }`}>
      {children}
    </label>
  );
}

function Modal({ children, onClose, dark }: {
  children: React.ReactNode; onClose: () => void; dark: boolean;
}) {
  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        onClick={e => e.stopPropagation()}
        className={`w-full max-w-lg mx-4 rounded-2xl shadow-2xl flex flex-col overflow-hidden border ${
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

function MHead({ title, sub, onClose, dark }: {
  title: string; sub?: string; onClose: () => void; dark: boolean;
}) {
  return (
    <div className={`flex-shrink-0 flex items-center justify-between px-6 py-5 border-b ${
      dark ? "border-white/[0.07]" : "border-black/[0.07]"
    }`}>
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-[#FFD600] rounded-xl flex items-center justify-center">
          <Building2 size={18} className="text-black" />
        </div>
        <div>
          <p style={U} className={`text-[15px] ${dark ? "text-white" : "text-[#111]"}`}>{title}</p>
          {sub && (
            <p className={`text-[11px] mt-0.5 font-medium ${dark ? "text-white/50" : "text-[#111]/40"}`}>
              {sub}
            </p>
          )}
        </div>
      </div>
      <button
        onClick={onClose}
        className={`w-8 h-8 rounded-xl flex items-center justify-center border transition-colors ${
          dark
            ? "border-white/[0.07] hover:bg-white/[0.07] text-white"
            : "border-black/[0.07] hover:bg-black/[0.04] text-[#111]"
        }`}
      >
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
    <button
      onClick={onClick}
      className={`flex-1 py-3 rounded-xl border text-[13px] font-bold transition-colors ${
        dark
          ? "border-white/[0.07] text-white hover:bg-white/[0.05]"
          : "border-black/[0.07] text-[#111] hover:bg-black/[0.03]"
      }`}
    >
      Annuler
    </button>
  );
}

/* ══════════════════════════════════════════════════════════════
   SUPPLIER DIALOG
══════════════════════════════════════════════════════════════ */
function SupplierDialog({ onClose, defaultValues, supplierId, dark }: {
  onClose: () => void;
  defaultValues?: any;
  supplierId?: number;
  dark: boolean;
}) {
  const createSupplier = useCreateSupplier();
  const updateSupplier = supplierId ? useUpdateSupplier(supplierId) : null;
  const { data: users, isLoading: usersLoading } = useUsersFournisseurDispo();

  const [form, setForm] = useState({
    nom:               defaultValues?.nom               ?? "",
    telephone:         defaultValues?.telephone         ?? "",
    telephone2:        defaultValues?.telephone2        ?? "",
    email:             defaultValues?.email             ?? "",
    adresse:           defaultValues?.adresse           ?? "",
    matricule_fiscale: defaultValues?.matricule_fiscale ?? "",
    registre_commerce: defaultValues?.registre_commerce ?? "",
    banque:            defaultValues?.banque            ?? "",
    rib:               defaultValues?.rib               ?? "",
    is_active:         defaultValues?.is_active         ?? true,
    compte_user_id:    "" as string,
    produits:          (defaultValues?.produits ?? []) as number[],
    produit_search:    "",
  });

  const [error, setError]     = useState("");
  const [success, setSuccess] = useState(false);
  const [copied, setCopied]   = useState(false);

  const { data: allProducts } = useProducts(form.produit_search);
  const selectedUser = users?.find((u: any) => String(u.id) === String(form.compte_user_id));

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setForm(p => ({ ...p, [e.target.name]: e.target.value }));
    setError("");
  }

  function toggleProduit(id: number) {
    setForm(p => ({
      ...p,
      produits: p.produits.includes(id)
        ? p.produits.filter(i => i !== id)
        : [...p.produits, id],
    }));
  }

  async function handleSubmit() {
    if (!form.nom.trim()) { setError("Le nom du fournisseur est obligatoire."); return; }
    if (!supplierId && !form.compte_user_id) {
      setError("Sélectionnez un compte fournisseur.");
      return;
    }

    try {
      const base = {
        nom:               form.nom,
        telephone:         form.telephone,
        telephone2:        form.telephone2,
        email:             form.email,
        adresse:           form.adresse,
        matricule_fiscale: form.matricule_fiscale,
        registre_commerce: form.registre_commerce,
        banque:            form.banque,
        rib:               form.rib,
        is_active:         form.is_active,
        produits:          form.produits,
      };

      if (supplierId && updateSupplier) {
        await updateSupplier.mutateAsync(base);
        onClose();
      } else {
        await createSupplier.mutateAsync({ ...base, compte_user_id: form.compte_user_id });
        setSuccess(true);
      }
    } catch (err: any) {
      const msg = err?.response?.data ?? err;
      setError(typeof msg === "string" ? msg : JSON.stringify(msg));
    }
  }

  function handleCopy() {
    if (selectedUser?.email) {
      navigator.clipboard.writeText(selectedUser.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  }

  const isPending = createSupplier.isPending || (updateSupplier?.isPending ?? false);
  const txtMain   = dark ? "text-white"    : "text-[#111]";
  const txtMut    = dark ? "text-white/50" : "text-[#111]/50";

  /* ── Écran succès ── */
  if (success) {
    return (
      <Modal onClose={onClose} dark={dark}>
        <MHead title="Fournisseur créé !" sub="Compte associé avec succès" onClose={onClose} dark={dark} />
        <div className="flex-1 px-6 py-8 flex flex-col items-center gap-5 text-center overflow-y-auto">
          <motion.div
            initial={{ scale: 0 }} animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 200, damping: 15 }}
            className="w-20 h-20 bg-[#FFD600] rounded-2xl flex items-center justify-center shadow-lg"
          >
            <CheckCircle size={36} className="text-black" />
          </motion.div>
          <div>
            <p style={U} className={`text-[18px] ${txtMain}`}>{form.nom}</p>
            <p className={`text-[12px] mt-1 font-medium ${txtMut}`}>Fournisseur enregistré avec succès</p>
          </div>
          {selectedUser && (
            <div className={`w-full rounded-2xl border p-5 space-y-4 text-left ${
              dark ? "bg-[#111] border-white/[0.07]" : "bg-[#f8f8f8] border-black/[0.07]"
            }`}>
              <div className="flex items-center gap-2 mb-1">
                <Users size={13} className="text-[#FFD600]" />
                <p className={`text-[10px] uppercase tracking-[0.14em] font-bold ${txtMut}`}>Compte associé</p>
              </div>
              <div className={`flex justify-between items-center pb-3 border-b ${
                dark ? "border-white/[0.05]" : "border-black/[0.05]"
              }`}>
                <span className={`text-[12px] font-medium ${txtMut}`}>Nom</span>
                <span className={`text-[12px] font-semibold ${txtMain}`}>
                  {selectedUser.prenom} {selectedUser.nom}
                </span>
              </div>
              <div className="flex justify-between items-center gap-3">
                <span className={`text-[12px] font-medium ${txtMut}`}>Email</span>
                <div className="flex items-center gap-2">
                  <span className={`text-[12px] font-mono font-semibold ${txtMain}`}>{selectedUser.email}</span>
                  <button onClick={handleCopy}
                    className={`w-7 h-7 rounded-lg flex items-center justify-center border transition-all ${
                      copied
                        ? "bg-[#FFD600] border-[#FFD600] text-black"
                        : dark
                          ? "border-white/[0.12] text-white/60 hover:bg-white/[0.08]"
                          : "border-black/[0.10] text-[#111]/50 hover:bg-black/[0.04]"
                    }`}>
                    {copied ? <Check size={12} /> : <Copy size={12} />}
                  </button>
                </div>
              </div>
            </div>
          )}
          {form.produits.length > 0 && (
            <div className={`w-full rounded-2xl border p-4 text-left space-y-2 ${
              dark ? "bg-[#111] border-white/[0.07]" : "bg-[#f8f8f8] border-black/[0.07]"
            }`}>
              <p className={`text-[10px] uppercase tracking-[0.14em] font-bold ${txtMut}`}>
                Produits associés ({form.produits.length})
              </p>
              <div className="flex flex-wrap gap-1.5">
                {form.produits.map(id => {
                  const p = allProducts?.find((pr: any) => pr.id === id);
                  return p ? (
                    <span key={id} className={`text-[10px] font-semibold px-2.5 py-1 rounded-full border ${
                      dark
                        ? "bg-[#FFD600]/10 border-[#FFD600]/30 text-[#FFD600]"
                        : "bg-[#FFFDF0] border-[#FFD600]/40 text-[#111]"
                    }`}>
                      {p.designation}
                    </span>
                  ) : null;
                })}
              </div>
            </div>
          )}
          <div className="flex items-start gap-3 px-4 py-3 bg-[#FFD600]/10 border border-[#FFD600]/25 rounded-xl w-full text-left">
            <span className="text-[#FFD600] text-base flex-shrink-0 mt-0.5">ℹ️</span>
            <p className={`text-[11px] font-semibold leading-relaxed ${txtMut}`}>
              Ce compte peut désormais accéder au portail fournisseur avec ses identifiants existants.
            </p>
          </div>
        </div>
        <MFoot dark={dark}>
          <button onClick={onClose}
            className="flex-1 py-3 rounded-xl bg-[#FFD600] text-black text-[13px] font-bold hover:bg-yellow-300 active:scale-[0.98] transition-all">
            Terminé
          </button>
        </MFoot>
      </Modal>
    );
  }

  /* ── Formulaire ── */
  return (
    <Modal onClose={onClose} dark={dark}>
      <MHead
        title={supplierId ? "Modifier le fournisseur" : "Nouveau fournisseur"}
        sub={supplierId ? "Informations du fournisseur" : "Profil + compte d'accès fournisseur"}
        onClose={onClose} dark={dark}
      />

      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">

        {/* ── Bloc compte (création uniquement) ── */}
        {!supplierId && (
          <div className={`rounded-2xl border p-4 space-y-3 ${
            dark ? "bg-[#FFD600]/[0.05] border-[#FFD600]/20" : "bg-[#FFFDF0] border-[#FFD600]/35"
          }`}>
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 bg-[#FFD600] rounded-lg flex items-center justify-center flex-shrink-0">
                <Users size={13} className="text-black" />
              </div>
              <div>
                <p style={U} className={`text-[12px] ${txtMain}`}>Compte d'accès</p>
                <p className={`text-[10px] font-medium ${txtMut}`}>
                  Sélectionnez un utilisateur de type fournisseur
                </p>
              </div>
            </div>

            {usersLoading && (
              <div className="flex items-center gap-2 py-2">
                <span className="w-4 h-4 border-2 border-[#FFD600] border-t-transparent rounded-full animate-spin" />
                <span className={`text-[12px] ${txtMut}`}>Chargement des comptes...</span>
              </div>
            )}

            {!usersLoading && (!users || users.length === 0) && (
              <div className={`px-4 py-3 rounded-xl border text-[12px] font-medium ${
                dark
                  ? "bg-white/[0.03] border-white/[0.07] text-white/40"
                  : "bg-black/[0.02] border-black/[0.06] text-[#111]/40"
              }`}>
                Aucun compte fournisseur disponible sans association.
              </div>
            )}

            {!usersLoading && users && users.length > 0 && (
              <div>
                <Lbl dark={dark}>Compte utilisateur <span className="text-[#E24B4A]">*</span></Lbl>
                <div className="relative">
                  <select
                    value={form.compte_user_id}
                    onChange={e => { setForm(p => ({ ...p, compte_user_id: e.target.value })); setError(""); }}
                    className={`w-full px-4 py-3 pr-10 text-[13px] rounded-xl border transition-colors focus:outline-none appearance-none cursor-pointer ${
                      dark
                        ? "bg-[#111] border-white/[0.07] text-white focus:border-[#FFD600]/40"
                        : "bg-white border-black/[0.07] text-[#111] focus:border-[#FFD600]/60"
                    } ${!form.compte_user_id ? (dark ? "text-white/40" : "text-[#111]/40") : ""}`}
                  >
                    <option value="" disabled>Sélectionner un compte...</option>
                    {users.map((u: any) => (
                      <option key={u.id} value={u.id}>
                        {u.prenom} {u.nom} — {u.email}
                      </option>
                    ))}
                  </select>
                  <div className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none ${txtMut}`}>
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                      <path d="M2 4l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </div>
                </div>
                {selectedUser && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}
                    className={`mt-2 px-4 py-2.5 rounded-xl flex items-center gap-3 border ${
                      dark ? "bg-white/[0.04] border-white/[0.06]" : "bg-black/[0.03] border-black/[0.06]"
                    }`}
                  >
                    <div className="w-7 h-7 bg-[#FFD600] rounded-lg flex items-center justify-center flex-shrink-0 text-[10px] font-black text-black">
                      {selectedUser.prenom?.[0]}{selectedUser.nom?.[0]}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className={`text-[12px] font-bold truncate ${txtMain}`}>
                        {selectedUser.prenom} {selectedUser.nom}
                      </p>
                      <p className={`text-[10px] font-medium truncate ${txtMut}`}>{selectedUser.email}</p>
                    </div>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#FFD600]/20 text-[#FFD600] font-bold border border-[#FFD600]/30 flex-shrink-0">
                      FOURNISSEUR
                    </span>
                  </motion.div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Séparateur */}
        {!supplierId && (
          <div className="flex items-center gap-3">
            <div className={`flex-1 h-px ${dark ? "bg-white/[0.06]" : "bg-black/[0.06]"}`} />
            <span className={`text-[10px] uppercase tracking-[0.12em] font-bold ${txtMut}`}>
              Informations fournisseur
            </span>
            <div className={`flex-1 h-px ${dark ? "bg-white/[0.06]" : "bg-black/[0.06]"}`} />
          </div>
        )}

        {/* Nom */}
        <div>
          <Lbl dark={dark}>Nom <span className="text-[#E24B4A]">*</span></Lbl>
          <input name="nom" value={form.nom} onChange={handleChange}
            placeholder="Nom du fournisseur" className={inpCls(dark)} />
        </div>

        {/* Téléphones */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Lbl dark={dark}>Téléphone</Lbl>
            <input name="telephone" value={form.telephone} onChange={handleChange} className={inpCls(dark)} />
          </div>
          <div>
            <Lbl dark={dark}>Téléphone 2</Lbl>
            <input name="telephone2" value={form.telephone2} onChange={handleChange} className={inpCls(dark)} />
          </div>
        </div>

        {/* Email entreprise */}
        <div>
          <Lbl dark={dark}>Email entreprise</Lbl>
          <input name="email" value={form.email} onChange={handleChange} className={inpCls(dark)} />
        </div>

        {/* Adresse */}
        <div>
          <Lbl dark={dark}>Adresse</Lbl>
          <input name="adresse" value={form.adresse} onChange={handleChange} className={inpCls(dark)} />
        </div>

        {/* Matricule + Registre */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Lbl dark={dark}>Matricule fiscale</Lbl>
            <input name="matricule_fiscale" value={form.matricule_fiscale} onChange={handleChange} className={inpCls(dark)} />
          </div>
          <div>
            <Lbl dark={dark}>Registre de commerce</Lbl>
            <input name="registre_commerce" value={form.registre_commerce} onChange={handleChange} className={inpCls(dark)} />
          </div>
        </div>

        {/* Banque + RIB */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Lbl dark={dark}>Banque</Lbl>
            <input name="banque" value={form.banque} onChange={handleChange} className={inpCls(dark)} />
          </div>
          <div>
            <Lbl dark={dark}>RIB</Lbl>
            <input name="rib" value={form.rib} onChange={handleChange} className={inpCls(dark)} />
          </div>
        </div>

        {/* ── Produits achetés ── */}
        <div className={`rounded-2xl border p-4 space-y-3 ${
          dark ? "bg-white/[0.03] border-white/[0.07]" : "bg-[#fafafa] border-black/[0.07]"
        }`}>
          <div className="flex items-center gap-2.5">
            <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${
              dark ? "bg-white/[0.08]" : "bg-[#FFD600]/20"
            }`}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
                className={dark ? "text-[#FFD600]" : "text-[#111]"}>
                <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/>
                <line x1="3" y1="6" x2="21" y2="6"/>
                <path d="M16 10a4 4 0 01-8 0"/>
              </svg>
            </div>
            <div className="flex-1">
              <p style={U} className={`text-[12px] ${txtMain}`}>Produits achetés</p>
              <p className={`text-[10px] font-medium ${txtMut}`}>
                Produits que ce fournisseur peut fournir
              </p>
            </div>
            {form.produits.length > 0 && (
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#FFD600] text-black font-black">
                {form.produits.length}
              </span>
            )}
          </div>

          {/* Recherche */}
          <div className="relative">
            <Search size={12} className={`absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${txtMut}`} />
            <input
              type="text"
              placeholder="Rechercher un produit..."
              value={form.produit_search}
              onChange={e => setForm(p => ({ ...p, produit_search: e.target.value }))}
              className={`w-full pl-8 pr-4 py-2.5 text-[12px] rounded-xl border transition-colors focus:outline-none ${
                dark
                  ? "bg-[#111] border-white/[0.07] text-white placeholder:text-white/40 focus:border-[#FFD600]/40"
                  : "bg-white border-black/[0.07] text-[#111] placeholder:text-[#111]/40 focus:border-[#FFD600]/60"
              }`}
            />
          </div>

          {/* Liste produits */}
          {allProducts && allProducts.length > 0 && (
            <div className={`max-h-44 overflow-y-auto rounded-xl border divide-y ${
              dark ? "border-white/[0.07] divide-white/[0.04]" : "border-black/[0.07] divide-black/[0.04]"
            }`}>
              {allProducts.map((p: any) => {
                const selected = form.produits.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => toggleProduit(p.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-left transition-colors ${
                      selected
                        ? dark ? "bg-[#FFD600]/10" : "bg-[#FFFDF0]"
                        : dark ? "hover:bg-white/[0.03]" : "hover:bg-black/[0.02]"
                    }`}
                  >
                    <div className={`w-4 h-4 rounded flex items-center justify-center flex-shrink-0 border transition-all ${
                      selected ? "bg-[#FFD600] border-[#FFD600]" : dark ? "border-white/20" : "border-black/20"
                    }`}>
                      {selected && (
                        <svg width="9" height="9" viewBox="0 0 9 9" fill="none">
                          <path d="M1.5 4.5l2 2 4-4" stroke="black" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className={`text-[12px] font-semibold truncate ${
                        selected ? "text-[#FFD600]" : txtMain
                      }`}>
                        {p.designation}
                      </p>
                      <p className={`text-[10px] font-mono truncate ${txtMut}`}>{p.reference}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Tags produits sélectionnés */}
          {form.produits.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {form.produits.map(id => {
                const p = allProducts?.find((pr: any) => pr.id === id);
                if (!p) return null;
                return (
                  <span key={id} className={`flex items-center gap-1.5 text-[10px] font-semibold px-2.5 py-1 rounded-full border ${
                    dark
                      ? "bg-[#FFD600]/10 border-[#FFD600]/30 text-[#FFD600]"
                      : "bg-[#FFFDF0] border-[#FFD600]/40 text-[#111]"
                  }`}>
                    {p.designation}
                    <button
                      type="button"
                      onClick={() => toggleProduit(id)}
                      className="hover:text-[#E24B4A] transition-colors"
                    >
                      <X size={10} />
                    </button>
                  </span>
                );
              })}
            </div>
          )}
        </div>

        {/* Toggle actif */}
        <div className={`flex items-center justify-between p-4 rounded-xl border ${
          dark ? "bg-white/[0.04] border-white/[0.07]" : "bg-[#f8f8f8] border-black/[0.07]"
        }`}>
          <div>
            <p style={U} className={`text-[13px] ${txtMain}`}>Fournisseur actif</p>
            <p className={`text-[11px] mt-0.5 font-medium ${txtMut}`}>Désactiver pour archiver sans supprimer</p>
          </div>
          <button
            onClick={() => setForm(p => ({ ...p, is_active: !p.is_active }))}
            className={`w-11 h-6 rounded-full transition-colors relative flex-shrink-0 ${
              form.is_active ? "bg-[#FFD600]" : dark ? "bg-white/20" : "bg-black/20"
            }`}
          >
            <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${
              form.is_active ? "translate-x-5" : "translate-x-0.5"
            }`} />
          </button>
        </div>

        {/* Erreur */}
        {error && (
          <div className="px-4 py-3 bg-[#E24B4A]/10 border border-[#E24B4A]/20 rounded-xl">
            <p className="text-[12px] text-[#E24B4A] font-semibold">{error}</p>
          </div>
        )}
      </div>

      <MFoot dark={dark}>
        <CancelBtn onClick={onClose} dark={dark} />
        <button
          onClick={handleSubmit}
          disabled={isPending}
          className="flex-1 py-3 rounded-xl bg-[#FFD600] text-black text-[13px] font-bold hover:bg-yellow-300 disabled:opacity-50 flex items-center justify-center gap-2 transition-colors active:scale-[0.98]"
        >
          {isPending ? (
            <>
              <span className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
              Sauvegarde...
            </>
          ) : supplierId ? "Sauvegarder" : <><Plus size={15} />Créer le fournisseur</>}
        </button>
      </MFoot>
    </Modal>
  );
}

/* ══════════════════════════════════════════════════════════════
   PAGE PRINCIPALE
══════════════════════════════════════════════════════════════ */
export default function FournisseursPage() {
  const dark           = useDarkMode();
  const { data: user } = useCurrentUser();
  const isCEO          = user?.role === "COMPANY_CEO";

  const { data: suppliers, isLoading } = useSuppliers();
  const [search, setSearch]         = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [editing, setEditing]       = useState<any>(null);

  const filtered = (suppliers ?? []).filter((s: any) =>
    s.nom.toLowerCase().includes(search.toLowerCase()) ||
    s.code?.toLowerCase().includes(search.toLowerCase()) ||
    (s.email ?? "").toLowerCase().includes(search.toLowerCase())
  );

  const total    = suppliers?.length ?? 0;
  const actifs   = (suppliers ?? []).filter((s: any) =>  s.is_active).length;
  const inactifs = (suppliers ?? []).filter((s: any) => !s.is_active).length;

  const txtMain = dark ? "text-white"    : "text-[#111]";
  const txtMut  = dark ? "text-white/50" : "text-[#111]/50";
  const cardBg  = dark
    ? "bg-[#1a1a1a] border border-white/[0.07]"
    : "bg-white border border-black/[0.07] shadow-sm";
  const divider = dark ? "border-white/[0.07]" : "border-black/[0.07]";
  const rowHov  = dark ? "hover:bg-white/[0.04]" : "hover:bg-[#FFFDF0]";

  const kpis = [
    { label: "Total fournisseurs", value: total,    sub: "enregistrés",         icon: Building2,   accent: true,  alert: false },
    { label: "Actifs",             value: actifs,   sub: "fournisseurs actifs", icon: CheckCircle, accent: false, alert: false },
    { label: "Inactifs",           value: inactifs, sub: "archivés",            icon: Users,       accent: false, alert: inactifs > 0 },
  ];

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}
      className="space-y-5">

      {showCreate && typeof window !== "undefined" && createPortal(
        <SupplierDialog onClose={() => setShowCreate(false)} dark={dark} />, document.body
      )}
      {editing && typeof window !== "undefined" && createPortal(
        <SupplierDialog supplierId={editing.id} defaultValues={editing}
          onClose={() => setEditing(null)} dark={dark} />, document.body
      )}

      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Building2 size={18} className="text-[#FFD600]" />
            <h1 style={U} className={`text-[22px] ${txtMain}`}>Fournisseurs</h1>
          </div>
          <p className={`text-[13px] mt-0.5 font-medium ${txtMut}`}>
            {isCEO ? "Gestion des fournisseurs" : "Liste des fournisseurs disponibles"}
          </p>
        </div>
        {isCEO && (
          <button onClick={() => setShowCreate(true)}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FFD600] text-black text-[13px] font-bold hover:bg-yellow-300 active:scale-[0.98] transition-all">
            <Plus size={15} />Nouveau fournisseur
          </button>
        )}
      </div>

      {/* ── KPI Cards ── */}
      <div className="grid grid-cols-3 gap-3">
        {kpis.map(({ label, value, sub, icon: Icon, accent, alert }, i) => (
          <motion.div key={label}
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.07, duration: 0.4 }}
            className={`rounded-2xl p-5 flex flex-col gap-3 relative overflow-hidden ${
              accent
                ? "bg-[#FFD600]"
                : alert
                  ? dark ? "bg-[#E24B4A]/10 border border-[#E24B4A]/20" : "bg-[#E24B4A]/6 border border-[#E24B4A]/15"
                  : cardBg
            }`}>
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
              <p className={`text-[10px] uppercase tracking-[0.12em] font-semibold mb-1 ${
                accent ? "text-black/60" : alert ? "text-[#E24B4A]/80" : txtMut
              }`}>{label}</p>
              <p style={U} className={`text-[28px] leading-none ${
                accent ? "text-black" : alert ? "text-[#E24B4A]" : txtMain
              }`}>{value}</p>
              <p className={`text-[11px] mt-1 font-medium ${
                accent ? "text-black/50" : alert ? "text-[#E24B4A]/60" : txtMut
              }`}>{sub}</p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* ── Table ── */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.28, duration: 0.4 }}
        className={`${cardBg} rounded-2xl overflow-hidden`}>

        <div className="h-0.5 w-full bg-gradient-to-r from-[#fff72e] via-[#FFD600] to-[#deae29]" />

        <div className={`flex items-center gap-3 px-5 py-4 border-b ${divider}`}>
          <p style={U} className={`text-[15px] ${txtMain}`}>
            Fournisseurs <span className="text-[#FFD600]">({filtered.length})</span>
          </p>
          <div className="relative ml-auto">
            <Search size={13} className={`absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${txtMut}`} />
            <input type="text" placeholder="Rechercher..." value={search}
              onChange={e => setSearch(e.target.value)}
              className={`pl-9 pr-4 py-2.5 text-[12px] rounded-xl border w-52 focus:outline-none transition-colors ${
                dark
                  ? "bg-[#111] border-white/[0.07] text-white placeholder:text-white/40 focus:border-[#FFD600]/40"
                  : "bg-white border-black/[0.07] text-[#111] placeholder:text-[#111]/40 focus:border-[#FFD600]/60"
              }`} />
          </div>
        </div>

        {isLoading && (
          <div className="flex items-center justify-center py-16">
            <div className="w-8 h-8 border-2 border-[#FFD600] border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {!isLoading && filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${
              dark ? "bg-white/[0.05]" : "bg-[#FFD600]/10"
            }`}>
              <Building2 size={22} className="text-[#FFD600]" />
            </div>
            <p className={`text-[13px] font-semibold ${txtMain}`}>Aucun fournisseur trouvé</p>
            <p className={`text-[12px] font-medium ${txtMut}`}>
              {search ? "Essayez un autre terme de recherche." : "Aucun fournisseur enregistré pour le moment."}
            </p>
            {isCEO && !search && (
              <button onClick={() => setShowCreate(true)}
                className="mt-1 flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FFD600] text-black text-[12px] font-bold hover:bg-yellow-300 transition-colors">
                <Plus size={13} />Ajouter un fournisseur
              </button>
            )}
          </div>
        )}

        {!isLoading && filtered.length > 0 && (
          <>
            <div className={`divide-y ${dark ? "divide-white/[0.05]" : "divide-black/[0.04]"}`}>
              {filtered.map((s: any, i: number) => (
                <motion.div key={s.id}
                  initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.03 }}
                  className={`flex items-center gap-4 px-5 py-4 transition-colors ${rowHov}`}>

                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-[12px] font-black flex-shrink-0 ${
                    s.is_active ? "bg-[#FFD600] text-black" : dark ? "bg-white/10 text-white" : "bg-black/[0.06] text-[#111]"
                  }`}>
                    {s.nom.slice(0, 2).toUpperCase()}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <p style={U} className={`text-[13px] ${txtMain}`}>{s.nom}</p>
                      {s.code && (
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                          dark ? "bg-white/[0.07] text-white/70" : "bg-black/[0.05] text-[#111]/60"
                        }`}>{s.code}</span>
                      )}
                      {!s.is_active && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#E24B4A]/12 text-[#E24B4A] border border-[#E24B4A]/20 font-semibold">
                          Inactif
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-4 flex-wrap">
                      {s.telephone && (
                        <span className={`flex items-center gap-1 text-[11px] font-medium ${txtMut}`}>
                          <Phone size={10} />{s.telephone}
                        </span>
                      )}
                      {s.email && (
                        <span className={`flex items-center gap-1 text-[11px] font-medium ${txtMut}`}>
                          <Mail size={10} />{s.email}
                        </span>
                      )}
                      {s.adresse && (
                        <span className={`flex items-center gap-1 text-[11px] font-medium ${txtMut}`}>
                          <MapPin size={10} />{s.adresse}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 flex-shrink-0">
                    {s.banque && (
                      <div className="text-right hidden lg:block">
                        <p className={`text-[10px] font-medium ${txtMut}`}>{s.banque}</p>
                        {s.rib && <p className={`text-[10px] font-mono ${txtMain}`}>{s.rib}</p>}
                      </div>
                    )}
                    {s.matricule_fiscale && (
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono hidden md:block ${
                        dark ? "bg-white/[0.07] text-white/70" : "bg-black/[0.05] text-[#111]/60"
                      }`}>
                        {s.matricule_fiscale}
                      </span>
                    )}
                    {isCEO && (
                      <button onClick={() => setEditing(s)}
                        className={`w-8 h-8 rounded-xl border flex items-center justify-center transition-colors ${
                          dark
                            ? "border-white/[0.07] hover:bg-white/[0.07] text-white"
                            : "border-black/[0.07] hover:bg-black/[0.04] text-[#111]"
                        }`}>
                        <Pencil size={13} />
                      </button>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
            <div className="h-px w-full bg-gradient-to-r from-transparent via-[#FFD600]/30 to-transparent" />
          </>
        )}
      </motion.div>
    </motion.div>
  );
}