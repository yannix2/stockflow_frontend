"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { ENDPOINTS } from "@/lib/endpoints";

interface User {
  id: number;
  username: string;
  email: string;
  prenom: string;
  nom: string;
  role: string;
  status: string;
}

interface LoginCredentials {
  identifier: string;
  password: string;
}

export function useAuth() {
  const router = useRouter();

  useEffect(() => {
    api
      .get(ENDPOINTS.auth.me)
      .then((res) => {
        if (res.data?.role === "FOURNISSEUR") {
          router.replace("/fournisseur/fournisseur");
        }
      })
      .catch(() => {
        router.replace("/auth/login");
      });
  }, [router]);
}

export function useCurrentUser() {
  return useQuery<User>({
    queryKey: ["current-user"],
    queryFn: async () => {
      const res = await api.get(ENDPOINTS.auth.me);
      return res.data;
    },
    retry: false,
    staleTime: 1000 * 60 * 5,
  });
}

export function useLogin() {
  const queryClient = useQueryClient();
  const router      = useRouter();

  return useMutation({
    mutationFn: async (credentials: LoginCredentials) => {
      const res = await api.post(ENDPOINTS.auth.login, credentials);
      return res.data;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(["current-user"], data.user);
      if (data.user?.role === "FOURNISSEUR") {
        router.replace("/fournisseur/fournisseur");
      } else {
        router.replace("/dashboard");
      }
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  const router      = useRouter();

  return useMutation({
    mutationFn: async () => {
      await api.post(ENDPOINTS.auth.logout);
    },
    onSuccess: () => {
      queryClient.clear();
      router.replace("/auth/login");
    },
    onError: () => {
      queryClient.clear();
      router.replace("/auth/login");
    },
  });
}

export const RESTRICTED_ROLES = [
  "COMPANY_CEO",
  "GERANT",
  "RESPONSABLE_DEPOT",
  "GESTIONNAIRE_STOCK",
];