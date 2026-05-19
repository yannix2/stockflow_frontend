"use client";

import { useState } from "react";
import { Warehouse } from "@/lib/types/warehouse";
import { useRouter } from "next/navigation";
import { ArrowUpDown, Search } from "lucide-react";

interface Props {
  warehouses: Warehouse[];
}

type SortKey = "name" | "location" | "capacity" | "staff_count";

function getCapacityColor(pct: number) {
  if (pct >= 90) return "bg-red-500";
  if (pct >= 70) return "bg-brand-yellow";
  return "bg-[#111]";
}

const statusStyles = {
  active:      "bg-brand-yellow text-black",
  inactive:    "bg-gray-100 text-gray-500",
  maintenance: "bg-gray-100 text-gray-500",
};

const statusLabels = {
  active:      "Actif",
  inactive:    "Inactif",
  maintenance: "Maintenance",
};

export default function WarehouseTable({ warehouses }: Props) {
  const router = useRouter();
  const [search, setSearch]     = useState("");
  const [sortKey, setSortKey]   = useState<SortKey>("name");
  const [sortAsc, setSortAsc]   = useState(true);

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortAsc((prev) => !prev);
    } else {
      setSortKey(key);
      setSortAsc(true);
    }
  }

  const filtered = warehouses
    .filter(
      (w) =>
        w.name.toLowerCase().includes(search.toLowerCase()) ||
        w.location.toLowerCase().includes(search.toLowerCase())
    )
    .sort((a, b) => {
      const valA = a[sortKey];
      const valB = b[sortKey];
      if (typeof valA === "string" && typeof valB === "string") {
        return sortAsc
          ? valA.localeCompare(valB)
          : valB.localeCompare(valA);
      }
      if (typeof valA === "number" && typeof valB === "number") {
        return sortAsc ? valA - valB : valB - valA;
      }
      return 0;
    });

  function SortButton({ label, col }: { label: string; col: SortKey }) {
    const active = sortKey === col;
    return (
      <button
        onClick={() => toggleSort(col)}
        className={`flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider transition-colors ${
          active ? "text-[#111]" : "text-gray-400 hover:text-gray-600"
        }`}
      >
        {label}
        <ArrowUpDown
          size={10}
          className={active ? "text-brand-yellow" : "text-gray-300"}
        />
      </button>
    );
  }

  return (
    <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
      {/* Toolbar */}
      <div className="flex items-center gap-3 px-5 py-4 border-b border-gray-100">
        <p className="text-[14px] font-black text-[#111]">
          Liste des entrepôts
          <span className="ml-2 text-[12px] font-semibold text-gray-400">
            ({filtered.length})
          </span>
        </p>
        <div className="relative ml-auto">
          <Search
            size={13}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            type="text"
            placeholder="Rechercher..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8 pr-4 py-2 text-[12px] border border-gray-200 rounded-lg bg-gray-50 focus:outline-none focus:border-brand-yellow w-52 transition-colors"
          />
        </div>
      </div>

      {/* Empty */}
      {filtered.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 text-gray-400">
          <p className="text-sm font-medium">Aucun entrepôt trouvé</p>
          <p className="text-xs mt-1">Essayez un autre terme de recherche</p>
        </div>
      )}

      {/* Table */}
      {filtered.length > 0 && (
        <table className="w-full">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100">
              <th className="text-left px-5 py-3">
                <SortButton label="Entrepôt" col="name" />
              </th>
              <th className="text-left px-5 py-3">
                <SortButton label="Localisation" col="location" />
              </th>
              <th className="text-left px-5 py-3">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                  Gérant
                </span>
              </th>
              <th className="text-left px-5 py-3">
                <SortButton label="Capacité" col="capacity" />
              </th>
              <th className="text-left px-5 py-3">
                <SortButton label="Personnel" col="staff_count" />
              </th>
              <th className="text-left px-5 py-3">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                  Statut
                </span>
              </th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((w) => {
              const pct = Math.round(
                (w.current_stock / w.capacity) * 100
              );
              return (
                <tr
                  key={w.id}
                  onClick={() => router.push(`/dashboard/warehouses/${w.id}`)}
                  className="border-b border-gray-50 hover:bg-yellow-50 transition-colors cursor-pointer"
                >
                  <td className="px-5 py-3.5">
                    <p className="text-[13px] font-black text-[#111]">
                      {w.name}
                    </p>
                  </td>
                  <td className="px-5 py-3.5 text-[13px] text-gray-500">
                    {w.location}
                  </td>
                  <td className="px-5 py-3.5 text-[13px] text-gray-500">
                    {w.manager?.user.username ?? "—"}
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2">
                      <div className="w-20 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${getCapacityColor(pct)}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-bold text-gray-500">
                        {pct}%
                      </span>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-[13px] text-gray-500">
                    {w.staff_count} agents
                  </td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-black ${statusStyles[w.status]}`}
                    >
                      {statusLabels[w.status]}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
}