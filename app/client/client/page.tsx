"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ShoppingBag,
  Plus,
  CreditCard,
  Clock,
  Search,
  MoreVertical,
  X,
} from "lucide-react";

import { useDarkMode } from "@/hooks/useDarkMode";
import { useCurrentUser } from "@/hooks/useAuth";
import {
  useCommandes,
  usePayments,
  useProcessCommandePayment,
  type Commande,
  type Payment,
} from "@/hooks/useSales";

import AddCommandeModal from "@/app/client/client/add-commande-modal";

function fmtDT(val: number | string) {
  const n = Number(val);
  return n ? `${n.toFixed(2)} DT` : "0.00 DT";
}

const STATUT_CLIENT: Record<string, { label: string }> = {
  brouillon: { label: "Brouillon" },
  en_attente: { label: "En attente" },
  en_pointage: { label: "Pointage" },
  en_preparation: { label: "En préparation" },
  en_attente_livreur: { label: "Attente livreur" },
  en_livraison: { label: "En livraison" },
  confirmee: { label: "Confirmée" },
  annulee: { label: "Annulée" },
  livree: { label: "Livrée" },
};

export default function ClientDashboardPage() {
  const router = useRouter();
  const dark = useDarkMode();

  const { data: user } = useCurrentUser();

  const [search, setSearch] = useState("");
  const [isAddSaleOpen, setIsAddSaleOpen] = useState(false);
  const [selectedCommande, setSelectedCommande] = useState<Commande | null>(null);
  const [showFactureModal, setShowFactureModal] = useState(false);

  const { data: commandes = [] } = useCommandes(
    { client: user?.id },
    { enabled: !!user?.id }
  );

  const { data: payments = [] } = usePayments(
    user?.id ? { client: user.id } : undefined,
    { enabled: !!user?.id }
  ) as { data?: Payment[] };

  const processCommandePaymentMutation = useProcessCommandePayment();
  const [cardNumber, setCardNumber] = useState("");
  const [paymentError, setPaymentError] = useState<string | null>(null);

  const handlePayment = async () => {
    if (!selectedCommande?.facture || !user?.id) return;

    const isOnlinePayment = selectedCommande.mode_paiement === "en_ligne";
    const trimmedCardNumber = cardNumber.trim();
    const normalizedCardNumber = trimmedCardNumber.replace(/\s+/g, "");

    if (isOnlinePayment && !normalizedCardNumber) {
      setPaymentError("Veuillez saisir votre numéro de carte pour payer.");
      return;
    }

    setPaymentError(null);

    try {
      const response = await processCommandePaymentMutation.mutateAsync({
        commande_id: selectedCommande.id,
        card_number: isOnlinePayment ? normalizedCardNumber : undefined,
      });

      setShowFactureModal(false);
      setSelectedCommande(null);
      setCardNumber("");
      alert(response?.message || "Paiement effectué avec succès !");
    } catch (error: any) {
      const serverError = error?.response?.data?.error || error?.response?.data?.message;
      console.error("Erreur lors du paiement:", error?.response ?? error);
      alert(serverError || "Erreur lors du paiement. Veuillez réessayer.");
    }
  };

  useEffect(() => {
    if (user?.role && user.role !== "CLIENT") {
      if (user.role === "LIVREUR") {
        router.replace("/dashboard/purchases/livraisons");
      } else {
        router.replace("/dashboard/warehouses");
      }
    }
  }, [user, router]);

  if (user?.role && user.role !== "CLIENT") return null;

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return commandes;

    return commandes.filter((o: Commande) => {
      const statut =
        STATUT_CLIENT[o.status]?.label.toLowerCase() ?? "";

      return [
        o.ref_com?.toLowerCase() ?? "",
        o.date_commande?.toLowerCase() ?? "",
        statut,
      ].some((v) => v.includes(term));
    });
  }, [commandes, search]);

  const totalPaid = useMemo(() => {
    return payments.reduce(
      (acc: number, p: Payment) =>
        acc + Number((p as any).montant || 0),
      0
    );
  }, [payments]);

  const clientName = user?.prenom
    ? `${user.prenom}${user?.nom ? ` ${user.nom}` : ""}`
    : "Client";

  const kpis = [
    {
      label: "TOTAL COMMANDES",
      value: String(commandes.length ?? 0),
      sub: "commandes",
      icon: ShoppingBag,
      yellow: true,
    },
    {
      label: "EN COURS",
      value: String(
        commandes.filter((o: Commande) =>
          [
            "en_attente",
            "en_pointage",
            "en_preparation",
            "en_attente_livreur",
            "en_livraison",
          ].includes(o.status)
        ).length
      ),
      sub: "actives",
      icon: Clock,
    },
    {
      label: "DÉPENSÉ",
      value: fmtDT(
        commandes.reduce(
          (acc: number, o: Commande) =>
            acc + Number((o as any).total || 0),
          0
        )
      ),
      sub: "total",
      icon: CreditCard,
    },
    {
      label: "PAIEMENTS",
      value: fmtDT(totalPaid),
      sub: "payés",
      icon: CreditCard,
    },
  ];

  return (
    <div className="min-h-screen bg-[#f5f5f3]">
      <div className="max-w-[1550px] mx-auto p-5 space-y-5">
        {/* HERO */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="
            relative overflow-hidden
            rounded-[24px]
            border border-black/[0.04]
            bg-gradient-to-br from-[#FFD600] via-[#FFE04B] to-[#FFF1AE]
            px-7 py-6
            shadow-[0_4px_20px_rgba(0,0,0,0.03)]
          "
        >
          <div className="absolute top-0 right-0 w-52 h-52 bg-white/20 blur-3xl rounded-full" />

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
            <div>
              <p className="text-[11px] uppercase tracking-[0.28em] text-black/50 font-medium">
                Tableau de bord client
              </p>

              <h1 className="mt-3 text-3xl md:text-[40px] leading-none font-black tracking-[-0.06em] text-black">
                Bonjour, {clientName}
              </h1>

              <p className="mt-3 text-sm text-black/60 max-w-xl">
                Suivez vos commandes, paiements et informations client.
              </p>
            </div>

            <button
              onClick={() => setIsAddSaleOpen(true)}
              className="
                h-12
                px-5
                rounded-[18px]
                bg-black
                text-white
                text-[13px]
                font-semibold
                inline-flex
                items-center
                gap-2
                shadow-lg shadow-black/10
                hover:-translate-y-[1px]
                hover:bg-black/90
                transition-all duration-300
              "
            >
              <Plus size={16} />
              Nouvelle commande
            </button>
          </div>
        </motion.div>

        {/* KPI */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {kpis.map((kpi, idx) => (
            <motion.div
              key={kpi.label}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              className={`
                rounded-[22px]
                border
                p-5
                shadow-[0_4px_20px_rgba(0,0,0,0.03)]
                hover:-translate-y-[2px]
                transition-all duration-300
                ${
                  kpi.yellow
                    ? "bg-[#FFD600] border-[#f0cf00]"
                    : "bg-white border-black/[0.05]"
                }
              `}
            >
              <div
                className={`
                  w-10 h-10 rounded-[14px]
                  flex items-center justify-center
                  ${
                    kpi.yellow
                      ? "bg-black/10 text-black"
                      : "bg-[#fff8db] text-[#e0b800]"
                  }
                `}
              >
                <kpi.icon size={18} />
              </div>

              <p className="mt-4 text-[11px] uppercase tracking-[0.18em] text-black/60 font-semibold">
                {kpi.label}
              </p>

              <h3 className="mt-3 text-[36px] leading-none font-black tracking-[-0.06em] text-black">
                {kpi.value}
              </h3>

              <p className="mt-1 text-[13px] text-black/50">
                {kpi.sub}
              </p>
            </motion.div>
          ))}
        </div>

        {/* TABLE */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className="
            overflow-hidden
            rounded-[24px]
            border border-black/[0.05]
            bg-white
            shadow-[0_4px_20px_rgba(0,0,0,0.03)]
          "
        >
          {/* HEADER */}
          <div className="p-5 border-b border-black/[0.05]">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div>
                <h2 className="text-[30px] leading-none font-black tracking-[-0.05em] text-[#111]">
                  Mes commandes
                </h2>

                <p className="mt-2 text-sm text-[#777]">
                  Vue d’ensemble de vos commandes
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                {/* SEARCH */}
                <div className="h-12 px-4 rounded-[18px] border border-black/[0.06] bg-[#fafafa] flex items-center gap-3 min-w-[280px]">
                  <Search size={17} className="text-[#888]" />

                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Rechercher..."
                    className="
                      bg-transparent
                      outline-none
                      w-full
                      text-[13px]
                      text-[#111]
                      placeholder:text-[#999]
                    "
                  />
                </div>

                <button
                  onClick={() => setSearch("")}
                  className="
                    h-12
                    px-5
                    rounded-[18px]
                    bg-black
                    text-white
                    text-[13px]
                    font-semibold
                    hover:bg-black/90
                    transition
                  "
                >
                  Réinitialiser
                </button>
              </div>
            </div>
          </div>

          {/* TABLE */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px]">
              <thead>
                <tr className="border-b border-black/[0.05]">
                  {[
                    "RÉFÉRENCE",
                    "DATE",
                    "TOTAL",
                    "STATUT",
                    "ACTION",
                  ].map((head) => (
                    <th
                      key={head}
                      className="
                        px-6 py-4
                        text-left
                        text-[11px]
                        uppercase
                        tracking-[0.18em]
                        text-[#7b7b7b]
                        font-semibold
                      "
                    >
                      {head}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-6 py-14 text-center text-[#777]"
                    >
                      Aucune commande trouvée.
                    </td>
                  </tr>
                ) : (
                  filtered.map((commande) => {
                    const status =
                      STATUT_CLIENT[commande.status]?.label ??
                      commande.status;

                    return (
                      <tr
                        key={commande.id}
                        className="
                          border-b border-black/[0.04]
                          hover:bg-[#fafafa]
                          transition
                        "
                      >
                        <td className="px-6 py-5">
                          <div>
                            <p className="text-[15px] font-bold text-[#111]">
                              {commande.ref_com}
                            </p>

                            <p className="text-[13px] text-[#888] mt-1">
                              Commande client
                            </p>
                          </div>
                        </td>

                        <td className="px-6 py-5 text-[13px] text-[#555]">
                          {new Date(
                            (commande as any).date_commande
                          ).toLocaleDateString("fr-FR")}
                        </td>

                        <td className="px-6 py-5">
                          <p className="text-[16px] font-black tracking-[-0.04em] text-[#111]">
                            {fmtDT(Number(commande.total) + Number(commande.frais_livraison || 0))}
                          </p>
                          {Number(commande.frais_livraison) > 0 && (
                            <p className="text-[11px] text-[#888] mt-0.5">
                              dont {fmtDT(commande.frais_livraison)} livraison
                            </p>
                          )}
                        </td>

                        <td className="px-6 py-5">
                          <span
                            className="
                              inline-flex
                              items-center
                              rounded-full
                              px-3 py-1.5
                              text-[12px]
                              font-semibold
                              bg-[#e8f7ea]
                              text-[#1b9c42]
                            "
                          >
                            {status}
                          </span>
                        </td>

                        <td className="px-6 py-5">
                          <button
                            onClick={() => {
                              setSelectedCommande(commande);
                              setShowFactureModal(true);
                            }}
                            className="
                              px-4 py-2
                              rounded-[14px]
                              border border-black/[0.06]
                              text-[13px] font-semibold text-[#111]
                              hover:bg-[#fafafa]
                              transition
                            "
                          >
                            Facture
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </motion.div>
      </div>

      {isAddSaleOpen && (
        <AddCommandeModal
          dark={dark}
          onClose={() => setIsAddSaleOpen(false)}
        />
      )}

      {showFactureModal && selectedCommande && (
        <div
          className="fixed inset-0 z-9999 flex items-center justify-center bg-black/70 backdrop-blur-sm"
          onClick={() => setShowFactureModal(false)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-md mx-4 rounded-2xl shadow-2xl flex flex-col border ${
              dark ? "bg-[#1a1a1a] border-white/[0.07]" : "bg-white border-black/[0.07]"
            }`}
          >
            <div
              className={`shrink-0 flex items-center justify-between px-6 py-5 border-b ${
                dark ? "border-white/[0.07]" : "border-black/[0.07]"
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-brand-yellow rounded-xl flex items-center justify-center">
                  <CreditCard size={18} className="text-black" />
                </div>
                <div>
                  <p style={{ fontFamily: "var(--font-sans, 'Inter', system-ui, sans-serif)", letterSpacing: "-0.02em", fontWeight: 800 }} className={`text-[15px] ${dark ? "text-white" : "text-[#111]"}`}>
                    Détails de la facture
                  </p>
                  <p className={`text-[11px] mt-0.5 ${dark ? "text-white/60" : "text-[#333]"}`}>
                    {selectedCommande.ref_com}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowFactureModal(false)}
                className={`w-8 h-8 rounded-xl flex items-center justify-center border transition-colors ${
                  dark ? "border-white/[0.07] hover:bg-white/[0.07] text-white/50" : "border-black/[0.07] hover:bg-black/4 text-black/50"
                }`}
              >
                <X size={14} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
              {selectedCommande.facture ? (
                <>
                  <div className="space-y-4">
                    <div className="grid gap-4">
                      <div>
                        <p className={`text-[11px] uppercase tracking-[0.12em] ${dark ? "text-white/50" : "text-slate-500"}`}>
                          Référence facture
                        </p>
                        <p className={`text-[15px] font-bold ${dark ? "text-white" : "text-[#111]"}`}>
                          {selectedCommande.facture.ref_facture}
                        </p>
                      </div>
                      <div>
                        <p className={`text-[11px] uppercase tracking-[0.12em] ${dark ? "text-white/50" : "text-slate-500"}`}>
                          Date
                        </p>
                        <p className={`text-[15px] font-bold ${dark ? "text-white" : "text-[#111]"}`}>
                          {new Date(selectedCommande.facture.date).toLocaleDateString("fr-FR")}
                        </p>
                      </div>
                      <div>
                        <p className={`text-[11px] uppercase tracking-[0.12em] ${dark ? "text-white/50" : "text-slate-500"}`}>
                          Total HT
                        </p>
                        <p className={`text-[15px] font-bold ${dark ? "text-white" : "text-[#111]"}`}>
                          {fmtDT(selectedCommande.facture.total_ht)}
                        </p>
                      </div>
                      <div>
                        <p className={`text-[11px] uppercase tracking-[0.12em] ${dark ? "text-white/50" : "text-slate-500"}`}>
                          TVA
                        </p>
                        <p className={`text-[15px] font-bold ${dark ? "text-white" : "text-[#111]"}`}>
                          {fmtDT(selectedCommande.facture.montant_tva)}
                        </p>
                      </div>
                      <div>
                        <p className={`text-[11px] uppercase tracking-[0.12em] ${dark ? "text-white/50" : "text-slate-500"}`}>
                          Total TTC
                        </p>
                        <p className={`text-[15px] font-bold ${dark ? "text-white" : "text-[#111]"}`}>
                          {fmtDT(selectedCommande.facture.total_ttc)}
                        </p>
                      </div>

                      {Number(selectedCommande.facture.timbre_fiscal) > 0 && (
                        <div>
                          <p className={`text-[11px] uppercase tracking-[0.12em] ${dark ? "text-white/50" : "text-slate-500"}`}>
                            Droit de timbre
                          </p>
                          <p className={`text-[15px] font-bold ${dark ? "text-white" : "text-[#111]"}`}>
                            {fmtDT(selectedCommande.facture.timbre_fiscal)}
                          </p>
                        </div>
                      )}

                      {Number(selectedCommande.facture.frais_livraison) > 0 && (
                        <div>
                          <p className={`text-[11px] uppercase tracking-[0.12em] ${dark ? "text-white/50" : "text-slate-500"}`}>
                            Frais de livraison
                          </p>
                          <p className={`text-[15px] font-bold ${dark ? "text-white" : "text-[#111]"}`}>
                            {fmtDT(selectedCommande.facture.frais_livraison)}
                          </p>
                        </div>
                      )}

                      <div className={`rounded-xl border px-4 py-3 ${dark ? "border-[#FFD600]/20 bg-[#FFD600]/5" : "border-[#FFD600]/40 bg-[#fffbe6]"}`}>
                        <p className={`text-[11px] uppercase tracking-[0.12em] ${dark ? "text-white/50" : "text-slate-500"}`}>
                          Montant restant
                        </p>
                        <p className={`text-[17px] font-black tracking-[-0.04em] mt-0.5 ${dark ? "text-[#FFD600]" : "text-[#111]"}`}>
                          {fmtDT(selectedCommande.facture.montant_restant)}
                        </p>
                      </div>
                      <div>
                        <p className={`text-[11px] uppercase tracking-[0.12em] ${dark ? "text-white/50" : "text-slate-500"}`}>
                          Statut paiement
                        </p>
                        <p className={`text-[15px] font-bold ${dark ? "text-white" : "text-[#111]"}`}>
                          {selectedCommande.facture.status_paiement === 'payee' ? 'Payée' :
                           selectedCommande.facture.status_paiement === 'non_payee' ? 'Non payée' :
                           selectedCommande.facture.status_paiement === 'partiellement_payee' ? 'Partiellement payée' :
                           selectedCommande.facture.status_paiement}
                        </p>
                      </div>

                      {selectedCommande.facture.status_paiement !== 'payee' && selectedCommande.mode_paiement === 'en_ligne' && (
                        <div>
                          <label className={`block text-[11px] uppercase tracking-[0.12em] mb-2 ${dark ? "text-white/50" : "text-slate-500"}`}>
                            Numéro de carte
                          </label>
                          <input
                            type="text"
                            value={cardNumber}
                            onChange={(e) => setCardNumber(e.target.value)}
                            placeholder="0000 0000 0000 0000"
                            className="w-full rounded-xl border border-black/[0.08] bg-white/90 px-4 py-3 text-[14px] outline-none focus:border-black/40"
                          />
                          {paymentError && (
                            <p className="mt-2 text-[12px] text-red-500">
                              {paymentError}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </>
              ) : (
                <div className="text-center py-8">
                  <p className={`text-[15px] ${dark ? "text-white/70" : "text-[#777]"}`}>
                    Facture non disponible
                  </p>
                </div>
              )}
            </div>

            <div className={`shrink-0 flex gap-3 px-6 py-4 border-t ${dark ? "border-white/[0.07]" : "border-black/[0.07]"}`}>
              {selectedCommande?.facture?.status_paiement !== 'payee' && (
                <button
                  onClick={handlePayment}
                  disabled={
                    processCommandePaymentMutation.isPending ||
                    (selectedCommande.mode_paiement === 'en_ligne' && !cardNumber.trim())
                  }
                  className={`flex-1 py-3 rounded-xl border text-[13px] font-bold transition-colors ${
                    dark
                      ? "border-green-500/25 text-white bg-green-500/10 hover:bg-green-500/20 hover:border-green-500/40"
                      : "border-green-500/20 text-[#111] bg-green-500/8 hover:bg-green-500/15 hover:border-green-500/35"
                  }`}
                >
                  {processCommandePaymentMutation.isPending
                    ? "Traitement..."
                    : selectedCommande.mode_paiement === 'en_ligne'
                    ? "Payer par carte"
                    : "Payer en espèces"}
                </button>
              )}
              <button
                onClick={() => setShowFactureModal(false)}
                className={`flex-1 py-3 rounded-xl border text-[13px] font-bold transition-colors ${
                  dark
                    ? "border-[#E24B4A]/25 text-white hover:bg-[#E24B4A]/10 hover:text-[#E24B4A] hover:border-[#E24B4A]/40"
                    : "border-[#E24B4A]/20 text-[#111] hover:bg-[#E24B4A]/8 hover:text-[#E24B4A] hover:border-[#E24B4A]/35"
                }`}
              >
                Fermer
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
