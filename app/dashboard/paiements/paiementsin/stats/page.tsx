"use client";

import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useDarkMode } from "@/hooks/useDarkMode";
import { ArrowLeft, TrendingUp, X } from "lucide-react";

const POWERBI_PAIEMENTS_URL = "https://app.powerbi.com/view?r=eyJrIjoiOGQ2NTI0MjMtZTNjMC00ZTgzLTg0Y2QtMjRhMTliOWFiMWQwIiwidCI6ImRiZDY2NjRkLTRlYjktNDZlYi05OWQ4LTVjNDNiYTE1M2M2MSIsImMiOjl9&pageName=e230d6d493f6cd0fe976"
const U: React.CSSProperties = {
  fontFamily: "var(--font-sans,'Inter',system-ui,sans-serif)",
  letterSpacing: "-0.02em",
  fontWeight: 800,
};

export default function PaiementsStatsPage() {
  const dark = useDarkMode();
  const router = useRouter();

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.35 }}
      className="space-y-5"
    >
      {/* Retour */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => router.push("/dashboard/paiements/paiementsin")}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-[12px] font-semibold transition-colors ${
            dark
              ? "border-white/[0.07] text-white hover:bg-white/[0.05]"
              : "border-black/[0.07] text-[#111] hover:bg-black/[0.03]"
          }`}
        >
          <ArrowLeft size={13} /> Paiements IN
        </button>
        <span className={`text-[13px] font-semibold ${dark ? "text-white" : "text-[#111]"}`}>Statistiques</span>
      </div>

      {/* Reprise du design de la modal (mais en page complète) */}
      <div
        className={`relative w-full rounded-2xl border shadow-2xl overflow-hidden ${
          dark ? "bg-[#1a1a1a] border-white/[0.07]" : "bg-white border-black/[0.07]"
        }`}
      >
        <div
          className={`px-6 py-4 border-b flex items-center justify-between ${
            dark ? "border-white/[0.07]" : "border-black/[0.07]"
          }`}
        >
          <div className="flex items-center gap-2">
            <TrendingUp size={16} className="text-[#FFD600]" />
            <p style={U} className={`text-[14px] font-bold ${dark ? "text-white" : "text-[#111]"}`}>
              Statistiques Power BI
            </p>
          </div>

          {/* icône non fermante (page), conservée pour garder le look */}
          <div className="w-8 h-8 rounded-xl flex items-center justify-center opacity-0 pointer-events-none">
            <X size={14} />
          </div>
        </div>

        <div className="p-4">
          <iframe
            src={POWERBI_PAIEMENTS_URL}
            className="w-full border-0 rounded-xl"
            style={{ height: "70vh" }}
            allowFullScreen
            title="Power BI - Statistiques paiements"
          />
        </div>
      </div>
    </motion.div>
  );
}

