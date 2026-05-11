"use client";

import { Warehouse } from "@/lib/types/warehouse";
import { MapPin, Users, Package } from "lucide-react";
import Link from "next/link";

interface Props {
  warehouse: Warehouse;
}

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

export default function WarehouseCard({ warehouse }: Props) {
  const pct = Math.round(
    (warehouse.current_stock / warehouse.capacity) * 100
  );

  return (
    <Link href={`/dashboard/warehouses/${warehouse.id}`}>
      <div className="bg-white border border-gray-100 rounded-xl p-5 hover:border-brand-yellow hover:shadow-sm transition-all cursor-pointer group">
        {/* Top row */}
        <div className="flex items-start justify-between mb-4">
          <div className="w-10 h-10 bg-[#111] rounded-xl flex items-center justify-center flex-shrink-0 group-hover:bg-brand-yellow transition-colors">
            <Package
              size={16}
              className="text-brand-yellow group-hover:text-black transition-colors"
            />
          </div>
          <span
            className={`inline-flex px-2.5 py-1 rounded-full text-[10px] font-black ${statusStyles[warehouse.status]}`}
          >
            {statusLabels[warehouse.status]}
          </span>
        </div>

        {/* Name */}
        <p className="text-[15px] font-black text-[#111] tracking-tight mb-1">
          {warehouse.name}
        </p>

        {/* Location */}
        <div className="flex items-center gap-1.5 mb-4">
          <MapPin size={11} className="text-gray-400" />
          <span className="text-[12px] text-gray-400">{warehouse.location}</span>
        </div>

        {/* Capacity bar */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">
              Occupation
            </span>
            <span className="text-[11px] font-black text-[#111]">{pct}%</span>
          </div>
          <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${getCapacityColor(pct)}`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between pt-3 border-t border-gray-100">
          <div className="flex items-center gap-1.5">
            <Users size={12} className="text-gray-400" />
            <span className="text-[12px] text-gray-500 font-medium">
              {warehouse.staff_count} agents
            </span>
          </div>
          <span className="text-[11px] font-semibold text-gray-400">
            {warehouse.current_stock} / {warehouse.capacity} unités
          </span>
        </div>
      </div>
    </Link>
  );
}