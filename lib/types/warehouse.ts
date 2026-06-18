export type WarehouseStatus = "actif" | "inactif" | "maintenance";
export type WarehouseType = "depot" | "magasin";

export interface Adresse {
  id?: number;
  numero_batiment?: string;
  rue: string;
  code_postal: string;
  ville: string;
  gouvernorat: string;
  pays: string;
}

export interface ShiftDetail {
  id: number;
  nom: string;
  heure_debut: string;
  heure_fin: string;
  duree_heures: number;
}

// Utilisé dans la liste /api/warehouses/
export interface Warehouse {
  id: number;
  nom: string;
  type: WarehouseType;
  status: WarehouseStatus;
  adresse: Adresse;
  nb_shifts_actifs: number;
  nb_membres: number;
  nb_produits: number;
  telephone?: string;
  email?: string;
  date_ouverture?: string;

  // Champs optionnels utilisés par certains composants UI
  name?: string;
  location?: string;
  current_stock?: number;
  capacity?: number;
  staff_count?: number;
}

// Utilisé dans le détail /api/warehouses/{id}/
export interface WarehouseDetail {
  id: number;
  nom: string;
  type: WarehouseType;
  status: WarehouseStatus;
  adresse: Adresse;
  telephone?: string;
  email?: string;
  date_ouverture?: string;
  created_at?: string;
  shifts_actifs: ShiftDetail[];
  superviseurs: any[];
  ouvriers: any[];
  roles_autorises: string[];
  nb_shifts_actifs: number;
  nb_responsables_actifs: number;
  nb_ouvriers: number;
}
export interface Transfer {
  id: number;
  source_warehouse: number;
  destination_warehouse: number;
  product: number;
  quantity: number;
  status: "pending" | "approved" | "rejected" | "completed";
  requested_by: number;
  created_at: string;
}