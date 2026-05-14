"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import { useDarkMode } from "@/hooks/useDarkMode";
import { useSuppliers, useCreateSupplier, useUpdateSupplier } from "@/hooks/usePurchases";
import {
  Building2, Plus, X, Search, Phone, Mail, MapPin, Pencil, Users, CheckCircle,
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
      dark ? "text-white" : "text-[#111]"
    }`}>
      {children}
    </label>
  );
}

/* ── Modal shell ── */
function Modal({ children, onClose, dark }: {
  children: React.ReactNode; onClose: () => void; dark: boolean;
}) {
  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 backdrop-blur-sm"
      onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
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
          {sub && <p className={`text-[11px] mt-0.5 font-medium ${dark ? "text-white" : "text-[#111]"}`}>{sub}</p>}
        </div>
      </div>
      <button onClick={onClose}
        className={`w-8 h-8 rounded-xl flex items-center justify-center border transition-colors ${
          dark ? "border-white/[0.07] hover:bg-white/[0.07] text-white"
               : "border-black/[0.07] hover:bg-black/[0.04] text-[#111]"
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
        dark ? "border-white/[0.07] text-white hover:bg-white/[0.05]"
             : "border-black/[0.07] text-[#111] hover:bg-black/[0.03]"
      }`}>
      Annuler
    </button>
  );
}

/* ── SupplierDialog ── */
function SupplierDialog({ onClose, defaultValues, supplierId, dark }: {
  onClose: () => void; defaultValues?: any; supplierId?: number; dark: boolean;
}) {
  const createSupplier = useCreateSupplier();
  const updateSupplier = supplierId ? useUpdateSupplier(supplierId) : null;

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
  });
  const [error, setError] = useState("");

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setForm(p => ({ ...p, [e.target.name]: e.target.value }));
    setError("");
  }

  async function handleSubmit() {
    if (!form.nom) { setError("Le nom est obligatoire."); return; }
    try {
      if (supplierId && updateSupplier) await updateSupplier.mutateAsync(form);
      else                              await createSupplier.mutateAsync(form);
      onClose();
    } catch (err: any) {
      const msg = err?.response?.data;
      setError(typeof msg === "string" ? msg : JSON.stringify(msg) ?? "Erreur.");
    }
  }

  const isPending = createSupplier.isPending || (updateSupplier?.isPending ?? false);
  const txtMain   = dark ? "text-white" : "text-[#111]";
  const txtMut    = dark ? "text-white" : "text-[#111]";

  return (
    <Modal onClose={onClose} dark={dark}>
      <MHead
        title={supplierId ? "Modifier le fournisseur" : "Nouveau fournisseur"}
        sub="Informations du fournisseur"
        onClose={onClose} dark={dark}
      />
      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">

        <div>
          <Lbl dark={dark}>Nom <span className="text-[#E24B4A]">*</span></Lbl>
          <input name="nom" value={form.nom} onChange={handleChange}
            placeholder="Nom du fournisseur" className={inpCls(dark)} />
        </div>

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

        <div>
          <Lbl dark={dark}>Email</Lbl>
          <input name="email" value={form.email} onChange={handleChange} className={inpCls(dark)} />
        </div>

        <div>
          <Lbl dark={dark}>Adresse</Lbl>
          <input name="adresse" value={form.adresse} onChange={handleChange} className={inpCls(dark)} />
        </div>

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

        {/* Toggle actif */}
        <div className={`flex items-center justify-between p-4 rounded-xl border ${
          dark ? "bg-white/[0.04] border-white/[0.07]" : "bg-[#f8f8f8] border-black/[0.07]"
        }`}>
          <div>
            <p style={U} className={`text-[13px] ${txtMain}`}>Fournisseur actif</p>
            <p className={`text-[11px] mt-0.5 font-medium ${txtMut}`}>Désactiver pour archiver sans supprimer</p>
          </div>
          <button onClick={() => setForm(p => ({ ...p, is_active: !p.is_active }))}
            className={`w-11 h-6 rounded-full transition-colors relative ${
              form.is_active ? "bg-[#FFD600]" : dark ? "bg-white/20" : "bg-black/20"
            }`}>
            <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${
              form.is_active ? "translate-x-5" : "translate-x-0.5"
            }`} />
          </button>
        </div>

        {error && (
          <div className="px-4 py-3 bg-[#E24B4A]/10 border border-[#E24B4A]/20 rounded-xl">
            <p className="text-[12px] text-[#E24B4A] font-medium">{error}</p>
          </div>
        )}
      </div>
      <MFoot dark={dark}>
        <CancelBtn onClick={onClose} dark={dark} />
        <button onClick={handleSubmit} disabled={isPending}
          className="flex-1 py-3 rounded-xl bg-[#FFD600] text-black text-[13px] font-bold hover:bg-yellow-300 disabled:opacity-50 flex items-center justify-center gap-2 transition-colors">
          {isPending
            ? <><span className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />Sauvegarde...</>
            : supplierId ? "Sauvegarder" : <><Plus size={15} />Créer</>}
        </button>
      </MFoot>
    </Modal>
  );
}

/* ══════════════════════════════════════════════════════════════ */
export default function FournisseursPage() {
  const dark = useDarkMode();
  const { data: suppliers, isLoading } = useSuppliers();
  const [search, setSearch]         = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [editing, setEditing]       = useState<any>(null);

  const filtered = (suppliers ?? []).filter((s: any) =>
    s.nom.toLowerCase().includes(search.toLowerCase()) ||
    s.code.toLowerCase().includes(search.toLowerCase()) ||
    (s.email ?? "").toLowerCase().includes(search.toLowerCase())
  );

  const total    = suppliers?.length ?? 0;
  const actifs   = (suppliers ?? []).filter((s: any) =>  s.is_active).length;
  const inactifs = (suppliers ?? []).filter((s: any) => !s.is_active).length;

  const txtMain = dark ? "text-white" : "text-[#111]";
  const txtMut  = dark ? "text-white" : "text-[#111]";
  const cardBg  = dark ? "bg-[#1a1a1a] border border-white/[0.07]" : "bg-white border border-black/[0.07] shadow-sm";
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
        <SupplierDialog supplierId={editing.id} defaultValues={editing} onClose={() => setEditing(null)} dark={dark} />, document.body
      )}

      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Building2 size={18} className="text-[#FFD600]" />
            <h1 style={U} className={`text-[22px] ${txtMain}`}>Fournisseurs</h1>
          </div>
          <p className={`text-[13px] mt-0.5 font-medium ${txtMut}`}>Gestion des fournisseurs</p>
        </div>
        <button onClick={() => setShowCreate(true)}
          className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FFD600] text-black text-[13px] font-bold hover:bg-yellow-300 transition-colors">
          <Plus size={15} />Nouveau fournisseur
        </button>
      </div>

      {/* ── KPI Cards ── */}
      <div className="grid grid-cols-3 gap-3">
        {kpis.map(({ label, value, sub, icon: Icon, accent, alert }, i) => (
          <motion.div key={label}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.07, duration: 0.4 }}
            className={`rounded-2xl p-5 flex flex-col gap-3 relative overflow-hidden ${
              accent
                ? "bg-[#FFD600]"
                : alert
                  ? dark ? "bg-[#E24B4A]/10 border border-[#E24B4A]/20" : "bg-[#E24B4A]/6 border border-[#E24B4A]/15"
                  : cardBg
            }`}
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

        {/* Toolbar */}
        <div className={`flex items-center gap-3 px-5 py-4 border-b ${divider}`}>
          <p style={U} className={`text-[15px] ${txtMain}`}>
            Fournisseurs <span className="text-[#FFD600]">({filtered.length})</span>
          </p>
          <div className="relative ml-auto">
            <Search size={13} className={`absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${txtMut}`} />
            <input type="text" placeholder="Rechercher..." value={search}
              onChange={e => setSearch(e.target.value)}
              className={`pl-9 pr-4 py-2.5 text-[12px] rounded-xl border w-48 focus:outline-none transition-colors ${
                dark
                  ? "bg-[#111] border-white/[0.07] text-white placeholder:text-white/40 focus:border-[#FFD600]/40"
                  : "bg-white border-black/[0.07] text-[#111] placeholder:text-[#111]/40 focus:border-[#FFD600]/60"
              }`} />
          </div>
        </div>

        {/* Loading */}
        {isLoading && (
          <div className="flex items-center justify-center py-16">
            <div className="w-8 h-8 border-2 border-[#FFD600] border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {/* Empty */}
        {!isLoading && filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${
              dark ? "bg-white/[0.05]" : "bg-[#FFD600]/10"
            }`}>
              <Building2 size={22} className="text-[#FFD600]" />
            </div>
            <p className={`text-[13px] font-medium ${txtMut}`}>Aucun fournisseur trouvé</p>
            <button onClick={() => setShowCreate(true)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FFD600] text-black text-[12px] font-bold hover:bg-yellow-300 transition-colors">
              <Plus size={13} />Ajouter un fournisseur
            </button>
          </div>
        )}

        {/* List */}
        {!isLoading && filtered.length > 0 && (
          <>
            <div className={`divide-y ${dark ? "divide-white/[0.05]" : "divide-black/[0.04]"}`}>
              {filtered.map((s: any, i: number) => (
                <motion.div key={s.id}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.03 }}
                  className={`flex items-center gap-4 px-5 py-4 transition-colors ${rowHov}`}>

                  {/* Avatar */}
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-[12px] font-black flex-shrink-0 ${
                    s.is_active ? "bg-[#FFD600] text-black" : dark ? "bg-white/10 text-white" : "bg-black/[0.06] text-[#111]"
                  }`}>
                    {s.nom.slice(0, 2).toUpperCase()}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <p style={U} className={`text-[13px] ${txtMain}`}>{s.nom}</p>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                        dark ? "bg-white/[0.07] text-white" : "bg-black/[0.05] text-[#111]"
                      }`}>
                        {s.code}
                      </span>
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

                  {/* Right */}
                  <div className="flex items-center gap-3 flex-shrink-0">
                    {s.banque && (
                      <div className="text-right">
                        <p className={`text-[10px] font-medium ${txtMut}`}>{s.banque}</p>
                        {s.rib && <p className={`text-[10px] font-mono ${dark ? "text-white" : "text-[#111]"}`}>{s.rib}</p>}
                      </div>
                    )}
                    {s.matricule_fiscale && (
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono ${
                        dark ? "bg-white/[0.07] text-white" : "bg-black/[0.05] text-[#111]"
                      }`}>
                        {s.matricule_fiscale}
                      </span>
                    )}
                    <button onClick={() => setEditing(s)}
                      className={`w-8 h-8 rounded-xl border flex items-center justify-center transition-colors ${
                        dark ? "border-white/[0.07] hover:bg-white/[0.07] text-white" : "border-black/[0.07] hover:bg-black/[0.04] text-[#111]"
                      }`}>
                      <Pencil size={13} />
                    </button>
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