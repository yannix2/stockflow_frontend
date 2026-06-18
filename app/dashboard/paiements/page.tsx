"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";

export default function PaiementsRedirect() {
  const router       = useRouter();
  const searchParams = useSearchParams();
  const warehouse    = searchParams.get("warehouse");

  useEffect(() => {
    if (warehouse) {
      router.replace(`/dashboard/paiements/paiementsin?warehouse=${warehouse}`);
    } else {
      router.replace("/dashboard/paiements/paiementsin");
    }
  }, [warehouse]);

  return (
    <div className="flex items-center justify-center h-64">
      <div className="w-8 h-8 border-2 border-[#FFD600] border-t-transparent rounded-full animate-spin" />
    </div>
  );
}