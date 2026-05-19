"use client";

import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { useCurrentUser } from "@/hooks/useAuth";
import { usePurchaseOrders } from "@/hooks/usePurchases";
import { ShoppingCart, LogOut, Package, Clock, CheckCircle, XCircle } from "lucide-react";
import api from "@/lib/api";

function fmtDT(val: number | string) {
  const n = Number(val);
  if (!n) return "0 DT";
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k DT`;
  return `${n.toFixed(2)} DT`;
}

const STATUT_CONFIG: Record<string, { label: string; cls: string }> = {
  en_attente:      { label: "En attente",      cls: "bg-gray-100 text-gray-600"     },
  en_preparation:  { label: "En préparation",  cls: "bg-blue-100 text-blue-700"     },
  en_pointage:     { label: "En pointage",     cls: "bg-purple-100 text-purple-700" },
  confirmee:       { label: "Confirmée",       cls: "bg-yellow-100 text-yellow-800" },
  attente_livreur: { label: "Attente livreur", cls: "bg-orange-100 text-orange-700" },
  en_livraison:    { label: "En livraison",    cls: "bg-sky-100 text-sky-700"       },
  livre:           { label: "Livré",           cls: "bg-green-100 text-green-700"   },
  recue:           { label: "Reçue",           cls: "bg-[#FFD600] text-black"       },
  annulee:         { label: "Annulée",         cls: "bg-red-100 text-red-700"       },
  refusee:         { label: "Refusée",         cls: "bg-red-100 text-red-700"       },
};

export default function FournisseurPage() {
  const router = useRouter();
  const { data: user } = useCurrentUser();

  // Protection front: le backend bloque déjà, mais on évite l'affichage pour les CLIENT.
  if (user?.role === "CLIENT") {
    if (typeof window !== "undefined") {
      router.replace("/dashboard/client");
    }
    return null;
  }

  const { data: orders, isLoading } = usePurchaseOrders({});

  const total    = orders?.length ?? 0;
  const en_cours = (orders ?? []).filter((o: any) =>
    ["en_preparation","en_pointage","confirmee","attente_livreur","en_livraison"].includes(o.statut)
  ).length;
  const livrees  = (orders ?? []).filter((o: any) => o.statut === "recue").length;

  async function handleLogout() {
    try { await api.post("/api/auth/logout/"); } catch {}
    router.replace("/auth/login");
  }

  return (
    <div className="min-h-screen bg-[#f2efe8]">

      {/* Header */}
      <div className="bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-gradient-to-br from-[#FFD600] to-[#FF8C00] rounded-xl flex items-center justify-center shadow-md shadow-orange-500/20">
            <Package size={16} className="text-black" />
          </div>
          <span className="font-black text-[18px] text-[#111] tracking-tight">
            Stock<span className="text-[#FFD600]">Flow</span>
          </span>
          <span className="text-[11px] px-2.5 py-1 rounded-full bg-orange-100 text-orange-700 font-bold ml-2">
            Espace Fournisseur
          </span>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right">
            <p className="text-[13px] font-bold text-[#111]">{user ? `${user.prenom ?? ""} ${user.nom ?? user.username ?? ""}`.trim() : ""}</p>
            <p className="text-[11px] text-gray-400">{user?.role ?? ""}</p>
          </div>
          <button onClick={handleLogout}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-gray-200 text-[12px] font-semibold text-gray-600 hover:bg-gray-50 transition-colors">
            <LogOut size={13} /> Déconnexion
          </button>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 py-8 space-y-6">

        {/* Greeting */}
        <div>
          <p className="text-[24px] font-black text-[#111]">
            Bonjour, {user?.prenom} 👋
          </p>
          <p className="text-[13px] text-gray-400 mt-1">Voici l'état de vos commandes</p>
        </div>

        {/* KPI cards */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: "Total commandes", value: String(total),    icon: ShoppingCart, bg: "bg-gradient-to-br from-[#FFD600] to-[#FF8C00] shadow-lg shadow-orange-500/20", tc: "text-black", ic: "bg-black/15" },
            { label: "En cours",        value: String(en_cours), icon: Clock,         bg: "bg-[#111]", tc: "text-white", ic: "bg-white/10" },
            { label: "Livrées",         value: String(livrees),  icon: CheckCircle,   bg: "bg-white border border-gray-100 shadow-sm", tc: "text-[#111]", ic: "bg-orange-50" },
          ].map(({ label, value, icon: Icon, bg, tc, ic }, i) => (
            <motion.div key={label}
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08, duration: 0.45 }}
              className={`${bg} rounded-2xl p-5`}>
              <div className={`w-10 h-10 ${ic} rounded-xl flex items-center justify-center mb-3`}>
                <Icon size={16} className={tc} />
              </div>
              <p className={`text-[32px] font-black leading-none ${tc}`}>{value}</p>
              <p className={`text-[13px] font-bold mt-1 ${tc} opacity-80`}>{label}</p>
            </motion.div>
          ))}
        </div>

        {/* Table commandes */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.28, duration: 0.45 }}
          className="bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-sm">

          <div className="px-5 py-4 border-b border-gray-100">
            <p className="text-[15px] font-black text-[#111]">
              Mes commandes
              <span className="ml-2 text-[12px] font-semibold text-gray-400">({total})</span>
            </p>
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center py-16">
              <div className="w-8 h-8 border-2 border-[#FFD600] border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (orders ?? []).length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 gap-3">
              <div className="w-14 h-14 bg-gray-100 rounded-2xl flex items-center justify-center">
                <ShoppingCart size={22} className="text-gray-400" />
              </div>
              <p className="text-[13px] text-gray-400 font-medium">Aucune commande</p>
            </div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  {["Code","Dépôt","Date","Montant TTC","Statut"].map((h) => (
                    <th key={h} className="text-left px-5 py-3 text-[10px] font-bold uppercase tracking-wider text-gray-400">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(orders ?? []).map((o: any, i: number) => {
                  const st = STATUT_CONFIG[o.statut] ?? { label: o.statut_display, cls: "bg-gray-100 text-gray-600" };
                  return (
                    <motion.tr key={o.id}
                      initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.03 }}
                      className="border-b border-gray-50 hover:bg-orange-50/30 transition-colors">
                      <td className="px-5 py-3.5 text-[12px] font-black text-gray-500">{o.code}</td>
                      <td className="px-5 py-3.5 text-[13px] text-[#111]">{o.depot_nom ?? "—"}</td>
                      <td className="px-5 py-3.5 text-[12px] text-gray-400">
                        {new Date(o.date_commande).toLocaleDateString("fr-FR")}
                      </td>
                      <td className="px-5 py-3.5 text-[13px] font-bold text-[#111]">{fmtDT(o.montant_ttc)}</td>
                      <td className="px-5 py-3.5">
                        <span className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-bold ${st.cls}`}>
                          {st.label}
                        </span>
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </motion.div>
      </div>
    </div>
  );
}