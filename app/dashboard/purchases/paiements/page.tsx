"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import { useDarkMode } from "@/hooks/useDarkMode";
import { useCreatePaiement, usePurchases, usePaiements } from "@/hooks/usePurchases";
import {
  CreditCard, Plus, X, Search, CheckCircle,
  Clock, AlertTriangle, Eye, ChevronDown,
} from "lucide-react";

/* ── Font ────────────────────────────────────────────────────── */
const U: React.CSSProperties = {
  fontFamily: "var(--font-sans, 'Inter', system-ui, sans-serif)",
  letterSpacing: "-0.02em",
  fontWeight: 800,
};

/* ── Helpers ─────────────────────────────────────────────────── */
function fmtDT(val: number | string) {
  const n = Number(val);
  if (!n) return "0 DT";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M DT`;
  if (n >= 1_000)     return `${(n / 1_000).toFixed(1)}k DT`;
  return `${n.toFixed(2)} DT`;
}
function getCode(p: any) { return `ACH-${String(p.id).padStart(4, "0")}`; }

/* ── Statut paiement ─────────────────────────────────────────── */
const STATUT_PAIEMENT: Record<string, { label: string; light: string; dark: string; dot: string }> = {
  en_attente_paiement: { label: "Non payé", light: "bg-[#E24B4A]/12 text-[#E24B4A] border border-[#E24B4A]/20", dark: "bg-[#E24B4A]/12 text-[#E24B4A] border border-[#E24B4A]/20", dot: "#E24B4A" },
  partiellement_paye:  { label: "Partiel",  light: "bg-[#60a5fa]/12 text-[#3b82f6] border border-[#60a5fa]/20", dark: "bg-[#60a5fa]/12 text-[#60a5fa] border border-[#60a5fa]/20", dot: "#60a5fa" },
  paye:                { label: "Payé",     light: "bg-[#22c55e]/12 text-[#22c55e] border border-[#22c55e]/20", dark: "bg-[#22c55e]/12 text-[#22c55e] border border-[#22c55e]/20", dot: "#22c55e" },
};

const MODE_PAIEMENT = ["virement", "cheque", "especes", "traite"];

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
        className={`w-full ${wide ? "max-w-2xl" : "max-w-md"} mx-4 rounded-2xl shadow-2xl flex flex-col border ${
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
  const divCls = dark ? "border-white/[0.07]" : "border-black/[0.07]";
  return (
    <div className={`flex-shrink-0 flex items-center justify-between px-6 py-5 border-b ${divCls}`}>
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

function CloseBtn({ onClick, dark }: { onClick: () => void; dark: boolean }) {
  return (
    <button onClick={onClick}
      className={`flex-1 py-3 rounded-xl border text-[13px] font-bold transition-colors ${
        dark ? "border-white/[0.07] text-white hover:bg-white/[0.07]"
             : "border-black/[0.07] text-[#111] hover:bg-black/[0.04]"
      }`}>
      Fermer
    </button>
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

function inpCls(dark: boolean) {
  return `w-full px-4 py-3 text-[13px] rounded-xl border transition-colors focus:outline-none ${
    dark
      ? "bg-[#111] border-white/[0.07] text-white placeholder:text-white/30 focus:border-[#FFD600]/40 [&>option]:bg-[#111] [&>option]:text-white"
      : "bg-white border-black/[0.07] text-[#111] placeholder:text-black/30 focus:border-[#FFD600]/60 [&>option]:bg-white [&>option]:text-[#111]"
  }`;
}

/* ── AchatDetailDialog ───────────────────────────────────────── */
function AchatDetailDialog({ achat, onClose, dark }: {
  achat: any; onClose: () => void; dark: boolean;
}) {
  const { data: paiements } = usePaiements({ achat: achat.id });
  const statut = achat.statut_paiement ?? achat.statut;
  const sp = STATUT_PAIEMENT[statut] ?? {
    label: statut,
    light: "bg-black/[0.05] text-[#555] border border-black/[0.07]",
    dark:  "bg-white/10 text-white/50 border border-white/10",
    dot:   "#9CA3AF",
  };

  const txtMain = dark ? "text-white"    : "text-[#111]";
  const txtMut  = dark ? "text-white/60" : "text-[#333]";
  const divCls  = dark ? "border-white/[0.07]" : "border-black/[0.07]";
  const rowBg   = dark ? "bg-white/[0.04] border-white/[0.07]" : "bg-[#f8f8f8] border-black/[0.07]";
  const thBg    = dark ? "bg-[#222] border-white/[0.07]" : "bg-[#f8f8f8] border-black/[0.07]";

  return (
    <Modal onClose={onClose} dark={dark} wide>
      <MHead
        title={getCode(achat)}
        sub={`${achat.fournisseur_nom} · ${achat.depot_nom ?? "—"}`}
        icon={<div className={`w-10 h-10 rounded-xl flex items-center justify-center ${dark ? "bg-white/10" : "bg-[#111]"}`}>
          <CreditCard size={17} className="text-white" />
        </div>}
        onClose={onClose} dark={dark}
      />

      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
        {/* Statut + date */}
        <div className="grid grid-cols-2 gap-3">
          <div className={`p-3 rounded-xl border ${rowBg}`}>
            <p className={`text-[10px] uppercase tracking-wider mb-1.5 ${txtMut}`}>Statut paiement</p>
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${dark ? sp.dark : sp.light}`}>
              <span className="w-1.5 h-1.5 rounded-full" style={{ background: sp.dot }} />
              {sp.label}
            </span>
          </div>
          <div className={`p-3 rounded-xl border ${rowBg}`}>
            <p className={`text-[10px] uppercase tracking-wider mb-1.5 ${txtMut}`}>Date réception</p>
            <p style={U} className={`text-[13px] ${txtMain}`}>
              {achat.date_reception ? new Date(achat.date_reception).toLocaleDateString("fr-FR") : "—"}
            </p>
          </div>
        </div>

        {/* Montants */}
        <div className="p-4 bg-[#FFD600] rounded-xl">
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: "Montant TTC", value: fmtDT(achat.montant_ttc)     },
              { label: "Payé",        value: fmtDT(achat.montant_paye)    },
              { label: "Restant",     value: fmtDT(achat.montant_restant), big: true },
            ].map(({ label, value, big }) => (
              <div key={label}>
                <p className="text-[10px] text-black/60 uppercase tracking-wider mb-1">{label}</p>
                <p style={U} className={`text-black ${big ? "text-[16px]" : "text-[13px]"}`}>{value}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Infos */}
        <div className={`p-4 rounded-xl border space-y-2 ${rowBg}`}>
          <p style={U} className={`text-[12px] mb-1 ${txtMain}`}>Détails financiers</p>
          {[
            { label: "Montant HT",          value: fmtDT(achat.montant_ht)  },
            { label: `TVA (${achat.tva}%)`, value: fmtDT(achat.montant_tva) },
            ...(Number(achat.frais_livraison) > 0       ? [{ label: "Frais livraison",       value: fmtDT(achat.frais_livraison) }]       : []),
            ...(Number(achat.frais_supplementaires) > 0 ? [{ label: "Frais supplémentaires", value: fmtDT(achat.frais_supplementaires) }] : []),
            { label: "Reçu par",    value: achat.recu_par_nom ?? "—" },
            { label: "Stock entré", value: achat.stock_entre ? "✓ Oui" : "✗ Non" },
          ].map(({ label, value }) => (
            <div key={label} className="flex justify-between">
              <span className={`text-[12px] ${txtMut}`}>{label}</span>
              <span style={U} className={`text-[12px] ${
                label === "Stock entré"
                  ? achat.stock_entre ? "text-[#22c55e]" : "text-[#E24B4A]"
                  : txtMain
              }`}>{value}</span>
            </div>
          ))}
        </div>

        {/* Produits */}
        {(achat.lignes ?? []).length > 0 && (
          <div>
            <p className={`text-[10px] font-bold uppercase tracking-[0.12em] mb-2 ${dark ? "text-white" : "text-[#111]"}`}>
              Produits ({achat.lignes.length})
            </p>
            <div className={`rounded-xl border overflow-hidden ${divCls}`}>
              <table className="w-full">
                <thead>
                  <tr className={`border-b ${thBg}`}>
                    {["Produit","Qté reçue","Prix achat","Total"].map(h => (
                      <th key={h} className={`text-left px-4 py-2 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {achat.lignes.map((l: any) => (
                    <tr key={l.id} className={`border-b last:border-0 transition-colors ${
                      dark ? "border-white/[0.05] hover:bg-white/[0.04]" : "border-black/[0.04] hover:bg-black/[0.025]"
                    }`}>
                      <td style={U} className={`px-4 py-2.5 text-[12px] ${txtMain}`}>{l.produit_nom}</td>
                      <td className={`px-4 py-2.5 text-[12px] ${txtMut}`}>{l.quantite_recue}</td>
                      <td className={`px-4 py-2.5 text-[12px] ${txtMut}`}>{fmtDT(l.prix_achat)}</td>
                      <td style={U} className={`px-4 py-2.5 text-[12px] ${txtMain}`}>{fmtDT(l.montant_total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Paiements */}
        <div>
          <p className={`text-[10px] font-bold uppercase tracking-[0.12em] mb-2 ${dark ? "text-white" : "text-[#111]"}`}>
            Tranches de paiement ({(paiements ?? []).length})
          </p>
          {(paiements ?? []).length === 0 ? (
            <div className={`p-4 rounded-xl border text-center text-[12px] ${rowBg} ${txtMut}`}>
              Aucun paiement enregistré
            </div>
          ) : (
            <div className={`rounded-xl border overflow-hidden ${divCls}`}>
              <table className="w-full">
                <thead>
                  <tr className={`border-b ${thBg}`}>
                    {["Date","Montant","Mode","Restant après"].map(h => (
                      <th key={h} className={`text-left px-4 py-2 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(paiements ?? []).map((p: any) => (
                    <tr key={p.id} className={`border-b last:border-0 transition-colors ${
                      dark ? "border-white/[0.05] hover:bg-white/[0.04]" : "border-black/[0.04] hover:bg-black/[0.025]"
                    }`}>
                      <td className={`px-4 py-2.5 text-[11px] ${txtMut}`}>
                        {new Date(p.created_at).toLocaleDateString("fr-FR")}
                      </td>
                      <td style={U} className="px-4 py-2.5 text-[12px] text-[#22c55e]">{fmtDT(p.montant)}</td>
                      <td className={`px-4 py-2.5 text-[11px] capitalize ${txtMut}`}>
                        {p.mode_display ?? p.mode_paiement ?? "—"}
                      </td>
                      <td style={U} className={`px-4 py-2.5 text-[11px] ${txtMain}`}>{fmtDT(p.restant_apres)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <MFoot dark={dark}><CloseBtn onClick={onClose} dark={dark} /></MFoot>
    </Modal>
  );
}

/* ── CreatePaiementDialog ────────────────────────────────────── */
function CreatePaiementDialog({ achat, onClose, dark }: {
  achat: any; onClose: () => void; dark: boolean;
}) {
  const createPaiement = useCreatePaiement();
  const restant        = Number(achat.montant_restant ?? 0);
  const [form, setForm] = useState({
    montant:          restant.toFixed(2),
    mode_paiement:    "virement",
    note:             "",
    paiement_complet: false,
  });
  const [error, setError] = useState("");

  const txtMain = dark ? "text-white"    : "text-[#111]";
  const txtMut  = dark ? "text-white/60" : "text-[#333]";
  const rowBg   = dark ? "bg-white/[0.04] border-white/[0.07]" : "bg-[#f8f8f8] border-black/[0.07]";

  async function handleSubmit() {
    if (!form.mode_paiement)                                      { setError("Sélectionnez un mode de paiement."); return; }
    if (!form.paiement_complet && Number(form.montant) <= 0)      { setError("Montant invalide."); return; }
    if (!form.paiement_complet && Number(form.montant) > restant) { setError(`Montant supérieur au restant (${fmtDT(restant)}).`); return; }
    try {
      await createPaiement.mutateAsync({
        achat:         achat.id,
        montant:       form.paiement_complet ? restant : Number(form.montant),
        mode_paiement: form.mode_paiement,
        note:          form.note,
      });
      onClose();
    } catch (err: any) {
      const msg = err?.response?.data?.detail ?? err?.response?.data?.montant ?? err?.response?.data;
      setError(typeof msg === "string" ? msg : JSON.stringify(msg) ?? "Erreur.");
    }
  }

  return (
    <Modal onClose={onClose} dark={dark}>
      <MHead
        title="Enregistrer un paiement"
        sub={`${getCode(achat)} · Restant : ${fmtDT(restant)}`}
        icon={<div className="w-10 h-10 bg-[#FFD600] rounded-xl flex items-center justify-center">
          <CreditCard size={17} className="text-black" />
        </div>}
        onClose={onClose} dark={dark}
      />

      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
        {/* Résumé */}
        <div className={`p-4 rounded-xl border space-y-2 ${rowBg}`}>
          {[
            { label: "Fournisseur", value: achat.fournisseur_nom,              cls: txtMain                    },
            { label: "Montant TTC", value: fmtDT(achat.montant_ttc),           cls: `font-bold ${txtMain}`     },
            { label: "Déjà payé",   value: fmtDT(Number(achat.montant_paye)),  cls: "font-medium text-[#22c55e]"},
            { label: "Restant",     value: fmtDT(restant),                     cls: "font-black text-[#E24B4A]" },
          ].map(({ label, value, cls }) => (
            <div key={label} className="flex justify-between items-center">
              <span className={`text-[12px] ${txtMut}`}>{label}</span>
              <span style={U} className={`text-[12px] ${cls}`}>{value}</span>
            </div>
          ))}
        </div>

        {/* Toggle paiement complet */}
        <div className={`flex items-center justify-between p-4 rounded-xl border ${
          dark ? "bg-[#FFD600]/6 border-[#FFD600]/15" : "bg-yellow-50 border-yellow-100"
        }`}>
          <div>
            <p style={U} className={`text-[13px] ${txtMain}`}>Paiement complet</p>
            <p className={`text-[11px] mt-0.5 ${txtMut}`}>{fmtDT(restant)}</p>
          </div>
          <button
            onClick={() => setForm(p => ({ ...p, paiement_complet: !p.paiement_complet, montant: restant.toFixed(2) }))}
            className={`w-11 h-6 rounded-full transition-colors relative flex-shrink-0 ${
              form.paiement_complet ? "bg-[#FFD600]" : dark ? "bg-white/20" : "bg-black/20"
            }`}>
            <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${
              form.paiement_complet ? "translate-x-5" : "translate-x-0.5"
            }`} />
          </button>
        </div>

        {/* Montant */}
        {!form.paiement_complet && (
          <div>
            <label className={`block text-[10px] font-bold uppercase tracking-[0.12em] mb-2 ${dark ? "text-white" : "text-[#111]"}`}>
              Montant (DT) <span className="text-[#E24B4A]">*</span>
            </label>
            <input
              type="number" step="0.01" min={0.01} max={restant}
              value={form.montant}
              onChange={e => setForm(p => ({ ...p, montant: e.target.value }))}
              className={inpCls(dark)}
            />
          </div>
        )}

        {/* Mode paiement */}
        <div>
          <label className={`block text-[10px] font-bold uppercase tracking-[0.12em] mb-2 ${dark ? "text-white" : "text-[#111]"}`}>
            Mode <span className="text-[#E24B4A]">*</span>
          </label>
          <div className="grid grid-cols-4 gap-2">
            {MODE_PAIEMENT.map(m => (
              <button key={m}
                onClick={() => setForm(p => ({ ...p, mode_paiement: m }))}
                className={`py-2.5 rounded-xl text-[11px] font-bold border-2 capitalize transition-all ${
                  form.mode_paiement === m
                    ? "border-[#FFD600] bg-[#FFD600] text-black"
                    : dark
                    ? "border-white/[0.07] text-white/50 hover:border-white/20"
                    : "border-black/[0.07] text-[#555] hover:border-black/20"
                }`}>
                {m}
              </button>
            ))}
          </div>
        </div>

        {/* Note */}
        <div>
          <label className={`block text-[10px] font-bold uppercase tracking-[0.12em] mb-2 ${dark ? "text-white" : "text-[#111]"}`}>
            Note
          </label>
          <input
            value={form.note}
            onChange={e => setForm(p => ({ ...p, note: e.target.value }))}
            placeholder="Note optionnelle..."
            className={inpCls(dark)}
          />
        </div>

        {error && (
          <div className="px-4 py-3 bg-[#E24B4A]/10 border border-[#E24B4A]/20 rounded-xl">
            <p className="text-[12px] text-[#E24B4A] font-medium">{error}</p>
          </div>
        )}
      </div>

      <MFoot dark={dark}>
        <CancelBtn onClick={onClose} dark={dark} />
        <button onClick={handleSubmit} disabled={createPaiement.isPending}
          className="flex-1 py-3 rounded-xl bg-[#FFD600] text-black text-[13px] font-bold hover:bg-yellow-300 disabled:opacity-50 flex items-center justify-center gap-2 transition-colors">
          {createPaiement.isPending
            ? <><span className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />Enregistrement...</>
            : <><CreditCard size={15} />Enregistrer</>}
        </button>
      </MFoot>
    </Modal>
  );
}

/* ══════════════════════════════════════════════════════════════ */
/*  PAGE                                                          */
/* ══════════════════════════════════════════════════════════════ */
export default function PaiementsPage() {
  const dark = useDarkMode();
  const { data: purchases, isLoading } = usePurchases();
  const [search,       setSearch]       = useState("");
  const [statutFilter, setStatutFilter] = useState("");
  const [payingAchat,  setPayingAchat]  = useState<any>(null);
  const [viewingAchat, setViewingAchat] = useState<any>(null);

  const getStatut = (p: any) => p.statut_paiement ?? p.statut;

  const filtered = (purchases ?? []).filter((p: any) => {
    const statut = getStatut(p);
    const code   = getCode(p).toLowerCase();
    return (
      (statutFilter === "" || statut === statutFilter) &&
      (code.includes(search.toLowerCase()) ||
       (p.fournisseur_nom ?? "").toLowerCase().includes(search.toLowerCase()) ||
       (p.depot_nom ?? "").toLowerCase().includes(search.toLowerCase()))
    );
  });

  const valeur_restante = (purchases ?? []).reduce((s: number, p: any) => s + Number(p.montant_restant ?? 0), 0);
  const non_paye        = (purchases ?? []).filter((p: any) => getStatut(p) === "en_attente_paiement").length;
  const partiel         = (purchases ?? []).filter((p: any) => getStatut(p) === "partiellement_paye").length;
  const paye            = (purchases ?? []).filter((p: any) => getStatut(p) === "paye").length;
  const total           = purchases?.length ?? 0;

  /* ── tokens ── */
  const txtMain = dark ? "text-white"    : "text-[#111]";
  const txtSub  = dark ? "text-white/70" : "text-[#333]";
  const txtMut  = dark ? "text-white/50" : "text-[#555]";
  const cardBg  = dark ? "bg-[#1a1a1a] border border-white/[0.07]" : "bg-white border border-black/[0.07] shadow-sm";
  const divider = dark ? "border-white/[0.07]" : "border-black/[0.07]";
  const rowHov  = dark ? "hover:bg-white/[0.04]" : "hover:bg-black/[0.025]";
  const thBg    = dark ? "bg-[#222]" : "bg-[#f8f8f8]";

  const kpis = [
    { label: "Restant à payer",    value: fmtDT(valeur_restante), sub: `${non_paye} non payé${non_paye > 1 ? "s" : ""}`, icon: AlertTriangle, accent: true  },
    { label: "Payés",              value: String(paye),            sub: "intégralement réglés",                           icon: CheckCircle,   accent: false },
    { label: "Partiels",           value: String(partiel),         sub: "paiement partiel",                               icon: Clock,         accent: false },
    { label: "Total achats",       value: String(total),           sub: "réceptions",                                     icon: CreditCard,    accent: false },
  ];

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}
      className="space-y-5">

      {payingAchat  && typeof window !== "undefined" && createPortal(<CreatePaiementDialog achat={payingAchat}  onClose={() => setPayingAchat(null)}  dark={dark} />, document.body)}
      {viewingAchat && typeof window !== "undefined" && createPortal(<AchatDetailDialog    achat={viewingAchat} onClose={() => setViewingAchat(null)} dark={dark} />, document.body)}

      {/* ── KPI Cards ── */}
      <div className="grid grid-cols-4 gap-3">
        {kpis.map(({ label, value, sub, icon: Icon, accent }, i) => (
          <motion.div key={label}
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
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
              <p style={U} className={`text-[28px] leading-none ${accent ? "text-black" : txtMain}`}>{value}</p>
              <p className={`text-[11px] mt-1 ${accent ? "text-black/50" : txtMut}`}>{sub}</p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* ── Table ── */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.32, duration: 0.4 }}
        className={`${cardBg} rounded-2xl overflow-hidden`}>

        {/* Toolbar */}
        <div className={`flex items-center gap-3 px-5 py-4 border-b flex-wrap ${divider}`}>
          <p style={U} className={`text-[15px] ${txtMain}`}>
            Paiements <span className="text-[#FFD600]">({filtered.length})</span>
          </p>
          <div className="relative">
            <Search size={13} className={`absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${txtMut}`} />
            <input type="text" placeholder="Rechercher..." value={search}
              onChange={e => setSearch(e.target.value)}
              className={`pl-9 pr-4 py-2.5 text-[12px] rounded-xl border w-44 focus:outline-none transition-colors ${
                dark
                  ? "bg-[#111] border-white/[0.07] text-white placeholder:text-white/30 focus:border-[#FFD600]/40"
                  : "bg-white border-black/[0.07] text-[#111] placeholder:text-black/30 focus:border-[#FFD600]/60"
              }`} />
          </div>
          <div className="relative">
            <select value={statutFilter} onChange={e => setStatutFilter(e.target.value)}
              className={`pl-3 pr-8 py-2.5 text-[12px] rounded-xl border appearance-none focus:outline-none transition-colors ${
                dark
                  ? "bg-[#111] border-white/[0.07] text-white [&>option]:bg-[#111] focus:border-[#FFD600]/40"
                  : "bg-white border-black/[0.07] text-[#111] [&>option]:bg-white focus:border-[#FFD600]/60"
              }`}>
              <option value="">Tous les statuts</option>
              {Object.entries(STATUT_PAIEMENT).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>
            <ChevronDown size={12} className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none ${dark ? "text-white/40" : "text-black/40"}`} />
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
          <div className={`flex items-center justify-center py-16 text-[13px] ${txtMut}`}>
            Aucun paiement trouvé
          </div>
        )}

        {/* Table */}
        {!isLoading && filtered.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px]">
              <thead>
                <tr className={`${thBg} border-b ${divider}`}>
                  {["Code","Fournisseur","Dépôt","Date","Montant TTC","Payé","Restant","Statut","Actions"].map(h => (
                    <th key={h} className={`text-left px-5 py-3 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((p: any, i: number) => {
                  const statut  = getStatut(p);
                  const sp      = STATUT_PAIEMENT[statut] ?? {
                    label: statut,
                    light: "bg-black/[0.05] text-[#555] border border-black/[0.07]",
                    dark:  "bg-white/10 text-white/50 border border-white/10",
                    dot:   "#9CA3AF",
                  };
                  const canPay  = statut !== "paye";
                  const restant = Number(p.montant_restant ?? 0);

                  return (
                    <motion.tr key={p.id}
                      initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.03 }}
                      className={`border-b ${divider} transition-colors ${rowHov}`}
                    >
                      <td className="px-5 py-3.5">
                        <p style={U} className={`text-[12px] ${txtMut}`}>{getCode(p)}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        <p style={U} className={`text-[13px] ${txtMain}`}>{p.fournisseur_nom}</p>
                      </td>
                      <td className={`px-5 py-3.5 text-[13px] ${txtSub}`}>{p.depot_nom ?? "—"}</td>
                      <td className={`px-5 py-3.5 text-[12px] ${txtMut}`}>
                        {p.date_reception ? new Date(p.date_reception).toLocaleDateString("fr-FR") : "—"}
                      </td>
                      <td className="px-5 py-3.5">
                        <p style={U} className={`text-[13px] ${txtMain}`}>{fmtDT(p.montant_ttc)}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        <p style={U} className="text-[13px] text-[#22c55e]">{fmtDT(Number(p.montant_paye))}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        {restant > 0
                          ? <p style={U} className="text-[13px] text-[#E24B4A]">{fmtDT(restant)}</p>
                          : <p style={U} className="text-[13px] text-[#22c55e]">—</p>
                        }
                      </td>
                      <td className="px-5 py-3.5">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                          dark ? sp.dark : sp.light
                        }`}>
                          <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: sp.dot }} />
                          {sp.label}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-1.5">
                          <button onClick={() => setViewingAchat(p)}
                            className={`w-7 h-7 rounded-xl border flex items-center justify-center transition-colors ${
                              dark ? "border-white/[0.07] hover:bg-white/[0.07]" : "border-black/[0.07] hover:bg-black/[0.04]"
                            }`}>
                            <Eye size={12} className={txtMut} />
                          </button>
                          {canPay && (
                            <button onClick={() => setPayingAchat(p)}
                              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#FFD600] text-black text-[11px] font-bold hover:bg-yellow-300 transition-colors">
                              <Plus size={11} /> Payer
                            </button>
                          )}
                        </div>
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}