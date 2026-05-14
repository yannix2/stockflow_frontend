import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";

export function useTransfers(filters?: { source_warehouse?: number; destination_warehouse?: number; status?: string }) {
  return useQuery({
    queryKey: ["transfers", filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filters?.source_warehouse) params.append("source_warehouse", String(filters.source_warehouse));
      if (filters?.destination_warehouse) params.append("destination_warehouse", String(filters.destination_warehouse));
      if (filters?.status) params.append("status", filters.status);
      const res = await api.get(`/api/internal-transfers/?${params.toString()}`);
      return Array.isArray(res.data) ? res.data : res.data.results ?? [];
    },
  });
}

export function useTransferDetail(id: number) {
  return useQuery({
    queryKey: ["transfer", id],
    queryFn: async () => {
      const res = await api.get(`/api/internal-transfers/${id}/`);
      return res.data;
    },
    enabled: !!id,
  });
}

export function useCreateTransfer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: {
      destination_warehouse: number;
      note?: string;
      lines: { produit: number; quantity: number }[];
    }) => {
      const res = await api.post("/api/internal-transfers/", data);
      return res.data;
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["transfers"] }),
  });
}

export function useCancelTransfer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const res = await api.post(`/api/internal-transfers/${id}/cancel/`);
      return res.data;
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["transfers"] }),
  });
}

export function useNotifications(filters?: { decision?: string }) {
  return useQuery({
    queryKey: ["notifications", filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filters?.decision) params.append("decision", filters.decision);
      const res = await api.get(`/api/transfer-notifications/?${params.toString()}`);
      return Array.isArray(res.data) ? res.data : res.data.results ?? [];
    },
  });
}

export function useRespondNotification() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: {
      id: number;
      decision: "accepted" | "rejected" | "partially";
      note?: string;
      quantities?: Record<string, number>;
    }) => {
      const res = await api.post(`/api/transfer-notifications/${data.id}/respond/`, {
        decision: data.decision,
        note: data.note ?? "",
        ...(data.quantities ? { quantities: data.quantities } : {}),
      });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({ queryKey: ["transfers"] });
    },
  });
}

export function useAvailableProducts(warehouseId?: number) {
  return useQuery({
    queryKey: ["available-products", warehouseId],
    queryFn: async () => {
      const url = warehouseId
        ? `/api/internal-transfers/produits-disponibles/?warehouse=${warehouseId}`
        : "/api/internal-transfers/produits-disponibles/";
      const res = await api.get(url);
      if (Array.isArray(res.data)) return res.data;
      if (Array.isArray(res.data.produits)) return res.data.produits;
      return [];
    },
  });
}