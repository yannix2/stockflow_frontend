"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useDarkMode } from "@/hooks/useDarkMode";
import { useCurrentUser } from "@/hooks/useAuth";
import { useSales, useCreateSalePayment } from "@/hooks/useSales";
import { Eye, Search, Package, Clock, ShoppingBag, CreditCard, Plus, X, TrendingUp, ChevronDown } from "lucide-react";
import AddSaleModal from "./add-sale-modal";

const U: React.CSSProperties = {
  fontFamily: "var(--font-sans, 'Inter', system-ui, sans-serif)",
  letterSpacing: "-0.02em",
  fontWeight: 800,
};

/* ── SelectField ─────────────────────────────────────────────── */
function SelectField({
  value, onChange, children, dark, className = "",
}: {
  value: string; onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  children: React.ReactNode; dark: boolean; className?: string;
}) {
  return (
    <div className={`relative ${className}`}>
      <select value={value} onChange={onChange}
        className={`w-full pl-4 pr-8 py-3 text-[13px] rounded-xl border appearance-none focus:outline-none transition-colors ${
          dark
            ? "bg-[#111] border-white/[0.07] text-white [&>option]:bg-[#111] [&>option]:text-white focus:border-[#FFD600]/40"
            : "bg-white border-black/[0.07] text-[#111] [&>option]:bg-white [&>option]:text-[#111] focus:border-[#FFD600]/60"
        }`}>
        {children}
      </select>
      <ChevronDown size={14} className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none ${dark ? "text-white/40" : "text-black/40"}`} />
    </div>
  );
}

function fmtDT(val: number | string) {
  const n = Number(val);
  return n ? `${n.toFixed(2)} DT` : "0.00 DT";
}

function getSaleTotal(o: any) {
  const candidate = o.montant_total ?? o.montant_a_payer ?? o.montant_paye;
  const numeric = Number(candidate);
  if (!Number.isNaN(numeric) && numeric !== 0) return numeric;

  if (Array.isArray(o.lignes) && o.lignes.length > 0) {
    return o.lignes.reduce((sum: number, line: any) => {
      const qty = Number(line.quantite ?? 0);
      const price = Number(line.prix_unitaire ?? line.prix ?? 0);
      return sum + qty * price;
    }, 0);
  }
  return numeric || 0;
}

function getSaleRemaining(o: any) {
  const total = getSaleTotal(o);
  const paid = Number(o.montant_paye ?? 0);
  const remainingFromApi = Number(o.montant_a_payer ?? NaN);
  if (!Number.isNaN(remainingFromApi)) return remainingFromApi;
  return Math.max(0, total - paid);
}

function getSalePaymentMode(o: any): "ESPECES" | "CARTE_BANCAIRE" | "CHEQUE" {
  const mode = String(o.mode_paiement_choix ?? o.mode_paiement ?? "").toUpperCase();
  if (mode.includes("CARTE")) return "CARTE_BANCAIRE";
  if (mode.includes("CHEQUE")) return "CHEQUE";
  return "ESPECES";
}

const paymentLabels: Record<string, string> = {
  ESPECE: "Espèces",
  CARTE_BANCAIRE: "Carte bancaire",
  CHEQUE: "Chèque",
};

function getPaymentLabel(value: string | null | undefined) {
  if (!value) return "—";
  return paymentLabels[value] ?? value.replaceAll("_", " ");
}

const statusStyles: Record<string, string> = {
  EN_ATTENTE: "bg-amber-100 text-amber-700 border border-amber-200",
  CONFIRMEE: "bg-emerald-100 text-emerald-700 border border-emerald-200",
  ANNULEE: "bg-red-100 text-red-700 border border-red-200",
  LIVREE: "bg-sky-100 text-sky-700 border border-sky-200",
};

export default function SalesPage() {
  const dark = useDarkMode();
  useCurrentUser();

  const [search, setSearch] = useState("");
  const [filterStatut, setFilterStatut] = useState("");
  const [filterCanal, setFilterCanal] = useState("");
  const [filterModePaiement, setFilterModePaiement] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  const [isAddSaleOpen, setIsAddSaleOpen] = useState(false);
  const [partialPaymentSale, setPartialPaymentSale] = useState<any>(null);
  const [partialPaymentAmount, setPartialPaymentAmount] = useState("");
  const [partialPaymentMode, setPartialPaymentMode] = useState<"ESPECES" | "CARTE_BANCAIRE" | "CHEQUE">("ESPECES");
  const [partialPaymentError, setPartialPaymentError] = useState("");
  const [paymentMessage, setPaymentMessage] = useState("");

  const { data: allSales = [], isLoading: isOptionsLoading } = useSales({})
  const { data: sales = [], isLoading } = useSales({
    statut: filterStatut || undefined,
    canal: filterCanal || undefined,
  });

  const createSalePayment = useCreateSalePayment();

  const statusOptions = useMemo(() => {
    const values = new Set<string>();
    allSales.forEach((o: any) => o.statut && values.add(o.statut));
    return Array.from(values).sort();
  }, [allSales]);

  const canalOptions = useMemo(() => {
    const values = new Set<string>();
    allSales.forEach((o: any) => o.canal && values.add(o.canal));
    return Array.from(values).sort();
  }, [allSales]);

  const filtered = useMemo(() => {
    return (sales ?? []).filter((o: any) => {
      const refOk = (o.ref_vente ?? "").toLowerCase().includes(search.toLowerCase());
      const canalOk = !filterCanal || (o.canal ?? "").toLowerCase().includes(filterCanal.toLowerCase());
      const modeOk = !filterModePaiement ||
        (o.mode_paiement_choix ?? o.mode_paiement ?? "").toLowerCase().includes(filterModePaiement.toLowerCase());
      return refOk && canalOk && modeOk;
    });
  }, [sales, search, filterCanal, filterModePaiement]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, filterStatut, filterCanal, filterModePaiement]);

  const sortedSales = useMemo(() => {
    return [...filtered].sort((a: any, b: any) => {
      const dateA = new Date(a.date_vente ?? a.created_at).getTime();
      const dateB = new Date(b.date_vente ?? b.created_at).getTime();
      return dateB - dateA;
    });
  }, [filtered]);

  const pageCount = Math.max(1, Math.ceil(sortedSales.length / pageSize));
  const paginatedSales = useMemo(
    () => sortedSales.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    [sortedSales, currentPage]
  );

  const pageStart = sortedSales.length > 0 ? (currentPage - 1) * pageSize + 1 : 0;
  const pageEnd = Math.min(currentPage * pageSize, sortedSales.length);

  const pageItems: Array<number | string> = useMemo(() => {
    const items: Array<number | string> = [];
    if (pageCount <= 5) {
      for (let i = 1; i <= pageCount; i++) items.push(i);
    } else if (currentPage <= 3) {
      items.push(1, 2, 3, "...", pageCount);
    } else if (currentPage >= pageCount - 2) {
      items.push(1, "...", pageCount - 2, pageCount - 1, pageCount);
    } else {
      items.push(1, "...", currentPage, "...", pageCount);
    }
    return items;
  }, [currentPage, pageCount]);

  const txtMain = dark ? "text-white" : "text-[#111]";
  const txtSub = dark ? "text-white/70" : "text-[#333]";
  const txtMut = dark ? "text-white/50" : "text-[#555]";
  const cardBg = dark ? "bg-[#1a1a1a] border border-white/[0.07]" : "bg-white border border-black/[0.07] shadow-sm";
  const divider = dark ? "border-white/[0.07]" : "border-black/[0.07]";
  const rowHov = dark ? "hover:bg-white/[0.04]" : "hover:bg-black/[0.025]";
  const thBg = dark ? "bg-[#222]" : "bg-[#f8f8f8]";

  // Handlers
  const handlePayTotal = async (sale: any) => {
    if (!sale?.id) return;
    const remaining = getSaleRemaining(sale);
    if (remaining <= 0) {
      setPaymentMessage("Cette vente est déjà réglée.");
      return;
    }
    try {
      setPartialPaymentError("");
      setPaymentMessage("");
      await createSalePayment.mutateAsync({
        vente_id: sale.id,
        payment_type: "TOTAL",
        montant: remaining,
        mode_paiement: getSalePaymentMode(sale),
      });
      setPaymentMessage("Paiement total effectué avec succès.");
    } catch (error: any) {
      setPartialPaymentError(error?.response?.data?.detail || error?.message || "Erreur lors du paiement total.");
    }
  };

  const openPartialPayment = (sale: any) => {
    const remaining = getSaleRemaining(sale);
    if (remaining <= 0) {
      setPaymentMessage("Cette vente est déjà réglée.");
      setPartialPaymentSale(null);
      return;
    }
    setPartialPaymentSale(sale);
    setPartialPaymentAmount(String(remaining));
    setPartialPaymentMode(getSalePaymentMode(sale));
    setPartialPaymentError("");
    setPaymentMessage("");
  };

  const handleSubmitPartialPayment = async () => {
    if (!partialPaymentSale) return;
    const remaining = getSaleRemaining(partialPaymentSale);
    const amount = Number(partialPaymentAmount);

    if (!amount || amount <= 0) {
      setPartialPaymentError("Veuillez indiquer un montant valide.");
      return;
    }
    if (amount > remaining) {
      setPartialPaymentError("Le montant dépasse le reste à payer.");
      return;
    }

    try {
      setPartialPaymentError("");
      await createSalePayment.mutateAsync({
        vente_id: partialPaymentSale.id,
        payment_type: "PARTIAL",
        montant: amount,
        mode_paiement: partialPaymentMode,
      });
      setPaymentMessage(`Paiement partiel de ${fmtDT(amount)} enregistré avec succès.`);
      setPartialPaymentSale(null);
      setPartialPaymentAmount("");
    } catch (error: any) {
      setPartialPaymentError(error?.response?.data?.detail || error?.message || "Erreur lors du paiement partiel.");
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8">
      {/* KPIs */}
     <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-3 gap-6">
  {[
    {
      label: "Chiffre d'affaires",
      value: fmtDT(
        sales.reduce((acc, o) => acc + getSaleTotal(o), 0)
      ),
      sub: `${sales.length} ventes`,
      icon: TrendingUp,
      accent: true,
    },
    {
      label: "En cours",
      value: String(
        sales.filter((o) => o.statut === "EN_ATTENTE").length
      ),
      sub: "commandes en attente",
      icon: Clock,
      alert: true,
    },
    {
      label: "Total Commandes",
      value: String(sales.length),
      sub: "historique",
      icon: ShoppingBag,
    },
  ].map(
    (
      {
        label,
        value,
        sub,
        icon: Icon,
        accent,
        alert,
      },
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
        className={`rounded-2xl p-5 flex flex-col gap-3 relative overflow-hidden ${
          accent
            ? "bg-[#FFD600]"
            : alert
            ? dark
              ? "bg-[#1a1a1a] border border-[#E24B4A]/20"
              : "bg-white border border-[#E24B4A]/20 shadow-sm"
            : cardBg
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

        {/* Icon */}
        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center ${
            accent
              ? "bg-black/10"
              : "bg-[#FFD600]/10"
          }`}
        >
          <Icon
            size={18}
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
            className={`text-[10px] uppercase tracking-[0.12em] font-semibold mb-1 ${
              accent
                ? "text-black/70"
                : txtMut
            }`}
          >
            {label}
          </p>

          <p
            style={U}
            className={`text-[28px] leading-none ${
              accent
                ? "text-black"
                : txtMain
            }`}
          >
            {value}
          </p>

          <p
            className={`text-[11px] mt-1 font-medium ${
              accent
                ? "text-black/60"
                : txtMut
            }`}
          >
            {sub}
          </p>
        </div>
      </motion.div>
    )
  )}
</div>

      {/* Main Table Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className={`${cardBg} rounded-2xl overflow-hidden`}
      >
       

        {(paymentMessage || partialPaymentError) && (
          <div className={`px-8 py-4 border-b ${divider} bg-white/80 dark:bg-[#111]/80`}>
            {paymentMessage && <p className="text-sm font-medium text-emerald-700">{paymentMessage}</p>}
            {partialPaymentError && <p className="text-sm font-medium text-[#E24B4A]">{partialPaymentError}</p>}
          </div>
        )}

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
    className={`flex items-center justify-between gap-3 px-5 py-4 border-b ${divider}`}
  >
    <div className="flex items-center gap-3">
      <div
        className={`w-10 h-10 rounded-2xl flex items-center justify-center ${
          dark
            ? "bg-[#FFD600]/10"
            : "bg-[#FFD600]/10"
        }`}
      >
        <ShoppingBag
          size={18}
          className="text-[#FFD600]"
        />
      </div>

      <div>
        <p
          style={U}
          className={`text-[13px] font-semibold ${txtMain}`}
        >
          Liste des ventes
        </p>
        
        <p
          className={`text-[11px] mt-0.5 ${txtMut}`}
        >
          {paginatedSales.length} ventes affichées
        </p>
      </div>
    </div>
        <div className="flex flex-wrap items-center gap-3 lg:ml-auto">
            <div className="relative w-64">
              <Search size={14} className={`absolute left-3 top-1/2 -translate-y-1/2 ${txtMut}`} />
              <input
                type="text"
                placeholder="Rechercher..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className={`w-full pl-10 pr-4 py-3 text-[13px] rounded-xl border transition-colors focus:outline-none ${
                  dark
                    ? "bg-[#111] border-white/[0.07] text-white placeholder:text-white/30 focus:border-[#FFD600]/40"
                    : "bg-white border-black/[0.07] text-[#111] placeholder:text-black/30 focus:border-[#FFD600]/60"
                }`}
              />
            </div>

            <SelectField 
              dark={dark} 
              value={filterStatut} 
              onChange={(e) => { setFilterStatut(e.target.value); setCurrentPage(1); }}
              className="w-48"
            >
              <option value="">Tous les statuts</option>
              {statusOptions.map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </SelectField>

            <SelectField 
              dark={dark} 
              value={filterModePaiement} 
              onChange={(e) => { setFilterModePaiement(e.target.value); setCurrentPage(1); }}
              className="w-48"
            >
              <option value="">Tous les modes</option>
              <option value="ESPECE">Espèces</option>
              <option value="CARTE_BANCAIRE">Carte bancaire</option>
              <option value="CHEQUE">Chèque</option>
            </SelectField>

            {(filterStatut || filterModePaiement || search) && (
              <button
                onClick={() => { setSearch(""); setFilterStatut(""); setFilterModePaiement(""); setCurrentPage(1); }}
                className={`text-[12px] font-semibold px-3 py-2 rounded-lg transition-colors ${
                  dark
                    ? "bg-[#E24B4A]/10 text-[#E24B4A] hover:bg-[#E24B4A]/15"
                    : "bg-[#E24B4A]/10 text-[#E24B4A] hover:bg-[#E24B4A]/15"
                }`}
              >
                Réinitialiser
              </button>
            )}

            <button
              onClick={() => setIsAddSaleOpen(true)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FFD600] text-black text-[12px] font-bold hover:bg-yellow-300 transition-colors"
            >
              <Plus size={14} />
              Nouvelle vente
            </button>
          </div>
    {/* Search */}
    
  </div>

  {/* Table */}
  <div className="overflow-x-auto">
    <table className="w-full min-w-[1100px]">
      <thead>
        <tr
          className={`border-b ${divider} ${thBg}`}
        >
          {[
            "Référence",
            "Date",
            "Montant",
            "Client",
            "Canal",
            "Statut",
            "Mode",
            "Paiement",
          ].map((header) => (
            <th
              key={header}
              className={`text-left px-6 py-4 text-[10px] font-bold uppercase tracking-wider whitespace-nowrap ${txtMut}`}
            >
              {header}
            </th>
          ))}
        </tr>
      </thead>

      <tbody>
        {paginatedSales.map(
          (o: any, i: number) => {
            const statusKey = (
              o.statut ?? ""
            ).toString();

            const stCls =
              statusStyles[statusKey] ||
              "bg-gray-100 text-gray-700 border border-gray-200";

            return (
              <motion.tr
                key={o.id}
                initial={{
                  opacity: 0,
                  x: -8,
                }}
                animate={{
                  opacity: 1,
                  x: 0,
                }}
                transition={{
                  delay: i * 0.03,
                }}
                className={`border-b ${divider} transition-colors ${rowHov}`}
              >
                {/* REF */}
                <td className="px-6 py-5">
                  <p
                    style={U}
                    className={`text-[12px] font-mono ${txtMain}`}
                  >
                    {o.ref_vente ?? "—"}
                  </p>
                </td>

                {/* DATE */}
                <td
                  className={`px-6 py-5 text-[12px] font-medium ${txtMut}`}
                >
                  {new Date(
                    o.date_vente ??
                      o.created_at
                  ).toLocaleDateString("fr-FR")}
                </td>

                {/* MONTANT */}
                <td className="px-6 py-5">
                  <p
                    style={U}
                    className={`text-[12px] font-semibold ${txtMain}`}
                  >
                    {fmtDT(
                      getSaleTotal(o)
                    )}
                  </p>
                </td>

                {/* CLIENT */}
                <td className="px-6 py-5">
                  <p
                    className={`text-[12px] font-semibold ${txtMain}`}
                  >
                    {o.client_details
                      ?.nom_complet ??
                      o.client ??
                      "—"}
                  </p>
                </td>

                {/* CANAL */}
                <td
                  className={`px-6 py-5 text-[12px] font-medium ${txtMut}`}
                >
                  {o.canal ?? "—"}
                </td>

                {/* STATUS */}
                <td className="px-6 py-5">
                  <span
                    className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-bold ${stCls}`}
                  >
                    {o.statut_display ??
                      o.statut ??
                      "—"}
                  </span>
                </td>

                {/* MODE */}
                <td
                  className={`px-6 py-5 text-[12px] font-medium ${txtMut}`}
                >
                  {getPaymentLabel(
                    o.mode_paiement_choix ??
                      o.mode_paiement
                  )}
                </td>

                {/* ACTIONS */}
                <td className="px-6 py-5">
                  {getSaleRemaining(o) <=
                  0 ? (
                    <span className="inline-flex px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                      Déjà payé
                    </span>
                  ) : o.canal ===
                    "BOUTIQUE" ? (
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() =>
                          handlePayTotal(o)
                        }
                        disabled={
                          createSalePayment.status ===
                          "pending"
                        }
                        className="flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-600 text-white text-[11px] font-bold hover:bg-emerald-700 disabled:opacity-50 transition-colors"
                      >
                        Total
                      </button>

                      <button
                        onClick={() =>
                          openPartialPayment(
                            o
                          )
                        }
                        disabled={
                          createSalePayment.status ===
                          "pending"
                        }
                        className="flex items-center gap-1 px-3 py-2 rounded-xl bg-[#FFD600] text-black text-[11px] font-bold hover:bg-yellow-300 disabled:opacity-50 transition-colors"
                      >
                        Partiel
                      </button>
                    </div>
                  ) : (
                    <button
                      className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-200 ${rowHov}`}
                    >
                      <Eye size={17} />
                    </button>
                  )}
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
</motion.div>

        {/* Pagination */}
        <div className={`px-8 py-5 border-t ${divider} flex flex-col sm:flex-row sm:items-center sm:justify-between text-sm`}>
          <p className={txtMut}>
            Affichage {pageStart}–{pageEnd} sur {sortedSales.length} ventes
          </p>
          {/* Pagination buttons (simplifiée) */}
          {pageCount > 1 && (
            <div className="flex gap-2 mt-4 sm:mt-0">
              <button 
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))} 
                disabled={currentPage === 1} 
                className={`px-4 py-2 rounded-xl border transition-colors disabled:opacity-50 ${
                  dark
                    ? "border-white/[0.07] hover:bg-white/[0.04] text-white/70"
                    : "border-black/[0.07] hover:bg-black/[0.04] text-black/70"
                }`}
              >
                Préc.
              </button>
              <button 
                onClick={() => setCurrentPage(p => Math.min(pageCount, p + 1))} 
                disabled={currentPage === pageCount} 
                className={`px-4 py-2 rounded-xl border transition-colors disabled:opacity-50 ${
                  dark
                    ? "border-white/[0.07] hover:bg-white/[0.04] text-white/70"
                    : "border-black/[0.07] hover:bg-black/[0.04] text-black/70"
                }`}
              >
                Suiv.
              </button>
            </div>
          )}
        </div>
      </motion.div>

      {/* Modals */}
      <AnimatePresence>
        {isAddSaleOpen && <AddSaleModal dark={dark} onClose={() => setIsAddSaleOpen(false)} />}
      </AnimatePresence>

      {/* Partial Payment Modal */}
      {partialPaymentSale && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4" onClick={() => setPartialPaymentSale(null)}>
          <div className={`w-full max-w-md rounded-3xl overflow-hidden shadow-2xl ${dark ? "bg-[#1a1a1a] text-white" : "bg-white text-[#111]"}`} onClick={(e) => e.stopPropagation()}>
            <div className={`px-6 py-5 border-b ${dark ? "border-white/[0.07]" : "border-black/[0.07]"}`}>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#FFD600] flex items-center justify-center">
                  <CreditCard size={18} className="text-black" />
                </div>
                <div>
                  <p style={U} className={`text-[15px] ${dark ? "text-white" : "text-[#111]"}`}>Paiement partiel</p>
                  <p className={`text-[11px] mt-1 ${dark ? "text-white/60" : "text-[#333]"}`}>Entrez le montant à régler maintenant.</p>
                </div>
              </div>
            </div>

            <div className="px-6 py-5 space-y-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.12em] text-slate-500 mb-2">Reste à payer</p>
                <div className={`rounded-2xl border px-4 py-3 ${dark ? "border-white/[0.07] bg-white/5" : "border-black/[0.07] bg-slate-50"}`}>
                  {fmtDT(getSaleRemaining(partialPaymentSale))}
                </div>
              </div>

              <div>
                <label className="text-[11px] uppercase tracking-[0.12em] text-slate-500 mb-2 block">Montant à payer</label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={partialPaymentAmount}
                  onChange={(e) => setPartialPaymentAmount(e.target.value)}
                  className={`w-full rounded-2xl border px-4 py-3 text-sm transition-colors outline-none ${dark ? "bg-[#111] border-white/[0.07] text-white" : "bg-white border-black/[0.07] text-[#111]"}`}
                />
              </div>

              <div>
                <label className="text-[11px] uppercase tracking-[0.12em] text-slate-500 mb-2 block">Mode de paiement</label>
                <select
                  value={partialPaymentMode}
                  onChange={(e) => setPartialPaymentMode(e.target.value as "ESPECES" | "CARTE_BANCAIRE" | "CHEQUE")}
                  className={`w-full rounded-2xl border px-4 py-3 text-sm transition-colors outline-none ${dark ? "bg-[#111] border-white/[0.07] text-white" : "bg-white border-black/[0.07] text-[#111]"}`}>
                  <option value="ESPECES">Espèces</option>
                  <option value="CARTE_BANCAIRE">Carte bancaire</option>
                  <option value="CHEQUE">Chèque</option>
                </select>
              </div>

              {partialPaymentError && (
                <div className="rounded-2xl border border-[#E24B4A]/20 bg-[#E24B4A]/10 px-4 py-3 text-sm text-[#E24B4A]">
                  {partialPaymentError}
                </div>
              )}
            </div>

            <div className={`flex gap-3 px-6 py-5 border-t ${dark ? "border-white/[0.07]" : "border-black/[0.07]"}`}>
              <button
                onClick={() => setPartialPaymentSale(null)}
                className={`flex-1 py-3 rounded-xl border font-semibold ${dark ? "border-white/[0.07] hover:bg-white/[0.05]" : "border-black/[0.07] hover:bg-slate-100"}`}
              >
                Annuler
              </button>
              <button
                onClick={handleSubmitPartialPayment}
                disabled={createSalePayment.status === "pending"}
                className="flex-1 py-3 rounded-xl bg-[#FFD600] text-black font-semibold hover:bg-yellow-300 disabled:opacity-50"
              >
                {createSalePayment.status === "pending" ? "En cours..." : "Confirmer"}
              </button>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}