"use client";

import { useState } from "react";
import { useCreateTransfer } from "@/hooks/useTransfers";
import { useWarehouses } from "@/hooks/useWarehouses";
import { X, ArrowLeftRight } from "lucide-react";

interface Props {
  sourceWarehouseId: number;
  onClose: () => void;
}

export default function TransferDialog({ sourceWarehouseId, onClose }: Props) {
  const { data: warehouses } = useWarehouses();
  const createTransfer = useCreateTransfer();

  const [form, setForm] = useState({
    destination_warehouse: "",
    product: "",
    quantity: "",
  });

  const [error, setError] = useState("");

  const destinations = (warehouses ?? []).filter(
    (w) => w.id !== sourceWarehouseId && w.status === "active"
  );

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setError("");
  }

  async function handleSubmit() {
    if (!form.destination_warehouse || !form.product || !form.quantity) {
      setError("Tous les champs sont obligatoires.");
      return;
    }
    if (Number(form.quantity) <= 0) {
      setError("La quantité doit être supérieure à 0.");
      return;
    }

    try {
      await createTransfer.mutateAsync({
        source_warehouse: sourceWarehouseId,
        destination_warehouse: Number(form.destination_warehouse),
        product: Number(form.product),
        quantity: Number(form.quantity),
      });
      onClose();
    } catch {
      setError("Erreur lors de la création du transfert.");
    }
  }

  return (
    // Overlay
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      {/* Modal */}
      <div className="bg-white rounded-2xl w-full max-w-md mx-4 overflow-hidden shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-brand-yellow rounded-lg flex items-center justify-center">
              <ArrowLeftRight size={14} className="text-black" />
            </div>
            <div>
              <p className="text-[14px] font-black text-[#111]">Nouveau transfert</p>
              <p className="text-[11px] text-gray-400">Déplacer du stock vers un autre entrepôt</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg border border-gray-200 flex items-center justify-center hover:bg-gray-50 transition-colors"
          >
            <X size={14} className="text-gray-500" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5 space-y-4">
          {/* Destination */}
          <div>
            <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1.5">
              Entrepôt destination
            </label>
            <select
              name="destination_warehouse"
              value={form.destination_warehouse}
              onChange={handleChange}
              className="w-full px-3 py-2.5 text-[13px] border border-gray-200 rounded-lg bg-gray-50 focus:outline-none focus:border-brand-yellow text-[#111]"
            >
              <option value="">Sélectionner un entrepôt...</option>
              {destinations.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} — {w.location}
                </option>
              ))}
            </select>
          </div>

          {/* Produit */}
          <div>
            <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1.5">
              ID Produit
            </label>
            <input
              type="number"
              name="product"
              value={form.product}
              onChange={handleChange}
              placeholder="ex: 42"
              className="w-full px-3 py-2.5 text-[13px] border border-gray-200 rounded-lg bg-gray-50 focus:outline-none focus:border-brand-yellow text-[#111]"
            />
          </div>

          {/* Quantité */}
          <div>
            <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1.5">
              Quantité
            </label>
            <input
              type="number"
              name="quantity"
              value={form.quantity}
              onChange={handleChange}
              placeholder="ex: 100"
              min={1}
              className="w-full px-3 py-2.5 text-[13px] border border-gray-200 rounded-lg bg-gray-50 focus:outline-none focus:border-brand-yellow text-[#111]"
            />
          </div>

          {/* Erreur */}
          {error && (
            <p className="text-[12px] text-red-500 font-medium">{error}</p>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center gap-3 px-6 py-4 border-t border-gray-100 bg-gray-50">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 rounded-lg border border-gray-200 text-[13px] font-semibold text-gray-600 hover:bg-gray-100 transition-colors"
          >
            Annuler
          </button>
          <button
            onClick={handleSubmit}
            disabled={createTransfer.isPending}
            className="flex-1 py-2.5 rounded-lg bg-brand-yellow text-black text-[13px] font-black hover:bg-yellow-400 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {createTransfer.isPending ? (
              <span className="flex items-center justify-center gap-2">
                <span className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
                Envoi...
              </span>
            ) : (
              "Créer le transfert"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}