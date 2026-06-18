import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";

export function useStock(filters?: { warehouse?: number; produit?: number; statut?: string }) {
  return useQuery({
    queryKey: ["stock", filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filters?.warehouse) params.append("warehouse", String(filters.warehouse));
      if (filters?.produit)   params.append("produit",   String(filters.produit));
      if (filters?.statut)    params.append("statut",    filters.statut);
      const res = await api.get(`/api/stock/?${params.toString()}`);
      return Array.isArray(res.data) ? res.data : res.data.results ?? [];
    },
  });
}

export function useStockResume(warehouseId?: number) {
  return useQuery({
    queryKey: ["stock-resume", warehouseId],
    queryFn: async () => {
      const url = warehouseId
        ? `/api/stock/resume/?warehouse=${warehouseId}`
        : "/api/stock/resume/";
      const res = await api.get(url);
      return res.data;
    },
  });
}

export function useStockDetail(id: number) {
  return useQuery({
    queryKey: ["stock-detail", id],
    queryFn: async () => {
      const res = await api.get(`/api/stock/${id}/`);
      return res.data;
    },
    enabled: !!id,
  });
}

export function useStockMovements(stockId: number) {
  return useQuery({
    queryKey: ["stock-movements", stockId],
    queryFn: async () => {
      const res = await api.get(`/api/stock/${stockId}/mouvements/`);
      return Array.isArray(res.data) ? res.data : res.data.results ?? [];
    },
    enabled: !!stockId,
  });
}

export function useAllMovements(filters?: {
  type?: string;
  motif?: string;
  warehouse?: number;        // filtre par warehouse (from OU to)
  warehouse_from?: number;
  warehouse_to?: number;
  page?: number;
  date_debut?: string;
  date_fin?: string;
}) {
  return useQuery({
    queryKey: ["all-movements", filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filters?.type)           params.append("type",           filters.type);
      if (filters?.motif)          params.append("motif",          filters.motif);
      if (filters?.warehouse)      params.append("warehouse",      String(filters.warehouse));
      if (filters?.warehouse_from) params.append("warehouse_from", String(filters.warehouse_from));
      if (filters?.warehouse_to)   params.append("warehouse_to",   String(filters.warehouse_to));
      if (filters?.page)           params.append("page",           String(filters.page));
      if (filters?.date_debut)     params.append("date_debut",     filters.date_debut);
      if (filters?.date_fin)       params.append("date_fin",       filters.date_fin);
      const res = await api.get(`/api/stock-movements/?${params.toString()}`);
      if (res.data?.results !== undefined) return res.data;
      return { count: res.data.length, next: null, previous: null, results: res.data };
    },
  });
}

export function useAdjustStock() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: { id: number; nouvelle_quantite: number; motif: string }) => {
      const res = await api.post(`/api/stock/${data.id}/ajustement/`, {
        nouvelle_quantite: data.nouvelle_quantite,
        motif: data.motif,
      });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["stock"] });
      queryClient.invalidateQueries({ queryKey: ["stock-resume"] });
    },
  });
}

export function useQuickLoss() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, formData }: { id: number; formData: FormData }) => {
      const res = await api.post(`/api/stock/${id}/perte/`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["stock"] });
      queryClient.invalidateQueries({ queryKey: ["stock-resume"] });
      queryClient.invalidateQueries({ queryKey: ["pertes"] });
    },
  });
}

export function useUpdateStockSeuil() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: { id: number; seuil_alert: number }) => {
      const res = await api.patch(`/api/stock/${data.id}/`, {
        seuil_alert: data.seuil_alert,
      });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["stock"] });
    },
  });
}

export function useAlerts(filters?: { resolu?: boolean; warehouse?: number }) {
  return useQuery({
    queryKey: ["alerts", filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filters?.resolu !== undefined) params.append("resolu", String(filters.resolu));
      if (filters?.warehouse)            params.append("warehouse", String(filters.warehouse));
      const res = await api.get(`/api/alerts/?${params.toString()}`);
      return Array.isArray(res.data) ? res.data : res.data.results ?? [];
    },
  });
}

export function useAlertsNonResolues() {
  return useQuery({
    queryKey: ["alerts-non-resolues"],
    queryFn: async () => {
      const res = await api.get("/api/alerts/non_resolues/");
      return Array.isArray(res.data) ? res.data : res.data.results ?? [];
    },
  });
}

export function useResolveAlert() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const res = await api.post(`/api/alerts/${id}/resoudre/`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["alerts"] });
      queryClient.invalidateQueries({ queryKey: ["alerts-non-resolues"] });
      queryClient.invalidateQueries({ queryKey: ["stock-resume"] });
    },
  });
}

export function usePertes(filters?: { warehouse?: number }) {
  return useQuery({
    queryKey: ["pertes", filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filters?.warehouse) params.append("stock__warehouse", String(filters.warehouse));
      const res = await api.get(`/api/pertes/?${params.toString()}`);
      return Array.isArray(res.data) ? res.data : res.data.results ?? [];
    },
  });
}

export function useCommandes(filters?: { statut?: string; warehouse?: number }) {
  return useQuery({
    queryKey: ["commandes", filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filters?.statut)    params.append("statut",    filters.statut);
      if (filters?.warehouse) params.append("warehouse", String(filters.warehouse));
      const res = await api.get(`/api/commandes/?${params.toString()}`);
      return Array.isArray(res.data) ? res.data : res.data.results ?? [];
    },
  });
}

export function useCommande(id: number) {
  return useQuery({
    queryKey: ["commande", id],
    queryFn: async () => {
      const res = await api.get(`/api/commandes/${id}/`);
      return res.data;
    },
    enabled: !!id,
  });
}

export function useUpdateCommandeStatut() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, statut }: { id: number; statut: string }) => {
      const res = await api.patch(`/api/commandes/${id}/`, { statut });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["commandes"] });
      queryClient.invalidateQueries({ queryKey: ["commande"] });
    },
  });
}

export function usePointerCommande()  { return useUpdateCommandeStatut(); }
export function usePrepareCommande()  { return useUpdateCommandeStatut(); }
export function useFinalizCommande()  { return useUpdateCommandeStatut(); }
export function useLivrerCommande()   { return useUpdateCommandeStatut(); }