"use client";

import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useDarkMode } from "@/hooks/useDarkMode";
import { BarChart3, ArrowLeft, ExternalLink } from "lucide-react";

const POWERBI_SALES_URL = "https://app.powerbi.com/view?r=eyJrIjoiOGQ2NTI0MjMtZTNjMC00ZTgzLTg0Y2QtMjRhMTliOWFiMWQwIiwidCI6ImRiZDY2NjRkLTRlYjktNDZlYi05OWQ4LTVjNDNiYTE1M2M2MSIsImMiOjl9&pageName=627db055207120372490";

const U: React.CSSProperties = {
  fontFamily: "var(--font-sans,'Inter',system-ui,sans-serif)",
  letterSpacing: "-0.02em",
  fontWeight: 800,
};

export default function SalesStatsPage() {
  const dark = useDarkMode();
  const router = useRouter();

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.35 }}
      className="space-y-5"
    >
      {/* Breadcrumb / Retour */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => router.push("/dashboard/stock")}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-[12px] font-semibold transition-colors ${
            dark
              ? "border-white/[0.07] text-white hover:bg-white/[0.05]"
              : "border-black/[0.07] text-[#111] hover:bg-black/[0.03]"
          }`}
        >
          <ArrowLeft size={13} /> Stock
        </button>
        <span className={`text-[13px] font-semibold ${dark ? "text-white" : "text-[#111]"}`}>
          Statistiques
        </span>
      </div>

      {/* Bloc principal (design proche de la modal Stock) */}
      <div
        className={`relative w-full rounded-2xl border shadow-2xl overflow-hidden ${
          dark ? "bg-[#141414] border-white/[0.07]" : "bg-white border-black/[0.07]"
        }`}
      >
        {/* Header */}
        <div
          className={`flex items-center justify-between px-5 py-4 border-b ${
            dark ? "border-white/[0.07]" : "border-black/[0.07]"
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                dark ? "bg-[#FFD600]/12" : "bg-[#FFD600]/15"
              }`}
            >
              <BarChart3 size={18} className="text-[#FFD600]" />
            </div>
            <div>
              <p style={U} className={`text-[16px] ${dark ? "text-white" : "text-[#111]"}`}>
                Statistiques ventes - Power BI
              </p>
              <p className={`text-[12px] font-medium ${dark ? "text-white/60" : "text-[#666]"}`}>
                Dashboard analytique en temps réel
              </p>
            </div>
          </div>

          {/* Petit lien (optionnel, mais ne change pas le contenu principal) */}
          <button
            type="button"
            onClick={() => window.open(POWERBI_SALES_URL, "_blank")}
            className="flex items-center gap-2 px-3 py-2 rounded-xl border border-[#FFD600]/30 bg-[#FFD600]/10 text-black/80 hover:bg-[#FFD600]/20 transition-colors"
          >
            <ExternalLink size={14} />
            Ouvrir
          </button>
        </div>

        <div className="w-full">
          <div className="w-full" style={{ height: "calc(85vh - 70px)" }}>
            <iframe
              src={POWERBI_SALES_URL}
              width="100%"
              height="100%"
              style={{ border: "none" }}
              allowFullScreen
              title="Power BI - Statistiques ventes"
            />
          </div>
        </div>
      </div>
    </motion.div>
  );
}

