"use client";

import { use, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useWarehouse, useUpdateWarehouse, useDeleteWarehouse,
  useWarehouseMembers, useRemoveMember, useAddMember,
  useWarehouseShifts, useWarehouseTransfers, useUsers,
  useWarehouseRoles, useAllMembers,
  useCreateShift, useUpdateMember,
} from "@/hooks/useWarehouses";
import {
  ArrowLeft, MapPin, Users, ArrowLeftRight,
  Pencil, Trash2, UserMinus, Clock, Package,
  UserPlus, X, Plus, Settings, Building2, Search, ChevronDown,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import { useDarkMode } from "@/hooks/useDarkMode";

const U: React.CSSProperties = {
  fontFamily: "var(--font-sans, 'Inter', system-ui, sans-serif)",
  letterSpacing: "-0.02em",
  fontWeight: 800,
};

const PAYS_LIST = [
  { code: "TN", nom: "Tunisie" }, { code: "DZ", nom: "Algérie" },
  { code: "MA", nom: "Maroc" },   { code: "FR", nom: "France" },
  { code: "EG", nom: "Égypte" },  { code: "LY", nom: "Libye" },
  { code: "SA", nom: "Arabie Saoudite" }, { code: "AE", nom: "Émirats Arabes" },
  { code: "TR", nom: "Turquie" }, { code: "DE", nom: "Allemagne" },
  { code: "IT", nom: "Italie" },  { code: "ES", nom: "Espagne" },
  { code: "GB", nom: "Royaume-Uni" }, { code: "US", nom: "États-Unis" },
];

const GOUVERNORATS: Record<string, string[]> = {
  TN: ["Tunis","Ariana","Ben Arous","Manouba","Nabeul","Zaghouan","Bizerte","Béja","Jendouba","Kef","Siliana","Sousse","Monastir","Mahdia","Sfax","Kairouan","Kasserine","Sidi Bouzid","Gabès","Mednine","Tataouine","Gafsa","Tozeur","Kebili"],
  DZ: ["Alger","Oran","Constantine","Annaba","Blida","Sétif","Tlemcen","Béjaïa","Tizi Ouzou","Batna"],
  MA: ["Casablanca","Rabat","Fès","Marrakech","Tanger","Agadir","Meknès","Oujda","Kenitra","Tétouan"],
  FR: ["Île-de-France","Provence-Alpes-Côte d'Azur","Auvergne-Rhône-Alpes","Nouvelle-Aquitaine","Occitanie","Bretagne","Normandie","Hauts-de-France","Grand Est","Pays de la Loire"],
};

const TRANSFER_STATUS: Record<string, { label: string; cls: string }> = {
  draft:     { label: "Brouillon",             cls: "bg-white/10 text-white/50"      },
  partially: { label: "Partiellement accepté", cls: "bg-[#FFD600]/12 text-[#c49a00]" },
  refused:   { label: "Refusé",                cls: "bg-[#E24B4A]/12 text-[#E24B4A]" },
  done:      { label: "Terminé",               cls: "bg-[#22c55e]/12 text-[#22c55e]" },
};

const ROLE_COLORS: Record<string, string> = {
  GERANT:             "bg-[#FFD600]/12 text-[#c49a00] border border-[#FFD600]/20",
  RESPONSABLE:        "bg-[#FFD600]/12 text-[#c49a00] border border-[#FFD600]/20",
  RESPONSABLE_DEPOT:  "bg-[#FFD600]/12 text-[#c49a00] border border-[#FFD600]/20",
  GESTIONNAIRE_STOCK: "bg-[#60a5fa]/12 text-[#60a5fa] border border-[#60a5fa]/20",
  STOCK_MANAGER:      "bg-[#60a5fa]/12 text-[#60a5fa] border border-[#60a5fa]/20",
  OUVRIER:            "bg-white/10 text-white/50 border border-white/10",
};

const ROLE_MAP: Record<string, string[]> = {
  depot:   ["RESPONSABLE_DEPOT", "GESTIONNAIRE_STOCK"],
  magasin: ["GERANT"],
};

const ROLE_DJANGO_MAP: Record<string, string> = {
  RESPONSABLE_DEPOT:  "RESPONSABLE",
  GESTIONNAIRE_STOCK: "GESTIONNAIRE_STOCK",
  GERANT:             "GERANT",
  STOCK_MANAGER:      "GESTIONNAIRE_STOCK",
};

/* ── Input style ─────────────────────────────────────────────── */
function inp(dark: boolean) {
  return `w-full px-4 py-3 text-[13px] rounded-xl border transition-colors focus:outline-none ${
    dark
      ? "bg-[#111] border-white/[0.07] text-white placeholder:text-white/30 focus:border-[#FFD600]/40 [&>option]:bg-[#111] [&>option]:text-white"
      : "bg-white border-black/[0.07] text-[#111] placeholder:text-black/30 focus:border-[#FFD600]/60 [&>option]:bg-white [&>option]:text-[#111]"
  }`;
}

/* ── Label — inline pour que Tailwind ne purge pas ───────────── */
function Lbl({ dark, children }: { dark: boolean; children: React.ReactNode }) {
  return (
    <label className={`block text-[10px] font-bold uppercase tracking-[0.12em] mb-2 ${
      dark ? "text-white" : "text-[#111]"
    }`}>
      {children}
    </label>
  );
}

const R = () => <span className="text-[#E24B4A] ml-0.5">*</span>;

/* ── Modal ───────────────────────────────────────────────────── */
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
        className={`w-full max-w-md mx-4 rounded-2xl shadow-2xl flex flex-col border ${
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

/* ── AddShiftDialog ──────────────────────────────────────────── */
function AddShiftDialog({ warehouseId, onClose, dark }: {
  warehouseId: number; onClose: () => void; dark: boolean;
}) {
  const createShift = useCreateShift();
  const queryClient = useQueryClient();
  const [shifts, setShifts] = useState<{ debut: string; fin: string }[]>([{ debut: "", fin: "" }]);
  const [error, setError]   = useState("");
  const [done,  setDone]    = useState(false);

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
      queryClient.invalidateQueries({ queryKey: ["shifts", warehouseId] });
      setDone(true);
      setTimeout(onClose, 1200);
    } catch (err: any) {
      const msg = err?.response?.data;
      setError(typeof msg === "string" ? msg : JSON.stringify(msg) ?? "Erreur.");
    }
  }

  return (
    <Modal onClose={onClose} dark={dark}>
      <MHead
        title="Ajouter des shifts"
        icon={<div className="w-10 h-10 bg-[#FFD600] rounded-xl flex items-center justify-center"><Clock size={18} className="text-black" /></div>}
        onClose={onClose} dark={dark}
      />
      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-3">
        {done ? (
          <div className="flex flex-col items-center justify-center py-8 gap-3">
            <div className="w-14 h-14 rounded-2xl bg-[#22c55e]/12 flex items-center justify-center">
              <span className="text-[28px]">✓</span>
            </div>
            <p style={U} className="text-[14px] text-[#22c55e]">Shifts créés !</p>
          </div>
        ) : (
          <>
            <p className={`text-[12px] ${dark ? "text-white/60" : "text-[#333]"}`}>
              Définissez les horaires. Si un shift identique existe, il sera réutilisé.
            </p>
            {shifts.map((s, i) => (
              <div key={i} className={`p-4 rounded-xl border ${
                dark ? "bg-white/[0.03] border-white/[0.07]" : "bg-[#f8f8f8] border-black/[0.07]"
              }`}>
                <div className="flex items-center justify-between mb-3">
                  <p style={U} className={`text-[12px] ${dark ? "text-white/60" : "text-[#333]"}`}>Shift #{i + 1}</p>
                  {shifts.length > 1 && (
                    <button onClick={() => setShifts(s => s.filter((_, idx) => idx !== i))}
                      className="w-6 h-6 rounded-lg flex items-center justify-center hover:bg-[#E24B4A]/10">
                      <X size={11} className="text-[#E24B4A]" />
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {(["debut", "fin"] as const).map(field => (
                    <div key={field}>
                      <Lbl dark={dark}>{field === "debut" ? "Début" : "Fin"} <R /></Lbl>
                      <div className={`relative rounded-xl border transition-colors ${
                        dark ? "bg-[#111] border-white/[0.07] focus-within:border-[#FFD600]/40"
                             : "bg-white border-black/[0.07] focus-within:border-[#FFD600]/60"
                      }`}>
                        <Clock size={12} className={`absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${dark ? "text-white/40" : "text-black/40"}`} />
                        <input type="time" value={s[field]}
                          onChange={e => setShifts(prev => prev.map((r, idx) => idx === i ? { ...r, [field]: e.target.value } : r))}
                          className={`w-full pl-9 pr-3 py-2.5 text-[13px] bg-transparent focus:outline-none ${
                            dark ? "text-white [color-scheme:dark]" : "text-[#111] [color-scheme:light]"
                          }`} />
                      </div>
                    </div>
                  ))}
                </div>
                {s.debut && s.fin && (
                  <div className="mt-2 flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-[#FFD600]" />
                    <p className={`text-[11px] font-semibold ${dark ? "text-white/60" : "text-[#333]"}`}>
                      Durée : <span className="text-[#FFD600] font-bold">{calcDuree(s.debut, s.fin)}</span>
                    </p>
                  </div>
                )}
              </div>
            ))}
            <button onClick={() => setShifts(s => [...s, { debut: "", fin: "" }])}
              className={`w-full py-2.5 rounded-xl border border-dashed text-[12px] font-semibold transition-colors flex items-center justify-center gap-2 ${
                dark ? "border-white/[0.15] text-white hover:border-[#FFD600]/40 hover:text-[#FFD600]"
                     : "border-black/[0.12] text-[#111] hover:border-[#FFD600]/60 hover:text-[#c49a00]"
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
        <MFoot dark={dark}>
          <CancelBtn onClick={onClose} dark={dark} />
          <button onClick={handleSubmit} disabled={createShift.isPending}
            className="flex-1 py-3 rounded-xl bg-[#FFD600] text-black text-[13px] font-bold hover:bg-yellow-300 disabled:opacity-50 flex items-center justify-center gap-2">
            {createShift.isPending
              ? <><span className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />Création...</>
              : <><Clock size={14} />Créer les shifts</>}
          </button>
        </MFoot>
      )}
    </Modal>
  );
}

/* ── EditMemberDialog ────────────────────────────────────────── */
function EditMemberDialog({ member, warehouseId, warehouseShifts, onClose, dark }: {
  member: any; warehouseId: number; warehouseShifts: any[]; onClose: () => void; dark: boolean;
}) {
  const updateMember = useUpdateMember(warehouseId);
  const [form, setForm] = useState({
    shift:            String(member.shift ?? ""),
    date_prise_poste: member.date_prise_poste ?? "",
    is_active:        member.is_active ?? true,
  });
  const [error, setError] = useState("");

  async function handleSubmit() {
    if (!form.shift)            { setError("Sélectionnez un shift.");   return; }
    if (!form.date_prise_poste) { setError("La date est obligatoire."); return; }
    try {
      await updateMember.mutateAsync({
        id: member.id, shift: Number(form.shift),
        date_prise_poste: form.date_prise_poste, is_active: form.is_active,
      });
      onClose();
    } catch (err: any) {
      const msg = err?.response?.data;
      setError(typeof msg === "string" ? msg : JSON.stringify(msg) ?? "Erreur.");
    }
  }

  const roleColor = ROLE_COLORS[member.role] ?? "bg-white/10 text-white/50 border border-white/10";

  return (
    <Modal onClose={onClose} dark={dark}>
      <MHead
        title="Modifier le membre"
        sub={member.user_detail?.full_name ?? member.user_detail?.username}
        icon={<div className="w-10 h-10 bg-[#FFD600]/12 rounded-xl flex items-center justify-center"><Settings size={17} className="text-[#c49a00]" /></div>}
        onClose={onClose} dark={dark}
      />
      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
        {/* Résumé */}
        <div className={`flex items-center gap-3 p-3.5 rounded-xl border ${
          dark ? "bg-white/[0.04] border-white/[0.07]" : "bg-[#f8f8f8] border-black/[0.07]"
        }`}>
          <div className="w-9 h-9 rounded-full bg-[#FFD600] flex items-center justify-center text-black text-[11px] font-black flex-shrink-0">
            {(member.user_detail?.username ?? "?").slice(0, 2).toUpperCase()}
          </div>
          <div className="flex-1">
            <p style={U} className={`text-[13px] ${dark ? "text-white" : "text-[#111]"}`}>{member.user_detail?.full_name ?? "—"}</p>
            <p className={`text-[11px] ${dark ? "text-white/60" : "text-[#333]"}`}>{member.role_display}</p>
          </div>
          <span className={`inline-flex px-2.5 py-1 rounded-full text-[10px] font-bold ${roleColor}`}>
            {member.role_display}
          </span>
        </div>

        {/* Shift */}
        <div>
          <Lbl dark={dark}>Shift <R /></Lbl>
          <div className="relative">
            <select value={form.shift}
              onChange={e => setForm(p => ({ ...p, shift: e.target.value }))}
              className={`${inp(dark)} appearance-none pr-8`}>
              <option value="">Sélectionner un shift...</option>
              {warehouseShifts.map((s: any) => (
                <option key={s.id} value={s.id}>{s.nom} ({s.duree_heures}h)</option>
              ))}
            </select>
            <ChevronDown size={12} className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none ${dark ? "text-white/40" : "text-black/40"}`} />
          </div>
        </div>

        {/* Date */}
        <div>
          <Lbl dark={dark}>Date de prise de poste <R /></Lbl>
          <div className={`relative rounded-xl border transition-colors ${
            dark ? "bg-[#111] border-white/[0.07] focus-within:border-[#FFD600]/40"
                 : "bg-white border-black/[0.07] focus-within:border-[#FFD600]/60"
          }`}>
            <Clock size={13} className={`absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${dark ? "text-white/40" : "text-black/40"}`} />
            <input type="date" value={form.date_prise_poste}
              onChange={e => setForm(p => ({ ...p, date_prise_poste: e.target.value }))}
              className={`w-full pl-10 pr-4 py-3 text-[13px] bg-transparent focus:outline-none ${
                dark ? "text-white [color-scheme:dark]" : "text-[#111] [color-scheme:light]"
              }`} />
          </div>
        </div>

        {/* Toggle actif */}
        <div className={`flex items-center justify-between p-3.5 rounded-xl border ${
          dark ? "bg-white/[0.04] border-white/[0.07]" : "bg-[#f8f8f8] border-black/[0.07]"
        }`}>
          <div>
            <p style={U} className={`text-[13px] ${dark ? "text-white" : "text-[#111]"}`}>Membre actif</p>
            <p className={`text-[11px] ${dark ? "text-white/60" : "text-[#333]"}`}>Désactiver pour suspendre sans supprimer</p>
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

        {error && <div className="px-4 py-3 bg-[#E24B4A]/10 border border-[#E24B4A]/20 rounded-xl"><p className="text-[12px] text-[#E24B4A] font-medium">{error}</p></div>}
      </div>
      <MFoot dark={dark}>
        <CancelBtn onClick={onClose} dark={dark} />
        <button onClick={handleSubmit} disabled={updateMember.isPending}
          className="flex-1 py-3 rounded-xl bg-[#FFD600] text-black text-[13px] font-bold hover:bg-yellow-300 disabled:opacity-50 flex items-center justify-center gap-2">
          {updateMember.isPending
            ? <><span className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />Sauvegarde...</>
            : "Sauvegarder"}
        </button>
      </MFoot>
    </Modal>
  );
}

/* ── AddMemberDialog ─────────────────────────────────────────── */
function AddMemberDialog({ warehouseId, onClose, dark }: {
  warehouseId: number; onClose: () => void; dark: boolean;
}) {
  const { data: rolesData }       = useWarehouseRoles(warehouseId);
  const { data: users }           = useUsers();
  const { data: warehouseShifts } = useWarehouseShifts(warehouseId);
  const { data: allMembers }      = useAllMembers();
  const addMember   = useAddMember(warehouseId);
  const queryClient = useQueryClient();

  const [form, setForm]     = useState({ user: "", shift: "", date_prise_poste: "" });
  const [search, setSearch] = useState("");
  const [error, setError]   = useState("");

  const warehouseType = rolesData?.type ?? "depot";
  const allowedRoles  = ROLE_MAP[warehouseType] ?? ["RESPONSABLE_DEPOT", "GESTIONNAIRE_STOCK"];
  const assignedIds   = new Set((allMembers ?? []).map((m: any) => m.user));

  const filteredUsers = (users ?? []).filter((u: any) =>
    allowedRoles.includes(u.role) && !assignedIds.has(u.id) &&
    (u.full_name.toLowerCase().includes(search.toLowerCase()) ||
     u.username.toLowerCase().includes(search.toLowerCase()) ||
     u.email.toLowerCase().includes(search.toLowerCase()))
  );

  const selectedUser = (users ?? []).find((u: any) => u.id === Number(form.user));
  const autoRole     = selectedUser?.role ?? "";

  async function handleSubmit() {
    if (!form.user)             { setError("Sélectionnez un utilisateur.");             return; }
    if (!form.shift)            { setError("Sélectionnez un shift.");                   return; }
    if (!form.date_prise_poste) { setError("La date de prise de poste est obligatoire."); return; }
    const djangoRole = ROLE_DJANGO_MAP[autoRole] ?? "RESPONSABLE";
    try {
      await addMember.mutateAsync({
        user: Number(form.user), role: djangoRole,
        shift: Number(form.shift), date_prise_poste: form.date_prise_poste,
      } as any);
      queryClient.invalidateQueries({ queryKey: ["warehouse-members", warehouseId] });
      queryClient.invalidateQueries({ queryKey: ["all-members"] });
      onClose();
    } catch (err: any) {
      const msg = err?.response?.data;
      setError(typeof msg === "string" ? msg : JSON.stringify(msg) ?? "Erreur assignation.");
    }
  }

  return (
    <Modal onClose={onClose} dark={dark}>
      <MHead
        title="Assigner un membre"
        sub={rolesData?.type_display ?? "Entrepôt"}
        icon={<div className="w-10 h-10 bg-[#FFD600] rounded-xl flex items-center justify-center"><UserPlus size={18} className="text-black" /></div>}
        onClose={onClose} dark={dark}
      />
      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">

        {/* Recherche */}
        <div>
          <Lbl dark={dark}>Rechercher un utilisateur</Lbl>
          <div className="relative">
            <Search size={13} className={`absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${dark ? "text-white/40" : "text-black/40"}`} />
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Nom, username ou email..."
              className={`${inp(dark)} pl-10`} />
          </div>
        </div>

        {/* Liste */}
        <div>
          <Lbl dark={dark}>
            Utilisateur <R />{" "}
            <span className={`normal-case font-normal ${dark ? "text-white/50" : "text-[#555]"}`}>
              ({filteredUsers.length} disponible{filteredUsers.length > 1 ? "s" : ""})
            </span>
          </Lbl>
          <div className={`rounded-xl border overflow-hidden ${dark ? "border-white/[0.07]" : "border-black/[0.07]"}`}>
            {filteredUsers.length === 0 ? (
              <div className={`flex items-center gap-3 px-4 py-4 ${dark ? "bg-white/[0.03]" : "bg-[#f8f8f8]"}`}>
                <Users size={16} className={dark ? "text-white/40" : "text-black/40"} />
                <p className={`text-[13px] ${dark ? "text-white/60" : "text-[#333]"}`}>Aucun utilisateur disponible</p>
              </div>
            ) : (
              <div className="max-h-44 overflow-y-auto">
                {filteredUsers.map((u: any) => {
                  const sel = form.user === String(u.id);
                  return (
                    <div key={u.id}
                      onClick={() => setForm(p => ({ ...p, user: String(u.id) }))}
                      className={`flex items-center gap-3 px-4 py-3 cursor-pointer transition-colors border-b last:border-0 ${
                        dark ? "border-white/[0.05]" : "border-black/[0.04]"
                      } ${sel
                        ? dark ? "bg-[#FFD600]/10" : "bg-yellow-50"
                        : dark ? "hover:bg-white/[0.04]" : "hover:bg-black/[0.025]"
                      }`}>
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-black flex-shrink-0 ${
                        sel ? "bg-[#FFD600] text-black" : dark ? "bg-white/10 text-white" : "bg-black/[0.06] text-[#111]"
                      }`}>
                        {u.initials ?? u.username?.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p style={U} className={`text-[13px] truncate ${dark ? "text-white" : "text-[#111]"}`}>{u.full_name}</p>
                        <p className={`text-[11px] truncate ${dark ? "text-white/60" : "text-[#333]"}`}>{u.role_display} · {u.email}</p>
                      </div>
                      <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold flex-shrink-0 ${
                        u.is_online ? "bg-[#22c55e]/12 text-[#22c55e]" : dark ? "bg-white/[0.07] text-white/50" : "bg-black/[0.05] text-[#555]"
                      }`}>
                        {u.is_online ? "En ligne" : "Hors ligne"}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Utilisateur sélectionné */}
        {selectedUser && (
          <div className={`flex items-center gap-3 px-4 py-3 rounded-xl border ${
            dark ? "bg-[#FFD600]/8 border-[#FFD600]/20" : "bg-yellow-50 border-yellow-100"
          }`}>
            <div className="w-8 h-8 rounded-full bg-[#FFD600] flex items-center justify-center text-black text-[11px] font-black flex-shrink-0">
              {selectedUser.initials ?? selectedUser.username?.slice(0, 2).toUpperCase()}
            </div>
            <div className="flex-1">
              <p style={U} className={`text-[13px] ${dark ? "text-white" : "text-[#111]"}`}>{selectedUser.full_name}</p>
              <p className={`text-[11px] ${dark ? "text-white/60" : "text-[#333]"}`}>{selectedUser.role_display}</p>
            </div>
            <button onClick={() => setForm(p => ({ ...p, user: "" }))}
              className={`w-6 h-6 rounded-full flex items-center justify-center ${dark ? "bg-white/10 hover:bg-white/20" : "bg-black/[0.06] hover:bg-black/[0.1]"}`}>
              <X size={10} className={dark ? "text-white/60" : "text-[#333]"} />
            </button>
          </div>
        )}

        {/* Shift */}
        <div>
          <Lbl dark={dark}>Shift <R /></Lbl>
          {!warehouseShifts || warehouseShifts.length === 0 ? (
            <div className={`p-3.5 rounded-xl border text-[12px] ${
              dark ? "bg-[#FFD600]/6 border-[#FFD600]/15 text-[#c49a00]" : "bg-yellow-50 border-yellow-100 text-yellow-700"
            }`}>
              ⚠️ Aucun shift sur cet entrepôt. Créez d'abord des shifts dans l'onglet Shifts.
            </div>
          ) : (
            <div className="relative">
              <Clock size={13} className={`absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${dark ? "text-white/40" : "text-black/40"}`} />
              <select value={form.shift}
                onChange={e => setForm(p => ({ ...p, shift: e.target.value }))}
                className={`${inp(dark)} pl-10 appearance-none pr-8`}>
                <option value="">Sélectionner un shift...</option>
                {warehouseShifts.map((s: any) => (
                  <option key={s.id} value={s.id}>
                    {s.nom} ({s.duree_heures}h) — {s.heure_debut?.slice(0,5)} → {s.heure_fin?.slice(0,5)}
                  </option>
                ))}
              </select>
              <ChevronDown size={12} className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none ${dark ? "text-white/40" : "text-black/40"}`} />
            </div>
          )}
        </div>

        {/* Date */}
        <div>
          <Lbl dark={dark}>Date de prise de poste <R /></Lbl>
          <div className={`relative rounded-xl border transition-colors ${
            dark ? "bg-[#111] border-white/[0.07] focus-within:border-[#FFD600]/40"
                 : "bg-white border-black/[0.07] focus-within:border-[#FFD600]/60"
          }`}>
            <Clock size={13} className={`absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${dark ? "text-white/40" : "text-black/40"}`} />
            <input type="date" value={form.date_prise_poste}
              onChange={e => setForm(p => ({ ...p, date_prise_poste: e.target.value }))}
              className={`w-full pl-10 pr-4 py-3 text-[13px] bg-transparent focus:outline-none ${
                dark ? "text-white [color-scheme:dark]" : "text-[#111] [color-scheme:light]"
              }`} />
          </div>
        </div>

        {error && <div className="px-4 py-3 bg-[#E24B4A]/10 border border-[#E24B4A]/20 rounded-xl"><p className="text-[12px] text-[#E24B4A] font-medium">{error}</p></div>}
      </div>
      <MFoot dark={dark}>
        <CancelBtn onClick={onClose} dark={dark} />
        <button onClick={handleSubmit} disabled={addMember.isPending}
          className="flex-1 py-3 rounded-xl bg-[#FFD600] text-black text-[13px] font-bold hover:bg-yellow-300 disabled:opacity-50 flex items-center justify-center gap-2">
          {addMember.isPending
            ? <><span className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />Assignation...</>
            : <><UserPlus size={14} />Assigner le membre</>}
        </button>
      </MFoot>
    </Modal>
  );
}

/* ── EditDialog ──────────────────────────────────────────────── */
function EditDialog({ warehouseId, defaultValues, onClose, dark }: {
  warehouseId: number; defaultValues: any; onClose: () => void; dark: boolean;
}) {
  const updateWarehouse = useUpdateWarehouse(warehouseId);
  const [form, setForm] = useState({
    nom:         defaultValues.nom ?? "",
    type:        defaultValues.type ?? "depot",
    status:      defaultValues.status ?? "actif",
    telephone:   defaultValues.telephone ?? "",
    email:       defaultValues.email ?? "",
    rue:         defaultValues.adresse?.rue ?? "",
    ville:       defaultValues.adresse?.ville ?? "",
    code_postal: defaultValues.adresse?.code_postal ?? "",
    gouvernorat: defaultValues.adresse?.gouvernorat ?? "",
    pays:        defaultValues.adresse?.pays ?? "TN",
  });
  const [error, setError] = useState("");
  const gouvernorats = GOUVERNORATS[form.pays] ?? [];

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    const { name, value } = e.target;
    setForm(p => ({ ...p, [name]: value, ...(name === "pays" ? { gouvernorat: "" } : {}) }));
    setError("");
  }

  async function handleSubmit() {
    if (!form.nom) { setError("Le nom est obligatoire."); return; }
    try {
      await updateWarehouse.mutateAsync({
        nom: form.nom, type: form.type, status: form.status,
        telephone: form.telephone, email: form.email,
        adresse: { numero_batiment: "", rue: form.rue, ville: form.ville, code_postal: form.code_postal, gouvernorat: form.gouvernorat, pays: form.pays },
      });
      onClose();
    } catch (err: any) {
      const msg = err?.response?.data;
      setError(typeof msg === "string" ? msg : JSON.stringify(msg) ?? "Erreur.");
    }
  }

  const sel = `${inp(dark)} appearance-none pr-8`;

  return (
    <Modal onClose={onClose} dark={dark}>
      <MHead
        title="Modifier l'entrepôt" sub="Mettre à jour les informations"
        icon={<div className="w-10 h-10 bg-[#FFD600]/12 rounded-xl flex items-center justify-center"><Pencil size={17} className="text-[#c49a00]" /></div>}
        onClose={onClose} dark={dark}
      />
      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
        <div>
          <Lbl dark={dark}>Nom <R /></Lbl>
          <input name="nom" value={form.nom} onChange={handleChange} className={inp(dark)} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Lbl dark={dark}>Type</Lbl>
            <div className="relative">
              <select name="type" value={form.type} onChange={handleChange} className={sel}>
                <option value="depot">Dépôt</option><option value="magasin">Magasin</option>
              </select>
              <ChevronDown size={12} className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none ${dark ? "text-white/40" : "text-black/40"}`} />
            </div>
          </div>
          <div>
            <Lbl dark={dark}>Statut</Lbl>
            <div className="relative">
              <select name="status" value={form.status} onChange={handleChange} className={sel}>
                <option value="actif">Actif</option><option value="inactif">Inactif</option><option value="maintenance">Maintenance</option>
              </select>
              <ChevronDown size={12} className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none ${dark ? "text-white/40" : "text-black/40"}`} />
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div><Lbl dark={dark}>Téléphone</Lbl><input name="telephone" value={form.telephone} onChange={handleChange} className={inp(dark)} /></div>
          <div><Lbl dark={dark}>Email</Lbl><input name="email" value={form.email} onChange={handleChange} className={inp(dark)} /></div>
        </div>
        <div>
          <Lbl dark={dark}>Pays</Lbl>
          <div className="relative">
            <select name="pays" value={form.pays} onChange={handleChange} className={sel}>
              {PAYS_LIST.map(p => <option key={p.code} value={p.code}>{p.nom}</option>)}
            </select>
            <ChevronDown size={12} className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none ${dark ? "text-white/40" : "text-black/40"}`} />
          </div>
        </div>
        <div>
          <Lbl dark={dark}>Gouvernorat</Lbl>
          {gouvernorats.length > 0 ? (
            <div className="relative">
              <select name="gouvernorat" value={form.gouvernorat} onChange={handleChange} className={sel}>
                <option value="">Sélectionner...</option>
                {gouvernorats.map(g => <option key={g} value={g}>{g}</option>)}
              </select>
              <ChevronDown size={12} className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none ${dark ? "text-white/40" : "text-black/40"}`} />
            </div>
          ) : (
            <input name="gouvernorat" value={form.gouvernorat} onChange={handleChange} className={inp(dark)} />
          )}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div><Lbl dark={dark}>Ville</Lbl><input name="ville" value={form.ville} onChange={handleChange} className={inp(dark)} /></div>
          <div><Lbl dark={dark}>Code postal</Lbl><input name="code_postal" value={form.code_postal} onChange={handleChange} className={inp(dark)} /></div>
        </div>
        <div><Lbl dark={dark}>Rue</Lbl><input name="rue" value={form.rue} onChange={handleChange} className={inp(dark)} /></div>
        {error && <div className="px-4 py-3 bg-[#E24B4A]/10 border border-[#E24B4A]/20 rounded-xl"><p className="text-[12px] text-[#E24B4A] font-medium">{error}</p></div>}
      </div>
      <MFoot dark={dark}>
        <CancelBtn onClick={onClose} dark={dark} />
        <button onClick={handleSubmit} disabled={updateWarehouse.isPending}
          className="flex-1 py-3 rounded-xl bg-[#FFD600] text-black text-[13px] font-bold hover:bg-yellow-300 disabled:opacity-50 flex items-center justify-center gap-2">
          {updateWarehouse.isPending
            ? <><span className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />Sauvegarde...</>
            : "Sauvegarder"}
        </button>
      </MFoot>
    </Modal>
  );
}

/* ── DeleteConfirmDialog ─────────────────────────────────────── */
function DeleteConfirmDialog({ onConfirm, onClose, loading, dark }: {
  onConfirm: () => void; onClose: () => void; loading: boolean; dark: boolean;
}) {
  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
        className={`rounded-2xl w-full max-w-sm mx-4 shadow-2xl p-6 border ${
          dark ? "bg-[#1a1a1a] border-white/[0.07]" : "bg-white border-black/[0.07]"
        }`}>
        <div className="w-14 h-14 bg-[#E24B4A]/12 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <Trash2 size={22} className="text-[#E24B4A]" />
        </div>
        <p style={U} className={`text-[17px] text-center mb-1 ${dark ? "text-white" : "text-[#111]"}`}>Supprimer l'entrepôt ?</p>
        <p className={`text-[13px] text-center mb-6 ${dark ? "text-white/60" : "text-[#333]"}`}>Cette action est irréversible.</p>
        <div className="flex gap-3">
          <button onClick={onClose}
            className={`flex-1 py-2.5 rounded-xl border text-[13px] font-bold transition-colors ${
              dark ? "border-white/[0.07] text-white hover:bg-white/[0.07]" : "border-black/[0.07] text-[#111] hover:bg-black/[0.04]"
            }`}>Annuler</button>
          <button onClick={onConfirm} disabled={loading}
            className="flex-1 py-2.5 rounded-xl bg-[#E24B4A] text-white text-[13px] font-bold hover:bg-red-600 disabled:opacity-50 flex items-center justify-center gap-2">
            {loading ? <><span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Suppression...</> : "Supprimer"}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════ */
/*  PAGE                                                          */
/* ══════════════════════════════════════════════════════════════ */
export default function WarehouseDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const warehouseId   = Number(resolvedParams.id);
  const router        = useRouter();
  const dark          = useDarkMode();

  const { data: warehouse, isLoading, isError } = useWarehouse(warehouseId);
  const { data: members }   = useWarehouseMembers(warehouseId);
  const { data: shifts }    = useWarehouseShifts(warehouseId);
  const { data: transfers } = useWarehouseTransfers(warehouseId);
  const deleteWarehouse     = useDeleteWarehouse();
  const removeMember        = useRemoveMember(warehouseId);

  const [showEdit,      setShowEdit]      = useState(false);
  const [showDelete,    setShowDelete]    = useState(false);
  const [showAddMember, setShowAddMember] = useState(false);
  const [showAddShift,  setShowAddShift]  = useState(false);
  const [editingMember, setEditingMember] = useState<any>(null);
  const [activeTab,     setActiveTab]     = useState<"membres" | "shifts" | "transferts">("membres");

  const txtMain = dark ? "text-white"    : "text-[#111]";
  const txtSub  = dark ? "text-white/70" : "text-[#333]";
  const txtMut  = dark ? "text-white/50" : "text-[#555]";
  const cardBg  = dark ? "bg-[#1a1a1a] border border-white/[0.07]" : "bg-white border border-black/[0.07] shadow-sm";
  const divider = dark ? "border-white/[0.07]" : "border-black/[0.07]";
  const rowHov  = dark ? "hover:bg-white/[0.04]" : "hover:bg-black/[0.025]";
  const thBg    = dark ? "bg-[#222]" : "bg-[#f8f8f8]";

  async function handleDelete() {
    await deleteWarehouse.mutateAsync(warehouseId);
    router.push("/dashboard/warehouses");
  }

  if (isLoading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-9 h-9 border-2 border-[#FFD600] border-t-transparent rounded-full animate-spin" />
    </div>
  );
  if (isError || !warehouse) return (
    <div className="flex items-center justify-center h-64 text-[13px] text-[#E24B4A]">Entrepôt introuvable.</div>
  );

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }} className="space-y-5">

      {/* Portals */}
      {showEdit && typeof window !== "undefined" && createPortal(
        <EditDialog warehouseId={warehouseId} defaultValues={warehouse} onClose={() => setShowEdit(false)} dark={dark} />, document.body)}
      {showDelete && typeof window !== "undefined" && createPortal(
        <DeleteConfirmDialog onConfirm={handleDelete} onClose={() => setShowDelete(false)} loading={deleteWarehouse.isPending} dark={dark} />, document.body)}
      {showAddMember && typeof window !== "undefined" && createPortal(
        <AddMemberDialog warehouseId={warehouseId} onClose={() => setShowAddMember(false)} dark={dark} />, document.body)}
      {showAddShift && typeof window !== "undefined" && createPortal(
        <AddShiftDialog warehouseId={warehouseId} onClose={() => setShowAddShift(false)} dark={dark} />, document.body)}
      {editingMember && typeof window !== "undefined" && createPortal(
        <EditMemberDialog member={editingMember} warehouseId={warehouseId} warehouseShifts={shifts ?? []} onClose={() => setEditingMember(null)} dark={dark} />, document.body)}

      {/* Header */}
      <div className="flex items-center gap-3 flex-wrap">
        <Link href="/dashboard/warehouses"
          className={`w-9 h-9 rounded-xl border flex items-center justify-center transition-colors ${
            dark ? "border-white/[0.07] hover:bg-white/[0.07]" : "border-black/[0.07] hover:bg-black/[0.04]"
          }`}>
          <ArrowLeft size={15} className={txtMut} />
        </Link>
        <div className="w-10 h-10 bg-[#FFD600] rounded-2xl flex items-center justify-center">
          <Building2 size={18} className="text-black" />
        </div>
        <div>
          <h2 style={U} className={`text-[20px] leading-none ${txtMain}`}>{warehouse.nom}</h2>
          <div className="flex items-center gap-1.5 mt-1">
            <MapPin size={11} className={txtMut} />
            <span className={`text-[12px] ${txtMut}`}>{warehouse.adresse?.ville ?? "—"}, {warehouse.adresse?.pays ?? ""}</span>
          </div>
        </div>
        <span className={`ml-1 inline-flex px-3 py-1 rounded-full text-[11px] font-bold ${
          warehouse.status === "actif" ? "bg-[#22c55e]/12 text-[#22c55e] border border-[#22c55e]/20"
          : warehouse.status === "maintenance" ? "bg-[#fb923c]/12 text-[#fb923c] border border-[#fb923c]/20"
          : "bg-white/10 text-white/40"
        }`}>
          {warehouse.status === "actif" ? "● Actif" : warehouse.status === "maintenance" ? "⚙ Maintenance" : "○ Inactif"}
        </span>
        <div className="ml-auto flex items-center gap-2">
          <button onClick={() => setShowEdit(true)}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl border text-[12px] font-bold transition-colors ${
              dark ? "border-white/[0.07] text-white hover:bg-white/[0.07]" : "border-black/[0.07] text-[#111] hover:bg-black/[0.04]"
            }`}>
            <Pencil size={13} /> Modifier
          </button>
          <button onClick={() => setShowDelete(true)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#E24B4A]/20 text-[12px] font-bold text-[#E24B4A] hover:bg-[#E24B4A]/8 transition-colors">
            <Trash2 size={13} /> Supprimer
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-4 gap-3">
        {[
          { label: "Responsables",  value: (warehouse as any).nb_responsables_actifs ?? 0, sub: "actifs",         icon: Users,          accent: true  },
          { label: "Membres",       value: (warehouse as any).nb_ouvriers ?? 0,            sub: "assignés",       icon: Users,          accent: false },
          { label: "Shifts actifs", value: shifts?.length ?? 0,                            sub: "en cours",       icon: Clock,          accent: false },
          { label: "Transferts",    value: transfers?.length ?? 0,                         sub: "depuis ce site", icon: ArrowLeftRight, accent: false },
        ].map(({ label, value, sub, icon: Icon, accent }, i) => (
          <motion.div key={label}
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07, duration: 0.4 }}
            className={`rounded-2xl p-5 flex flex-col gap-3 ${accent ? "bg-[#FFD600]" : cardBg}`}>
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${accent ? "bg-black/10" : "bg-[#FFD600]/10"}`}>
              <Icon size={18} className={accent ? "text-black" : "text-[#FFD600]"} />
            </div>
            <div>
              <p className={`text-[10px] uppercase tracking-[0.12em] font-semibold mb-1 ${accent ? "text-black/55" : txtMut}`}>{label}</p>
              <p style={U} className={`text-[28px] leading-none ${accent ? "text-black" : txtMain}`}>{value}</p>
              <p className={`text-[11px] mt-1 ${accent ? "text-black/50" : txtMut}`}>{sub}</p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Info cards */}
      <div className="grid grid-cols-2 gap-4">
        {[
          {
            title: "Adresse", icon: MapPin,
            rows: [
              { label: "Rue",         value: warehouse.adresse?.rue },
              { label: "Ville",       value: warehouse.adresse?.ville },
              { label: "Gouvernorat", value: warehouse.adresse?.gouvernorat },
              { label: "Code postal", value: warehouse.adresse?.code_postal },
              { label: "Pays",        value: warehouse.adresse?.pays },
            ],
          },
          {
            title: "Informations", icon: Package,
            rows: [
              { label: "Type",           value: warehouse.type,                     badge: true  },
              { label: "Statut",         value: warehouse.status,                   status: true },
              { label: "Téléphone",      value: (warehouse as any).telephone },
              { label: "Email",          value: (warehouse as any).email },
              { label: "Date ouverture", value: (warehouse as any).date_ouverture },
            ],
          },
        ].map(({ title, icon: Icon, rows }, ci) => (
          <motion.div key={title}
            initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 + ci * 0.1 }}
            className={`${cardBg} rounded-2xl p-5`}>
            <div className="flex items-center gap-2 mb-4">
              <div className="w-7 h-7 rounded-lg bg-[#FFD600]/10 flex items-center justify-center">
                <Icon size={13} className="text-[#FFD600]" />
              </div>
              <p style={U} className={`text-[13px] ${txtMain}`}>{title}</p>
            </div>
            <div className="space-y-2.5">
              {rows.map(({ label, value, badge, status }: any) => (
                value ? (
                  <div key={label} className="flex justify-between items-center">
                    <span className={`text-[12px] ${txtSub}`}>{label}</span>
                    {status ? (
                      <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        value === "actif" ? "bg-[#22c55e]/12 text-[#22c55e]"
                        : value === "maintenance" ? "bg-[#fb923c]/12 text-[#fb923c]"
                        : "bg-white/10 text-white/40"
                      }`}>{value === "actif" ? "Actif" : value === "maintenance" ? "Maintenance" : "Inactif"}</span>
                    ) : badge ? (
                      <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                        dark ? "bg-white/10 text-white" : "bg-black/[0.05] text-[#111]"
                      }`}>{value}</span>
                    ) : (
                      <span className={`text-[12px] font-semibold ${txtMain}`}>{value}</span>
                    )}
                  </div>
                ) : null
              ))}
            </div>
          </motion.div>
        ))}
      </div>

      {/* Tabs */}
      <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}
        className={`${cardBg} rounded-2xl overflow-hidden`}>

        <div className={`flex items-center border-b ${divider}`}>
          {[
            { key: "membres",    label: "Membres",    icon: Users,          count: members?.length ?? 0   },
            { key: "shifts",     label: "Shifts",     icon: Clock,          count: shifts?.length ?? 0    },
            { key: "transferts", label: "Transferts", icon: ArrowLeftRight, count: transfers?.length ?? 0 },
          ].map(({ key, label, icon: Icon, count }) => (
            <button key={key} onClick={() => setActiveTab(key as any)}
              className={`flex items-center gap-2 px-5 py-3.5 text-[13px] font-semibold transition-all border-b-2 ${
                activeTab === key ? "border-[#FFD600] text-[#FFD600]" : `border-transparent ${txtMut}`
              }`}>
              <Icon size={14} />
              {label}
              <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                activeTab === key ? "bg-[#FFD600] text-black"
                : dark ? "bg-white/[0.07] text-white/50" : "bg-black/[0.05] text-[#555]"
              }`}>{count}</span>
            </button>
          ))}
          <div className="ml-auto mr-4 flex items-center gap-2">
            {activeTab === "membres" && (
              <button onClick={() => setShowAddMember(true)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FFD600] text-black text-[12px] font-bold hover:bg-yellow-300 transition-colors">
                <UserPlus size={13} /> Assigner un membre
              </button>
            )}
            {activeTab === "shifts" && (
              <button onClick={() => setShowAddShift(true)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FFD600] text-black text-[12px] font-bold hover:bg-yellow-300 transition-colors">
                <Plus size={13} /> Ajouter un shift
              </button>
            )}
          </div>
        </div>

        {/* Tab Membres */}
        {activeTab === "membres" && (
          !members || members.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 gap-3">
              <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${dark ? "bg-white/[0.05]" : "bg-black/[0.04]"}`}>
                <Users size={22} className={txtMut} />
              </div>
              <p className={`text-[13px] font-medium ${txtMut}`}>Aucun membre assigné</p>
              <button onClick={() => setShowAddMember(true)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FFD600] text-black text-[12px] font-bold hover:bg-yellow-300 transition-colors">
                <UserPlus size={13} /> Assigner un membre
              </button>
            </div>
          ) : (
            <div className={`divide-y ${dark ? "divide-white/[0.05]" : "divide-black/[0.04]"}`}>
              {members.map((m: any, i: number) => (
                <motion.div key={m.id}
                  initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }}
                  className={`flex items-center gap-3 px-5 py-4 transition-colors ${rowHov}`}>
                  <div className="w-9 h-9 rounded-full bg-[#FFD600] flex items-center justify-center text-black text-[11px] font-black flex-shrink-0">
                    {(m.user_detail?.username ?? "?").slice(0, 2).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p style={U} className={`text-[13px] truncate ${txtMain}`}>{m.user_detail?.full_name ?? m.user_detail?.username ?? "—"}</p>
                    <p className={`text-[11px] ${txtSub}`}>{m.user_detail?.email ?? "—"}</p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className={`inline-flex px-2.5 py-1 rounded-full text-[10px] font-bold ${ROLE_COLORS[m.role] ?? "bg-white/10 text-white/50 border border-white/10"}`}>
                      {m.role_display ?? m.role}
                    </span>
                    {m.shift_detail && (
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-medium ${
                        dark ? "bg-white/[0.07] text-white/60" : "bg-black/[0.05] text-[#333]"
                      }`}>
                        <Clock size={10} />
                        {m.shift_detail.heure_debut?.slice(0, 5)} → {m.shift_detail.heure_fin?.slice(0, 5)}
                      </span>
                    )}
                    <span className={`text-[11px] ${txtSub}`}>{m.date_prise_poste}</span>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                      m.is_active ? "bg-[#22c55e]/12 text-[#22c55e]" : dark ? "bg-white/10 text-white/40" : "bg-black/[0.05] text-[#555]"
                    }`}>{m.is_active ? "Actif" : "Inactif"}</span>
                    <button onClick={() => setEditingMember(m)}
                      className={`w-7 h-7 rounded-xl border flex items-center justify-center transition-colors ${
                        dark ? "border-white/[0.07] hover:bg-white/[0.07]" : "border-black/[0.07] hover:bg-black/[0.04]"
                      }`}>
                      <Settings size={12} className={txtMut} />
                    </button>
                    <button onClick={() => removeMember.mutate(m.id)}
                      className="w-7 h-7 rounded-xl border border-[#E24B4A]/20 flex items-center justify-center hover:bg-[#E24B4A]/8 transition-colors">
                      <UserMinus size={12} className="text-[#E24B4A]" />
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          )
        )}

        {/* Tab Shifts */}
        {activeTab === "shifts" && (
          !shifts || shifts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 gap-3">
              <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${dark ? "bg-white/[0.05]" : "bg-black/[0.04]"}`}>
                <Clock size={22} className={txtMut} />
              </div>
              <p className={`text-[13px] font-medium ${txtMut}`}>Aucun shift sur ce site</p>
              <button onClick={() => setShowAddShift(true)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FFD600] text-black text-[12px] font-bold hover:bg-yellow-300 transition-colors">
                <Plus size={13} /> Ajouter un shift
              </button>
            </div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className={`${thBg} border-b ${divider}`}>
                  {["Nom","Début","Fin","Durée","Sites"].map(h => (
                    <th key={h} className={`text-left px-5 py-3 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {shifts.map((s: any) => (
                  <tr key={s.id} className={`border-b ${divider} transition-colors ${rowHov}`}>
                    <td style={U} className={`px-5 py-3.5 text-[13px] ${txtMain}`}>{s.nom}</td>
                    <td className={`px-5 py-3.5 text-[13px] ${txtSub}`}>{s.heure_debut?.slice(0, 5)}</td>
                    <td className={`px-5 py-3.5 text-[13px] ${txtSub}`}>{s.heure_fin?.slice(0, 5)}</td>
                    <td className="px-5 py-3.5">
                      <span className="inline-flex px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#FFD600]/12 text-[#c49a00] border border-[#FFD600]/20">
                        {s.duree_heures}h
                      </span>
                    </td>
                    <td className={`px-5 py-3.5 text-[13px] ${txtSub}`}>{s.nb_warehouses} site{s.nb_warehouses > 1 ? "s" : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )
        )}

        {/* Tab Transferts */}
        {activeTab === "transferts" && (
          !transfers || transfers.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 gap-3">
              <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${dark ? "bg-white/[0.05]" : "bg-black/[0.04]"}`}>
                <ArrowLeftRight size={22} className={txtMut} />
              </div>
              <p className={`text-[13px] font-medium ${txtMut}`}>Aucun transfert depuis ce site</p>
            </div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className={`${thBg} border-b ${divider}`}>
                  {["Référence","Destination","Créé par","Date","Statut"].map(h => (
                    <th key={h} className={`text-left px-5 py-3 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {transfers.map((t: any) => {
                  const st = TRANSFER_STATUS[t.status] ?? { label: t.status_display ?? t.status, cls: "bg-white/10 text-white/50" };
                  return (
                    <tr key={t.id} className={`border-b ${divider} transition-colors ${rowHov}`}>
                      <td style={U} className={`px-5 py-3.5 text-[12px] ${txtSub}`}>{t.reference}</td>
                      <td style={U} className={`px-5 py-3.5 text-[13px] ${txtMain}`}>{t.destination_warehouse_nom}</td>
                      <td className={`px-5 py-3.5 text-[13px] ${txtSub}`}>{t.created_by?.username ?? "—"}</td>
                      <td className={`px-5 py-3.5 text-[12px] ${txtSub}`}>{new Date(t.created_at).toLocaleDateString("fr-FR")}</td>
                      <td className="px-5 py-3.5">
                        <span className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-bold ${st.cls}`}>{st.label}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )
        )}
      </motion.div>
    </motion.div>
  );
}