"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Truck, Clock, CheckCircle, Package, Search,
  AlertTriangle, X, Play, ChevronRight,
} from "lucide-react";
import { useDarkMode } from "@/hooks/useDarkMode";
import { useCurrentUser } from "@/hooks/useAuth";
import api from "@/lib/api";

/* ── shared style ───────────────────────────────────────────── */
const U: React.CSSProperties = {
  fontFamily: "var(--font-sans,'Inter',system-ui,sans-serif)",
  letterSpacing: "-0.02em",
  fontWeight: 700,
};

function fmtDT(val: number | string) {
  const n = Number(val);
  if (!n) return "0 DT";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M DT`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k DT`;
  return `${n.toFixed(2)} DT`;
}

/* ── KPI card (same as dashboard) ───────────────────────────── */
function KpiCard({ icon: Icon, label, value, sub, accent, dark }: {
  icon: any; label: string; value: string | number;
  sub?: string; accent?: boolean; dark: boolean;
}) {
  const bg  = accent ? "bg-[#FFD600]"
    : dark  ? "bg-[#1a1a1a] border border-white/[0.07]"
    :         "bg-white border border-black/[0.06] shadow-[0_2px_8px_rgba(0,0,0,0.06)]";
  const tc  = accent ? "text-black"    : dark ? "text-white"    : "text-[#111]";
  const sc  = accent ? "text-black/60" : dark ? "text-white/60" : "text-[#555]";
  const ic  = accent ? "bg-black/10"   : "bg-[#FFD600]/10";
  const ic2 = accent ? "text-black"    : "text-[#FFD600]";
  return (
    <div className={`${bg} rounded-2xl p-4 flex flex-col gap-3`}>
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${ic}`}>
        <Icon size={18} className={ic2} />
      </div>
      <div>
        <p className={`text-[10px] uppercase tracking-[0.12em] font-semibold ${sc} mb-1`}>{label}</p>
        <p style={U} className={`text-[22px] leading-none ${tc}`}>{value}</p>
        {sub && <p className={`text-[11px] mt-1 ${sc}`}>{sub}</p>}
      </div>
    </div>
  );
}

/* ── Card wrapper ────────────────────────────────────────────── */
function Card({ children, dark, className = "" }: {
  children: React.ReactNode; dark: boolean; className?: string;
}) {
  const bg = dark
    ? "bg-[#1a1a1a] border border-white/[0.07]"
    : "bg-white border border-black/[0.06] shadow-sm";
  return <div className={`${bg} rounded-2xl ${className}`}>{children}</div>;
}

/* ── Status pill ─────────────────────────────────────────────── */
const STATUTS: Record<string, { label: string; cls: string; dot: string }> = {
  en_attente: { label: "En attente",   cls: "bg-[#fb923c]/10 text-[#fb923c]", dot: "#F97316" },
  charge:     { label: "Chargé",       cls: "bg-[#7c3aed]/10 text-[#7c3aed]", dot: "#7C3AED" },
  en_route:   { label: "En route",     cls: "bg-[#38bdf8]/10 text-[#0ea5e9]", dot: "#0EA5E9" },
  livre:      { label: "Livré",        cls: "bg-[#22c55e]/10 text-[#22c55e]", dot: "#22C55E" },
  absence:    { label: "Absent",       cls: "bg-[#ea580c]/10 text-[#ea580c]", dot: "#EA580C" },
  casse:      { label: "Cassé",        cls: "bg-[#dc2626]/10 text-[#dc2626]", dot: "#DC2626" },
  refuse:     { label: "Refusé",       cls: "bg-[#991b1b]/10 text-[#991b1b]", dot: "#991B1B" },
  retourne:   { label: "Retourné",     cls: "bg-[#64748b]/10 text-[#64748b]", dot: "#64748B" },
  annule:     { label: "Annulé",       cls: "bg-[#64748b]/10 text-[#64748b]", dot: "#64748B" },
  relivraison:{ label: "À relivrer",   cls: "bg-[#2563eb]/10 text-[#2563eb]", dot: "#2563EB" },
  en_cours:   { label: "En cours",     cls: "bg-[#38bdf8]/10 text-[#0ea5e9]", dot: "#0EA5E9" },
  echoue:     { label: "Échoué",       cls: "bg-[#dc2626]/10 text-[#dc2626]", dot: "#DC2626" },
};

function Pill({ s }: { s: string }) {
  const cfg = STATUTS[s] ?? { label: s, cls: "bg-black/5 text-[#555]", dot: "#9CA3AF" };
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold ${cfg.cls}`}>
      <span className="w-1.5 h-1.5 rounded-full" style={{ background: cfg.dot }} />
      {cfg.label}
    </span>
  );
}

/* ── Annulation reasons ──────────────────────────────────────── */
const RAISONS = [
  { value: "annule",   label: "Annulé" },
  { value: "absence",  label: "Client absent" },
  { value: "refuse",   label: "Client a refusé" },
  { value: "casse",    label: "Article cassé" },
  { value: "retourne", label: "Retourné au dépôt" },
];

/* ══════════════════════════════════════════════════════════════ */
export default function LivreurPage() {
  const dark = useDarkMode();
  const { data: user } = useCurrentUser();

  const txtMain = dark ? "text-white"    : "text-[#111]";
  const txtSub  = dark ? "text-white/60" : "text-[#555]";
  const txtMut  = dark ? "text-white/50" : "text-[#777]";
  const divider = dark ? "border-white/[0.07]" : "border-black/[0.06]";
  const rowHov  = dark ? "hover:bg-white/[0.03]" : "hover:bg-[#fafafa]";
  const thBg    = dark ? "bg-[#111]" : "bg-[#fafafa]";

  /* state */
  const [tab, setTab]       = useState<"clients" | "fournisseurs">("clients");
  const [search, setSearch] = useState("");
  const [busy, setBusy]     = useState<number | null>(null);

  /* clients */
  const [bls, setBls]           = useState<any[]>([]);
  const [blLoading, setBlLoad]  = useState(false);
  const [blError, setBlError]   = useState<string | null>(null);

  /* fournisseurs */
  const [dels, setDels]           = useState<any[]>([]);
  const [delLoading, setDelLoad]  = useState(false);
  const [delError, setDelError]   = useState(false);

  /* annul popup */
  const [popup, setPopup]       = useState<number | null>(null);
  const [raison, setRaison]     = useState("annule");
  const [motif, setMotif]       = useState("");
  const [popBusy, setPopBusy]   = useState(false);

  /* fetchers */
  const fetchBls = () => {
    setBlLoad(true);
    api.get("/api/delivery/my-livraisons/")
      .then(r => { setBls(Array.isArray(r.data) ? r.data : r.data.results ?? []); setBlError(null); })
      .catch(() => setBlError("Impossible de charger les bons clients."))
      .finally(() => setBlLoad(false));
  };

  useEffect(() => { if (tab === "clients") fetchBls(); }, [tab]);

  useEffect(() => {
    if (tab !== "fournisseurs") return;
    setDelLoad(true);
    api.get("/api/purchases/deliveries/")
      .then(r => { setDels(Array.isArray(r.data) ? r.data : r.data.results ?? []); setDelError(false); })
      .catch(() => setDelError(true))
      .finally(() => setDelLoad(false));
  }, [tab]);

  /* actions */
  const act = async (id: number, fn: () => Promise<any>) => {
    setBusy(id);
    try { await fn(); fetchBls(); } finally { setBusy(null); }
  };

  const confirmAnnul = async () => {
    if (!popup) return;
    setPopBusy(true);
    try {
      await api.post(`/api/delivery/my-livraisons/${popup}/annuler/`, { raison, motif });
      setPopup(null); setMotif(""); setRaison("annule");
      fetchBls();
    } finally { setPopBusy(false); }
  };

  /* filters */
  const filteredBls = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return bls;
    return bls.filter(d => [d.ref_bl, d.commande_ref, d.client, d.zone_nom]
      .filter(Boolean).some(v => String(v).toLowerCase().includes(q)));
  }, [bls, search]);

  const filteredDels = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return dels;
    return dels.filter(d => [d.commande_code, d.fournisseur_nom, d.depot_nom, d.livreur_nom]
      .filter(Boolean).some(v => String(v).toLowerCase().includes(q)));
  }, [dels, search]);

  /* stats */
  const clientStats = {
    total:     bls.length,
    attente:   bls.filter(d => d.status === "en_attente").length,
    en_route:  bls.filter(d => d.status === "en_route").length,
    livres:    bls.filter(d => d.status === "livre").length,
  };
  const fourStats = {
    total:    dels.length,
    attente:  dels.filter(d => d.statut === "en_attente").length,
    en_route: dels.filter(d => ["en_cours", "en_route"].includes(d.statut)).length,
    livres:   dels.filter(d => d.statut === "livre").length,
  };
  const stats = tab === "clients" ? clientStats : fourStats;

  return (
    <div className="space-y-6 pb-4">

      {/* HEADER */}
      <div className="flex items-end justify-between">
        

        {/* tabs */}
        <div className={`flex items-center gap-1 p-1 rounded-xl ${
          dark ? "bg-[#1a1a1a] border border-white/[0.07]"
               : "bg-white border border-black/[0.06] shadow-sm"
        }`}>
          {(["clients", "fournisseurs"] as const).map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-4 py-2 rounded-lg text-[13px] font-semibold transition-all ${
                tab === t ? "bg-[#FFD600] text-black shadow-sm" : txtSub
              }`}>
              {t === "clients" ? "Bons clients" : "Bons fournisseurs"}
            </button>
          ))}
        </div>
      </div>

      {/* KPI CARDS */}
      <div className="grid grid-cols-4 gap-3">
        <KpiCard icon={Truck}       label="Total"      value={stats.total}    accent dark={dark} />
        <KpiCard icon={Clock}       label="En attente" value={stats.attente}  sub="En attente de prise en charge" dark={dark} />
        <KpiCard icon={Truck}       label="En route"   value={stats.en_route} sub="En cours de livraison" dark={dark} />
        <KpiCard icon={CheckCircle} label="Livrés"     value={stats.livres}   sub="Livraisons confirmées" dark={dark} />
      </div>

      {/* TABLE CARD */}
      <Card dark={dark}>
        {/* toolbar */}
        <div className={`flex items-center justify-between px-5 py-4 border-b ${divider}`}>
          <p style={U} className={`text-[15px] ${txtMain}`}>
            {tab === "clients" ? "Bons de livraison clients" : "Livraisons fournisseurs"}
          </p>
          <div className="relative w-[280px]">
            <Search size={14} className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${txtMut}`} />
            <input
              value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Rechercher..."
              className={`w-full h-9 pl-9 pr-3 rounded-xl border text-[13px] outline-none ${
                dark ? "bg-[#111] border-white/[0.07] text-white placeholder:text-white/30"
                     : "bg-[#fafafa] border-black/[0.06] text-[#111] placeholder:text-black/30"
              }`}
            />
          </div>
        </div>

        {/* table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px]">
            <thead>
              <tr className={`${thBg} border-b ${divider}`}>
                {(tab === "clients"
                  ? ["Référence", "Client", "Zone", "Montant", "Statut", "Action"]
                  : ["Commande", "Fournisseur", "Dépôt", "Livreur", "Frais", "Date", "Statut", ""]
                ).map(h => (
                  <th key={h} className={`text-left px-5 py-3.5 text-[10px] uppercase tracking-[0.15em] font-semibold ${txtMut}`}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {tab === "clients" ? (
                blLoading ? (
                  <tr><td colSpan={6} className="py-16 text-center">
                    <div className="w-7 h-7 border-2 border-[#FFD600] border-t-transparent rounded-full animate-spin mx-auto" />
                  </td></tr>
                ) : blError ? (
                  <tr><td colSpan={6} className="py-16 text-center">
                    <div className={`flex items-center justify-center gap-2 text-[#E24B4A]`}>
                      <AlertTriangle size={15} /><span className="text-[13px]">{blError}</span>
                    </div>
                  </td></tr>
                ) : filteredBls.length === 0 ? (
                  <tr><td colSpan={6} className="py-16 text-center">
                    <div className={`flex items-center justify-center gap-2 ${txtMut}`}>
                      <Package size={15} /><span className="text-[13px]">Aucun bon trouvé</span>
                    </div>
                  </td></tr>
                ) : filteredBls.map((d, i) => (
                  <motion.tr key={d.id ?? i}
                    initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.02 }}
                    className={`border-b ${divider} ${rowHov} transition-colors`}>
                    <td className="px-5 py-4">
                      <p style={U} className={`text-[13px] ${txtMain}`}>{d.ref_bl ?? "—"}</p>
                      <p className={`text-[11px] mt-1 ${txtMut}`}>{d.commande_ref ?? ""}</p>
                    </td>
                    <td className="px-5 py-4">
                      <p className={`text-[13px] font-medium ${txtMain}`}>{d.client ?? "—"}</p>
                    </td>
                    <td className="px-5 py-4">
                      <p className={`text-[13px] ${txtSub}`}>{d.zone_nom ?? "—"}</p>
                    </td>
                    <td className="px-5 py-4">
                      <p style={U} className={`text-[13px] ${txtMain}`}>{fmtDT(d.montant_a_encaisser ?? 0)}</p>
                      {Array.isArray(d.lignes) && d.lignes.length > 0 && (
                        <div className={`mt-1.5 space-y-0.5`}>
                          {d.lignes.map((l: any, li: number) => (
                            <p key={li} className={`text-[11px] ${txtMut}`}>
                              {l.produit} &times; {l.quantite}
                            </p>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-4"><Pill s={d.status ?? "en_attente"} /></td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        {d.status === "en_attente" && (
                          <button disabled={busy === d.id}
                            onClick={() => act(d.id, () => api.post(`/api/delivery/my-livraisons/${d.id}/prendre_en_charge/`))}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-[#fb923c]/10 text-[#fb923c] hover:bg-[#fb923c]/20 transition disabled:opacity-40">
                            <Package size={11} /> Prendre en charge
                          </button>
                        )}
                        {d.status === "charge" && (
                          <button disabled={busy === d.id}
                            onClick={() => act(d.id, () => api.post(`/api/delivery/my-livraisons/${d.id}/set_status/`, { status: "en_route" }))}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-[#7c3aed]/10 text-[#7c3aed] hover:bg-[#7c3aed]/20 transition disabled:opacity-40">
                            <Play size={11} /> Démarrer livraison
                          </button>
                        )}
                        {d.status === "en_route" && (<>
                          <button disabled={busy === d.id}
                            onClick={() => act(d.id, () => api.post(`/api/delivery/my-livraisons/${d.id}/set_status/`, { status: "livre" }))}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-[#22c55e]/10 text-[#22c55e] hover:bg-[#22c55e]/20 transition disabled:opacity-40">
                            <CheckCircle size={11} /> Livré{d.mode_paiement === "livraison" && " + Paiement"}
                          </button>
                          <button disabled={busy === d.id}
                            onClick={() => { setPopup(d.id); setRaison("annule"); setMotif(""); }}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-[#E24B4A]/10 text-[#E24B4A] hover:bg-[#E24B4A]/20 transition disabled:opacity-40">
                            <X size={11} /> Annuler
                          </button>
                        </>)}
                      </div>
                    </td>
                  </motion.tr>
                ))
              ) : (
                delLoading ? (
                  <tr><td colSpan={8} className="py-16 text-center">
                    <div className="w-7 h-7 border-2 border-[#FFD600] border-t-transparent rounded-full animate-spin mx-auto" />
                  </td></tr>
                ) : delError ? (
                  <tr><td colSpan={8} className="py-16 text-center">
                    <div className="flex items-center justify-center gap-2 text-[#E24B4A]">
                      <AlertTriangle size={15} /><span className="text-[13px]">Impossible de charger</span>
                    </div>
                  </td></tr>
                ) : filteredDels.length === 0 ? (
                  <tr><td colSpan={8} className="py-16 text-center">
                    <div className={`flex items-center justify-center gap-2 ${txtMut}`}>
                      <Package size={15} /><span className="text-[13px]">Aucune livraison trouvée</span>
                    </div>
                  </td></tr>
                ) : filteredDels.map((d, i) => (
                  <motion.tr key={d.id ?? i}
                    initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.02 }}
                    className={`border-b ${divider} ${rowHov} transition-colors`}>
                    <td className="px-5 py-4"><p style={U} className={`text-[13px] ${txtMain}`}>{d.commande_code ?? "—"}</p></td>
                    <td className="px-5 py-4"><p className={`text-[13px] font-medium ${txtMain}`}>{d.fournisseur_nom ?? "—"}</p></td>
                    <td className="px-5 py-4"><p className={`text-[13px] ${txtSub}`}>{d.depot_nom ?? "—"}</p></td>
                    <td className="px-5 py-4"><p className={`text-[13px] ${txtSub}`}>{d.livreur_nom ?? "Non assigné"}</p></td>
                    <td className="px-5 py-4"><p style={U} className={`text-[13px] ${txtMain}`}>{fmtDT(d.frais_livraison ?? 0)}</p></td>
                    <td className="px-5 py-4"><p className={`text-[12px] ${txtMut}`}>{d.date_livraison ? new Date(d.date_livraison).toLocaleDateString("fr-FR") : "—"}</p></td>
                    <td className="px-5 py-4"><Pill s={d.statut ?? "en_attente"} /></td>
                    <td className="px-5 py-4"><ChevronRight size={15} className={txtMut} /></td>
                  </motion.tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* ANNULATION POPUP */}
      <AnimatePresence>
        {popup !== null && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm px-4"
            onClick={() => setPopup(null)}>
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }} onClick={e => e.stopPropagation()}
              className={`w-full max-w-md rounded-2xl p-6 ${
                dark ? "bg-[#1a1a1a] border border-white/[0.07]"
                     : "bg-white border border-black/[0.06] shadow-xl"
              }`}>

              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#E24B4A]/10 flex items-center justify-center">
                    <X size={16} className="text-[#E24B4A]" />
                  </div>
                  <p style={U} className={`text-[16px] ${txtMain}`}>Motif d&apos;annulation</p>
                </div>
                <button onClick={() => setPopup(null)}
                  className={`w-8 h-8 rounded-full flex items-center justify-center ${dark ? "hover:bg-white/10" : "hover:bg-black/5"}`}>
                  <X size={14} className={txtMut} />
                </button>
              </div>

              <div className="space-y-2 mb-4">
                {RAISONS.map(r => (
                  <button key={r.value} onClick={() => setRaison(r.value)}
                    className={`w-full text-left px-4 py-3 rounded-xl text-[13px] font-medium border transition ${
                      raison === r.value
                        ? "border-[#E24B4A] bg-[#E24B4A]/8 text-[#E24B4A]"
                        : dark ? "border-white/[0.07] text-white/70 hover:bg-white/[0.04]"
                               : "border-black/[0.06] text-[#555] hover:bg-[#fafafa]"
                    }`}>
                    {r.label}
                    {r.value === "casse" && (
                      <span className="ml-2 text-[10px] text-[#f59e0b] font-semibold">⚠️ Stock mis à jour</span>
                    )}
                  </button>
                ))}
              </div>

              <textarea value={motif} onChange={e => setMotif(e.target.value)}
                placeholder="Détails supplémentaires (optionnel)..." rows={3}
                className={`w-full px-4 py-3 rounded-xl border text-[13px] outline-none resize-none mb-4 ${
                  dark ? "bg-[#111] border-white/[0.07] text-white placeholder:text-white/30"
                       : "bg-[#fafafa] border-black/[0.06] text-[#111] placeholder:text-black/30"
                }`} />

              <div className="flex gap-3">
                <button onClick={() => setPopup(null)}
                  className={`flex-1 h-11 rounded-xl text-[13px] font-semibold border transition ${
                    dark ? "border-white/[0.07] text-white/60 hover:bg-white/[0.04]"
                         : "border-black/[0.06] text-[#555] hover:bg-[#fafafa]"
                  }`}>
                  Retour
                </button>
                <button disabled={popBusy} onClick={confirmAnnul}
                  className="flex-1 h-11 rounded-xl text-[13px] font-semibold bg-[#E24B4A] text-white hover:bg-[#c0392b] transition disabled:opacity-50">
                  {popBusy ? "En cours..." : "Confirmer"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
