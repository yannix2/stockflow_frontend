import { useQuery } from "@tanstack/react-query";
import api from "@/lib/api";

export function useAlertsNonResolues() {
  return useQuery({
    queryKey: ["alerts-non-resolues"],
    queryFn: async () => {
      const res = await api.get("/api/alerts/non_resolues/");
      return Array.isArray(res.data) ? res.data : [];
    },
    refetchInterval: 30000, // refresh toutes les 30 secondes
  });
}