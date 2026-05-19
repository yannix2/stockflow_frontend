"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { useDarkMode } from "@/hooks/useDarkMode";
import { useAllMovements, useStock } from "@/hooks/useStock";
import { useWarehouse } from "@/hooks/useWarehouses";
import {
  TrendingUp, TrendingDown, X, Search,
  ArrowLeft, ChevronRight, ChevronDown,
  History, Calendar, Filter,
} from "lucide-react";

const U: React.CSSProperties = {
  fontFamily: "var(--font-sans,'Inter',system-ui,sans-serif)",
  letterSpacing: "-0.02em",
  fontWeight: 800,
};

const MOTIF_CONFIG: Record<string, { label: string; cls: string }> = {
  achat:          { label: "Achat fournisseur", cls: "bg-[#22c55e]/12 text-[#22c55e] border border-[#22c55e]/20"  },
  vente:          { label: "Vente",             cls: "bg-[#60a5fa]/12 text-[#60a5fa] border border-[#60a5fa]/20"  },
  vente_en_ligne: { label: "Vente en ligne",    cls: "bg-[#a78bfa]/12 text-[#a78bfa] border border-[#a78bfa]/20" },
  transfert:      { label: "Transfert",         cls: "bg-[#FFD600]/12 text-[#c49a00] border border-[#FFD600]/20"  },
  perte:          { label: "Perte / Casse",     cls: "bg-[#E24B4A]/12 text-[#E24B4A] border border-[#E24B4A]/20" },
  ajustement:     { label: "Ajustement",        cls: "bg-white/10 text-white/50 border border-white/10"           },
  retour:         { label: "Retour",            cls: "bg-[#fb923c]/12 text-[#fb923c] border border-[#fb923c]/20"  },
  reservation:    { label: "Réservation",       cls: "bg-[#38bdf8]/12 text-[#38bdf8] border border-[#38bdf8]/20" },
};

function SelectField({ value, onChange, children, dark, className = "" }: {
  value: string; onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  children: React.ReactNode; dark: boolean; className?: string;
}) {
  return (
    <div className={`relative ${className}`}>
      <select value={value} onChange={onChange}
        className={`w-full pl-3 pr-8 py-2.5 text-[12px] rounded-xl border appearance-none focus:outline-none transition-colors ${
          dark
            ? "bg-[#1a1a1a] border-white/[0.07] text-white [&>option]:bg-[#1a1a1a] focus:border-[#FFD600]/40"
            : "bg-white border-black/[0.07] text-[#111] [&>option]:bg-white focus:border-[#FFD600]/60"
        }`}>
        {children}
      </select>
      <ChevronDown size={12} className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none ${dark ? "text-white" : "text-[#111]"}`} />
    </div>
  );
}

export default function MouvementsPage() {
  const dark        = useDarkMode();
  const router      = useRouter();
  const params      = useParams();
  const warehouseId = Number(params.id);

  const { data: warehouse } = useWarehouse(warehouseId);
  const { data: stock }     = useStock({ warehouse: warehouseId });

  const [search,      setSearch]      = useState("");
  const [typeFilter,  setTypeFilter]  = useState("");
  const [motifFilter, setMotifFilter] = useState("");
  const [prodFilter,  setProdFilter]  = useState("");
  const [dateDebut,   setDateDebut]   = useState("");
  const [dateFin,     setDateFin]     = useState("");
  const [page,        setPage]        = useState(1);

  const { data: movData, isLoading } = useAllMovements({
    warehouse_from: warehouseId,
    type:           typeFilter  || undefined,
    motif:          motifFilter || undefined,
    date_debut:     dateDebut   || undefined,
    date_fin:       dateFin     || undefined,
    page,
  });

  const movements = movData?.results ?? [];
  const movCount  = movData?.count   ?? 0;
  const movTotal  = Math.ceil(movCount / 20);
  const movNext   = !!movData?.next;
  const movPrev   = !!movData?.previous;

  const filtered = movements.filter((m: any) => {
    const q = search.toLowerCase();
    return (
      (m.produit_nom ?? "").toLowerCase().includes(q) &&
      (!prodFilter || m.produit_nom === prodFilter)
    );
  });

  const produitOptions: string[] = [
    ...new Set<string>((stock ?? []).map((s: any) => String(s.produit_nom)))
  ];

  const hasFilters = search || typeFilter || motifFilter || prodFilter || dateDebut || dateFin;

  function resetFilters() {
    setSearch(""); setTypeFilter(""); setMotifFilter("");
    setProdFilter(""); setDateDebut(""); setDateFin(""); setPage(1);
  }

  /* tokens — noir/blanc uniquement */
  const txtMain = dark ? "text-white" : "text-[#111]";
  const txtMut  = dark ? "text-white" : "text-[#111]";
  const cardBg  = dark ? "bg-[#1a1a1a] border border-white/[0.07]" : "bg-white border border-black/[0.07] shadow-sm";
  const divider = dark ? "border-white/[0.07]" : "border-black/[0.07]";
  const thBg    = dark ? "bg-[#222]" : "bg-[#f8f8f8]";
  const rowHov  = dark ? "hover:bg-white/[0.04]" : "hover:bg-black/[0.025]";

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}
      className="space-y-5"
    >
      {/* ── Breadcrumb ── */}
      <div className="flex items-center gap-2">
        <button onClick={() => router.push("/dashboard/stock")}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-[12px] font-semibold transition-colors ${
            dark ? "border-white/[0.07] text-white hover:bg-white/[0.07]" : "border-black/[0.07] text-[#111] hover:bg-black/[0.04]"
          }`}>
          <ArrowLeft size={13} />Stock
        </button>
        <ChevronRight size={14} className={txtMut} />
        <button onClick={() => router.push(`/dashboard/stock/${warehouseId}`)}
          className={`text-[12px] font-semibold transition-colors ${txtMut} hover:text-[#FFD600]`}>
          {warehouse?.nom ?? `Entrepôt #${warehouseId}`}
        </button>
        <ChevronRight size={14} className={txtMut} />
        <span className={`text-[13px] font-semibold ${txtMain}`}>Mouvements</span>
      </div>

      {/* ── Header ── */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2">
            <History size={18} className="text-[#FFD600]" />
            <h1 style={U} className={`text-[20px] ${txtMain}`}>Mouvements de stock</h1>
          </div>
          <p className={`text-[13px] mt-0.5 font-medium ${txtMut}`}>
            {warehouse?.nom ?? `Entrepôt #${warehouseId}`} — {movCount} mouvement{movCount > 1 ? "s" : ""}
          </p>
        </div>
      </div>

      {/* ── FILTRES ── */}
      <div className={`${cardBg} rounded-2xl overflow-hidden`}>
        {/* Bande dégradé logo */}
        <div className="h-0.5 w-full bg-gradient-to-r from-[#fff72e] via-[#FFD600] to-[#deae29]" />

        <div className="p-4">
          <div className="flex items-center gap-2 mb-3">
            <Filter size={13} className="text-[#FFD600]" />
            <p style={U} className={`text-[12px] ${txtMain}`}>Filtres</p>
            {hasFilters && (
              <button onClick={resetFilters}
                className="ml-auto flex items-center gap-1 text-[11px] font-bold text-[#E24B4A] hover:text-red-400 transition-colors">
                <X size={11} />Tout effacer
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 md:grid-cols-3 lg:grid-cols-6">
            {/* Search */}
            <div className="relative col-span-2 md:col-span-1">
              <Search size={12} className={`absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${txtMut}`} />
              <input
                type="text" placeholder="Rechercher..." value={search}
                onChange={e => { setSearch(e.target.value); setPage(1); }}
                className={`w-full pl-8 pr-4 py-2.5 text-[12px] rounded-xl border focus:outline-none transition-colors ${
                  dark
                    ? "bg-[#111] border-white/[0.07] text-white placeholder:text-white/40 focus:border-[#FFD600]/40"
                    : "bg-[#f8f8f8] border-black/[0.07] text-[#111] placeholder:text-[#111]/40 focus:border-[#FFD600]/60"
                }`}
              />
            </div>

            <SelectField dark={dark} value={prodFilter} onChange={e => { setProdFilter(e.target.value); setPage(1); }}>
              <option value="">Tous les produits</option>
              {produitOptions.map(p => <option key={p} value={p}>{p}</option>)}
            </SelectField>

            <SelectField dark={dark} value={typeFilter} onChange={e => { setTypeFilter(e.target.value); setPage(1); }}>
              <option value="">Tous les types</option>
              <option value="entree">Entrées</option>
              <option value="sortie">Sorties</option>
            </SelectField>

            <SelectField dark={dark} value={motifFilter} onChange={e => { setMotifFilter(e.target.value); setPage(1); }}>
              <option value="">Tous les motifs</option>
              {Object.entries(MOTIF_CONFIG).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </SelectField>

            {/* Date début */}
            <div className="relative">
              <Calendar size={11} className={`absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${txtMut}`} />
              <input type="date" value={dateDebut}
                onChange={e => { setDateDebut(e.target.value); setPage(1); }}
                className={`w-full pl-8 pr-3 py-2.5 text-[12px] rounded-xl border focus:outline-none transition-colors ${
                  dark
                    ? "bg-[#111] border-white/[0.07] text-white focus:border-[#FFD600]/40 [color-scheme:dark]"
                    : "bg-[#f8f8f8] border-black/[0.07] text-[#111] focus:border-[#FFD600]/60 [color-scheme:light]"
                }`}
              />
            </div>

            {/* Date fin */}
            <div className="relative">
              <Calendar size={11} className={`absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${txtMut}`} />
              <input type="date" value={dateFin}
                onChange={e => { setDateFin(e.target.value); setPage(1); }}
                className={`w-full pl-8 pr-3 py-2.5 text-[12px] rounded-xl border focus:outline-none transition-colors ${
                  dark
                    ? "bg-[#111] border-white/[0.07] text-white focus:border-[#FFD600]/40 [color-scheme:dark]"
                    : "bg-[#f8f8f8] border-black/[0.07] text-[#111] focus:border-[#FFD600]/60 [color-scheme:light]"
                }`}
              />
            </div>
          </div>

          {/* Active filter chips */}
          {hasFilters && (
            <div className={`flex flex-wrap gap-2 mt-3 pt-3 border-t ${divider}`}>
              {search && (
                <span className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                  dark ? "bg-white/[0.07] text-white" : "bg-black/[0.06] text-[#111]"
                }`}>
                  &quot;{search}&quot;
                  <button onClick={() => setSearch("")}><X size={10} /></button>
                </span>
              )}
              {prodFilter && (
                <span className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                  dark ? "bg-white/[0.07] text-white" : "bg-black/[0.06] text-[#111]"
                }`}>
                  {prodFilter}
                  <button onClick={() => setProdFilter("")}><X size={10} /></button>
                </span>
              )}
              {typeFilter && (
                <span className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                  typeFilter === "entree" ? "bg-[#22c55e]/12 text-[#22c55e]" : "bg-[#E24B4A]/12 text-[#E24B4A]"
                }`}>
                  {typeFilter === "entree" ? "Entrées" : "Sorties"}
                  <button onClick={() => setTypeFilter("")}><X size={10} /></button>
                </span>
              )}
              {motifFilter && (
                <span className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${MOTIF_CONFIG[motifFilter]?.cls ?? ""}`}>
                  {MOTIF_CONFIG[motifFilter]?.label ?? motifFilter}
                  <button onClick={() => setMotifFilter("")}><X size={10} /></button>
                </span>
              )}
              {dateDebut && (
                <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#FFD600]/12 text-[#c49a00] border border-[#FFD600]/20">
                  Depuis {new Date(dateDebut).toLocaleDateString("fr-FR")}
                  <button onClick={() => setDateDebut("")}><X size={10} /></button>
                </span>
              )}
              {dateFin && (
                <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#FFD600]/12 text-[#c49a00] border border-[#FFD600]/20">
                  Jusqu&apos;au {new Date(dateFin).toLocaleDateString("fr-FR")}
                  <button onClick={() => setDateFin("")}><X size={10} /></button>
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ── TABLE ── */}
      <div className={`${cardBg} rounded-2xl overflow-hidden`}>
        {/* Bande dégradé logo */}
        <div className="h-0.5 w-full bg-gradient-to-r from-[#fff72e] via-[#FFD600] to-[#deae29]" />

        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <div className="w-8 h-8 border-2 border-[#FFD600] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <div className={`flex flex-col items-center justify-center py-16 gap-2 text-[13px] font-medium ${txtMut}`}>
            <History size={24} />
            <p>Aucun mouvement trouvé</p>
            {hasFilters && (
              <button onClick={resetFilters} className="text-[12px] text-[#FFD600] underline underline-offset-2 font-semibold">
                Réinitialiser les filtres
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className={`${thBg} border-b ${divider}`}>
                    {["Date","Produit","Type","Motif","Quantité","Stock après","Note"].map(h => (
                      <th key={h} className={`text-left px-5 py-3 text-[10px] font-bold uppercase tracking-wider ${txtMut} whitespace-nowrap`}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((m: any, i: number) => {
                    const isEntree = m.type === "entree";
                    const motif    = MOTIF_CONFIG[m.motif] ?? {
                      label: m.motif_display ?? m.motif,
                      cls: dark
                        ? "bg-white/[0.06] text-white border border-white/[0.07]"
                        : "bg-black/[0.04] text-[#111] border border-black/[0.06]",
                    };
                    return (
                      <motion.tr key={m.id}
                        initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.015 }}
                        className={`border-b ${divider} transition-colors ${rowHov}`}
                      >
                        <td className={`px-5 py-3.5 text-[11px] ${txtMut} whitespace-nowrap`}>
                          <p className="font-semibold">{new Date(m.timestamp ?? m.created_at).toLocaleDateString("fr-FR")}</p>
                          <p className={`text-[10px] font-medium ${dark ? "text-white/60" : "text-[#111]/60"}`}>
                            {new Date(m.timestamp ?? m.created_at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
                          </p>
                        </td>
                        <td style={U} className={`px-5 py-3.5 text-[13px] ${txtMain}`}>{m.produit_nom}</td>
                        <td className="px-5 py-3.5">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                            isEntree
                              ? "bg-[#22c55e]/12 text-[#22c55e] border border-[#22c55e]/20"
                              : "bg-[#E24B4A]/12 text-[#E24B4A] border border-[#E24B4A]/20"
                          }`}>
                            {isEntree ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
                            {m.type_display ?? m.type}
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          <span className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-bold ${motif.cls}`}>
                            {motif.label}
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          <span style={U} className={`text-[16px] ${isEntree ? "text-[#22c55e]" : "text-[#E24B4A]"}`}>
                            {isEntree ? "+" : "-"}{m.quantity}
                          </span>
                        </td>
                        <td style={U} className={`px-5 py-3.5 text-[14px] ${txtMain}`}>
                          {m.quantity_after} <span className={`text-[11px] font-normal ${txtMut}`}>u.</span>
                        </td>
                        <td className={`px-5 py-3.5 text-[11px] font-medium ${txtMut} max-w-[140px] truncate`}>
                          {m.notes ?? "—"}
                        </td>
                      </motion.tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pied de table */}
            <div className="h-px w-full bg-gradient-to-r from-transparent via-[#FFD600]/30 to-transparent" />

            {/* ── Pagination ── */}
            {movCount > 20 && (
              <div className={`flex items-center justify-between px-5 py-3.5 border-t ${divider} ${dark ? "bg-white/[0.02]" : "bg-[#f8f8f8]"}`}>
                <p className={`text-[12px] font-medium ${txtMut}`}>
                  Page <span style={U} className={txtMain}>{page}</span> sur{" "}
                  <span style={U} className={txtMain}>{movTotal}</span>
                  <span className={`ml-2 font-normal ${dark ? "text-white/60" : "text-[#111]/60"}`}>({movCount} mouvements)</span>
                </p>
                <div className="flex items-center gap-2">
                  <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={!movPrev}
                    className={`px-3 py-1.5 rounded-xl border text-[12px] font-semibold transition-colors disabled:opacity-40 ${
                      dark ? "border-white/[0.07] text-white hover:bg-white/[0.07]" : "border-black/[0.07] text-[#111] hover:bg-black/[0.04]"
                    }`}>← Précédent</button>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: Math.min(5, movTotal) }, (_, i) => {
                      let p: number;
                      if (movTotal <= 5)             p = i + 1;
                      else if (page <= 3)            p = i + 1;
                      else if (page >= movTotal - 2) p = movTotal - 4 + i;
                      else                           p = page - 2 + i;
                      return (
                        <button key={p} onClick={() => setPage(p)}
                          className={`w-8 h-8 rounded-xl text-[12px] font-bold transition-colors ${
                            p === page
                              ? "bg-[#FFD600] text-black"
                              : dark
                                ? "border border-white/[0.07] text-white hover:bg-white/[0.07]"
                                : "border border-black/[0.07] text-[#111] hover:bg-black/[0.04]"
                          }`}>{p}</button>
                      );
                    })}
                  </div>
                  <button onClick={() => setPage(p => p + 1)} disabled={!movNext}
                    className={`px-3 py-1.5 rounded-xl border text-[12px] font-semibold transition-colors disabled:opacity-40 ${
                      dark ? "border-white/[0.07] text-white hover:bg-white/[0.07]" : "border-black/[0.07] text-[#111] hover:bg-black/[0.04]"
                    }`}>Suivant →</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </motion.div>
  );
}