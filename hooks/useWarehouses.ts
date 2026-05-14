// hooks/useWarehouses.ts

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";

/* ─── Types ──────────────────────────────────────────────────── */

export interface TopProduit {
  produit_id:       number;
  designation:      string;
  reference:        string;
  quantite_vendue:  number;
  ca_genere:        number;
}

export interface WarehouseBi {
  warehouse_id:                  number;
  warehouse_nom:                 string;
  warehouse_type:                string;
  warehouse_status:              string;
  ca_ce_mois:                    number;
  ca_mois_dernier:               number;
  ca_total:                      number;
  marge_brute_ce_mois:           number;
  taux_marge_pct:                number;
  valeur_stock:                  number;
  valeur_stock_reserve:          number;
  taux_disponibilite_pct:        number;
  taux_rotation_stock:           number;
  jours_stock_restant:           number | null;
  nb_produits:                   number;
  nb_ruptures:                   number;
  nb_stock_faible:               number;
  nb_produits_sous_seuil:        number;
  nb_alertes_actives:            number;
  nb_alertes_rupture:            number;
  nb_alertes_stock_faible:       number;
  nb_alertes_resolues_ce_mois:   number;
  nb_alertes_globales:           number;
  nb_commandes_achat_en_cours:   number;
  nb_commandes_achat_ce_mois:    number;
  valeur_achats_ce_mois:         number;
  delai_moyen_reception_jours:   number | null;
  nb_bons_livraison_en_cours:    number;
  nb_transferts_en_cours:        number;
  nb_transferts_total:           number;
  taux_acceptation_transferts:   number;
  nb_membres:                    number;
  nb_shifts:                     number;
  nb_shifts_sans_superviseur:    number;
  taux_couverture_shifts_pct:    number;
  nb_ventes_ce_mois:             number;
  panier_moyen:                  number;
  ca_boutique_ce_mois:           number;
  ca_enligne_ce_mois:            number;
  nb_ventes_boutique:            number;
  nb_ventes_enligne:             number;
  ca_par_membre:                 number;
  croissance_ca_pct:             number | null;
  ca_par_mois_3mois:             { mois: string; ca: number; nb_ventes: number }[];
  top_5_produits_ce_mois:        TopProduit[];
  top_5_produits_total:          TopProduit[];
}

export interface BiResume {
  warehouses:                  WarehouseBi[];
  ca_total_ce_mois:            number;
  ca_total_mois_dernier:       number;
  croissance_ca_pct:           number | null;
  marge_brute_totale:          number;
  taux_marge_moyen_pct:        number;
  valeur_stock_globale:        number;
  total_produits:              number;
  rfa_total:                   number;
  nb_warehouses:               number;
  total_commandes_ce_mois:     number;
  total_commandes_en_cours:    number;
  total_fournisseurs:          number;
  total_clients:               number;
  valeur_achats_globale_mois:  number;
  total_transferts_en_cours:   number;
  total_membres:               number;
  total_ruptures:              number;
  nb_ventes_total_ce_mois:     number;
  nb_stock_faible_total:       number;
}

/* ─── Aggregation ─────────────────────────────────────────────── */

function aggregate(data: WarehouseBi[]): BiResume {
  const actifs = data.filter((w) => w.warehouse_status === "actif");
  const sum = (fn: (w: WarehouseBi) => number) =>
    actifs.reduce((s, w) => s + (fn(w) ?? 0), 0);

  const ca_total_ce_mois           = sum((w) => w.ca_ce_mois);
  const ca_total_mois_dernier      = sum((w) => w.ca_mois_dernier);
  const marge_brute_totale         = sum((w) => w.marge_brute_ce_mois);
  const valeur_stock_globale       = sum((w) => w.valeur_stock);
  const valeur_achats_globale_mois = sum((w) => w.valeur_achats_ce_mois);
  const total_produits             = sum((w) => w.nb_produits);
  const total_commandes_en_cours   = sum((w) => w.nb_commandes_achat_en_cours);
  const total_commandes_ce_mois    = sum((w) => w.nb_commandes_achat_ce_mois);
  const total_transferts_en_cours  = sum((w) => w.nb_transferts_en_cours);
  const total_membres              = sum((w) => w.nb_membres);
  const total_ruptures             = sum((w) => w.nb_ruptures);
  const nb_ventes_total_ce_mois    = sum((w) => w.nb_ventes_ce_mois);
  const nb_stock_faible_total      = sum((w) => w.nb_stock_faible);

  const croissance_ca_pct = ca_total_mois_dernier > 0
    ? ((ca_total_ce_mois - ca_total_mois_dernier) / ca_total_mois_dernier) * 100
    : null;

  const taux_marge_moyen_pct = ca_total_ce_mois > 0
    ? (marge_brute_totale / ca_total_ce_mois) * 100
    : 0;

  const rfa_total = ca_total_ce_mois - valeur_achats_globale_mois;

  return {
    warehouses: actifs,
    ca_total_ce_mois,
    ca_total_mois_dernier,
    croissance_ca_pct,
    marge_brute_totale,
    taux_marge_moyen_pct,
    valeur_stock_globale,
    total_produits,
    rfa_total,
    nb_warehouses:              actifs.length,
    total_commandes_ce_mois,
    total_commandes_en_cours,
    total_fournisseurs:         0,
    total_clients:              0,
    valeur_achats_globale_mois,
    total_transferts_en_cours,
    total_membres,
    total_ruptures,
    nb_ventes_total_ce_mois,
    nb_stock_faible_total,
  };
}

/* ─── Hooks ──────────────────────────────────────────────────── */

export function useBiResume() {
  return useQuery<BiResume>({
    queryKey: ["bi-resume"],
    queryFn: async () => {
      const res = await api.get<WarehouseBi[]>("/api/warehouses/bi/global/");
      return aggregate(Array.isArray(res.data) ? res.data : (res.data as any).results ?? []);
    },
    staleTime: 1000 * 60 * 2,
  });
}

export function useBiGlobal() {
  return useQuery<WarehouseBi[]>({
    queryKey: ["bi-global"],
    queryFn: async () => {
      const res = await api.get<WarehouseBi[]>("/api/warehouses/bi/global/");
      return Array.isArray(res.data) ? res.data : (res.data as any).results ?? [];
    },
    staleTime: 1000 * 60 * 2,
  });
}

export function useWarehouses() {
  return useQuery({
    queryKey: ["warehouses"],
    queryFn: async () => {
      const res = await api.get("/api/warehouses/");
      return Array.isArray(res.data) ? res.data : res.data.results ?? [];
    },
  });
}

export function useWarehouse(id: number) {
  return useQuery({
    queryKey: ["warehouses", id],
    queryFn: async () => {
      const res = await api.get(`/api/warehouses/${id}/`);
      return res.data;
    },
    enabled: !!id,
  });
}

export function useWarehouseRoles(warehouseId: number) {
  return useQuery({
    queryKey: ["warehouse-roles", warehouseId],
    queryFn: async () => {
      const res = await api.get(`/api/warehouses/${warehouseId}/roles-disponibles/`);
      return res.data;
    },
    enabled: !!warehouseId,
  });
}

export function useAllMembers() {
  return useQuery({
    queryKey: ["all-members"],
    queryFn: async () => {
      const res = await api.get("/api/warehouse-members/");
      return Array.isArray(res.data) ? res.data : res.data.results ?? [];
    },
  });
}

export function useCreateShift() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: {
      heure_debut: string;
      heure_fin: string;
      warehouse: number;
    }) => {
      const res = await api.post(`/api/shifts/`, {
        nom: `Shift ${data.heure_debut.slice(0, 5)}-${data.heure_fin.slice(0, 5)}`,
        heure_debut: data.heure_debut,
        heure_fin:   data.heure_fin,
        warehouse:   data.warehouse,
      });
      return res.data;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["shifts", variables.warehouse] });
      queryClient.invalidateQueries({ queryKey: ["warehouses"] });
    },
  });
}
export function useCreateWarehouse() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: any) => {
      const res = await api.post("/api/warehouses/", data);
      return res.data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["warehouses"] }),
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
      queryClient.invalidateQueries({ queryKey: ["warehouses"] });
      queryClient.invalidateQueries({ queryKey: ["warehouses", id] });
    },
  });
}

export function useDeleteWarehouse() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/api/warehouses/${id}/`);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["warehouses"] }),
  });
}

export function useWarehouseMembers(id: number) {
  return useQuery({
    queryKey: ["warehouse-members", id],
    queryFn: async () => {
      const res = await api.get(`/api/warehouses/${id}/members/`);
      return Array.isArray(res.data) ? res.data : res.data.results ?? [];
    },
    enabled: !!id,
  });
}

export function useAddMember(warehouseId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: {
      user: number;
      shift: number;
      date_prise_poste: string;
    }) => {
      const res = await api.post(`/api/warehouses/${warehouseId}/add_member/`, data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["warehouse-members", warehouseId] });
      queryClient.invalidateQueries({ queryKey: ["shifts", warehouseId] });
      queryClient.invalidateQueries({ queryKey: ["warehouse-roles", warehouseId] });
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

export function useWarehouseShifts(warehouseId: number) {
  return useQuery({
    queryKey: ["shifts", warehouseId],
    queryFn: async () => {
      const res = await api.get(`/api/shifts/?warehouse=${warehouseId}`);
      return Array.isArray(res.data) ? res.data : res.data.results ?? [];
    },
    enabled: !!warehouseId,
  });
}

export function useAllShifts() {
  return useQuery({
    queryKey: ["shifts"],
    queryFn: async () => {
      const res = await api.get("/api/shifts/");
      return Array.isArray(res.data) ? res.data : res.data.results ?? [];
    },
  });
}

export function useWarehouseTransfers(warehouseId: number) {
  return useQuery({
    queryKey: ["warehouse-transfers", warehouseId],
    queryFn: async () => {
      const res = await api.get(`/api/internal-transfers/?source_warehouse=${warehouseId}`);
      return Array.isArray(res.data) ? res.data : res.data.results ?? [];
    },
    enabled: !!warehouseId,
  });
}

export function useUsers() {
  return useQuery({
    queryKey: ["users"],
    queryFn: async () => {
      const res = await api.get("/api/users/");
      return Array.isArray(res.data) ? res.data : res.data.results ?? [];
    },
  });
}

export function useUpdateMember(warehouseId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: {
      id: number;
      shift?: number;
      date_prise_poste?: string;
      is_active?: boolean;
    }) => {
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

export function useWarehouseBi(warehouseId: number) {
  return useQuery({
    queryKey: ["warehouse-bi", warehouseId],
    queryFn: async () => {
      const res = await api.get(`/api/warehouses/${warehouseId}/bi/`);
      return res.data;
    },
    enabled: !!warehouseId,
  });
}