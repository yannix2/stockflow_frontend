"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import { useDarkMode } from "@/hooks/useDarkMode";
import { usePayments } from "@/hooks/useSales";
import { useCreatePaiement } from "@/hooks/usePurchases";
import {
  CreditCard,
  Plus,
  X,
  Search,
  CheckCircle,
  Clock,
  AlertTriangle,
  Eye,
  ChevronDown,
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
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k DT`;
  return `${n.toFixed(2)} DT`;
}
function getCode(p: any) {
  return p.ref_paiement;
}

/* ── Statut paiement ─────────────────────────────────────────── */
const STATUT_PAIEMENT: Record<
  string,
  { label: string; light: string; dark: string; dot: string }
> = {
  en_attente_paiement: {
    label: "Non payé",
    light: "bg-[#E24B4A]/12 text-[#E24B4A] border border-[#E24B4A]/20",
    dark: "bg-[#E24B4A]/12 text-[#E24B4A] border border-[#E24B4A]/20",
    dot: "#E24B4A",
  },
  partiellement_paye: {
    label: "Partiel",
    light: "bg-[#60a5fa]/12 text-[#3b82f6] border border-[#60a5fa]/20",
    dark: "bg-[#60a5fa]/12 text-[#60a5fa] border border-[#60a5fa]/20",
    dot: "#60a5fa",
  },
  paye: {
    label: "Payé",
    light: "bg-[#22c55e]/12 text-[#22c55e] border border-[#22c55e]/20",
    dark: "bg-[#22c55e]/12 text-[#22c55e] border border-[#22c55e]/20",
    dot: "#22c55e",
  },
};

const MODE_PAIEMENT = ["virement", "cheque", "especes", "traite"];

/* ── Modal shell ─────────────────────────────────────────────── */
function Modal({
  children,
  onClose,
  dark,
  wide = false,
}: {
  children: React.ReactNode;
  onClose: () => void;
  dark: boolean;
  wide?: boolean;
}) {
  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        onClick={(e) => e.stopPropagation()}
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

function MHead({
  title,
  sub,
  icon,
  onClose,
  dark,
}: {
  title: string;
  sub?: string;
  icon: React.ReactNode;
  onClose: () => void;
  dark: boolean;
}) {
  const divCls = dark ? "border-white/[0.07]" : "border-black/[0.07]";
  return (
    <div
      className={`flex-shrink-0 flex items-center justify-between px-6 py-5 border-b ${divCls}`}
    >
      <div className="flex items-center gap-3">
        {icon}
        <div>
          <p style={U} className={`text-[15px] ${dark ? "text-white" : "text-[#111]"}`}>
            {title}
          </p>
          {sub && (
            <p className={`text-[11px] mt-0.5 ${dark ? "text-white/60" : "text-[#333]"}`}>{sub}</p>
          )}
        </div>
      </div>
      <button
        onClick={onClose}
        className={`w-8 h-8 rounded-xl flex items-center justify-center border transition-colors ${
          dark
            ? "border-white/[0.07] hover:bg-white/[0.07] text-white/50"
            : "border-black/[0.07] hover:bg-black/[0.04] text-black/50"
        }`}
      >
        <X size={14} />
      </button>
    </div>
  );
}

function MFoot({ children, dark }: { children: React.ReactNode; dark: boolean }) {
  return (
    <div
      className={`flex-shrink-0 flex gap-3 px-6 py-4 border-t ${
        dark ? "border-white/[0.07]" : "border-black/[0.07]"
      }`}
    >
      {children}
    </div>
  );
}

function CloseBtn({ onClick, dark }: { onClick: () => void; dark: boolean }) {
  return (
    <button
      onClick={onClick}
      className={`flex-1 py-3 rounded-xl border text-[13px] font-bold transition-colors ${
        dark
          ? "border-white/[0.07] text-white hover:bg-white/[0.07]"
          : "border-black/[0.07] text-[#111] hover:bg-black/[0.04]"
      }`}
    >
      Fermer
    </button>
  );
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

function inpCls(dark: boolean) {
  return `w-full px-4 py-3 text-[13px] rounded-xl border transition-colors focus:outline-none ${
    dark
      ? "bg-[#111] border-white/[0.07] text-white placeholder:text-white/30 focus:border-[#FFD600]/40 [&>option]:bg-[#111] [&>option]:text-white"
      : "bg-white border-black/[0.07] text-[#111] placeholder:text-black/30 focus:border-[#FFD600]/60 [&>option]:bg-white [&>option]:text-[#111]"
  }`;
}

/* ── PaymentDetailDialog ───────────────────────────────────────── */
function PaymentDetailDialog({
  payment,
  onClose,
  dark,
}: {
  payment: any;
  onClose: () => void;
  dark: boolean;
}) {
  const txtMain = dark ? "text-white" : "text-[#111]";
  const txtMut = dark ? "text-white/60" : "text-[#333]";
  const rowBg =
    dark ? "bg-white/[0.04] border-white/[0.07]" : "bg-[#f8f8f8] border-black/[0.07]";

  return (
    <Modal onClose={onClose} dark={dark}>
      <MHead
        title={payment.ref_paiement}
        sub={`${payment.client_nom ?? `Client ${payment.client}`} · ${payment.mode_paiement}`}
        icon={
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center ${
              dark ? "bg-white/10" : "bg-[#111]"
            }`}
          >
            <CreditCard size={17} className="text-white" />
          </div>
        }
        onClose={onClose}
        dark={dark}
      />

      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className={`p-3 rounded-xl border ${rowBg}`}>
            <p className={`text-[10px] uppercase tracking-wider mb-1.5 ${txtMut}`}>Date paiement</p>
            <p style={U} className={`text-[13px] ${txtMain}`}>
              {new Date(payment.date_paiement).toLocaleDateString("fr-FR")}
            </p>
          </div>
          <div className={`p-3 rounded-xl border ${rowBg}`}>
            <p className={`text-[10px] uppercase tracking-wider mb-1.5 ${txtMut}`}>Mode paiement</p>
            <p style={U} className={`text-[13px] ${txtMain}`}>{payment.mode_paiement}</p>
          </div>
        </div>

        <div className="p-4 bg-[#FFD600] rounded-xl">
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: "Montant", value: fmtDT(payment.montant), big: true },
              { label: "Type", value: payment.type_paiement },
            ].map(({ label, value, big }) => (
              <div key={label}>
                <p className="text-[10px] text-black/60 uppercase tracking-wider mb-1">{label}</p>
                <p style={U} className={`text-black ${big ? "text-[16px]" : "text-[13px]"}`}>{value}</p>
              </div>
            ))}
          </div>
        </div>

        <div className={`p-4 rounded-xl border space-y-2 ${rowBg}`}>
          <p style={U} className={`text-[12px] mb-1 ${txtMain}`}>Détails</p>
          {[
            { label: "Client", value: payment.client_nom ?? `Client ${payment.client}` },
            { label: "Vente associée", value: payment.vente_associee ? `Vente ${payment.vente_associee}` : "—" },
            ...(payment.note ? [{ label: "Note", value: payment.note }] : []),
          ].map(({ label, value }) => (
            <div key={label} className="flex justify-between">
              <span className={`text-[12px] ${txtMut}`}>{label}</span>
              <span style={U} className={`text-[12px] ${txtMain}`}>{value}</span>
            </div>
          ))}
        </div>
      </div>

      <MFoot dark={dark}>
        <CloseBtn onClick={onClose} dark={dark} />
      </MFoot>
    </Modal>
  );
}

/* ── CreatePaiementDialog ───────────────────────────────────── */
function CreatePaiementDialog({
  achat,
  onClose,
  dark,
}: {
  achat: any;
  onClose: () => void;
  dark: boolean;
}) {
  const createPaiement = useCreatePaiement();
  const restant = Number(achat.montant_restant ?? 0);
  const [form, setForm] = useState({
    montant: restant.toFixed(2),
    mode_paiement: "virement",
    note: "",
    paiement_complet: false,
  });
  const [error, setError] = useState("");

  const txtMain = dark ? "text-white" : "text-[#111]";
  const txtMut = dark ? "text-white/60" : "text-[#333]";
  const rowBg = dark ? "bg-white/[0.04] border-white/[0.07]" : "bg-[#f8f8f8] border-black/[0.07]";

  async function handleSubmit() {
    if (!form.mode_paiement) {
      setError("Sélectionnez un mode de paiement.");
      return;
    }
    if (!form.paiement_complet && Number(form.montant) <= 0) {
      setError("Montant invalide.");
      return;
    }
    if (!form.paiement_complet && Number(form.montant) > restant) {
      setError(`Montant supérieur au restant (${fmtDT(restant)}).`);
      return;
    }

    try {
      await createPaiement.mutateAsync({
        achat: achat.id,
        montant: form.paiement_complet ? restant : Number(form.montant),
        mode_paiement: form.mode_paiement,
        note: form.note,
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
        icon={
          <div className="w-10 h-10 bg-[#FFD600] rounded-xl flex items-center justify-center">
            <CreditCard size={17} className="text-black" />
          </div>
        }
        onClose={onClose}
        dark={dark}
      />

      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
        <div className={`p-4 rounded-xl border space-y-2 ${rowBg}`}>
          {[
            { label: "Fournisseur", value: achat.fournisseur_nom, cls: txtMain },
            { label: "Montant TTC", value: fmtDT(achat.montant_ttc), cls: `font-bold ${txtMain}` },
            { label: "Déjà payé", value: fmtDT(Number(achat.montant_paye)), cls: "font-medium text-[#22c55e]" },
            { label: "Restant", value: fmtDT(restant), cls: "font-black text-[#E24B4A]" },
          ].map(({ label, value, cls }) => (
            <div key={label} className="flex justify-between items-center">
              <span className={`text-[12px] ${txtMut}`}>{label}</span>
              <span style={U} className={`text-[12px] ${cls}`}>{value}</span>
            </div>
          ))}
        </div>

        <div
          className={`flex items-center justify-between p-4 rounded-xl border ${
            dark ? "bg-[#FFD600]/6 border-[#FFD600]/15" : "bg-yellow-50 border-yellow-100"
          }`}
        >
          <div>
            <p style={U} className={`text-[13px] ${txtMain}`}>Paiement complet</p>
            <p className={`text-[11px] mt-0.5 ${txtMut}`}>{fmtDT(restant)}</p>
          </div>
          <button
            onClick={() =>
              setForm((p) => ({
                ...p,
                paiement_complet: !p.paiement_complet,
                montant: restant.toFixed(2),
              }))
            }
            className={`w-11 h-6 rounded-full transition-colors relative flex-shrink-0 ${
              form.paiement_complet
                ? "bg-[#FFD600]"
                : dark
                  ? "bg-white/20"
                  : "bg-black/20"
            }`}
          >
            <span
              className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${
                form.paiement_complet ? "translate-x-5" : "translate-x-0.5"
              }`}
            />
          </button>
        </div>

        {!form.paiement_complet && (
          <div>
            <label
              className={`block text-[10px] font-bold uppercase tracking-[0.12em] mb-2 ${
                dark ? "text-white" : "text-[#111]"
              }`}
            >
              Montant (DT) <span className="text-[#E24B4A]">*</span>
            </label>
            <input
              type="number"
              step="0.01"
              min={0.01}
              max={restant}
              value={form.montant}
              onChange={(e) => setForm((p) => ({ ...p, montant: e.target.value }))}
              className={inpCls(dark)}
            />
          </div>
        )}

        <div>
          <label
            className={`block text-[10px] font-bold uppercase tracking-[0.12em] mb-2 ${
              dark ? "text-white" : "text-[#111]"
            }`}
          >
            Mode <span className="text-[#E24B4A]">*</span>
          </label>
          <div className="grid grid-cols-4 gap-2">
            {MODE_PAIEMENT.map((m) => (
              <button
                key={m}
                onClick={() => setForm((p) => ({ ...p, mode_paiement: m }))}
                className={`py-2.5 rounded-xl text-[11px] font-bold border-2 capitalize transition-all ${
                  form.mode_paiement === m
                    ? "border-[#FFD600] bg-[#FFD600] text-black"
                    : dark
                      ? "border-white/[0.07] text-white/50 hover:border-white/20"
                      : "border-black/[0.07] text-[#555] hover:border-black/20"
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label
            className={`block text-[10px] font-bold uppercase tracking-[0.12em] mb-2 ${
              dark ? "text-white" : "text-[#111]"
            }`}
          >
            Note
          </label>
          <input
            value={form.note}
            onChange={(e) => setForm((p) => ({ ...p, note: e.target.value }))}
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
        <button
          onClick={handleSubmit}
          disabled={createPaiement.isPending}
          className="flex-1 py-3 rounded-xl bg-[#FFD600] text-black text-[13px] font-bold hover:bg-yellow-300 disabled:opacity-50 flex items-center justify-center gap-2 transition-colors"
        >
          {createPaiement.isPending ? (
            <>
              <span className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
              Enregistrement...
            </>
          ) : (
            <>
              <CreditCard size={15} /> Enregistrer
            </>
          )}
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
  const { data: payments, isLoading } = usePayments({ type_paiement: "ENTRANT" });

  const [search, setSearch] = useState("");
  const [viewingPayment, setViewingPayment] = useState<any>(null);

  const getStatut = (p: any) => p.statut_paiement ?? p.statut;

  const filtered = (payments ?? []).filter((p: any) => {
    const code = getCode(p).toLowerCase();
    return (
      code.includes(search.toLowerCase()) ||
      (p.client_nom ?? "").toLowerCase().includes(search.toLowerCase())
    );
  });

  const totalReceived = (payments ?? []).reduce((s: number, p: any) => s + Number(p.montant ?? 0), 0);
  const paymentCount = payments?.length ?? 0;
  const averagePayment = paymentCount > 0 ? totalReceived / paymentCount : 0;
  const lastPaymentDate = (payments ?? [])
    .map((p: any) => new Date(p.date_paiement))
    .reduce((latest: Date, date: Date) => (date > latest ? date : latest), new Date(0));

  const txtMain = dark ? "text-white" : "text-[#111]";
  const txtSub = dark ? "text-white/70" : "text-[#333]";
  const txtMut = dark ? "text-white/50" : "text-[#555]";
  const cardBg = dark
    ? "bg-[#1a1a1a] border border-white/[0.07]"
    : "bg-white border border-black/[0.07] shadow-sm";
  const divider = dark ? "border-white/[0.07]" : "border-black/[0.07]";
  const rowHov = dark ? "hover:bg-white/[0.04]" : "hover:bg-black/[0.025]";
  const thBg = dark ? "bg-[#222]" : "bg-[#f8f8f8]";

  const kpis = [
    {
      label: "Total encaissé",
      value: fmtDT(totalReceived),
      sub: "montant reçu",
      icon: CreditCard,
      accent: true,
    },
    {
      label: "Paiements",
      value: String(paymentCount),
      sub: "transactions reçues",
      icon: CheckCircle,
      accent: false,
    },
    {
      label: "Moyenne",
      value: fmtDT(averagePayment),
      sub: "par paiement",
      icon: Clock,
      accent: false,
    },
    
  ];

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }} className="space-y-5">
      {viewingPayment &&
        typeof window !== "undefined" &&
        createPortal(
          <PaymentDetailDialog payment={viewingPayment} onClose={() => setViewingPayment(null)} dark={dark} />,
          document.body,
        )}

      {/* KPI Cards */}
     <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
  {kpis.map(
    (
      { label, value, sub, icon: Icon, accent},
      i
    ) => (
      <motion.div
        key={label}
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          delay: i * 0.07,
          duration: 0.4,
        }}
        className={`relative overflow-hidden rounded-3xl p-6 border transition-all duration-300 ${
          accent
            ? "bg-[#FFD600] border-[#FFD600]"
            : dark
            ? "bg-[#0F0F10] border-white/[0.06] hover:border-white/[0.12]"
            : "bg-white border-black/[0.06] hover:border-black/[0.1]"
        }`}
      >
        {/* Glow Effect */}
        {!accent && (
          <div
            style={{
              position: "absolute",
              bottom: -20,
              right: -10,
              width: 100,
              height: 80,
              borderRadius: "50%",
              background: dark
                ? "radial-gradient(ellipse, rgba(255,247,46,0.07) 0%, rgba(222,174,41,0.03) 55%, transparent 75%)"
                : "radial-gradient(ellipse, rgba(255,247,46,0.20) 0%, rgba(222,174,41,0.08) 55%, transparent 75%)",
              filter: "blur(14px)",
              pointerEvents: "none",
            }}
          />
        )}

        <div className="flex items-start justify-between">
          <div className="space-y-3">
            {/* Icon */}
            <div
              className={`w-11 h-11 rounded-2xl flex items-center justify-center ${
                accent
                  ? "bg-black/10"
                  : "bg-[#FFD600]/10"
              }`}
            >
              <Icon
                size={20}
                className={
                  accent
                    ? "text-black"
                    : "text-[#FFD600]"
                }
              />
            </div>

            {/* Content */}
            <div>
              <p
                className={`text-[10px] uppercase tracking-[0.14em] font-semibold mb-2 ${
                  accent
                    ? "text-black/60"
                    : txtMut
                }`}
              >
                {label}
              </p>

              <p
                style={U}
                className={`text-[30px] leading-none font-bold ${
                  accent
                    ? "text-black"
                    : txtMain
                }`}
              >
                {value}
              </p>

              <p
                className={`text-xs mt-2 ${
                  accent
                    ? "text-black/55"
                    : txtMut
                }`}
              >
                {sub}
              </p>
            </div>
          </div>
        </div>

        {!accent && (
          <div className="absolute -right-6 -bottom-6 w-24 h-24 rounded-full bg-[#FFD600]/5" />
        )}
      </motion.div>
    )
  )}
</div>

      {/* Table */}
     <motion.div
  initial={{ opacity: 0, y: 16 }}
  animate={{ opacity: 1, y: 0 }}
  transition={{ delay: 0.32, duration: 0.4 }}
  className={`${cardBg} rounded-2xl overflow-hidden`}
>
  {/* Top Gradient */}
  <div className="h-0.5 w-full bg-gradient-to-r from-[#fff72e] via-[#FFD600] to-[#deae29]" />

  {/* Header */}
  <div
    className={`flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4 px-5 py-4 border-b ${divider}`}
  >
    {/* Left */}
    <div className="flex items-center gap-3">
      <div className="w-10 h-10 rounded-2xl bg-[#FFD600]/10 flex items-center justify-center">
        <CreditCard
          size={18}
          className="text-[#FFD600]"
        />
      </div>

      <div>
        <p
          style={U}
          className={`text-[13px] font-semibold ${txtMain}`}
        >
          Paiements reçus
        </p>

        <p
          className={`text-[11px] mt-0.5 ${txtMut}`}
        >
          {filtered.length} paiements affichés
        </p>
      </div>
    </div>

    {/* Search */}
    <div className="flex items-center gap-3">
      <div className="relative w-64">
        <Search
          size={13}
          className={`absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${txtMut}`}
        />

        <input
          type="text"
          placeholder="Rechercher..."
          value={search}
          onChange={(e) =>
            setSearch(e.target.value)
          }
          className={`w-full pl-9 pr-4 py-2.5 text-[12px] rounded-xl border focus:outline-none transition-colors ${
            dark
              ? "bg-[#111] border-white/[0.07] text-white placeholder:text-white/40 focus:border-[#FFD600]/40"
              : "bg-white border-black/[0.07] text-[#111] placeholder:text-[#111]/40 focus:border-[#FFD600]/60"
          }`}
        />
      </div>
    </div>
  </div>

  {/* Loading */}
  {isLoading && (
    <div className="flex items-center justify-center py-16">
      <div className="w-8 h-8 border-2 border-[#FFD600] border-t-transparent rounded-full animate-spin" />
    </div>
  )}

  {/* Empty */}
  {!isLoading &&
    filtered.length === 0 && (
      <div className="flex flex-col items-center justify-center py-16 gap-3">
        <div
          className={`w-14 h-14 rounded-2xl flex items-center justify-center ${
            dark
              ? "bg-white/[0.05]"
              : "bg-[#FFD600]/10"
          }`}
        >
          <CreditCard
            size={22}
            className="text-[#FFD600]"
          />
        </div>

        <p
          className={`text-[13px] font-medium ${txtMut}`}
        >
          Aucun paiement trouvé
        </p>
      </div>
    )}

  {/* Table */}
  {!isLoading &&
    filtered.length > 0 && (
      <>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px]">
            {/* Header */}
            <thead>
              <tr
                className={`${thBg} border-b ${divider}`}
              >
                {[
                  "Référence",
                  "Client",
                  "Montant",
                  "Date",
                  "Mode",
                  "Type",
                  "Vente",
                  "Actions",
                ].map((h) => (
                  <th
                    key={h}
                    className={`text-left px-5 py-4 text-[10px] font-bold uppercase tracking-wider whitespace-nowrap ${txtMut}`}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>

            {/* Body */}
            <tbody>
              {filtered.map(
                (
                  p: any,
                  i: number
                ) => {
                  return (
                    <motion.tr
                      key={p.id}
                      initial={{
                        opacity: 0,
                        x: -8,
                      }}
                      animate={{
                        opacity: 1,
                        x: 0,
                      }}
                      transition={{
                        delay:
                          i * 0.03,
                      }}
                      className={`border-b ${divider} transition-colors ${rowHov}`}
                    >
                      {/* REF */}
                      <td className="px-5 py-4">
                        <p
                          style={U}
                          className={`text-[12px] font-mono ${txtMain}`}
                        >
                          {getCode(
                            p
                          )}
                        </p>
                      </td>

                      {/* CLIENT */}
                      <td className="px-5 py-4">
                        <p
                          style={U}
                          className={`text-[12px] font-semibold ${txtMain}`}
                        >
                          {p.client_nom ??
                            `Client ${p.client}`}
                        </p>
                      </td>

                      {/* AMOUNT */}
                      <td className="px-5 py-4">
                        <p
                          style={U}
                          className="text-[12px] font-bold text-[#22c55e]"
                        >
                          {fmtDT(
                            p.montant
                          )}
                        </p>
                      </td>

                      {/* DATE */}
                      <td
                        className={`px-5 py-4 text-[12px] font-medium ${txtMut}`}
                      >
                        {new Date(
                          p.date_paiement
                        ).toLocaleDateString(
                          "fr-FR"
                        )}
                      </td>

                      {/* MODE */}
                      <td
                        className={`px-5 py-4 text-[12px] font-medium ${txtMut}`}
                      >
                        {
                          p.mode_paiement_display
                        }
                      </td>

                      {/* TYPE */}
                      <td
                        className={`px-5 py-4 text-[12px] font-medium ${txtMut}`}
                      >
                        {p.type_paiement_display ??
                          "—"}
                      </td>

                      {/* SALE */}
                      <td
                        className={`px-5 py-4 text-[12px] font-medium ${txtMut}`}
                      >
                        {p.vente_associee
                          ? `Vente ${p.vente_associee}`
                          : "—"}
                      </td>

                      {/* ACTIONS */}
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() =>
                              setViewingPayment(
                                p
                              )
                            }
                            className={`w-8 h-8 rounded-xl border flex items-center justify-center transition-colors ${
                              dark
                                ? "border-white/[0.07] hover:bg-white/[0.07]"
                                : "border-black/[0.07] hover:bg-black/[0.04]"
                            }`}
                          >
                            <Eye
                              size={13}
                              className={
                                txtMut
                              }
                            />
                          </button>
                        </div>
                      </td>
                    </motion.tr>
                  );
                }
              )}
            </tbody>
          </table>
        </div>

        {/* Bottom Glow */}
        <div className="h-px w-full bg-gradient-to-r from-transparent via-[#FFD600]/30 to-transparent" />
      </>
    )}
</motion.div>
    </motion.div>
  );
}
