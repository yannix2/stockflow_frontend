import { useState, useEffect, useCallback } from "react";

const API = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000") + "/api";

async function fetchBI(endpoint: string) {
  const res = await fetch(`${API}/bi/${endpoint}`, {
    credentials: "include",  // ← envoie les cookies de session
    headers: {
      "Content-Type": "application/json",
    },
  });
  if (!res.ok) throw new Error(`Erreur ${res.status}`);
  return res.json();
}

function useFetch<T>(endpoint: string, deps: any[] = []) {
  const [data, setData]       = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState<string | null>(null);
  const [refresh, setRefresh] = useState(0);
  const reload = useCallback(() => setRefresh(r => r + 1), []);
  useEffect(() => {
    if (!endpoint) return;
    setLoading(true);
    setError(null);
    fetchBI(endpoint)
      .then(d => setData(d))
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, [endpoint, refresh]);
  return { data, loading, error, reload };
}

export function useGlobalKPIs() {
  return useFetch("kpis/");
}
export function useCEOKPIs(period = 30) {
  return useFetch(`ceo-kpis/?period=${period}`, [period]);
}
export function usePurchaseAnalytics(periodMonths = 6) {
  return useFetch(`purchases/?period=${periodMonths}`, [periodMonths]);
}
export function useSupplierAnalytics() {
  return useFetch("suppliers/");
}
export function useForecast(monthsAhead = 3) {
  return useFetch(`forecast/?months_ahead=${monthsAhead}`, [monthsAhead]);
}
export function useTopProducts(period = 30, limit = 10) {
  return useFetch(
    `top-products/?period=${period}&limit=${limit}`,
    [period, limit]
  );
}
export function useTopWarehouses(period = 30) {
  return useFetch(`top-warehouses/?period=${period}`, [period]);
}
export function useOperationalKPIs() {
  return useFetch("operational-kpis/");
}
export function useSalesKPIs(period = 30) {
  return useFetch(`sales-kpis/?period=${period}`, [period]);
}

export function useBIDashboard(period = 30) {
  const months    = Math.max(1, Math.ceil(period / 30));
  const kpis      = useGlobalKPIs();
  const purchases = usePurchaseAnalytics(months);
  const suppliers = useSupplierAnalytics();
  const forecast  = useForecast(3);
  const loading   = kpis.loading || purchases.loading
                 || suppliers.loading || forecast.loading;
  const error     = kpis.error   || purchases.error
                 || suppliers.error   || forecast.error;
  const reload    = useCallback(() => {
    kpis.reload();
    purchases.reload();
    suppliers.reload();
    forecast.reload();
  }, []);
  return {
    kpisData:     kpis.data,
    purchaseData: purchases.data,
    supplierData: suppliers.data,
    forecastData: forecast.data,
    loading, error, reload,
  };
}

export function useExtendedDashboard(period = 30) {
  const products   = useTopProducts(period, 10);
  const warehouses = useTopWarehouses(period);
  const opKpis     = useOperationalKPIs();
  const loading    = products.loading || warehouses.loading || opKpis.loading;
  const error      = products.error   || warehouses.error   || opKpis.error;
  const reload     = useCallback(() => {
    products.reload();
    warehouses.reload();
    opKpis.reload();
  }, []);
  return {
    productsData:   products.data,
    warehousesData: warehouses.data,
    opKpisData:     opKpis.data,
    loading, error, reload,
  };
}