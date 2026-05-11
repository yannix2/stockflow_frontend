"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { useQueryClient } from "@tanstack/react-query";
import { useWarehouses, useCreateWarehouse, useCreateShift, useAllMembers } from "@/hooks/useWarehouses";
import { useCurrentUser } from "@/hooks/useAuth";
import { Warehouse } from "@/lib/types/warehouse";
import {
  Search, Plus, X, Building2, Package,
  Users, Clock, MapPin, MoreVertical, ChevronDown,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { useDarkMode } from "@/hooks/useDarkMode";

/* ── Font ────────────────────────────────────────────────────── */
const U: React.CSSProperties = {
  fontFamily: "var(--font-sans, 'Inter', system-ui, sans-serif)",
  letterSpacing: "-0.02em",
  fontWeight: 800,
};

/* ── Constants ───────────────────────────────────────────────── */
const PAYS_LIST = [
  { code: "TN", nom: "Tunisie",         tel: "+216" },
  { code: "DZ", nom: "Algérie",         tel: "+213" },
  { code: "MA", nom: "Maroc",           tel: "+212" },
  { code: "FR", nom: "France",          tel: "+33"  },
  { code: "EG", nom: "Égypte",          tel: "+20"  },
  { code: "LY", nom: "Libye",           tel: "+218" },
  { code: "SA", nom: "Arabie Saoudite", tel: "+966" },
  { code: "AE", nom: "Émirats Arabes",  tel: "+971" },
  { code: "TR", nom: "Turquie",         tel: "+90"  },
  { code: "DE", nom: "Allemagne",       tel: "+49"  },
  { code: "IT", nom: "Italie",          tel: "+39"  },
  { code: "ES", nom: "Espagne",         tel: "+34"  },
  { code: "GB", nom: "Royaume-Uni",     tel: "+44"  },
  { code: "US", nom: "États-Unis",      tel: "+1"   },
];

const GOUVERNORATS: Record<string, string[]> = {
  TN: ["Tunis","Ariana","Ben Arous","Manouba","Nabeul","Zaghouan","Bizerte","Béja","Jendouba","Kef","Siliana","Sousse","Monastir","Mahdia","Sfax","Kairouan","Kasserine","Sidi Bouzid","Gabès","Mednine","Tataouine","Gafsa","Tozeur","Kebili"],
  DZ: ["Alger","Oran","Constantine","Annaba","Blida","Sétif","Tlemcen","Béjaïa","Tizi Ouzou","Batna"],
  MA: ["Casablanca","Rabat","Fès","Marrakech","Tanger","Agadir","Meknès","Oujda","Kenitra","Tétouan"],
  FR: ["Île-de-France","Provence-Alpes-Côte d'Azur","Auvergne-Rhône-Alpes","Nouvelle-Aquitaine","Occitanie","Bretagne","Normandie","Hauts-de-France","Grand Est","Pays de la Loire"],
};

/* ── Helpers ─────────────────────────────────────────────────── */
function inpCls(dark: boolean) {
  return `w-full px-4 py-3 text-[13px] rounded-xl border transition-colors focus:outline-none ${
    dark
      ? "bg-[#111] border-white/[0.07] text-white placeholder:text-white/40 focus:border-[#FFD600]/40 [&>option]:bg-[#111] [&>option]:text-white"
      : "bg-white border-black/[0.07] text-[#111] placeholder:text-black/30 focus:border-[#FFD600]/60 [&>option]:bg-white [&>option]:text-[#111]"
  }`;
}

function lblCls(dark: boolean) {
  return `text-[10px] font-bold uppercase tracking-[0.12em] mb-2 block ${
    dark ? "text-white" : "text-[#111]"
  }`;
}

const Req = () => <span className="text-[#E24B4A] ml-0.5">*</span>;

/* ── AvatarStack ─────────────────────────────────────────────── */
function AvatarStack({ count, dark }: { count: number; dark: boolean }) {
  const shown  = Math.min(count, 3);
  const extra  = count - shown;
  const colors = ["bg-[#FFD600]", "bg-yellow-400", "bg-amber-500"];
  return (
    <div className="flex items-center -space-x-2">
      {Array.from({ length: shown }).map((_, i) => (
        <div key={i}
          className={`w-7 h-7 rounded-full border-2 flex items-center justify-center text-[9px] font-black
            ${dark ? "border-[#1a1a1a]" : "border-white"} ${colors[i % colors.length]} text-black`}>
          {String.fromCharCode(65 + i)}
        </div>
      ))}
      {extra > 0 && (
        <div className={`w-7 h-7 rounded-full border-2 flex items-center justify-center text-[9px] font-bold
          ${dark ? "border-[#1a1a1a] bg-white/10 text-white/60" : "border-white bg-black/[0.06] text-black/50"}`}>
          +{extra}
        </div>
      )}
    </div>
  );
}

/* ── AddShiftDialog ──────────────────────────────────────────── */
function AddShiftDialog({
  warehouseId, warehouseName, onClose, dark,
}: {
  warehouseId: number; warehouseName: string; onClose: () => void; dark: boolean;
}) {
  const createShift = useCreateShift();
  const queryClient = useQueryClient();
  const [shifts, setShifts] = useState<{ debut: string; fin: string }[]>([{ debut: "", fin: "" }]);
  const [error, setError]   = useState("");
  const [done,  setDone]    = useState(false);

  const div    = dark ? "border-white/[0.07]" : "border-black/[0.07]";
  const txtMain= dark ? "text-white"    : "text-[#111]";
  const txtMut = dark ? "text-white/60" : "text-[#333]";

  function calcDuree(debut: string, fin: string) {
    if (!debut || !fin) return null;
    const [hD, mD] = debut.split(":").map(Number);
    const [hF, mF] = fin.split(":").map(Number);
    let diff = (hF * 60 + mF) - (hD * 60 + mD);
    if (diff <= 0) diff += 24 * 60;
    const h = Math.floor(diff / 60), m = diff % 60;
    return m > 0 ? `${h}h${m.toString().padStart(2, "0")}` : `${h}h`;
  }

  async function handleSubmit() {
    const valid = shifts.filter(s => s.debut && s.fin);
    if (valid.length === 0) { onClose(); return; }
    setError("");
    try {
      for (const s of valid) {
        try {
          await createShift.mutateAsync({ heure_debut: s.debut, heure_fin: s.fin, warehouse: warehouseId } as any);
        } catch (err: any) {
          const msg = JSON.stringify(err?.response?.data ?? "");
          if (msg.toLowerCase().includes("already exists") || msg.toLowerCase().includes("existe")) continue;
          throw err;
        }
      }
      queryClient.invalidateQueries({ queryKey: ["warehouses"] });
      queryClient.invalidateQueries({ queryKey: ["warehouse", warehouseId] });
      queryClient.invalidateQueries({ queryKey: ["shifts", warehouseId] });
      setDone(true);
      setTimeout(onClose, 1200);
    } catch (err: any) {
      const msg = err?.response?.data;
      setError(typeof msg === "string" ? msg : JSON.stringify(msg) ?? "Erreur.");
    }
  }

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className={`rounded-2xl w-full max-w-md mx-4 shadow-2xl flex flex-col border ${div} ${
          dark ? "bg-[#1a1a1a]" : "bg-white"
        }`}
        style={{ maxHeight: "90vh" }}
      >
        <div className={`flex-shrink-0 flex items-center justify-between px-6 py-5 border-b ${div}`}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#FFD600] rounded-xl flex items-center justify-center">
              <Clock size={18} className="text-black" />
            </div>
            <div>
              <p style={U} className={`text-[15px] ${txtMain}`}>Ajouter des shifts</p>
              <p className={`text-[11px] mt-0.5 ${txtMut}`}>{warehouseName}</p>
            </div>
          </div>
          <button onClick={onClose}
            className={`w-8 h-8 rounded-xl flex items-center justify-center border transition-colors ${
              dark ? "border-white/[0.07] hover:bg-white/[0.07] text-white/50" : "border-black/[0.07] hover:bg-black/[0.04] text-black/50"
            }`}>
            <X size={14} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-3">
          {done ? (
            <div className="flex flex-col items-center justify-center py-10 gap-3">
              <div className="w-16 h-16 rounded-2xl bg-[#22c55e]/12 flex items-center justify-center">
                <span className="text-[32px]">✓</span>
              </div>
              <p style={U} className="text-[15px] text-[#22c55e]">Shifts créés avec succès !</p>
              <p className={`text-[12px] ${txtMut}`}>Fermeture automatique...</p>
            </div>
          ) : (
            <>
              <p className={`text-[12px] ${txtMut}`}>
                Définissez les horaires de travail. Si un shift identique existe déjà, il sera réutilisé automatiquement.
              </p>
              {shifts.map((s, i) => (
                <div key={i} className={`p-4 rounded-xl border ${
                  dark ? "bg-white/[0.03] border-white/[0.07]" : "bg-[#f8f8f8] border-black/[0.07]"
                }`}>
                  <div className="flex items-center justify-between mb-3">
                    <p style={U} className={`text-[12px] ${txtMut}`}>Shift #{i + 1}</p>
                    {shifts.length > 1 && (
                      <button onClick={() => setShifts(s => s.filter((_, idx) => idx !== i))}
                        className="w-6 h-6 rounded-lg flex items-center justify-center hover:bg-[#E24B4A]/10 transition-colors">
                        <X size={11} className="text-[#E24B4A]" />
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className={lblCls(dark)}>Début <Req /></label>
                      <div className={`relative rounded-xl border transition-colors ${
                        dark ? "bg-[#111] border-white/[0.07] focus-within:border-[#FFD600]/40"
                             : "bg-white border-black/[0.07] focus-within:border-[#FFD600]/60"
                      }`}>
                        <Clock size={12} className={`absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${dark ? "text-white/40" : "text-black/40"}`} />
                        <input type="time" value={s.debut}
                          onChange={e => setShifts(prev => prev.map((r, idx) => idx === i ? { ...r, debut: e.target.value } : r))}
                          className={`w-full pl-9 pr-3 py-2.5 text-[13px] bg-transparent focus:outline-none ${
                            dark ? "text-white [color-scheme:dark]" : "text-[#111] [color-scheme:light]"
                          }`} />
                      </div>
                    </div>
                    <div>
                      <label className={lblCls(dark)}>Fin <Req /></label>
                      <div className={`relative rounded-xl border transition-colors ${
                        dark ? "bg-[#111] border-white/[0.07] focus-within:border-[#FFD600]/40"
                             : "bg-white border-black/[0.07] focus-within:border-[#FFD600]/60"
                      }`}>
                        <Clock size={12} className={`absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${dark ? "text-white/40" : "text-black/40"}`} />
                        <input type="time" value={s.fin}
                          onChange={e => setShifts(prev => prev.map((r, idx) => idx === i ? { ...r, fin: e.target.value } : r))}
                          className={`w-full pl-9 pr-3 py-2.5 text-[13px] bg-transparent focus:outline-none ${
                            dark ? "text-white [color-scheme:dark]" : "text-[#111] [color-scheme:light]"
                          }`} />
                      </div>
                    </div>
                  </div>
                  {s.debut && s.fin && (
                    <div className="mt-2.5 flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-[#FFD600]" />
                      <p className={`text-[11px] font-semibold ${txtMut}`}>
                        Durée : <span className="text-[#FFD600] font-bold">{calcDuree(s.debut, s.fin)}</span>
                      </p>
                    </div>
                  )}
                </div>
              ))}
              <button onClick={() => setShifts(s => [...s, { debut: "", fin: "" }])}
                className={`w-full py-2.5 rounded-xl border border-dashed text-[12px] font-semibold transition-colors flex items-center justify-center gap-2 ${
                  dark ? "border-white/[0.15] text-white/60 hover:border-[#FFD600]/40 hover:text-[#FFD600]"
                       : "border-black/[0.12] text-[#333] hover:border-[#FFD600]/60 hover:text-[#c49a00]"
                }`}>
                <Plus size={13} /> Ajouter un autre shift
              </button>
              {error && (
                <div className="px-4 py-3 bg-[#E24B4A]/10 border border-[#E24B4A]/20 rounded-xl">
                  <p className="text-[12px] text-[#E24B4A] font-medium">{error}</p>
                </div>
              )}
            </>
          )}
        </div>

        {!done && (
          <div className={`flex-shrink-0 flex gap-3 px-6 py-4 border-t ${div}`}>
            <button onClick={onClose}
              className={`flex-1 py-3 rounded-xl border text-[13px] font-bold transition-colors ${
                dark
                  ? "border-[#E24B4A]/25 text-white/70 hover:bg-[#E24B4A]/10 hover:text-[#E24B4A] hover:border-[#E24B4A]/40"
                  : "border-[#E24B4A]/20 text-[#111] hover:bg-[#E24B4A]/8 hover:text-[#E24B4A] hover:border-[#E24B4A]/35"
              }`}>
              Passer
            </button>
            <button onClick={handleSubmit} disabled={createShift.isPending}
              className="flex-1 py-3 rounded-xl bg-[#FFD600] text-black text-[13px] font-bold hover:bg-yellow-300 transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
              {createShift.isPending
                ? <><span className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />Création...</>
                : <><Clock size={14} />Créer les shifts</>}
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
}

/* ── AddWarehouseDialog ──────────────────────────────────────── */
function AddWarehouseDialog({
  onClose, dark, onCreated,
}: {
  onClose: () => void; dark: boolean;
  onCreated: (id: number, nom: string) => void;
}) {
  const createWarehouse = useCreateWarehouse();
  const [form, setForm] = useState({
    nom: "", type: "depot", status: "actif",
    telephone: "+216", email: "", date_ouverture: "",
    rue: "", ville: "", code_postal: "", gouvernorat: "", pays: "TN",
  });
  const [error, setError] = useState("");

  const paysInfo     = PAYS_LIST.find(p => p.code === form.pays);
  const gouvernorats = GOUVERNORATS[form.pays] ?? [];
  const div          = dark ? "border-white/[0.07]" : "border-black/[0.07]";
  const txtMain      = dark ? "text-white" : "text-[#111]";
  const txtMut       = dark ? "text-white/70" : "text-[#333]";

  function handlePaysChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const code = e.target.value;
    const info = PAYS_LIST.find(p => p.code === code);
    setForm(prev => ({ ...prev, pays: code, gouvernorat: "", telephone: info?.tel ?? "" }));
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    setForm(p => ({ ...p, [e.target.name]: e.target.value }));
    setError("");
  }

  async function handleSubmit() {
    if (!form.nom)            { setError("Le nom est obligatoire.");              return; }
    if (!form.date_ouverture) { setError("La date d'ouverture est obligatoire."); return; }
    if (!form.gouvernorat)    { setError("Le gouvernorat est obligatoire.");      return; }
    if (!form.ville)          { setError("La ville est obligatoire.");            return; }
    if (!form.code_postal)    { setError("Le code postal est obligatoire.");      return; }
    if (!form.rue)            { setError("La rue est obligatoire.");              return; }
    if (!form.email)          { setError("L'email est obligatoire.");             return; }
    try {
      const created: any = await createWarehouse.mutateAsync({
        nom:            form.nom,
        type:           form.type as "depot" | "magasin",
        status:         form.status as "actif" | "inactif" | "maintenance",
        telephone:      form.telephone,
        email:          form.email,
        date_ouverture: form.date_ouverture,
        adresse: {
          numero_batiment: "",
          rue:         form.rue,
          ville:       form.ville,
          code_postal: form.code_postal,
          gouvernorat: form.gouvernorat,
          pays:        form.pays,
        },
      } as any);
      onCreated(created.id, form.nom);
    } catch (err: any) {
      const msg = err?.response?.data;
      setError(typeof msg === "string" ? msg : JSON.stringify(msg) ?? "Erreur.");
    }
  }

  const selCls = `${inpCls(dark)} appearance-none pr-8`;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className={`rounded-2xl w-full max-w-md mx-4 shadow-2xl flex flex-col border ${div} ${
          dark ? "bg-[#1a1a1a]" : "bg-white"
        }`}
        style={{ maxHeight: "92vh" }}
      >
        <div className={`flex-shrink-0 flex items-center justify-between px-6 py-5 border-b ${div}`}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#FFD600] rounded-xl flex items-center justify-center">
              <Plus size={18} className="text-black" />
            </div>
            <div>
              <p style={U} className={`text-[15px] ${txtMain}`}>Nouvel entrepôt</p>
              <p className={`text-[11px] mt-0.5 ${txtMut}`}>Ajouter un dépôt ou magasin</p>
            </div>
          </div>
          <button onClick={onClose}
            className={`w-8 h-8 rounded-xl flex items-center justify-center border transition-colors ${
              dark ? "border-white/[0.07] hover:bg-white/[0.07] text-white/50" : "border-black/[0.07] hover:bg-black/[0.04] text-black/50"
            }`}>
            <X size={14} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          <div>
            <label className={lblCls(dark)}>Nom <Req /></label>
            <input name="nom" value={form.nom} onChange={handleChange}
              placeholder="ex: Dépôt Central Tunis" className={inpCls(dark)} />
          </div>
          <div>
            <label className={lblCls(dark)}>Date d&apos;ouverture <Req /></label>
            <div className={`relative rounded-xl border transition-colors ${
              dark ? "bg-[#111] border-white/[0.07] focus-within:border-[#FFD600]/40"
                   : "bg-white border-black/[0.07] focus-within:border-[#FFD600]/60"
            }`}>
              <Clock size={13} className={`absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none ${dark ? "text-white/40" : "text-black/40"}`} />
              <input type="date" name="date_ouverture" value={form.date_ouverture} onChange={handleChange}
                className={`w-full pl-11 pr-4 py-3 text-[13px] bg-transparent focus:outline-none ${
                  dark ? "text-white [color-scheme:dark]" : "text-[#111] [color-scheme:light]"
                }`} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={lblCls(dark)}>Type <Req /></label>
              <div className="relative">
                <select name="type" value={form.type} onChange={handleChange} className={selCls}>
                  <option value="depot">Dépôt</option>
                  <option value="magasin">Magasin</option>
                </select>
                <ChevronDown size={12} className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none ${dark ? "text-white/40" : "text-black/40"}`} />
              </div>
            </div>
            <div>
              <label className={lblCls(dark)}>Statut <Req /></label>
              <div className="relative">
                <select name="status" value={form.status} onChange={handleChange} className={selCls}>
                  <option value="actif">Actif</option>
                  <option value="inactif">Inactif</option>
                  <option value="maintenance">Maintenance</option>
                </select>
                <ChevronDown size={12} className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none ${dark ? "text-white/40" : "text-black/40"}`} />
              </div>
            </div>
          </div>
          <div>
            <label className={lblCls(dark)}>Pays <Req /></label>
            <div className="relative">
              <select name="pays" value={form.pays} onChange={handlePaysChange} className={selCls}>
                {PAYS_LIST.map(p => (
                  <option key={p.code} value={p.code}>{p.nom} ({p.tel})</option>
                ))}
              </select>
              <ChevronDown size={12} className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none ${dark ? "text-white/40" : "text-black/40"}`} />
            </div>
          </div>
          <div>
            <label className={lblCls(dark)}>Gouvernorat / Région <Req /></label>
            {gouvernorats.length > 0 ? (
              <div className="relative">
                <select name="gouvernorat" value={form.gouvernorat} onChange={handleChange} className={selCls}>
                  <option value="">Sélectionner...</option>
                  {gouvernorats.map(g => <option key={g} value={g}>{g}</option>)}
                </select>
                <ChevronDown size={12} className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none ${dark ? "text-white/40" : "text-black/40"}`} />
              </div>
            ) : (
              <input name="gouvernorat" value={form.gouvernorat} onChange={handleChange}
                placeholder="Gouvernorat / Région" className={inpCls(dark)} />
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={lblCls(dark)}>Ville <Req /></label>
              <input name="ville" value={form.ville} onChange={handleChange}
                placeholder="ex: Tunis" className={inpCls(dark)} />
            </div>
            <div>
              <label className={lblCls(dark)}>Code postal <Req /></label>
              <input name="code_postal" value={form.code_postal} onChange={handleChange}
                placeholder="ex: 1000" className={inpCls(dark)} />
            </div>
          </div>
          <div>
            <label className={lblCls(dark)}>Rue / Avenue <Req /></label>
            <input name="rue" value={form.rue} onChange={handleChange}
              placeholder="ex: Avenue Habib Bourguiba" className={inpCls(dark)} />
          </div>
          <div>
            <label className={lblCls(dark)}>Téléphone <Req /></label>
            <div className="flex gap-2">
              <div className={`flex items-center px-4 py-3 rounded-xl text-[13px] font-bold flex-shrink-0 border ${
                dark ? "bg-[#111] border-white/[0.07] text-white/70" : "bg-[#f8f8f8] border-black/[0.07] text-[#111]"
              }`}>
                {paysInfo?.tel ?? "+"}
              </div>
              <input
                value={form.telephone.replace(paysInfo?.tel ?? "", "")}
                onChange={e => setForm(p => ({ ...p, telephone: (paysInfo?.tel ?? "") + e.target.value }))}
                placeholder="XX XXX XXX"
                className={`flex-1 ${inpCls(dark)}`}
              />
            </div>
          </div>
          <div>
            <label className={lblCls(dark)}>Email <Req /></label>
            <input name="email" value={form.email} onChange={handleChange}
              placeholder="depot@example.com" className={inpCls(dark)} />
          </div>
          <div className={`flex items-start gap-3 p-3.5 rounded-xl border ${
            dark ? "bg-[#FFD600]/6 border-[#FFD600]/15" : "bg-yellow-50 border-yellow-100"
          }`}>
            <Clock size={14} className="text-[#c49a00] flex-shrink-0 mt-0.5" />
            <p className={`text-[11px] ${dark ? "text-[#c49a00]" : "text-yellow-700"}`}>
              Après la création, vous pourrez définir les shifts (horaires) de cet entrepôt.
            </p>
          </div>
          {error && (
            <div className="px-4 py-3 bg-[#E24B4A]/10 border border-[#E24B4A]/20 rounded-xl">
              <p className="text-[12px] text-[#E24B4A] font-medium">{error}</p>
            </div>
          )}
        </div>

        <div className={`flex-shrink-0 flex gap-3 px-6 py-4 border-t ${div}`}>
          <button onClick={onClose}
            className={`flex-1 py-3 rounded-xl border text-[13px] font-bold transition-colors ${
              dark
                ? "border-[#E24B4A]/25 text-white/70 hover:bg-[#E24B4A]/10 hover:text-[#E24B4A] hover:border-[#E24B4A]/40"
                : "border-[#E24B4A]/20 text-[#111] hover:bg-[#E24B4A]/8 hover:text-[#E24B4A] hover:border-[#E24B4A]/35"
            }`}>
            Annuler
          </button>
          <button onClick={handleSubmit} disabled={createWarehouse.isPending}
            className="flex-1 py-3 rounded-xl bg-[#FFD600] text-black text-[13px] font-bold hover:bg-yellow-300 transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
            {createWarehouse.isPending
              ? <><span className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />Création...</>
              : <><Plus size={14} />Créer l&apos;entrepôt</>}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════ */
/*  PAGE                                                          */
/* ══════════════════════════════════════════════════════════════ */
export default function WarehousesPage() {
  const { data: warehouses, isLoading, isError } = useWarehouses();
  const { data: user }                           = useCurrentUser();
  const { data: allMembers }                     = useAllMembers();
  const [search,       setSearch]       = useState("");
  const [typeFilter,   setTypeFilter]   = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [showAdd,      setShowAdd]      = useState(false);
  const [shiftFor, setShiftFor]         = useState<{ id: number; nom: string } | null>(null);
  const dark   = useDarkMode();
  const router = useRouter();

  /* ── Restrictions rôle ─────────────────────────────────────── */
  const isResponsable = user?.role === "RESPONSABLE_DEPOT";

  const userWarehouseId: number | null = isResponsable && user?.id && allMembers
    ? ((allMembers as any[]).find((m: any) => m.user === user.id)?.warehouse ?? null)
    : null;

  const visibleWarehouses = isResponsable && userWarehouseId
    ? (warehouses ?? []).filter((w: Warehouse) => w.id === userWarehouseId)
    : (warehouses ?? []);

  const filtered = visibleWarehouses.filter((w: Warehouse) =>
    (
      (w.nom ?? "").toLowerCase().includes(search.toLowerCase()) ||
      (w.adresse?.ville ?? "").toLowerCase().includes(search.toLowerCase())
    ) &&
    (!typeFilter   || w.type   === typeFilter) &&
    (!statusFilter || w.status === statusFilter)
  );

  const totalProduits = visibleWarehouses.reduce((acc: number, w: Warehouse) => acc + (w.nb_produits ?? 0), 0);
  const totalMembres  = visibleWarehouses.reduce((acc: number, w: Warehouse) => acc + (w.nb_membres  ?? 0), 0);
  const totalShifts   = visibleWarehouses.reduce((acc: number, w: Warehouse) => acc + (w.nb_shifts_actifs ?? 0), 0);
  const totalActifs   = visibleWarehouses.filter((w: Warehouse) => w.status === "actif").length;

  /* ── tokens ── */
  const txtMain = dark ? "text-white"    : "text-[#111]";
  const txtSub  = dark ? "text-white/70" : "text-[#333]";
  const txtMut  = dark ? "text-white/50" : "text-[#555]";
  const cardBg  = dark ? "bg-[#1a1a1a] border border-white/[0.07]" : "bg-white border border-black/[0.07] shadow-sm";
  const divider = dark ? "border-white/[0.07]" : "border-black/[0.07]";
  const rowHov  = dark ? "hover:bg-white/[0.04]" : "hover:bg-black/[0.025]";
  const thBg    = dark ? "bg-[#222]" : "bg-[#f8f8f8]";
  const selCls  = `pl-3 pr-8 py-2.5 text-[12px] border rounded-xl appearance-none focus:outline-none transition-colors ${
    dark
      ? "bg-[#1a1a1a] border-white/[0.07] text-white [&>option]:bg-[#1a1a1a] focus:border-[#FFD600]/40"
      : "bg-white border-black/[0.07] text-[#111] [&>option]:bg-white focus:border-[#FFD600]/60"
  }`;

  const kpis = [
    { label: isResponsable ? "Mon entrepôt" : "Total entrepôts", value: visibleWarehouses.length, sub: `${totalActifs} actifs`,  icon: Building2, accent: true  },
    { label: "Total produits",  value: totalProduits, sub: "en stock",           icon: Package,   accent: false },
    { label: "Shifts actifs",   value: totalShifts,   sub: "en cours",           icon: Clock,     accent: false },
    { label: "Personnel total", value: totalMembres,  sub: "sur tous les sites", icon: Users,     accent: false },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
      className="space-y-5"
    >
      {/* Portals */}
      {showAdd && !isResponsable && typeof window !== "undefined" && createPortal(
        <AddWarehouseDialog
          dark={dark}
          onClose={() => setShowAdd(false)}
          onCreated={(id, nom) => { setShowAdd(false); setShiftFor({ id, nom }); }}
        />,
        document.body
      )}
      {shiftFor && typeof window !== "undefined" && createPortal(
        <AddShiftDialog
          dark={dark}
          warehouseId={shiftFor.id}
          warehouseName={shiftFor.nom}
          onClose={() => setShiftFor(null)}
        />,
        document.body
      )}

      {/* ══ KPI CARDS ══════════════════════════════════════════ */}
      <div className="grid grid-cols-4 gap-3">
        {kpis.map(({ label, value, sub, icon: Icon, accent }, i) => (
          <motion.div key={label}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.07, duration: 0.4 }}
            className={`rounded-2xl p-5 flex flex-col gap-3 ${accent ? "bg-[#FFD600]" : cardBg}`}
          >
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
              accent ? "bg-black/10" : "bg-[#FFD600]/10"
            }`}>
              <Icon size={18} className={accent ? "text-black" : "text-[#FFD600]"} />
            </div>
            <div>
              <p className={`text-[10px] uppercase tracking-[0.12em] font-semibold mb-1 ${
                accent ? "text-black/55" : txtMut
              }`}>{label}</p>
              <p style={U} className={`text-[28px] leading-none ${accent ? "text-black" : txtMain}`}>
                {value}
              </p>
              <p className={`text-[11px] mt-1 ${accent ? "text-black/50" : txtMut}`}>{sub}</p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* ══ TABLE ══════════════════════════════════════════════ */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.32, duration: 0.4 }}
        className={`${cardBg} rounded-2xl overflow-hidden`}
      >
        {/* Toolbar */}
        <div className={`flex items-center gap-3 px-6 py-4 border-b ${divider} flex-wrap`}>
          <p style={U} className={`text-[16px] ${txtMain}`}>
            Entrepôts <span className="text-[#FFD600]">({filtered.length})</span>
          </p>
          <div className="ml-auto flex items-center gap-3 flex-wrap">

            {/* Search */}
            <div className="relative">
              <Search size={13} className={`absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${txtMut}`} />
              <input type="text" placeholder="Rechercher..." value={search}
                onChange={e => setSearch(e.target.value)}
                className={`pl-9 pr-4 py-2.5 text-[12px] border rounded-xl focus:outline-none w-48 transition-colors ${
                  dark
                    ? "bg-[#1a1a1a] border-white/[0.07] text-white placeholder:text-white/30 focus:border-[#FFD600]/40"
                    : "bg-white border-black/[0.07] text-[#111] placeholder:text-black/30 focus:border-[#FFD600]/60"
                }`}
              />
            </div>

            {/* Filtre type */}
            <div className="relative">
              <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} className={selCls}>
                <option value="">Tous les types</option>
                <option value="depot">Dépôt</option>
                <option value="magasin">Magasin</option>
              </select>
              <ChevronDown size={12} className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none ${txtMut}`} />
            </div>

            {/* Filtre statut */}
            <div className="relative">
              <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className={selCls}>
                <option value="">Tous les statuts</option>
                <option value="actif">Actif</option>
                <option value="inactif">Inactif</option>
                <option value="maintenance">Maintenance</option>
              </select>
              <ChevronDown size={12} className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none ${txtMut}`} />
            </div>

            {/* Reset */}
            {(typeFilter || statusFilter || search) && (
              <button
                onClick={() => { setSearch(""); setTypeFilter(""); setStatusFilter(""); }}
                className={`px-3 py-2.5 text-[12px] font-bold rounded-xl border transition-colors ${
                  dark
                    ? "border-white/[0.07] text-white/50 hover:text-[#FFD600] hover:border-[#FFD600]/40"
                    : "border-black/[0.07] text-black/40 hover:text-[#c49a00] hover:border-[#FFD600]/40"
                }`}>
                Réinitialiser
              </button>
            )}

            {/* Ajouter */}
            {!isResponsable && (
              <button onClick={() => setShowAdd(true)}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FFD600] text-black text-[12px] font-bold hover:bg-yellow-300 transition-colors">
                <Plus size={14} /> Ajouter un entrepôt
              </button>
            )}
          </div>
        </div>

        {/* Loading */}
        {isLoading && (
          <div className="flex items-center justify-center py-16">
            <div className="w-8 h-8 border-2 border-[#FFD600] border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {/* Error */}
        {isError && (
          <div className="flex items-center justify-center py-16 text-[13px] text-[#E24B4A]">
            Impossible de charger les entrepôts.
          </div>
        )}

        {/* Empty */}
        {!isLoading && !isError && filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
              dark ? "bg-white/[0.05]" : "bg-black/[0.04]"
            }`}>
              <Building2 size={20} className={txtMut} />
            </div>
            <p className={`text-[13px] font-medium ${txtMut}`}>Aucun entrepôt trouvé</p>
            {(typeFilter || statusFilter || search) && (
              <button
                onClick={() => { setSearch(""); setTypeFilter(""); setStatusFilter(""); }}
                className="text-[12px] font-bold text-[#FFD600] hover:text-yellow-300 transition-colors">
                Effacer les filtres
              </button>
            )}
            {!isResponsable && !typeFilter && !statusFilter && !search && (
              <button onClick={() => setShowAdd(true)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FFD600] text-black text-[12px] font-bold hover:bg-yellow-300 transition-colors">
                <Plus size={13} /> Ajouter un entrepôt
              </button>
            )}
          </div>
        )}

        {/* Table */}
        {!isLoading && !isError && filtered.length > 0 && (
          <table className="w-full">
            <thead>
              <tr className={`${thBg} border-b ${divider}`}>
                {["Entrepôt","Type","Localisation","Produits","Membres","Shifts","Statut","Actions"].map(h => (
                  <th key={h} className={`text-left px-5 py-3 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((w: Warehouse, i: number) => {
                const ref = `${(w.nom ?? "???").slice(0, 3).toUpperCase().replace(/\s/g, "")}-${String(w.id).padStart(3, "0")}`;
                const isMyWarehouse = isResponsable && w.id === userWarehouseId;

                return (
                  <motion.tr key={w.id}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.03 * i }}
                    className={`border-b ${divider} transition-colors ${rowHov}`}
                  >
                    {/* Entrepôt */}
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3 cursor-pointer"
                        onClick={() => router.push(`/dashboard/warehouses/${w.id}`)}>
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
                          w.status === "actif" ? "bg-[#FFD600]" : dark ? "bg-white/10" : "bg-black/[0.06]"
                        }`}>
                          <Building2 size={15} className={
                            w.status === "actif" ? "text-black" : dark ? "text-white/50" : "text-black/40"
                          } />
                        </div>
                        <div>
                          <p style={U} className={`text-[13px] ${txtMain}`}>{w.nom}</p>
                          <p className={`text-[11px] ${txtMut}`}>{ref}</p>
                        </div>
                      </div>
                    </td>

                    {/* Type */}
                    <td className="px-5 py-4">
                      <span className={`inline-flex px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                        w.type === "magasin"
                          ? "bg-[#60a5fa]/12 text-[#60a5fa] border border-[#60a5fa]/20"
                          : "bg-[#FFD600]/12 text-[#c49a00] border border-[#FFD600]/20"
                      }`}>
                        {w.type === "depot" ? "Dépôt" : "Magasin"}
                      </span>
                    </td>

                    {/* Localisation */}
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-1.5">
                        <MapPin size={12} className={txtMut} />
                        <span className={`text-[13px] ${txtSub}`}>{w.adresse?.ville ?? "—"}</span>
                      </div>
                    </td>

                    {/* Produits */}
                    <td className="px-5 py-4">
                      <p style={U} className={`text-[15px] ${txtMain}`}>{w.nb_produits ?? 0}</p>
                      <p className={`text-[10px] ${txtMut}`}>produits</p>
                    </td>

                    {/* Membres */}
                    <td className="px-5 py-4">
                      <AvatarStack count={w.nb_membres ?? 0} dark={dark} />
                    </td>

                    {/* Shifts */}
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-1.5">
                        <Clock size={12} className={txtMut} />
                        <span style={U} className={`text-[13px] ${txtMain}`}>{w.nb_shifts_actifs ?? 0}</span>
                      </div>
                    </td>

                    {/* Statut */}
                    <td className="px-5 py-4">
                      <span className={`inline-flex px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                        w.status === "actif"
                          ? "bg-[#22c55e]/12 text-[#22c55e] border border-[#22c55e]/20"
                          : w.status === "maintenance"
                          ? "bg-[#fb923c]/12 text-[#fb923c] border border-[#fb923c]/20"
                          : "bg-[#E24B4A]/12 text-[#E24B4A] border border-[#E24B4A]/20"
                      }`}>
                        {w.status === "actif" ? "Actif" : w.status === "maintenance" ? "Maintenance" : "Inactif"}
                      </span>
                    </td>

                  {/* Actions */}
<td className="px-5 py-4">
  <button
    onClick={e => { e.stopPropagation(); router.push(`/dashboard/warehouses/${w.id}`); }}
    className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors ${
      dark ? "hover:bg-white/[0.07] text-white/40 hover:text-white/70"
           : "hover:bg-black/[0.05] text-black/30 hover:text-black/60"
    }`}>
    <MoreVertical size={15} />
  </button>
</td>
                  </motion.tr>
                );
              })}
            </tbody>
          </table>
        )}
      </motion.div>
    </motion.div>
  );
}