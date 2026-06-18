// hooks/useSales.ts
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";

async function fetchAllPages<T = unknown>(url: string): Promise<T[]> {
  const allResults: T[] = [];
  let nextUrl: string | null = url;
  while (nextUrl) {
    const res = await api.get(nextUrl);
    const data = res.data;
    if (Array.isArray(data)) return data as T[];
    const results = (data.results ?? []) as T[];
    allResults.push(...results);
    nextUrl = data.next ?? null;
  }
  return allResults;
}

/* ══════════════════════════════════════════════════════════════
   INTERFACES
══════════════════════════════════════════════════════════════ */

export interface Vente {
  id: number;
  ref_vente: string;
  client: number | null;
  client_details: {
    id: number;
    nom: string;
    prenom: string;
    email: string;
    telephone: string;
    nom_complet: string;
  } | null;
  vendeur: number;
  date_vente: string;
  canal: "BOUTIQUE" | "EN_LIGNE";
  statut: "EN_ATTENTE" | "CONFIRMEE" | "ANNULEE";
  note: string | null;
  montant_paye: number;
  montant_total: number;
  montant_a_payer: number;
  lignes: LigneVente[];
  nom_passager?: string | null;
  created_at: string;
  updated_at: string;
}

export interface LigneVente {
  id: number;
  produit: number;
  variante: number | null;
  quantite: number;
  prix_unitaire: number;
  total: number;
  created_at: string;
}

export interface Commande {
  id: number;
  ref_com: string;
  client: number | null;
  client_name: string;
  date_commande: string;
  total: number;
  frais_livraison: number;
  status: string;
  canal: string;
  mode_paiement: string;
  mode_paiement_display: string;
  facture?: any | null;
  montant_restant: number;
  rue_livraison?: string;
  ville_livraison?: string;
  created_at: string;
}

export interface SalesSummary {
  total_sales: number;
  confirmed_sales_count: number;
  pending_sales_count: number;
  payments_received: number;
  reste_a_encaisser: number;
  bilan_paiements: number;
  top_debiteurs: Array<{ name: string; amount: number }>;
  trend: Array<{ label: string; value: number }>;
  recent_sales: Array<{
    id: number;
    ref_vente: string;
    client: string;
    statut: string;
    montant_total: number;
    montant_a_payer: number;
    date_vente: string;
  }>;
  unpaid_sales: Array<{
    id: number;
    ref_vente: string;
    client: string;
    est_passager: boolean;
    statut: string;
    montant_total: number;
    canal: string;
    montant_a_payer: number;
  }>;
}

export interface Payment {
  id: number;
  ref_paiement: string;
  montant: number;
  date_paiement: string;
  mode_paiement: string;
  mode_paiement_display: string;
  type_paiement: string;
  type_paiement_display: string;
  canal: string;
  canal_display: string;
  facture_reference: string | null;
  client: number;
  client_nom: string | null;
  facture_associee: number | null;
  commande_associee: number | null;
  vente_associee: number | null;
  numero_reference: string | null;
  note: string | null;
  piece_jointe: string | null;
  created_at: string;
}

export interface ZoneLivraison {
  id: number;
  nom: string;
  frais_base: number;
  villes_couvertes: string;
  est_active: boolean;
}

export interface Product {
  id: number;
  designation: string;
  reference: string;
  selling_price: number;
  brand_name: string;
}

export interface Client {
  id: number;
  username: string;
  email: string;
  prenom: string;
  nom: string;
  telephone?: string | null;
  nom_complet?: string;
  role: string;
}

/* ══════════════════════════════════════════════════════════════
   VENTES
══════════════════════════════════════════════════════════════ */

export function useSales(
  filters?: { statut?: string; canal?: string; client?: number },
  options?: { enabled?: boolean }
) {
  const normalizedFilters = {
    statut: filters?.statut || undefined,
    canal:  filters?.canal  || undefined,
    client: filters?.client || undefined,
  };
  const cleanFilters = Object.fromEntries(
    Object.entries(normalizedFilters).filter(([_, v]) => v !== undefined)
  );
  return useQuery({
    queryKey: ["sales", cleanFilters],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (cleanFilters.statut) params.append("statut", String(cleanFilters.statut));
      if (cleanFilters.canal)  params.append("canal",  String(cleanFilters.canal));
      if (cleanFilters.client) params.append("client", String(cleanFilters.client));
      return await fetchAllPages<Vente>(`/api/sales/ventes/?${params.toString()}`);
    },
    enabled:   options?.enabled ?? true,
    staleTime: 1000 * 60 * 2,
    gcTime:    1000 * 60 * 10,
  });
}

export function useSale(id: number) {
  return useQuery({
    queryKey: ["sale", id],
    queryFn: async () => {
      const res = await api.get(`/api/sales/ventes/${id}/`);
      return res.data;
    },
    enabled:   !!id,
    staleTime: 1000 * 60 * 2,
    gcTime:    1000 * 60 * 10,
  });
}

export function useSalesSummary() {
  return useQuery<SalesSummary>({
    queryKey: ["sales-summary"],
    queryFn: async () => {
      const res = await api.get("/api/sales/summary/");
      return res.data;
    },
    staleTime: 1000 * 60 * 2,
    gcTime:    1000 * 60 * 10,
  });
}

export function useCreateSale() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: {
      client: number | null;
      est_passager?: boolean;
      nom_passager?: string;
      telephone_passager?: string;
      email_passager?: string;
      canal: "BOUTIQUE" | "EN_LIGNE";
      statut: "EN_ATTENTE" | "CONFIRMEE";
      note?: string;
      date_vente: string;
      mode_paiement_choix?: "ESPECE" | "CARTE_BANCAIRE" | "CHEQUE";
      lignes: Array<{
        produit: number;
        variante?: number | null;
        quantite: number;
        prix_unitaire?: number;
      }>;
    }) => {
      const res = await api.post("/api/sales/create/", {
        vente:  data,
        lignes: data.lignes,
      });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sales"],         exact: false });
      queryClient.refetchQueries({   queryKey: ["sales"],         exact: false });
      queryClient.invalidateQueries({ queryKey: ["sales-summary"], exact: false });
    },
  });
}

export function useCreateSalePayment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: {
      vente_id:          number;
      payment_type:      "TOTAL" | "PARTIAL";
      montant?:          number;
      mode_paiement:     "ESPECES" | "CARTE_BANCAIRE" | "CHEQUE";
      numero_reference?: string;
    }) => {
      const res = await api.post("/api/sales/payments/create/", data);
      return res.data;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["sales"],                    exact: false });
      queryClient.invalidateQueries({ queryKey: ["sale", variables.vente_id], exact: false });
      queryClient.invalidateQueries({ queryKey: ["sales-summary"],            exact: false });
      queryClient.invalidateQueries({ queryKey: ["payments"],                 exact: false });
    },
  });
}

export function useUpdateSale(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: Partial<Vente>) => {
      const res = await api.patch(`/api/sales/ventes/${id}/`, data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sales"],         exact: false });
      queryClient.invalidateQueries({ queryKey: ["sale", id],      exact: false });
      queryClient.invalidateQueries({ queryKey: ["sales-summary"], exact: false });
    },
  });
}

export function useAnnulerVente(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const res = await api.post(`/api/sales/ventes/${id}/annuler/`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sales"],         exact: false });
      queryClient.invalidateQueries({ queryKey: ["sale", id],      exact: false });
      queryClient.invalidateQueries({ queryKey: ["sales-summary"], exact: false });
    },
  });
}

export function useConfirmerVente(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const res = await api.patch(`/api/sales/ventes/${id}/`, { statut: "CONFIRMEE" });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sales"] });
      queryClient.invalidateQueries({ queryKey: ["sale", id] });
      queryClient.invalidateQueries({ queryKey: ["sales-summary"] });
    },
  });
}

/* ══════════════════════════════════════════════════════════════
   PAIEMENTS
══════════════════════════════════════════════════════════════ */

export function usePayments(
  filters?: {
    type_paiement?:     string;
    client?:            number;
    vente_associee?:    number;
    commande_associee?: number;
  },
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: ["payments", filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filters?.type_paiement)     params.append("type_paiement",     filters.type_paiement);
      if (filters?.client)            params.append("client",            String(filters.client));
      if (filters?.vente_associee)    params.append("vente_associee",    String(filters.vente_associee));
      if (filters?.commande_associee) params.append("commande_associee", String(filters.commande_associee));
      const all = await fetchAllPages<Payment>(`/api/payments/?${params.toString()}`);
      const seen = new Set<number>();
      return all.filter((p: any) => {
        if (seen.has(p.id)) return false;
        seen.add(p.id);
        return true;
      });
    },
    enabled:   options?.enabled ?? true,
    staleTime: 1000 * 60 * 2,
    gcTime:    1000 * 60 * 10,
  });
}

export function useCreatePayment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: {
      montant:            number;
      mode_paiement:      string;
      type_paiement:      "ENTRANT" | "SORTANT";
      canal:              string;
      client:             number;
      facture_associee?:  number;
      commande_associee?: number;
      numero_reference?:  string;
      note?:              string;
    }) => {
      const res = await api.post("/api/payments/", data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["payments"],  exact: false });
      queryClient.invalidateQueries({ queryKey: ["commandes"], exact: false });
    },
  });
}

export function useProcessCommandePayment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: { commande_id: number; card_number?: string }) => {
      const payload: { card_number?: string } = {};
      if (data.card_number) payload.card_number = data.card_number;
      const res = await api.post(
        `/api/reports/commandes/${data.commande_id}/process_payment/`,
        payload
      );
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["commandes"], exact: false });
      queryClient.invalidateQueries({ queryKey: ["payments"],  exact: false });
    },
  });
}

/* ══════════════════════════════════════════════════════════════
   COMMANDES
══════════════════════════════════════════════════════════════ */

export function useCommandes(
  filters?: { status?: string; canal?: string; client?: number },
  options?: { enabled?: boolean }
) {
  const normalizedFilters = {
    status: filters?.status || undefined,
    canal:  filters?.canal  || undefined,
    client: filters?.client || undefined,
  };
  const cleanFilters = Object.fromEntries(
    Object.entries(normalizedFilters).filter(([_, v]) => v !== undefined)
  );
  return useQuery({
    queryKey: ["commandes", cleanFilters],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (cleanFilters.status) params.append("status", String(cleanFilters.status));
      if (cleanFilters.canal)  params.append("canal",  String(cleanFilters.canal));
      if (cleanFilters.client) params.append("client", String(cleanFilters.client));
      return await fetchAllPages<Commande>(`/api/reports/commandes/?${params.toString()}`);
    },
    enabled:   options?.enabled ?? true,
    staleTime: 1000 * 60 * 2,
    gcTime:    1000 * 60 * 10,
  });
}

export function useCreateCommande() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: {
      total: number;
      mode_paiement: "en_ligne" | "livraison";
      rue_livraison?: string;
      ville_livraison?: string;
      code_postal_livraison?: string;
      gouvernorat_livraison?: string;
      total_taxe?: number;
      frais_livraison?: number;
    }) => {
      const res = await api.post("/api/reports/commandes/", data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["commandes"], exact: false });
    },
  });
}

/* ══════════════════════════════════════════════════════════════
   ZONES LIVRAISON
══════════════════════════════════════════════════════════════ */

export function useZonesLivraison() {
  return useQuery<ZoneLivraison[]>({
    queryKey: ["zones-livraison"],
    queryFn: async () => {
      const res = await api.get("/api/delivery/zones/");
      return Array.isArray(res.data) ? res.data : res.data.results ?? [];
    },
    staleTime: 1000 * 60 * 10,
    gcTime:    1000 * 60 * 30,
  });
}

/* ══════════════════════════════════════════════════════════════
   PRODUITS
══════════════════════════════════════════════════════════════ */

export function useProducts(search?: string) {
  return useQuery({
    queryKey: ["products", search],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search) params.append("search", search);
      const res = await api.get(`/api/products/products/?${params.toString()}`);
      return Array.isArray(res.data) ? res.data : res.data.results ?? [];
    },
    staleTime: 1000 * 60 * 5,
    gcTime:    1000 * 60 * 15,
  });
}

/* ══════════════════════════════════════════════════════════════
   CLIENTS
══════════════════════════════════════════════════════════════ */

export function useClients(search?: string) {
  return useQuery({
    queryKey: ["clients", search],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search) params.append("search", search);
      params.append("role", "CLIENT");
      const res = await api.get(`/api/users/users/?${params.toString()}`);
      return Array.isArray(res.data) ? res.data : res.data.results ?? [];
    },
    staleTime: 1000 * 60 * 3,
    gcTime:    1000 * 60 * 10,
  });
}

/* ══════════════════════════════════════════════════════════════
   CURRENT USER
══════════════════════════════════════════════════════════════ */

export function useUser() {
  return useQuery({
    queryKey: ["user"],
    queryFn: async () => {
      const res = await api.get("/api/users/me/");
      return res.data;
    },
    staleTime: 1000 * 60 * 10,
    gcTime:    1000 * 60 * 30,
  });
}