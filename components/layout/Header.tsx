"use client";

import { usePathname, useRouter } from "next/navigation";
import { ChevronRight, Sun, Moon, Search } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useCurrentUser } from "@/hooks/useAuth";

const pages: Record<string, { title: string; sub: string; crumbs?: string[] }> = {
  "/dashboard":                        { title: "Dashboard",      sub: "Vue d'ensemble de votre gestion de stock"   },
  "/dashboard/warehouses":             { title: "Entrepôts",      sub: "Gestion des entrepôts",        crumbs: ["Logistique"] },
  "/dashboard/stock":                  { title: "Stock",          sub: "Suivi des niveaux de stock",   crumbs: ["Logistique"] },
  "/dashboard/transfers":              { title: "Transferts",     sub: "Transferts internes",          crumbs: ["Logistique"] },
  "/dashboard/purchases":              { title: "Commandes",      sub: "Commandes fournisseurs",       crumbs: ["Achats"]     },
  "/dashboard/purchases/receptions":   { title: "Réceptions",     sub: "Réceptions et achats",         crumbs: ["Achats"]     },
  "/dashboard/purchases/fournisseurs": { title: "Fournisseurs",   sub: "Gestion des fournisseurs",     crumbs: ["Achats"]     },
  "/dashboard/purchases/paiements":    { title: "Paiements",      sub: "Suivi des paiements",          crumbs: ["Achats"]     },
  "/dashboard/purchases/livraisons":   { title: "Livraisons",     sub: "Suivi des livraisons",         crumbs: ["Achats"]     },
  "/dashboard/reports":                { title: "BI & Analytics", sub: "Rapports et tableaux de bord", crumbs: ["Rapports"]   },
};

const SUGGESTIONS = [
  { label: "Dashboard",      href: "/dashboard",                        icon: "📊", category: "Page"     },
  { label: "Entrepôts",      href: "/dashboard/warehouses",             icon: "🏭", category: "Page"     },
  { label: "Stock",          href: "/dashboard/stock",                  icon: "📦", category: "Page"     },
  { label: "Transferts",     href: "/dashboard/transfers",              icon: "🔄", category: "Page"     },
  { label: "Commandes",      href: "/dashboard/purchases",              icon: "🛒", category: "Achats"   },
  { label: "Réceptions",     href: "/dashboard/purchases/receptions",   icon: "📋", category: "Achats"   },
  { label: "Fournisseurs",   href: "/dashboard/purchases/fournisseurs", icon: "👥", category: "Achats"   },
  { label: "Paiements",      href: "/dashboard/purchases/paiements",    icon: "💳", category: "Achats"   },
  { label: "Livraisons",     href: "/dashboard/purchases/livraisons",   icon: "🚚", category: "Achats"   },
  { label: "BI & Analytics", href: "/dashboard/reports",                icon: "📈", category: "Rapports" },
];

interface HeaderProps {
  dark?: boolean;
  onToggle?: () => void;
}

export default function Header({ dark = false, onToggle }: HeaderProps) {
  const pathname  = usePathname();
  const router    = useRouter();
  const page      = pages[pathname] ?? { title: "StockFlow", sub: "" };
  const { data: user } = useCurrentUser();

  const [search,    setSearch]    = useState("");
  const [focus,     setFocus]     = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);

  const filtered = search.trim().length > 0
    ? SUGGESTIONS.filter(s =>
        s.label.toLowerCase().includes(search.toLowerCase()) ||
        s.category.toLowerCase().includes(search.toLowerCase())
      )
    : SUGGESTIONS;

  const showDrop = focus;

  const initials = user
    ? `${(user.prenom?.[0] ?? "").toUpperCase()}${(user.nom?.[0] ?? "").toUpperCase()}`
    : "??";
  const name = user ? `${user.prenom} ${user.nom}` : "—";

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "/" && document.activeElement !== inputRef.current) {
        e.preventDefault();
        inputRef.current?.focus();
      }
      if (e.key === "Escape") {
        inputRef.current?.blur();
        setSearch("");
        setFocus(false);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!showDrop) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setActiveIdx(i => Math.min(i + 1, filtered.length - 1)); }
    if (e.key === "ArrowUp")   { e.preventDefault(); setActiveIdx(i => Math.max(i - 1, -1)); }
    if (e.key === "Enter" && activeIdx >= 0) {
      router.push(filtered[activeIdx].href);
      setSearch(""); setFocus(false); inputRef.current?.blur();
    }
  };

  const handleSelect = (href: string) => {
    router.push(href);
    setSearch(""); setFocus(false); inputRef.current?.blur();
  };

  /* ── tokens ── */
  const headerBg   = dark ? "bg-[#0f0f0f] border-b border-white/[0.06]" : "bg-[#FCFCFC] border-b border-black/[0.06]";
  const titleCls   = dark ? "text-white"    : "text-[#111]";
  const subCls     = dark ? "text-white/35" : "text-black/40";
  const crumbsCls  = dark ? "text-white/30" : "text-black/35";
  const iconDim    = dark ? "text-white/25" : "text-black/20";
  const dropBg     = dark ? "bg-[#1a1a1a] border border-white/[0.10] shadow-[0_20px_60px_rgba(0,0,0,0.6)]"
                          : "bg-white border border-black/[0.08] shadow-[0_20px_60px_rgba(0,0,0,0.12)]";
  const divHr      = dark ? "border-white/[0.07]" : "border-black/[0.06]";
  const itemHov    = dark ? "hover:bg-white/[0.05]" : "hover:bg-[#FFFDF0]";
  const catCls     = dark ? "text-white/25" : "text-black/30";

  return (
    <header className={`flex items-center gap-5 px-6 py-3 ${headerBg}`}>

      {/* ── Title ── */}
      <div className="min-w-0">
        {page.crumbs && (
          <div className="flex items-center gap-1 mb-1">
            {page.crumbs.map(c => (
              <span key={c} className={`flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.12em] ${crumbsCls}`}>
                {c}
                <ChevronRight size={10} className={iconDim} />
              </span>
            ))}
          </div>
        )}
        <h1 className={`text-[20px] font-black leading-tight ${titleCls}`}>{page.title}</h1>
        <p className={`text-[11px] ${subCls}`}>{page.sub}</p>
      </div>

      <div className="flex-1" />

      {/* ── Search ── */}
      <div className="relative flex-shrink-0">
        <motion.div
          animate={{ width: focus ? 360 : 260 }}
          transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
          className={`relative rounded-xl border transition-all duration-200 ${
            focus
              ? dark ? "shadow-[0_0_0_2px_#FFD600] bg-[#1e1e1e]" : "shadow-[0_0_0_2px_#FFD600] bg-white"
              : dark ? "bg-[#1a1a1a] border-white/[0.08] hover:bg-[#222]" : "bg-white border-black/[0.06] hover:bg-[#fafafa]"
          }`}
        >
          <Search size={14} className={`absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none transition-colors ${
            focus ? "text-[#FFD600]" : dark ? "text-white/40" : "text-black/35"
          }`} />
          <input
            ref={inputRef}
            value={search}
            onChange={e => { setSearch(e.target.value); setActiveIdx(-1); }}
            onFocus={() => setFocus(true)}
            onBlur={() => setTimeout(() => { setFocus(false); setActiveIdx(-1); }, 200)}
            onKeyDown={handleKeyDown}
            placeholder="Rechercher..."
            className={`w-full pl-10 pr-10 py-2.5 rounded-xl text-[13px] font-medium outline-none bg-transparent transition-colors ${
              dark ? "text-white placeholder:text-white/35" : "text-[#111] placeholder:text-black/35"
            }`}
          />
          <AnimatePresence mode="wait">
            {search ? (
              <motion.button key="clear"
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.6 }}
                transition={{ duration: 0.1 }}
                onClick={() => { setSearch(""); inputRef.current?.focus(); }}
                className={`absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-black transition-colors ${
                  dark ? "bg-white/20 text-white hover:bg-white/30" : "bg-black/10 text-black/60 hover:bg-black/20"
                }`}>✕</motion.button>
            ) : (
              <motion.div key="kbd"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                <kbd className={`text-[10px] font-mono px-1.5 py-0.5 rounded-md border ${
                  dark ? "bg-[#2a2a2a] border-white/20 text-white/50" : "bg-[#f5f5f5] border-black/15 text-black/40"
                }`}>/</kbd>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* ── Dropdown ── */}
        <AnimatePresence>
          {showDrop && (
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.97 }}
              transition={{ duration: 0.15 }}
              className={`absolute top-full left-0 right-0 mt-2 rounded-2xl overflow-hidden z-50 ${dropBg}`}
            >
              {/* Header */}
              <div className={`px-4 py-2.5 border-b flex items-center justify-between ${divHr}`}>
                <p className={`text-[10px] font-bold uppercase tracking-[0.12em] ${catCls}`}>
                  {search ? `${filtered.length} résultat${filtered.length > 1 ? "s" : ""}` : "Navigation rapide"}
                </p>
                <kbd className={`text-[9px] font-mono px-1.5 py-0.5 rounded border ${
                  dark ? "bg-[#252525] border-white/15 text-white/30" : "bg-[#f5f5f5] border-black/10 text-black/30"
                }`}>Esc</kbd>
              </div>

              {/* Items */}
              <div className="py-1.5 max-h-[320px] overflow-y-auto">
                {filtered.length === 0 ? (
                  <div className={`px-4 py-6 text-center text-[12px] ${catCls}`}>
                    Aucun résultat pour &ldquo;{search}&rdquo;
                  </div>
                ) : filtered.map((item, idx) => (
                  <button key={item.href}
                    onMouseDown={() => handleSelect(item.href)}
                    onMouseEnter={() => setActiveIdx(idx)}
                    className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition-all ${
                      idx === activeIdx
                        ? dark ? "bg-[#FFD600]/10" : "bg-[#FFD600]/8"
                        : itemHov
                    }`}
                  >
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-[14px] flex-shrink-0 transition-colors ${
                      idx === activeIdx ? "bg-[#FFD600] shadow-sm" : dark ? "bg-white/[0.07]" : "bg-[#FFD600]/10"
                    }`}>
                      {item.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-[13px] font-semibold leading-none ${
                        idx === activeIdx ? "text-[#FFD600]" : dark ? "text-white" : "text-[#111]"
                      }`}>
                        {search
                          ? item.label.split(new RegExp(`(${search})`, "gi")).map((part, i) =>
                              part.toLowerCase() === search.toLowerCase()
                                ? <mark key={i} className="bg-[#FFD600]/25 text-[#FFD600] rounded px-0.5 not-italic font-bold">{part}</mark>
                                : part
                            )
                          : item.label
                        }
                      </p>
                      <p className={`text-[10px] mt-0.5 ${catCls}`}>{item.category}</p>
                    </div>
                    <ChevronRight size={13} className={`flex-shrink-0 ${
                      idx === activeIdx ? "text-[#FFD600]" : dark ? "text-white/20" : "text-black/20"
                    }`} />
                  </button>
                ))}
              </div>

              {/* Footer */}
              <div className={`px-4 py-2 border-t flex items-center gap-4 ${divHr}`}>
                {[["↑↓","naviguer"],["↵","ouvrir"],["/","rechercher"]].map(([key, label]) => (
                  <span key={key} className={`flex items-center gap-1.5 text-[10px] ${catCls}`}>
                    <kbd className={`font-mono px-1.5 py-0.5 rounded border text-[9px] ${
                      dark ? "bg-[#252525] border-white/15" : "bg-[#f5f5f5] border-black/10"
                    }`}>{key}</kbd>
                    {label}
                  </span>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ── Actions ── */}
      <div className="flex items-center gap-3">
        <button onClick={onToggle}
          className={`w-9 h-9 rounded-xl flex items-center justify-center border transition ${
            dark ? "bg-[#1a1a1a] border-white/[0.08] hover:bg-[#222]" : "bg-white border-black/[0.06] hover:bg-black/[0.03]"
          }`}>
          {dark ? <Sun size={16} className="text-[#FFD600]" /> : <Moon size={16} className="text-black/60" />}
        </button>

        <div className={`flex items-center gap-2 px-2 py-1 rounded-xl cursor-pointer ${
          dark ? "hover:bg-white/[0.05]" : "hover:bg-black/[0.03]"
        }`}>
          <div className="w-8 h-8 bg-[#FFD600] rounded-lg flex items-center justify-center text-black text-[11px] font-black">
            {initials}
          </div>
          <div>
            <p className={`text-[12px] font-bold leading-none ${titleCls}`}>{name}</p>
            <p className={`text-[10px] ${subCls}`}>{user?.role_display ?? user?.role ?? "—"}</p>
          </div>
        </div>
      </div>

    </header>
  );
}