"use client";

import { useState } from "react";
import { useDeliveries } from "@/hooks/usePurchases";
import { Truck, Search, CheckCircle, Clock, AlertTriangle } from "lucide-react";

function formatMoney(val: number | string) {
  const n = Number(val);
  if (!n && n !== 0) return "0 DT";
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k DT`;
  return `${n.toFixed(3)} DT`;
}

const STATUT_LIVRAISON: Record<string, { label: string; cls: string }> = {
  en_attente: { label: "En attente", cls: "bg-gray-100 text-gray-600" },
  en_cours:   { label: "En cours",   cls: "bg-blue-100 text-blue-700" },
  livre:      { label: "Livré",      cls: "bg-[#FFD600] text-black" },
  echoue:     { label: "Échoué",     cls: "bg-red-100 text-red-700" },
};

export default function LivraisonsPage() {
  const { data: deliveries, isLoading } = useDeliveries();
  const [search, setSearch] = useState("");
  const [statutFilter, setStatutFilter] = useState("");

  const filtered = (deliveries ?? []).filter((d: any) =>
    (statutFilter === "" || d.statut === statutFilter) &&
    (
      (d.commande_code ?? "").toLowerCase().includes(search.toLowerCase()) ||
      (d.fournisseur_nom ?? "").toLowerCase().includes(search.toLowerCase()) ||
      (d.livreur_nom ?? "").toLowerCase().includes(search.toLowerCase()) ||
      (d.depot_nom ?? "").toLowerCase().includes(search.toLowerCase())
    )
  );

  const stats = {
    total:      deliveries?.length ?? 0,
    en_attente: (deliveries ?? []).filter((d: any) => d.statut === "en_attente").length,
    en_cours:   (deliveries ?? []).filter((d: any) => d.statut === "en_cours").length,
    livres:     (deliveries ?? []).filter((d: any) => d.statut === "livre").length,
  };

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-[#FFD600] rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <Truck size={13} className="text-yellow-800" />
            <p className="text-[10px] font-bold text-yellow-800 uppercase tracking-wider">Total livraisons</p>
          </div>
          <p className="text-2xl font-black text-black">{stats.total}</p>
        </div>
        <div className="bg-[#111] rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <CheckCircle size={13} className="text-white/40" />
            <p className="text-[10px] font-bold text-white/40 uppercase tracking-wider">Livrées</p>
          </div>
          <p className="text-2xl font-black text-white">{stats.livres}</p>
        </div>
        <div className="bg-white border border-gray-100 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <Clock size={13} className="text-gray-400" />
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">En cours</p>
          </div>
          <p className="text-2xl font-black text-[#111]">{stats.en_cours}</p>
        </div>
        <div className="bg-white border border-gray-100 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle size={13} className="text-gray-400" />
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">En attente</p>
          </div>
          <p className="text-2xl font-black text-[#111]">{stats.en_attente}</p>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
        <div className="flex items-center gap-3 px-5 py-4 border-b border-gray-100">
          <p className="text-[14px] font-bold text-[#111]">
            Livraisons
            <span className="ml-2 text-[12px] font-semibold text-gray-400">({filtered.length})</span>
          </p>
          <div className="relative">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input type="text" placeholder="Rechercher..." value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 pr-4 py-2 text-[12px] border border-gray-200 rounded-lg bg-gray-50 focus:outline-none focus:border-[#FFD600] w-44" />
          </div>
          <select value={statutFilter} onChange={(e) => setStatutFilter(e.target.value)}
            className="px-3 py-2 text-[12px] border border-gray-200 rounded-lg bg-gray-50 focus:outline-none focus:border-[#FFD600] text-[#111]">
            <option value="">Tous</option>
            {Object.entries(STATUT_LIVRAISON).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </select>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <div className="w-8 h-8 border-2 border-[#FFD600] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex items-center justify-center py-16 text-[13px] text-gray-400">Aucune livraison trouvée</div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                <th className="text-left px-5 py-3 text-[10px] font-bold text-gray-400 uppercase tracking-wider">Commande</th>
                <th className="text-left px-5 py-3 text-[10px] font-bold text-gray-400 uppercase tracking-wider">Fournisseur</th>
                <th className="text-left px-5 py-3 text-[10px] font-bold text-gray-400 uppercase tracking-wider">Dépôt</th>
                <th className="text-left px-5 py-3 text-[10px] font-bold text-gray-400 uppercase tracking-wider">Livreur</th>
                <th className="text-left px-5 py-3 text-[10px] font-bold text-gray-400 uppercase tracking-wider">Frais livraison</th>
                <th className="text-left px-5 py-3 text-[10px] font-bold text-gray-400 uppercase tracking-wider">Date livraison</th>
                <th className="text-left px-5 py-3 text-[10px] font-bold text-gray-400 uppercase tracking-wider">Statut commande</th>
                <th className="text-left px-5 py-3 text-[10px] font-bold text-gray-400 uppercase tracking-wider">Statut</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((d: any) => {
                const st = STATUT_LIVRAISON[d.statut] ?? { label: d.statut_display ?? d.statut, cls: "bg-gray-100 text-gray-600" };
                return (
                  <tr key={d.id} className="border-b border-gray-50 hover:bg-yellow-50 transition-colors">
                    <td className="px-5 py-3.5 text-[12px] font-black text-gray-500">{d.commande_code}</td>
                    <td className="px-5 py-3.5 text-[13px] font-medium text-[#111]">{d.fournisseur_nom ?? "—"}</td>
                    <td className="px-5 py-3.5 text-[13px] text-gray-500">{d.depot_nom ?? "—"}</td>
                    <td className="px-5 py-3.5 text-[13px] text-gray-500">
                      {d.livreur_nom ?? (
                        <span className="text-orange-500 font-medium text-[12px]">Non assigné</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-[13px] font-semibold text-[#111]">{formatMoney(d.frais_livraison)}</td>
                    <td className="px-5 py-3.5 text-[12px] text-gray-400">
                      {d.date_livraison ? new Date(d.date_livraison).toLocaleDateString("fr-FR") : "—"}
                    </td>
                    <td className="px-5 py-3.5 text-[12px] text-gray-500">{d.statut_commande ?? "—"}</td>
                    <td className="px-5 py-3.5">
                      <span className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-bold ${st.cls}`}>
                        {st.label}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}