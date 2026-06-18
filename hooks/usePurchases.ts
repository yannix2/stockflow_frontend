import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";

export function useSuppliers(filters?: { is_active?: boolean; search?: string }) {
  return useQuery({
    queryKey: ["suppliers", filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filters?.is_active !== undefined) params.append("is_active", String(filters.is_active));
      if (filters?.search) params.append("search", filters.search);
      const res = await api.get(`/api/purchases/suppliers/?${params.toString()}`);
      return Array.isArray(res.data) ? res.data : res.data.results ?? [];
    },
  });
}

export function useSupplier(id: number) {
  return useQuery({
    queryKey: ["supplier", id],
    queryFn: async () => {
      const res = await api.get(`/api/purchases/suppliers/${id}/`);
      return res.data;
    },
    enabled: !!id,
  });
}

export function useCreateSupplier() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: any) => {
      const res = await api.post("/api/purchases/suppliers/", data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["suppliers"] });
      queryClient.invalidateQueries({ queryKey: ["users-fournisseur-dispo"] });
    },
  });
}

export function useUpdateSupplier(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: any) => {
      const res = await api.patch(`/api/purchases/suppliers/${id}/`, data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["suppliers"] });
      queryClient.invalidateQueries({ queryKey: ["supplier", id] });
    },
  });
}

export function useUsersFournisseurDispo() {
  return useQuery({
    queryKey: ["users-fournisseur-dispo"],
    queryFn: async () => {
      const res = await api.get("/api/purchases/suppliers/users-disponibles/");
      return res.data;
    },
    staleTime: 1000 * 30,
  });
}

export function usePurchaseOrders(filters?: {
  statut?: string;
  depot?: number | string;  // ← accepte string (URL) et number
  fournisseur?: number;
  date_debut?: string;
  date_fin?: string;
}) {
  return useQuery({
    queryKey: ["purchase-orders", filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filters?.statut)      params.append("statut",      filters.statut);
      if (filters?.depot)       params.append("depot",       String(filters.depot));
      if (filters?.fournisseur) params.append("fournisseur", String(filters.fournisseur));
      if (filters?.date_debut)  params.append("date_debut",  filters.date_debut);
      if (filters?.date_fin)    params.append("date_fin",    filters.date_fin);
      const res = await api.get(`/api/purchases/purchase-orders/?${params.toString()}`);
      return Array.isArray(res.data) ? res.data : res.data.results ?? [];
    },
  });
}

export function usePurchaseOrder(id: number) {
  return useQuery({
    queryKey: ["purchase-order", id],
    queryFn: async () => {
      const res = await api.get(`/api/purchases/purchase-orders/${id}/`);
      return res.data;
    },
    enabled: !!id,
  });
}

export function useCreatePurchaseOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: {
      fournisseur: number;
      depot?:      number;  // depot is optional (some pages may not provide it)
      tva?:        number;
      note?:       string;
      lignes:      { produit: number; quantite: number }[];
    }) => {
      const res = await api.post("/api/purchases/purchase-orders/", {
        ...data,
        date_commande: new Date().toISOString().split("T")[0],
      });
      return res.data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["purchase-orders"] }),
  });
}

export function useChangerStatut() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: {
      id: number; statut: string;
      frais_supplementaires?: number; note_fournisseur?: string;
    }) => {
      const { id, ...body } = data;
      const res = await api.post(`/api/purchases/purchase-orders/${id}/changer-statut/`, body);
      return res.data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["purchase-orders"] }),
  });
}

export function usePurchaseOrderTransitions(id: number) {
  return useQuery({
    queryKey: ["purchase-order-transitions", id],
    queryFn: async () => {
      const res = await api.get(`/api/purchases/purchase-orders/${id}/transitions/`);
      return res.data;
    },
    enabled: !!id,
  });
}

export function usePurchases(filters?: { depot?: number; fournisseur?: number }) {
  return useQuery({
    queryKey: ["purchases", filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filters?.depot)       params.append("depot",       String(filters.depot));
      if (filters?.fournisseur) params.append("fournisseur", String(filters.fournisseur));
      const res = await api.get(`/api/purchases/purchases/?${params.toString()}`);
      return Array.isArray(res.data) ? res.data : res.data.results ?? [];
    },
  });
}

export function useReportCommandes(filters?: {
  status?: string; canal?: string; client?: number; mode_paiement?: string;
}) {
  return useQuery({
    queryKey: ["report-commandes", filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filters?.status)        params.append("status",        String(filters.status));
      if (filters?.canal)         params.append("canal",         String(filters.canal));
      if (filters?.client)        params.append("client",        String(filters.client));
      if (filters?.mode_paiement) params.append("mode_paiement", String(filters.mode_paiement));
      const res = await api.get(`/api/reports/commandes/?${params.toString()}`);
      return Array.isArray(res.data) ? res.data : res.data.results ?? [];
    },
    staleTime: 1000 * 60 * 2,
    retry: false,
  });
}

export function useTransitionReportCommande() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id }: { id: number }) => {
      const res = await api.post(`/api/reports/commandes/${id}/transition/`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["report-commandes"], exact: false });
    },
  });
}

export function usePurchasesByCommande(commandeId: number) {
  return useQuery({
    queryKey: ["purchases-by-commande", commandeId],
    queryFn: async () => {
      const res = await api.get(`/api/purchases/purchases/?commande=${commandeId}`);
      const all = Array.isArray(res.data) ? res.data : res.data.results ?? [];
      return all.filter((a: any) => a.commande === commandeId);
    },
    enabled: !!commandeId && commandeId > 0,
    staleTime: 1000 * 60 * 2,
  });
}

export function usePaiements(filters?: { achat?: number; type_paiement?: string }) {
  return useQuery({
    queryKey: ["paiements", filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filters?.achat)         params.append("achat",         String(filters.achat));
      if (filters?.type_paiement) params.append("type_paiement", String(filters.type_paiement));
      const res = await api.get(`/api/purchases/paiements/?${params.toString()}`);
      return Array.isArray(res.data) ? res.data : res.data.results ?? [];
    },
  });
}

export function usePaiementsByCommande(commandeId: number, options?: { enabled?: boolean }) {
  const { data: achats } = usePurchasesByCommande(commandeId);
  const achatIds: number[] = (achats ?? []).map((a: any) => a.id);

  return useQuery({
    queryKey: ["paiements-by-commande", commandeId, achatIds],
    queryFn: async () => {
      if (achatIds.length === 0) return [];
      const results = await Promise.all(
        achatIds.map((achatId: number) =>
          api
            .get(`/api/purchases/paiements/?achat=${achatId}`)
            .then((r) => {
              const all = Array.isArray(r.data) ? r.data : r.data.results ?? [];
              return all.filter((p: any) => p.achat === achatId);
            })
        )
      );
      return results.flat();
    },
    enabled:
      (options?.enabled !== undefined ? options.enabled : true) &&
      !!commandeId &&
      commandeId > 0 &&
      achatIds.length > 0,
    staleTime: 1000 * 60 * 2,
  });
}

export function useCreatePaiement() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: {
      achat: number; montant: number; mode_paiement: string; note?: string;
    }) => {
      const res = await api.post("/api/purchases/paiements/", data);
      return res.data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["paiements"] }),
  });
}

export function useDeliveries(filters?: { statut?: string; depot?: number }) {
  return useQuery({
    queryKey: ["deliveries", filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filters?.statut) params.append("statut", filters.statut);
      if (filters?.depot)  params.append("depot",  String(filters.depot));
      const res = await api.get(`/api/purchases/deliveries/?${params.toString()}`);
      return Array.isArray(res.data) ? res.data : res.data.results ?? [];
    },
  });
}

export function useDemandeLivreur() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id }: { id: number }) =>
      api.post(`/api/purchases/purchase-orders/${id}/demander-livreur/`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["purchase-orders"] }),
  });
}

export function useRecevoirCommande() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, formData }: { id: number; formData: FormData }) => {
      const res = await api.post(
        `/api/purchases/purchase-orders/${id}/recevoir/`,
        formData,
        { headers: { "Content-Type": "multipart/form-data" } }
      );
      return res.data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["purchase-orders"] }),
  });
}

export function usePortailFournisseur() {
  return useQuery({
    queryKey: ["portail-fournisseur"],
    queryFn: async () => {
      const res = await api.get("/api/purchases/portail/");
      return res.data;
    },
    staleTime: 1000 * 60 * 2,
  });
}

export function usePortailCommandeDetail(id: number) {
  return useQuery({
    queryKey: ["portail-commande", id],
    queryFn: async () => {
      const res = await api.get(`/api/purchases/portail/${id}/`);
      return res.data;
    },
    enabled: !!id,
  });
}

export function useChangerStatutFournisseur() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: {
      id: number; statut: string;
      frais_supplementaires?: number; note_fournisseur?: string;
    }) => {
      const { id, ...body } = data;
      const res = await api.post(`/api/purchases/purchase-orders/${id}/changer-statut/`, body);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["portail-fournisseur"] });
      queryClient.invalidateQueries({ queryKey: ["portail-commande"] });
    },
  });
}

export function useProducts(search?: string) {
  return useQuery({
    queryKey: ["products", search],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search) params.append("search", search);
      params.append("is_active", "true");
      const res = await api.get(`/api/products/products/?${params.toString()}`);
      return Array.isArray(res.data) ? res.data : res.data.results ?? [];
    },
    staleTime: 1000 * 60 * 5,
  });
}