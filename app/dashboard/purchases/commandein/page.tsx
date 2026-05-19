"use client";

import { useState, useMemo } from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import { useDarkMode } from "@/hooks/useDarkMode";
import { useReportCommandes, useTransitionReportCommande } from "@/hooks/usePurchases";
import { Search, Package, TrendingUp, Clock, Eye, ChevronDown, X, Check ,ShoppingCart, } from "lucide-react";
import { useCurrentUser } from "@/hooks/useAuth";

const U: React.CSSProperties = {
  fontFamily: "var(--font-sans, 'Inter', system-ui, sans-serif)",
  letterSpacing: "-0.02em",
  fontWeight: 800,
};

function fmtDT(val: number | string) {
  const n = Number(val);
  if (!n) return "0 DT";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M DT`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k DT`;
  return `${n.toFixed(2)} DT`;
}

const STATUT_CONFIG: Record<string, { label: string; light: string; dark: string; dot: string }> = {
  brouillon: {
    label: "Brouillon",
    light: "bg-black/[0.05] text-[#555] border border-black/[0.07]",
    dark: "bg-white/10 text-white/50 border border-white/10",
    dot: "#9CA3AF",
  },
  en_attente: {
    label: "En attente",
    light: "bg-[#facc15]/12 text-[#d97706] border border-[#facc15]/20",
    dark: "bg-[#facc15]/12 text-[#f59e0b] border border-[#facc15]/20",
    dot: "#F59E0B",
  },
  en_pointage: {
    label: "Pointage en cours",
    light: "bg-[#60a5fa]/12 text-[#3b82f6] border border-[#60a5fa]/20",
    dark: "bg-[#60a5fa]/12 text-[#60a5fa] border border-[#60a5fa]/20",
    dot: "#3B82F6",
  },
  en_preparation: {
    label: "En préparation",
    light: "bg-[#38bdf8]/12 text-[#0ea5e9] border border-[#38bdf8]/20",
    dark: "bg-[#38bdf8]/12 text-[#38bdf8] border border-[#38bdf8]/20",
    dot: "#0EA5E9",
  },
  en_attente_livreur: {
    label: "Attente livreur",
    light: "bg-[#fbbf24]/12 text-[#d97706] border border-[#fbbf24]/20",
    dark: "bg-[#fbbf24]/12 text-[#f59e0b] border border-[#fbbf24]/20",
    dot: "#fbbf24",
  },
  en_livraison: {
    label: "En livraison",
    light: "bg-[#38bdf8]/12 text-[#0284c7] border border-[#38bdf8]/20",
    dark: "bg-[#38bdf8]/12 text-[#38bdf8] border border-[#38bdf8]/20",
    dot: "#0284C7",
  },
  confirmee: {
    label: "Confirmée",
    light: "bg-[#22c55e]/12 text-[#16a34a] border border-[#22c55e]/20",
    dark: "bg-[#22c55e]/12 text-[#22c55e] border border-[#22c55e]/20",
    dot: "#16A34A",
  },
  annulee: {
    label: "Annulée",
    light: "bg-[#fda4af]/12 text-[#dc2626] border border-[#fca5a5]/20",
    dark: "bg-[#fda4af]/12 text-[#dc2626] border border-[#fca5a5]/20",
    dot: "#DC2626",
  },
  livree: {
    label: "Livrée",
    light: "bg-[#22c55e]/12 text-[#16a34a] border border-[#22c55e]/20",
    dark: "bg-[#22c55e]/12 text-[#22c55e] border border-[#22c55e]/20",
    dot: "#16A34A",
  },
};

type ModalProps = {
  children: React.ReactNode;
  onClose: () => void;
  dark: boolean;
  wide?: boolean;
};

function Modal({ children, onClose, dark, wide = false }: ModalProps) {
  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 backdrop-blur-sm" onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        onClick={(e) => e.stopPropagation()}
        className={`w-full ${wide ? "max-w-2xl" : "max-w-md"} mx-4 rounded-2xl shadow-2xl flex flex-col border ${dark ? "bg-[#1a1a1a] border-white/[0.07]" : "bg-white border-black/[0.07]"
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
  return (
    <div className={`flex-shrink-0 flex items-center justify-between px-6 py-5 border-b ${dark ? "border-white/[0.07]" : "border-black/[0.07]"}`}>
      <div className="flex items-center gap-3">
        {icon}
        <div>
          <p style={U} className={`text-[15px] ${dark ? "text-white" : "text-[#111]"}`}>{title}</p>
          {sub && <p className={`text-[11px] mt-0.5 ${dark ? "text-white/60" : "text-[#333]"}`}>{sub}</p>}
        </div>
      </div>
      <button
        type="button"
        onClick={onClose}
        className={`w-8 h-8 rounded-xl flex items-center justify-center border transition-colors ${dark ? "border-white/[0.07] hover:bg-white/[0.07] text-white/50" : "border-black/[0.07] hover:bg-black/[0.04] text-black/50"
          }`}
      >
        <X size={14} />
      </button>
    </div>
  );
}

function MFoot({ children, dark }: { children: React.ReactNode; dark: boolean }) {
  return <div className={`flex-shrink-0 flex gap-3 px-6 py-4 border-t ${dark ? "border-white/[0.07]" : "border-black/[0.07]"}`}>{children}</div>;
}

function CommandeDetailDialog({ order, onClose, dark }: { order: any; onClose: () => void; dark: boolean }) {
  const dateValue = order.date_commande || order.date || order.created_at || "";

  return (
    <Modal onClose={onClose} dark={dark} wide>
      <MHead title="Détails de la commande" sub={`Ref: ${order.ref_com || order.id}`} icon={<Eye size={18} />} onClose={onClose} dark={dark} />
      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          {[
            { label: "Statut", value: STATUT_CONFIG[order.status]?.label ?? order.status ?? "-" },
            { label: "Date", value: dateValue ? new Date(dateValue).toLocaleDateString("fr-FR") : "-" },
            { label: "Montant", value: fmtDT(order.total || 0) },
            { label: "Canal", value: order.canal || "-" },
          ].map((item) => (
            <div key={item.label} className={`rounded-2xl border p-4 ${dark ? "border-white/[0.07] bg-white/[0.03]" : "border-black/[0.07] bg-[#f8f8f8]"}`}>
              <p className={`text-[10px] uppercase tracking-[0.16em] ${dark ? "text-white/40" : "text-[#777]"}`}>{item.label}</p>
              <p className={`mt-2 text-sm ${dark ? "text-white" : "text-[#111]"}`}>{item.value}</p>
            </div>
          ))}
        </div>

        {order.note && (
          <div className={`rounded-2xl border p-4 ${dark ? "border-white/[0.07] bg-white/[0.03]" : "border-black/[0.07] bg-[#f8f8f8]"}`}>
            <p className={`text-[10px] uppercase tracking-[0.16em] ${dark ? "text-white/40" : "text-[#777]"}`}>Note</p>
            <p className={`mt-2 text-sm ${dark ? "text-white" : "text-[#111]"}`}>{order.note}</p>
          </div>
        )}
      </div>

      <MFoot dark={dark}>
        <button onClick={onClose} className="flex-1 px-4 py-2 rounded-lg bg-blue-500 text-white hover:bg-blue-600 transition">
          Fermer
        </button>
      </MFoot>
    </Modal>
  );
}

export default function InventoryCommandsPage() {
  const dark = useDarkMode();
  useCurrentUser();

  const [search, setSearch] = useState("");
  const [statutFilter, setStatutFilter] = useState("ALL");
  const [viewingOrder, setViewingOrder] = useState<any>(null);

  const { data: commandes = [], isLoading, isError, error } = useReportCommandes(
    statutFilter !== "ALL" ? { status: statutFilter } : undefined
  );

  const transitionMutation = useTransitionReportCommande();

  const txtSub = dark ? "text-white/50" : "text-[#555]";

  const filtered = useMemo(() => {

    return commandes.filter((commande: any) => {
      const needle = search.toLowerCase();
      return [commande.ref_com, commande.client_name, commande.canal, commande.mode_paiement_display]
        .filter(Boolean)
        .some((value: string) => String(value).toLowerCase().includes(needle));
    });
  }, [commandes, search]);

  const totalValue = useMemo(
    () => filtered.reduce((sum: number, commande: any) => sum + Number(commande.total || 0), 0),
    [filtered]
  );

  const waitingCount = filtered.filter((commande: any) => ["brouillon", "en_attente", "en_pointage"].includes(commande.status)).length;
  const preparationCount = filtered.filter((commande: any) => commande.status === "en_preparation").length;
  const deliveryCount = filtered.filter((commande: any) => ["en_livraison", "confirmee", "livree"].includes(commande.status)).length;

  const cardBg = dark ? "bg-[#1a1a1a] border border-white/[0.07]" : "bg-white border border-gray-200 shadow-sm";
  const divider = dark ? "border-white/[0.07]" : "border-gray-200";
  const rowHov = dark ? "hover:bg-white/[0.04]" : "hover:bg-gray-50";
  const txtMain = dark ? "text-white" : "text-[#111]";
  const txtMut = dark ? "text-white/50" : "text-[#555]";
  const thBg = dark ? "bg-[#222]" : "bg-white";

  return (
    <div className={`min-h-screen }`}>


      <div className="max-w-7xl mx-auto px-6 py-0 space-y-8">

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
  {[
    {
      label: "Valeur totale",
      value: fmtDT(totalValue),
      sub: "Montant total des commandes",
      icon: TrendingUp,
      accent: true,
    },
    {
      label: "En attente",
      value: String(waitingCount),
      sub: "Commandes à traiter",
      icon: Clock,
      alert: true,
    },
    {
      label: "En préparation",
      value: String(preparationCount),
      sub: "Commandes en cours",
      icon: Package,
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
        className={`relative overflow-hidden rounded-3xl p-6 flex flex-col gap-3 transition-all duration-300 ${
          accent
            ? "bg-[#FFD600]"
            : alert
            ? dark
              ? "bg-[#1a1a1a] border border-[#E24B4A]/20"
              : "bg-white border border-[#E24B4A]/20 shadow-sm"
            : dark
            ? "bg-[#0F0F10] border border-white/[0.06] hover:border-white/[0.12]"
            : "bg-white border border-black/[0.06] hover:border-black/[0.1]"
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
                    ? "text-black/70"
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
                className={`text-xs mt-2 font-medium ${
                  accent
                    ? "text-black/60"
                    : txtMut
                }`}
              >
                {sub}
              </p>
            </div>
          </div>
        </div>
      </motion.div>
    )
  )}
</div>

        {/* Table Container */}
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
        <ShoppingCart
          size={18}
          className="text-[#FFD600]"
        />
      </div>

      <div>
        <p
          style={U}
          className={`text-[13px] font-semibold ${txtMain}`}
        >
          Toutes les commandes
        </p>

        <p
          className={`text-[11px] mt-0.5 ${txtMut}`}
        >
          {filtered.length} commandes affichées
        </p>
      </div>
    </div>

    {/* Filters */}
    <div className="flex flex-wrap items-center gap-3">
      {/* Search */}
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

      {/* Status Filter */}
      <div className="relative">
        <select
          value={statutFilter}
          onChange={(e) =>
            setStatutFilter(e.target.value)
          }
          className={`w-52 pl-4 pr-9 py-2.5 text-[12px] rounded-xl border appearance-none focus:outline-none transition-colors ${
            dark
              ? "bg-[#111] border-white/[0.07] text-white [&>option]:bg-[#111] [&>option]:text-white focus:border-[#FFD600]/40"
              : "bg-white border-black/[0.07] text-[#111] [&>option]:bg-white [&>option]:text-[#111] focus:border-[#FFD600]/60"
          }`}
        >
          <option value="ALL">
            Tous les statuts
          </option>

          <option value="brouillon">
            Brouillon
          </option>

          <option value="en_attente">
            En attente
          </option>

          <option value="en_pointage">
            Pointage en cours
          </option>

          <option value="en_preparation">
            En préparation
          </option>

          <option value="en_attente_livreur">
            Attente livreur
          </option>

          <option value="en_livraison">
            En livraison
          </option>

          <option value="confirmee">
            Confirmée
          </option>

          <option value="livree">
            Livrée
          </option>

          <option value="annulee">
            Annulée
          </option>
        </select>

        <ChevronDown
          size={14}
          className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none ${
            dark
              ? "text-white/40"
              : "text-black/40"
          }`}
        />
      </div>

      {/* Reset */}
      {(statutFilter !== "ALL" ||
        search) && (
        <button
          onClick={() => {
            setSearch("");
            setStatutFilter("ALL");
          }}
          className="text-[11px] font-bold px-3 py-2.5 rounded-xl bg-[#E24B4A]/10 text-[#E24B4A] hover:bg-[#E24B4A]/15 transition-colors"
        >
          Réinitialiser
        </button>
      )}
    </div>
  </div>

  {/* Table */}
  <div className="overflow-x-auto">
    <table className="w-full min-w-[1100px]">
      {/* Header */}
      <thead>
        <tr
          className={`${thBg} border-b ${divider}`}
        >
          {[
            "Référence",
            "Date",
            "Montant",
            "Client",
            "Canal",
            "Mode",
            "Statut",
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
          (commande: any, i: number) => {
            const status =
              STATUT_CONFIG[
                commande.status
              ] ?? {
                label:
                  commande.status || "-",
                light:
                  "bg-black/[0.05] text-[#555] border border-black/[0.07]",
                dark:
                  "bg-white/10 text-white/50 border border-white/10",
                dot: "#9CA3AF",
              };

            return (
              <motion.tr
                key={commande.id}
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
                className={`border-b ${divider} transition-colors cursor-pointer ${rowHov}`}
                onClick={() =>
                  setViewingOrder(
                    commande
                  )
                }
              >
                {/* REF */}
                <td className="px-5 py-4">
                  <p
                    style={U}
                    className={`text-[12px] font-mono ${txtMain}`}
                  >
                    {commande.ref_com ||
                      `#${commande.id}`}
                  </p>
                </td>

                {/* DATE */}
                <td
                  className={`px-5 py-4 text-[12px] font-medium ${txtMut}`}
                >
                  {commande.date_commande
                    ? new Date(
                        commande.date_commande
                      ).toLocaleDateString(
                        "fr-FR"
                      )
                    : "—"}
                </td>

                {/* TOTAL */}
                <td className="px-5 py-4">
                  <p
                    style={U}
                    className={`text-[12px] font-semibold ${txtMain}`}
                  >
                    {fmtDT(
                      commande.total || 0
                    )}
                  </p>
                </td>

                {/* CLIENT */}
                <td className="px-5 py-4">
                  <div className="flex flex-col">
                    <span
                      className={`text-[12px] font-semibold ${txtMain}`}
                    >
                      {commande.client_name ||
                        "Client inconnu"}
                    </span>

                    <span
                      className={`text-[11px] ${txtMut}`}
                    >
                      {commande.client_email ||
                        ""}
                    </span>
                  </div>
                </td>

                {/* CANAL */}
                <td
                  className={`px-5 py-4 text-[12px] font-medium ${txtMut}`}
                >
                  {commande.canal || "—"}
                </td>

                {/* MODE */}
                <td
                  className={`px-5 py-4 text-[12px] font-medium ${txtMut}`}
                >
                  {commande.mode_paiement ||
                    "—"}
                </td>

                {/* STATUS */}
                <td className="px-5 py-4">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                      dark
                        ? status.dark
                        : status.light
                    }`}
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                      style={{
                        background:
                          status.dot,
                      }}
                    />

                    {status.label}
                  </span>
                </td>

                {/* ACTIONS */}
                <td
                  className="px-5 py-4"
                  onClick={(e) =>
                    e.stopPropagation()
                  }
                >
                  <div className="flex items-center gap-2 flex-wrap">
                    {/* Voir */}
                    <button
                      onClick={() =>
                        setViewingOrder(
                          commande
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
                        className={txtMut}
                      />
                    </button>

                    {/* Dynamic Action */}
                    <button
                      type="button"
                      disabled={
                        transitionMutation.status ===
                        "pending"
                      }
                      onClick={() => {
                        const currentStatus =
                          commande.status;

                        if (
                          [
                            "en_attente",
                            "en_pointage",
                            "en_preparation",
                          ].includes(
                            currentStatus
                          )
                        ) {
                          transitionMutation.mutate(
                            {
                              id: commande.id,
                            }
                          );
                        } else {
                          setViewingOrder(
                            commande
                          );
                        }
                      }}
                      className={`flex items-center gap-1 px-3 py-2 rounded-xl text-[11px] font-bold transition-colors ${
                        commande.status ===
                        "en_preparation"
                          ? "bg-[#22C55E] text-white hover:bg-green-500"
                          : "bg-[#FFD600] text-black hover:bg-yellow-300"
                      } ${
                        transitionMutation.status ===
                        "pending"
                          ? "opacity-60 cursor-not-allowed"
                          : ""
                      }`}
                    >
                      {commande.status ===
                        "en_attente" && (
                        <>
                          <Clock size={10} />
                          Pointer
                        </>
                      )}

                      {commande.status ===
                        "en_pointage" && (
                        <>
                          <Package size={10} />
                          Préparer
                        </>
                      )}

                      {commande.status ===
                        "en_preparation" && (
                        <>
                          <Check size={10} />
                          Finaliser
                        </>
                      )}

                      {![
                        "en_attente",
                        "en_pointage",
                        "en_preparation",
                      ].includes(
                        commande.status
                      ) && (
                        <>
                          <Eye size={10} />
                          Ouvrir
                        </>
                      )}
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
</motion.div>

        {viewingOrder && typeof window !== 'undefined' && createPortal(
          <CommandeDetailDialog order={viewingOrder} onClose={() => setViewingOrder(null)} dark={dark} />,
          document.body
        )}

      </div>
    );
  </div>
  )
  }



