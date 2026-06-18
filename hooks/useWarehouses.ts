import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";

export function useWarehouses() {
  return useQuery({
    queryKey: ["warehouses"],
    queryFn: async () => {
      let results: any[] = [];
      let url: string | null = "/api/warehouses/?page_size=100";
      while (url) {
        const res = await api.get(url);
        const data = res.data;
        if (Array.isArray(data)) { results = data; break; }
        results = [...results, ...(data.results ?? [])];
        url = data.next ? data.next.replace(/^https?:\/\/[^/]+/, "") : null;
      }
      return results.sort((a, b) => {
        const statusOrder: Record<string, number> = { actif: 0, maintenance: 1, inactif: 2 };
        const sa = statusOrder[a.status] ?? 3;
        const sb = statusOrder[b.status] ?? 3;
        if (sa !== sb) return sa - sb;
        return b.id - a.id;
      });
    },
    staleTime: 1000 * 60 * 3,
    gcTime:    1000 * 60 * 10,
  });
}

export function useAllActiveWarehouses() {
  return useQuery({
    queryKey: ["warehouses-all-active"],
    queryFn: async () => {
      let results: any[] = [];
      let url: string | null = "/api/warehouses/?page_size=100&for_transfer=true";
      while (url) {
        const res = await api.get(url);
        const data = res.data;
        if (Array.isArray(data)) { results = data; break; }
        results = [...results, ...(data.results ?? [])];
        url = data.next ? data.next.replace(/^https?:\/\/[^/]+/, "") : null;
      }
      return results.sort((a, b) => {
        const statusOrder: Record<string, number> = { actif: 0, maintenance: 1, inactif: 2 };
        const sa = statusOrder[a.status] ?? 3;
        const sb = statusOrder[b.status] ?? 3;
        if (sa !== sb) return sa - sb;
        return b.id - a.id;
      });
    },
    staleTime: 1000 * 60 * 3,
    gcTime:    1000 * 60 * 10,
  });
}

export function useWarehouse(id: number) {
  return useQuery({
    queryKey: ["warehouses", id],
    queryFn: async () => {
      const res = await api.get(`/api/warehouses/${id}/`);
      return res.data;
    },
    enabled:   !!id,
    staleTime: 1000 * 60 * 3,
    gcTime:    1000 * 60 * 10,
  });
}

export function useWarehouseRoles(warehouseId: number) {
  return useQuery({
    queryKey: ["warehouse-roles", warehouseId],
    queryFn: async () => {
      const res = await api.get(`/api/warehouses/${warehouseId}/roles-disponibles/`);
      return res.data;
    },
    enabled:   !!warehouseId,
    staleTime: 1000 * 60 * 5,
  });
}

export function useAllMembers() {
  return useQuery({
    queryKey: ["all-members"],
    queryFn: async () => {
      let results: any[] = [];
      let url: string | null = "/api/warehouse-members/?page_size=500&all=true";
      while (url) {
        const res = await api.get(url);
        const data = res.data;
        if (Array.isArray(data)) { results = data; break; }
        results = [...results, ...(data.results ?? [])];
        url = data.next ? data.next.replace(/^https?:\/\/[^/]+/, "") : null;
      }
      return results;
    },
    staleTime: 1000 * 60 * 3,
    gcTime:    1000 * 60 * 10,
  });
}

export function useWarehouseMembers(id: number) {
  return useQuery({
    queryKey: ["warehouse-members", id],
    queryFn: async () => {
      const res = await api.get(`/api/warehouses/${id}/members/`);
      return Array.isArray(res.data) ? res.data : res.data.results ?? [];
    },
    enabled:   !!id,
    staleTime: 1000 * 60 * 2,
  });
}

export function useWarehouseShifts(warehouseId: number) {
  return useQuery({
    queryKey: ["shifts", warehouseId],
    queryFn: async () => {
      const res = await api.get(`/api/shifts/?warehouse=${warehouseId}`);
      return Array.isArray(res.data) ? res.data : res.data.results ?? [];
    },
    enabled:   !!warehouseId,
    staleTime: 1000 * 60 * 5,
  });
}

export function useAllShifts() {
  return useQuery({
    queryKey: ["shifts"],
    queryFn: async () => {
      const res = await api.get("/api/shifts/");
      return Array.isArray(res.data) ? res.data : res.data.results ?? [];
    },
    staleTime: 1000 * 60 * 5,
  });
}

export function useUsers() {
  return useQuery({
    queryKey: ["users"],
    queryFn: async () => {
      let results: any[] = [];
      let url: string | null = "/api/users/users/?page_size=500";
      while (url) {
        const res = await api.get(url);
        const data = res.data;
        if (Array.isArray(data)) { results = data; break; }
        results = [...results, ...(data.results ?? [])];
        url = data.next ? data.next.replace(/^https?:\/\/[^/]+/, "") : null;
      }
      return results;
    },
    staleTime: 1000 * 60 * 5,
    gcTime:    1000 * 60 * 15,
  });
}

export function useWarehouseBi(warehouseId: number) {
  return useQuery({
    queryKey: ["warehouse-bi", warehouseId],
    queryFn: async () => {
      const res = await api.get(`/api/warehouses/${warehouseId}/bi/`);
      return res.data;
    },
    enabled:   !!warehouseId,
    staleTime: 1000 * 60 * 5,
    gcTime:    1000 * 60 * 15,
  });
}

export function useWarehouseTransfers(warehouseId: number) {
  return useQuery({
    queryKey: ["warehouse-transfers", warehouseId],
    queryFn: async () => {
      const res = await api.get(`/api/internal-transfers/?source_warehouse=${warehouseId}`);
      return Array.isArray(res.data) ? res.data : res.data.results ?? [];
    },
    enabled:   !!warehouseId,
    staleTime: 1000 * 60 * 2,
  });
}

export function useAddMember(warehouseId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: { user: number; shift: number; date_prise_poste: string }) => {
      const res = await api.post(`/api/warehouses/${warehouseId}/add_member/`, data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["warehouse-members", warehouseId] });
      queryClient.invalidateQueries({ queryKey: ["all-members"] });
    },
  });
}

export function useRemoveMember(warehouseId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (memberPk: number) => {
      await api.delete(`/api/warehouses/${warehouseId}/remove_member/${memberPk}/`);
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["warehouse-members", warehouseId] }),
  });
}

export function useUpdateMember(warehouseId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: { id: number; shift?: number; date_prise_poste?: string; is_active?: boolean }) => {
      const { id, ...body } = data;
      const res = await api.patch(`/api/warehouse-members/${id}/`, body);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["warehouse-members", warehouseId] });
      queryClient.invalidateQueries({ queryKey: ["warehouse-roles", warehouseId] });
    },
  });
}

export function useCreateShift() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: { heure_debut: string; heure_fin: string; warehouse: number }) => {
      const res = await api.post(
        `/api/warehouses/${data.warehouse}/add_shift/`,
        { heure_debut: data.heure_debut, heure_fin: data.heure_fin }
      );
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["warehouses"] });
      queryClient.invalidateQueries({ queryKey: ["shifts"] });
    },
  });
}

export function useUpdateShift() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, warehouseId, ...data }: { id: number; warehouseId: number; heure_debut: string; heure_fin: string }) =>
      api.patch(`/api/shifts/${id}/`, { heure_debut: data.heure_debut, heure_fin: data.heure_fin }).then(r => r.data),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["shifts"] }),
  });
}

export function useDeleteShift() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ shiftId, warehouseId }: { shiftId: number; warehouseId: number }) =>
      api.delete(`/api/warehouses/${warehouseId}/remove_shift/${shiftId}/`).then(r => r.data),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["shifts"] }),
  });
}

export function useCreateWarehouse() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: any) => {
      const res = await api.post("/api/warehouses/", data);
      return res.data;
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["warehouses"], refetchType: "all" }),
  });
}

export function useUpdateWarehouse(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: any) => {
      const res = await api.patch(`/api/warehouses/${id}/`, data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["warehouses"], refetchType: "all" });
      queryClient.invalidateQueries({ queryKey: ["warehouses", id], refetchType: "all" });
    },
  });
}

export function useDeleteWarehouse() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/api/warehouses/${id}/`);
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["warehouses"], refetchType: "all" }),
  });
}

// ── BI ──────────────────────────────────────────────────────────
export interface TopProduit {
  produit_id:      number;
  designation:     string;
  reference:       string;
  quantite_vendue: number;
  ca_genere:       number;
}

export interface WarehouseBi {
  warehouse_id:                number;
  warehouse_nom:               string;
  warehouse_type:              string;
  warehouse_status:            string;
  nb_produits:                 number;
  nb_ruptures:                 number;
  nb_stock_faible:             number;
  valeur_stock:                number;
  nb_transferts_en_cours:      number;
  nb_alertes_actives:          number;
  nb_membres:                  number;
  nb_shifts:                   number;

  // BI tendances CA (utilisé dans app/dashboard/reports/page.tsx)
  ca_par_mois_3mois?: Array<{
    mois: string;
    ca: number;
    nb_ventes?: number;
  }>;
}

export interface BiResume {
  warehouses:                 WarehouseBi[];
  valeur_stock_globale:       number;
  total_produits:             number;
  nb_warehouses:              number;
  total_ruptures:             number;
  nb_stock_faible_total:      number;
  total_transferts_en_cours:  number;
  total_membres:              number;
}

export function useBiResume() {
  return useQuery<BiResume>({
    queryKey: ["bi-resume"],
    queryFn: async () => {
      const res = await api.get<WarehouseBi[]>("/api/warehouses/bi/global/");
      const data = Array.isArray(res.data) ? res.data : (res.data as any).results ?? [];
      return {
        warehouses:                data,
        valeur_stock_globale:      data.reduce((s: number, w: WarehouseBi) => s + (w.valeur_stock ?? 0), 0),
        total_produits:            data.reduce((s: number, w: WarehouseBi) => s + (w.nb_produits ?? 0), 0),
        nb_warehouses:             data.length,
        total_ruptures:            data.reduce((s: number, w: WarehouseBi) => s + (w.nb_ruptures ?? 0), 0),
        nb_stock_faible_total:     data.reduce((s: number, w: WarehouseBi) => s + (w.nb_stock_faible ?? 0), 0),
        total_transferts_en_cours: data.reduce((s: number, w: WarehouseBi) => s + (w.nb_transferts_en_cours ?? 0), 0),
        total_membres:             data.reduce((s: number, w: WarehouseBi) => s + (w.nb_membres ?? 0), 0),
      };
    },
    staleTime: 1000 * 60 * 5,
    gcTime:    1000 * 60 * 15,
  });
}

export function useBiGlobal() {
  return useQuery<WarehouseBi[]>({
    queryKey: ["bi-global"],
    queryFn: async () => {
      const res = await api.get<WarehouseBi[]>("/api/warehouses/bi/global/");
      return Array.isArray(res.data) ? res.data : (res.data as any).results ?? [];
    },
    staleTime: 1000 * 60 * 5,
    gcTime:    1000 * 60 * 15,
  });
}