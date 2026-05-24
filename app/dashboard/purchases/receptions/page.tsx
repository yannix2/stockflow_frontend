// app/dashboard/purchases/receptions/page.tsx
"use client";

import { useState, useMemo, useEffect } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { useDarkMode } from "@/hooks/useDarkMode";
import { usePurchases, usePaiements, useCreatePaiement } from "@/hooks/usePurchases";
import {
  Package, Search, CheckCircle, Clock, TrendingUp,
  Eye, X, SlidersHorizontal, ArrowUpDown,
  CreditCard, Plus,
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
function getCode(p: any) { return `ACH-${String(p.id).padStart(4, "0")}`; }

const STATUT_PAIEMENT: Record<string, { label: string; light: string; dark: string; dot: string }> = {
  en_attente_paiement: { label: "Non payé", light: "bg-[#E24B4A]/12 text-[#E24B4A] border border-[#E24B4A]/20", dark: "bg-[#E24B4A]/12 text-[#E24B4A] border border-[#E24B4A]/20", dot: "#E24B4A" },
  partiellement_paye:  { label: "Partiel",  light: "bg-[#60a5fa]/12 text-[#3b82f6] border border-[#60a5fa]/20", dark: "bg-[#60a5fa]/12 text-[#60a5fa] border border-[#60a5fa]/20", dot: "#60a5fa" },
  paye:                { label: "Payé",     light: "bg-[#22c55e]/12 text-[#22c55e] border border-[#22c55e]/20", dark: "bg-[#22c55e]/12 text-[#22c55e] border border-[#22c55e]/20", dot: "#22c55e" },
};

const MODE_PAIEMENT = ["virement", "cheque", "especes", "traite"];
type SortKey = "date" | "montant" | "restant";
type SortDir = "asc" | "desc";

/* ══════════════════════ MODAL SHELL ══════════════════════ */
function Modal({ children, onClose, dark, wide = false }: {
  children: React.ReactNode; onClose: () => void; dark: boolean; wide?: boolean;
}) {
  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 backdrop-blur-sm" onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        onClick={e => e.stopPropagation()}
        className={`w-full ${wide ? "max-w-2xl" : "max-w-md"} mx-4 rounded-2xl shadow-2xl flex flex-col overflow-hidden border ${
          dark ? "bg-[#1a1a1a] border-white/[0.07]" : "bg-white border-black/[0.07]"
        }`}
        style={{ maxHeight: "92vh" }}>
        <div className="h-0.5 w-full bg-gradient-to-r from-[#fff72e] via-[#FFD600] to-[#deae29] flex-shrink-0" />
        {children}
      </motion.div>
    </div>
  );
}

function MHead({ title, sub, icon, onClose, dark }: {
  title: string; sub?: string; icon: React.ReactNode; onClose: () => void; dark: boolean;
}) {
  const divCls  = dark ? "border-white/[0.07]" : "border-black/[0.07]";
  const txtMain = dark ? "text-white"    : "text-[#111]";
  const txtMut  = dark ? "text-white/60" : "text-[#111]/50";
  return (
    <div className={`flex-shrink-0 flex items-center justify-between px-6 py-5 border-b ${divCls}`}>
      <div className="flex items-center gap-3">
        {icon}
        <div>
          <p style={U} className={`text-[15px] ${txtMain}`}>{title}</p>
          {sub && <p className={`text-[11px] mt-0.5 font-medium ${txtMut}`}>{sub}</p>}
        </div>
      </div>
      <button onClick={onClose} className={`w-8 h-8 rounded-xl flex items-center justify-center border transition-colors ${
        dark ? "border-white/[0.07] hover:bg-white/[0.07] text-white" : "border-black/[0.07] hover:bg-black/[0.04] text-[#111]"
      }`}><X size={14} /></button>
    </div>
  );
}

function inpCls(dark: boolean) {
  return `w-full px-4 py-3 text-[13px] rounded-xl border transition-colors focus:outline-none ${
    dark
      ? "bg-[#111] border-white/[0.07] text-white placeholder:text-white/40 focus:border-[#FFD600]/40 [&>option]:bg-[#111] [&>option]:text-white"
      : "bg-white border-black/[0.07] text-[#111] placeholder:text-[#111]/40 focus:border-[#FFD600]/60 [&>option]:bg-white [&>option]:text-[#111]"
  }`;
}

/* ══════════════════════ DETAIL DIALOG ══════════════════════ */
function AchatDetailDialog({ achat, onClose, dark }: { achat: any; onClose: () => void; dark: boolean }) {
  const { data: paiements } = usePaiements({ achat: achat.id });
  const statut = achat.statut_paiement ?? achat.statut;
  const sp = STATUT_PAIEMENT[statut] ?? {
    label: statut,
    light: "bg-black/[0.05] text-[#111] border border-black/[0.07]",
    dark:  "bg-white/10 text-white border border-white/10",
    dot:   "#9CA3AF",
  };

  const txtMain = dark ? "text-white"    : "text-[#111]";
  const txtMut  = dark ? "text-white/60" : "text-[#111]/50";
  const divCls  = dark ? "border-white/[0.07]" : "border-black/[0.07]";
  const rowBg   = dark ? "bg-white/[0.04] border-white/[0.07]" : "bg-[#f8f8f8] border-black/[0.07]";
  const thBg    = dark ? "bg-[#222] border-white/[0.07]" : "bg-[#f8f8f8] border-black/[0.07]";
  const rowHov  = dark ? "hover:bg-white/[0.04]" : "hover:bg-[#FFFDF0]";

  return (
    <Modal onClose={onClose} dark={dark} wide>
      <MHead
        title={getCode(achat)}
        sub={`${achat.fournisseur_nom} · ${achat.depot_nom ?? "—"}`}
        icon={<div className={`w-10 h-10 rounded-xl flex items-center justify-center ${dark ? "bg-white/10" : "bg-[#111]"}`}>
          <Package size={17} className="text-white" />
        </div>}
        onClose={onClose} dark={dark}
      />
      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
        {/* Statut + date */}
        <div className="grid grid-cols-2 gap-3">
          <div className={`p-3 rounded-xl border ${rowBg}`}>
            <p className={`text-[10px] uppercase tracking-wider mb-1.5 font-bold ${txtMut}`}>Statut paiement</p>
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${dark ? sp.dark : sp.light}`}>
              <span className="w-1.5 h-1.5 rounded-full" style={{ background: sp.dot }} />
              {sp.label}
            </span>
          </div>
          <div className={`p-3 rounded-xl border ${rowBg}`}>
            <p className={`text-[10px] uppercase tracking-wider mb-1.5 font-bold ${txtMut}`}>Date réception</p>
            <p style={U} className={`text-[13px] ${txtMain}`}>
              {achat.date_reception ? new Date(achat.date_reception).toLocaleDateString("fr-FR") : "—"}
            </p>
          </div>
        </div>

        {/* Montants */}
        <div className="p-4 bg-[#FFD600] rounded-xl">
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: "Montant TTC", value: fmtDT(achat.montant_ttc) },
              { label: "Payé",        value: fmtDT(achat.montant_paye) },
              { label: "Restant",     value: fmtDT(achat.montant_restant), big: true },
            ].map(({ label, value, big }) => (
              <div key={label}>
                <p className="text-[10px] text-black/60 uppercase tracking-wider mb-1">{label}</p>
                <p style={U} className={`text-black ${big ? "text-[16px]" : "text-[13px]"}`}>{value}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Détails financiers */}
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
              <span className={`text-[12px] font-medium ${txtMut}`}>{label}</span>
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
            <p className={`text-[10px] font-bold uppercase tracking-[0.12em] mb-2 ${txtMut}`}>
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
                    <tr key={l.id} className={`border-b last:border-0 transition-colors ${dark ? "border-white/[0.05]" : "border-black/[0.04]"} ${rowHov}`}>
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

        {/* Tranches paiement */}
        <div>
          <p className={`text-[10px] font-bold uppercase tracking-[0.12em] mb-2 ${txtMut}`}>
            Tranches de paiement ({(paiements ?? []).length})
          </p>
          {(paiements ?? []).length === 0 ? (
            <div className={`p-4 rounded-xl border text-center text-[12px] font-medium ${rowBg} ${txtMut}`}>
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
                    <tr key={p.id} className={`border-b last:border-0 transition-colors ${dark ? "border-white/[0.05]" : "border-black/[0.04]"} ${rowHov}`}>
                      <td className={`px-4 py-2.5 text-[11px] font-medium ${txtMut}`}>
                        {new Date(p.created_at).toLocaleDateString("fr-FR")}
                      </td>
                      <td style={U} className="px-4 py-2.5 text-[12px] text-[#22c55e]">{fmtDT(p.montant)}</td>
                      <td className={`px-4 py-2.5 text-[11px] capitalize font-medium ${txtMut}`}>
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
      <div className={`flex-shrink-0 px-6 py-4 border-t ${divCls}`}>
        <button onClick={onClose} className={`w-full py-3 rounded-xl border text-[13px] font-bold transition-colors ${
          dark ? "border-white/[0.07] text-white hover:bg-white/[0.07]" : "border-black/[0.07] text-[#111] hover:bg-black/[0.04]"
        }`}>Fermer</button>
      </div>
    </Modal>
  );
}

/* ══════════════════════ PAYER DIALOG ══════════════════════ */
function CreatePaiementDialog({ achat, onClose, dark }: { achat: any; onClose: () => void; dark: boolean }) {
  const createPaiement = useCreatePaiement();

  // ── Calcule le vrai restant côté front ──────────────────────
  const restantBrut    = Number(achat.montant_ttc ?? 0) - Number(achat.montant_paye ?? 0);
  const restant        = restantBrut > 0 ? restantBrut : 0;
  const restantArrondi = Math.floor(restant * 1000) / 1000;

  const [form, setForm] = useState({
    montant:          restantArrondi.toFixed(3),
    mode_paiement:    "virement",
    note:             "",
    paiement_complet: false,
  });
  const [error,        setError]        = useState("");
  const [montantFocus, setMontantFocus] = useState(false);

  useEffect(() => {
    setError("");
    setMontantFocus(false);
    setForm({
      montant:          restantArrondi.toFixed(3),
      mode_paiement:    "virement",
      note:             "",
      paiement_complet: false,
    });
  }, [achat.id]);

  const txtMain = dark ? "text-white"    : "text-[#111]";
  const txtMut  = dark ? "text-white/60" : "text-[#111]/50";
  const rowBg   = dark ? "bg-white/[0.04] border-white/[0.07]" : "bg-[#f8f8f8] border-black/[0.07]";
  const divCls  = dark ? "border-white/[0.07]" : "border-black/[0.07]";

  async function handleSubmit() {
    setError("");

    if (!form.mode_paiement) {
      setError("Sélectionnez un mode de paiement."); return;
    }

    const montantFinal = form.paiement_complet
      ? restantArrondi
      : Number(form.montant);

    if (!form.paiement_complet) {
      if (montantFinal <= 0) {
        setError("Montant invalide."); return;
      }
      const diff = parseFloat((montantFinal - restantArrondi).toFixed(3));
      if (diff > 0.001) {
        setError(`Montant supérieur au restant (${fmtDT(restantArrondi)}).`); return;
      }
    }

    try {
      await createPaiement.mutateAsync({
        achat:         achat.id,
        montant:       montantFinal,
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
        icon={<div className="w-10 h-10 bg-[#FFD600] rounded-xl flex items-center justify-center"><CreditCard size={17} className="text-black" /></div>}
        onClose={onClose} dark={dark}
      />
      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">

        {/* Résumé */}
        <div className={`p-4 rounded-xl border space-y-2 ${rowBg}`}>
          {[
            { label: "Fournisseur", value: achat.fournisseur_nom,             cls: txtMain                      },
            { label: "Montant TTC", value: fmtDT(achat.montant_ttc),          cls: `font-bold ${txtMain}`       },
            { label: "Déjà payé",   value: fmtDT(Number(achat.montant_paye)), cls: "font-medium text-[#22c55e]" },
            { label: "Restant",     value: fmtDT(restant),                    cls: "font-black text-[#E24B4A]"  },
          ].map(({ label, value, cls }) => (
            <div key={label} className="flex justify-between items-center">
              <span className={`text-[12px] font-medium ${txtMut}`}>{label}</span>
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
            <p className={`text-[11px] mt-0.5 font-medium ${txtMut}`}>{fmtDT(restantArrondi)}</p>
          </div>
          <button
            onClick={() => {
              setError("");
              setForm(p => ({
                ...p,
                paiement_complet: !p.paiement_complet,
                montant: restantArrondi.toFixed(3),
              }));
            }}
            className={`w-11 h-6 rounded-full transition-colors relative flex-shrink-0 ${
              form.paiement_complet ? "bg-[#FFD600]" : dark ? "bg-white/20" : "bg-black/20"
            }`}>
            <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${
              form.paiement_complet ? "translate-x-5" : "translate-x-0.5"
            }`} />
          </button>
        </div>

        {/* Montant — visible seulement si paiement partiel */}
        {!form.paiement_complet && (
          <div>
            <label className={`block text-[10px] font-bold uppercase tracking-[0.12em] mb-2 ${dark ? "text-white" : "text-[#111]"}`}>
              Montant (DT) <span className="text-[#E24B4A]">*</span>
            </label>
            <input
              type={montantFocus ? "number" : "text"}
              step="0.001"
              min={0.001}
              max={restantArrondi}
              value={montantFocus ? form.montant : fmtDT(Number(form.montant) || 0)}
              onFocus={() => setMontantFocus(true)}
              onBlur={() => setMontantFocus(false)}
              onChange={e => {
                setError("");
                setForm(p => ({ ...p, montant: e.target.value }));
              }}
              className={inpCls(dark)}
            />
            <p className={`text-[10px] mt-1.5 font-medium ${txtMut}`}>
              Max : <span className="text-[#FFD600] font-bold">{fmtDT(restantArrondi)}</span>
            </p>
          </div>
        )}

        {/* Mode */}
        <div>
          <label className={`block text-[10px] font-bold uppercase tracking-[0.12em] mb-2 ${dark ? "text-white" : "text-[#111]"}`}>
            Mode <span className="text-[#E24B4A]">*</span>
          </label>
          <div className="grid grid-cols-4 gap-2">
            {MODE_PAIEMENT.map(m => (
              <button key={m}
                onClick={() => {
                  setError("");
                  setForm(p => ({ ...p, mode_paiement: m }));
                }}
                className={`py-2.5 rounded-xl text-[11px] font-bold border-2 capitalize transition-all ${
                  form.mode_paiement === m
                    ? "border-[#FFD600] bg-[#FFD600] text-black"
                    : dark
                      ? "border-white/[0.07] text-white hover:border-white/20"
                      : "border-black/[0.07] text-[#111] hover:border-black/20"
                }`}>{m}</button>
            ))}
          </div>
        </div>

        {/* Note */}
        <div>
          <label className={`block text-[10px] font-bold uppercase tracking-[0.12em] mb-2 ${dark ? "text-white" : "text-[#111]"}`}>Note</label>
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

      <div className={`flex-shrink-0 flex gap-3 px-6 py-4 border-t ${divCls}`}>
        <button onClick={onClose} className={`flex-1 py-3 rounded-xl border text-[13px] font-bold transition-colors ${
          dark ? "border-white/[0.07] text-white hover:bg-white/[0.05]" : "border-black/[0.07] text-[#111] hover:bg-black/[0.03]"
        }`}>Annuler</button>
        <button onClick={handleSubmit} disabled={createPaiement.isPending}
          className="flex-1 py-3 rounded-xl bg-[#FFD600] text-black text-[13px] font-bold hover:bg-yellow-300 disabled:opacity-50 flex items-center justify-center gap-2 transition-colors">
          {createPaiement.isPending
            ? <><span className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />Enregistrement...</>
            : <><CreditCard size={15} />Enregistrer</>}
        </button>
      </div>
    </Modal>
  );
}
/* ══════════════════════ PAGE PRINCIPALE ══════════════════════ */
export default function ReceptionsPage() {
  const dark = useDarkMode();
  const { data: purchases, isLoading } = usePurchases();

  const [search,       setSearch]       = useState("");
  const [statutFilter, setStatutFilter] = useState("");
  const [stockFilter,  setStockFilter]  = useState<"" | "oui" | "non">("");
  const [dateDebut,    setDateDebut]    = useState("");
  const [dateFin,      setDateFin]      = useState("");
  const [montantMin,   setMontantMin]   = useState("");
  const [montantMax,   setMontantMax]   = useState("");
  const [sortKey,      setSortKey]      = useState<SortKey>("date");
  const [sortDir,      setSortDir]      = useState<SortDir>("desc");
  const [showFilters,  setShowFilters]  = useState(false);
  const [viewingAchat, setViewingAchat] = useState<any>(null);
  const [payingAchat,  setPayingAchat]  = useState<any>(null);

  const filtered = useMemo(() => {
    let list = [...(purchases ?? [])];
    if (search) {
      const s = search.toLowerCase();
      list = list.filter((p: any) =>
        getCode(p).toLowerCase().includes(s) ||
        (p.fournisseur_nom ?? "").toLowerCase().includes(s) ||
        (p.depot_nom ?? "").toLowerCase().includes(s)
      );
    }
    if (statutFilter)          list = list.filter((p: any) => (p.statut_paiement ?? p.statut) === statutFilter);
    if (stockFilter === "oui") list = list.filter((p: any) =>  p.stock_entre);
    if (stockFilter === "non") list = list.filter((p: any) => !p.stock_entre);
    if (dateDebut) list = list.filter((p: any) => p.date_reception && new Date(p.date_reception) >= new Date(dateDebut));
    if (dateFin)   list = list.filter((p: any) => p.date_reception && new Date(p.date_reception) <= new Date(dateFin + "T23:59:59"));
    if (montantMin) list = list.filter((p: any) => Number(p.montant_ttc) >= Number(montantMin));
    if (montantMax) list = list.filter((p: any) => Number(p.montant_ttc) <= Number(montantMax));
    list.sort((a: any, b: any) => {
      let va: number, vb: number;
      if (sortKey === "date")         { va = new Date(a.date_reception ?? 0).getTime(); vb = new Date(b.date_reception ?? 0).getTime(); }
      else if (sortKey === "montant") { va = Number(a.montant_ttc);    vb = Number(b.montant_ttc); }
      else                            { va = Number(a.montant_restant); vb = Number(b.montant_restant); }
      return sortDir === "asc" ? va - vb : vb - va;
    });
    return list;
  }, [purchases, search, statutFilter, stockFilter, dateDebut, dateFin, montantMin, montantMax, sortKey, sortDir]);

  const activeFilters = [statutFilter, stockFilter, dateDebut, dateFin, montantMin, montantMax].filter(Boolean).length;
  function resetFilters() { setStatutFilter(""); setStockFilter(""); setDateDebut(""); setDateFin(""); setMontantMin(""); setMontantMax(""); setSearch(""); }
  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortDir(d => d === "asc" ? "desc" : "asc");
    else { setSortKey(key); setSortDir("desc"); }
  }

  const all          = purchases ?? [];
  const valeur_total = all.reduce((s: number, p: any) => s + Number(p.montant_ttc ?? 0), 0);
  const stock_entre  = all.filter((p: any) => p.stock_entre).length;
  const en_attente   = all.filter((p: any) => (p.statut_paiement ?? p.statut) === "en_attente_paiement").length;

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
    { label: "Total réceptions",    value: String(all.length),  sub: "achats réceptionnés", icon: Package,     accent: true  },
    { label: "Stock entré",         value: String(stock_entre), sub: "entrées validées",    icon: CheckCircle, accent: false },
    { label: "En attente paiement", value: String(en_attente),  sub: "non réglés",          icon: Clock,       accent: false },
    { label: "Valeur totale",       value: fmtDT(valeur_total), sub: "achats cumulés",      icon: TrendingUp,  accent: false },
  ];

  const SortBtn = ({ col }: { col: SortKey }) => (
    <button onClick={() => toggleSort(col)} className="ml-1 opacity-40 hover:opacity-100 transition-opacity">
      <ArrowUpDown size={10} className={sortKey === col ? "opacity-100 text-[#FFD600]" : ""} />
    </button>
  );

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }} className="space-y-5">

      {viewingAchat && typeof window !== "undefined" && createPortal(
        <AchatDetailDialog achat={viewingAchat} onClose={() => setViewingAchat(null)} dark={dark} />, document.body
      )}
      {payingAchat && typeof window !== "undefined" && createPortal(
        <CreatePaiementDialog achat={payingAchat} onClose={() => setPayingAchat(null)} dark={dark} />, document.body
      )}

      {/* Header */}
      <div>
        <div className="flex items-center gap-2">
          <Package size={18} className="text-[#FFD600]" />
          <h1 style={U} className={`text-[22px] ${txtMain}`}>Réceptions</h1>
        </div>
        <p className={`text-[13px] mt-0.5 font-medium ${txtMut}`}>Historique des réceptions et paiements</p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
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
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.32, duration: 0.4 }}
        className={`${cardBg} rounded-2xl overflow-hidden`}>
        <div className="h-0.5 w-full bg-gradient-to-r from-[#fff72e] via-[#FFD600] to-[#deae29]" />

        {/* Toolbar */}
        <div className={`flex items-center gap-3 px-5 py-4 border-b flex-wrap ${divider}`}>
          <p style={U} className={`text-[15px] ${txtMain}`}>
            Réceptions <span className="text-[#FFD600]">({filtered.length})</span>
          </p>
          <div className="relative">
            <Search size={13} className={`absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${txtMut}`} />
            <input type="text" placeholder="Code, fournisseur, dépôt…" value={search}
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

        {/* Filtres avancés */}
        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }}
              className="overflow-hidden">
              <div className={`px-5 py-4 border-b grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 ${divider} ${dark ? "bg-white/[0.02]" : "bg-[#fafafa]"}`}>
                <div className="flex flex-col gap-1">
                  <label className={`text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>Statut paiement</label>
                  <select value={statutFilter} onChange={e => setStatutFilter(e.target.value)} className={filterInp}>
                    <option value="">Tous</option>
                    {Object.entries(STATUT_PAIEMENT).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                  </select>
                </div>
                <div className="flex flex-col gap-1">
                  <label className={`text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>Stock entré</label>
                  <select value={stockFilter} onChange={e => setStockFilter(e.target.value as any)} className={filterInp}>
                    <option value="">Tous</option>
                    <option value="oui">Oui</option>
                    <option value="non">Non</option>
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

        {/* Loading */}
        {isLoading && (
          <div className="flex items-center justify-center py-16">
            <div className="w-8 h-8 border-2 border-[#FFD600] border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {/* Empty */}
        {!isLoading && filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${dark ? "bg-white/[0.05]" : "bg-[#FFD600]/10"}`}>
              <Package size={22} className="text-[#FFD600]" />
            </div>
            <p className={`text-[13px] font-medium ${txtMut}`}>Aucune réception trouvée</p>
            {activeFilters > 0 && (
              <button onClick={resetFilters} className="text-[12px] text-[#FFD600] font-bold hover:underline">
                Réinitialiser les filtres
              </button>
            )}
          </div>
        )}

        {/* Table */}
        {!isLoading && filtered.length > 0 && (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1100px]">
                <thead>
                  <tr className={`${thBg} border-b ${divider}`}>
                    <th className={`text-left px-5 py-3 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>Code</th>
                    <th className={`text-left px-5 py-3 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>Commande</th>
                    <th className={`text-left px-5 py-3 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>Fournisseur</th>
                    <th className={`text-left px-5 py-3 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>Dépôt</th>
                    <th className={`text-left px-5 py-3 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>
                      <span className="flex items-center">Date <SortBtn col="date" /></span>
                    </th>
                    <th className={`text-left px-5 py-3 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>
                      <span className="flex items-center">Montant TTC <SortBtn col="montant" /></span>
                    </th>
                    <th className={`text-left px-5 py-3 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>Payé</th>
                    <th className={`text-left px-5 py-3 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>
                      <span className="flex items-center">Restant <SortBtn col="restant" /></span>
                    </th>
                    <th className={`text-left px-5 py-3 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>Statut</th>
                    <th className={`text-left px-5 py-3 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>Stock</th>
                    <th className={`text-left px-5 py-3 text-[10px] font-bold uppercase tracking-wider ${txtMut}`}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((p: any, i: number) => {
                    const statut  = p.statut_paiement ?? p.statut;
                    const sp      = STATUT_PAIEMENT[statut] ?? {
                      label: statut,
                      light: "bg-black/[0.05] text-[#111] border border-black/[0.07]",
                      dark:  "bg-white/10 text-white border border-white/10",
                      dot:   "#9CA3AF",
                    };
                    const canPay  = statut !== "paye";
                    const restant = Number(p.montant_restant ?? 0);
                    return (
                      <motion.tr key={p.id}
                        initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.025 }}
                        className={`border-b ${divider} transition-colors ${rowHov}`}>
                        <td className="px-5 py-3.5">
                          <span style={U} className={`text-[12px] font-mono ${txtMain}`}>{getCode(p)}</span>
                        </td>
                        <td className="px-5 py-3.5">
                          <Link href={`/dashboard/purchases/commandes/${p.commande}`} style={U}
                            className="text-[12px] font-mono text-[#FFD600] underline underline-offset-2 hover:text-yellow-300 transition-colors">
                            CMD-{String(p.commande).padStart(4, "0")}
                          </Link>
                        </td>
                        <td className="px-5 py-3.5">
                          <p style={U} className={`text-[13px] ${txtMain}`}>{p.fournisseur_nom}</p>
                        </td>
                        <td className={`px-5 py-3.5 text-[13px] font-medium ${txtMut}`}>{p.depot_nom ?? "—"}</td>
                        <td className={`px-5 py-3.5 text-[12px] font-medium ${txtMut}`}>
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
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${dark ? sp.dark : sp.light}`}>
                            <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: sp.dot }} />
                            {sp.label}
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          {p.stock_entre ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#22c55e]/12 text-[#22c55e] border border-[#22c55e]/20">
                              <CheckCircle size={10} />Oui
                            </span>
                          ) : (
                            <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                              dark ? "bg-white/10 text-white/50 border border-white/10" : "bg-black/[0.05] text-[#111]/40 border border-black/[0.07]"
                            }`}>
                              <Clock size={10} />Non
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-1.5">
                            <button onClick={() => setViewingAchat(p)}
                              className={`w-7 h-7 rounded-xl border flex items-center justify-center transition-colors ${
                                dark ? "border-white/[0.07] hover:bg-white/[0.07] text-white" : "border-black/[0.07] hover:bg-black/[0.04] text-[#111]"
                              }`}>
                              <Eye size={12} />
                            </button>
                            {canPay && (
                              <button onClick={() => setPayingAchat(p)}
                                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#FFD600] text-black text-[11px] font-bold hover:bg-yellow-300 transition-colors">
                                <Plus size={11} />Payer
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
            <div className="h-px w-full bg-gradient-to-r from-transparent via-[#FFD600]/30 to-transparent" />
          </>
        )}
      </motion.div>
    </motion.div>
  );
}