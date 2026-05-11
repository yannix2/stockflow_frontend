"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";
import { ShoppingCart, Menu, LogOut, Sun, Moon, Package, ChevronRight } from "lucide-react";
import { useDarkMode } from "@/hooks/useDarkMode";
import { useCurrentUser, useLogout } from "@/hooks/useAuth";

const NAV_ITEMS = [
  { label: "Mes commandes", href: "/fournisseur/fournisseur", icon: ShoppingCart },
];

const PAGES: Record<string, { title: string; sub: string }> = {
  "/fournisseur/fournisseur":           { title: "Mes commandes", sub: "Vue d'ensemble de vos commandes" },
  "/fournisseur/fournisseur/commandes": { title: "Mes commandes", sub: "Liste complète de vos commandes" },
};

export default function FournisseurLayout({ children }: { children: React.ReactNode }) {
  const pathname        = usePathname();
  const dark            = useDarkMode();
  const [open, setOpen] = useState(true);
  const logout          = useLogout();
  const { data: user }  = useCurrentUser();

  function toggleDark() {
    document.documentElement.classList.toggle("dark");
  }

  const initiales   = user
    ? `${(user.prenom?.[0] ?? "").toUpperCase()}${(user.nom?.[0] ?? "").toUpperCase()}`
    : "??";
  const displayName = user ? `${user.prenom} ${user.nom}` : "—";

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");

  const pageKey  = Object.keys(PAGES).find(k => pathname === k || pathname.startsWith(k + "/")) ?? "";
  const pageInfo = PAGES[pageKey] ?? { title: "StockFlow", sub: "Espace Fournisseur" };

  /* ── tokens ── */
  const sidebarBg = dark ? "bg-[#0B0B0B] border-r border-white/[0.05]"  : "bg-[#FCFCFC] border-r border-black/[0.06]";
  const logoTxt   = dark ? "text-white"   : "text-[#111]";
  const menuBtn   = dark ? "text-white/40 hover:text-white hover:bg-white/[0.07]" : "text-black/40 hover:text-black hover:bg-black/[0.05]";
  const divColor  = dark ? "bg-white/[0.06]" : "bg-black/[0.06]";
  const sectionLbl= dark ? "text-white/25"   : "text-black/35";
  const navInact  = dark ? "text-white/70 hover:text-white hover:bg-white/[0.05]" : "text-black/70 hover:text-black hover:bg-black/[0.04]";
  const navIcon   = dark ? "text-white/50"   : "text-black/55";
  const userNm    = dark ? "text-white"      : "text-[#111]";
  const userRl    = dark ? "text-white/40"   : "text-black/40";
  const iconBtn   = dark ? "text-white/40 hover:text-[#FFD600] hover:bg-[#FFD600]/10" : "text-black/40 hover:text-[#FFD600] hover:bg-[#FFD600]/10";
  const userHov   = dark ? "hover:bg-white/[0.05]" : "hover:bg-black/[0.03]";
  const hdrBg     = dark ? "bg-[#0B0B0B] border-b border-white/[0.05]" : "bg-[#FCFCFC] border-b border-black/[0.06]";
  const titleCls  = dark ? "text-white"   : "text-[#111]";
  const subCls    = dark ? "text-white/35" : "text-black/40";
  const btnG      = dark
    ? "bg-[#1a1a1a] border border-white/[0.08] hover:bg-[#222] text-white/50"
    : "bg-white border border-black/[0.06] hover:bg-black/[0.03] text-black/50";

  /* fond page — appliqué partout */
  const pageBg = dark ? "bg-[#0f0f0f]" : "bg-[#FAFAFA]";

  return (
    <div className={`flex h-screen overflow-hidden ${pageBg}`}>

      {/* ── Sidebar ── */}
      <motion.aside
        animate={{ width: open ? 220 : 64 }}
        transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
        className={`flex flex-col flex-shrink-0 h-full overflow-hidden transition-colors duration-300 ${sidebarBg}`}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 px-4 pt-5 pb-4 min-h-[68px] overflow-hidden">
          <button
            onClick={() => setOpen(o => !o)}
            className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 transition-colors ${menuBtn}`}
          >
            <Menu size={18} strokeWidth={2} />
          </button>
          <AnimatePresence>
            {open && (
              <motion.div
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
                transition={{ duration: 0.18 }}
                className="flex items-center gap-2 overflow-hidden"
              >
                <div className="w-7 h-7 bg-[#FFD600] rounded-lg flex items-center justify-center flex-shrink-0">
                  <Package size={13} className="text-black" />
                </div>
                <span className={`font-black text-[16px] tracking-tight leading-none whitespace-nowrap ${logoTxt}`}>
                  Stock<span className="text-[#FFD600]">Flow</span>
                </span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className={`mx-3 h-px ${divColor} mb-1`} />

        {/* Badge fournisseur */}
        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="px-3 mb-3"
            >
              <div className={`px-3 py-1.5 rounded-lg border ${
                dark ? "bg-[#FFD600]/8 border-[#FFD600]/15" : "bg-[#FFFBE6] border-[#FFD600]/20"
              }`}>
                <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#c49a00]">
                  Espace Fournisseur
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto overflow-x-hidden px-2 py-2">
          <AnimatePresence>
            {open && (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className={`text-[10px] font-bold uppercase tracking-[0.18em] px-3 mb-2 ${sectionLbl}`}
              >
                MES ACHATS
              </motion.p>
            )}
          </AnimatePresence>
          {!open && <div className={`h-px ${divColor} mx-2 mb-2`} />}

          <div className="space-y-[2px]">
            {NAV_ITEMS.map(({ label, href, icon: Icon }) => {
              const active = isActive(href);
              return (
                <Link key={href} href={href}>
                  <motion.div
                    whileHover={{ x: active ? 0 : 2 }}
                    transition={{ duration: 0.12 }}
                    title={!open ? label : undefined}
                    className={`flex items-center gap-3 rounded-xl text-[13px] font-medium transition-all duration-150 cursor-pointer ${
                      open ? "px-3 py-2.5" : "py-2.5 justify-center"
                    } ${
                      active
                        ? "bg-[#FFD600]/12 text-[#FFD600] border border-[#FFD600]/15 shadow-[0_0_18px_rgba(255,214,0,0.08)]"
                        : navInact
                    }`}
                  >
                    <Icon
                      size={15}
                      className={active ? "text-[#FFD600] flex-shrink-0" : `${navIcon} flex-shrink-0`}
                      strokeWidth={active ? 2.5 : 1.8}
                    />
                    <AnimatePresence>
                      {open && (
                        <motion.span
                          initial={{ opacity: 0, width: 0 }}
                          animate={{ opacity: 1, width: "auto" }}
                          exit={{ opacity: 0, width: 0 }}
                          transition={{ duration: 0.18 }}
                          className="flex-1 leading-none whitespace-nowrap overflow-hidden"
                        >
                          {label}
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </motion.div>
                </Link>
              );
            })}
          </div>
        </nav>

        <div className={`mx-3 h-px ${divColor}`} />

        {/* User */}
        <div className="p-3">
          <div className={`flex items-center gap-2.5 rounded-xl transition-colors cursor-pointer ${userHov} ${
            open ? "px-2.5 py-2.5" : "py-2.5 justify-center"
          }`}>
            <div className="relative flex-shrink-0">
              <div className="w-8 h-8 rounded-xl bg-[#FFD600] flex items-center justify-center text-black text-[11px] font-black">
                {initiales}
              </div>
              <div className={`absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#22c55e] border-2 ${
                dark ? "border-[#0B0B0B]" : "border-[#FCFCFC]"
              }`} />
            </div>
            <AnimatePresence>
              {open && (
                <motion.div
                  initial={{ opacity: 0, width: 0 }}
                  animate={{ opacity: 1, width: "auto" }}
                  exit={{ opacity: 0, width: 0 }}
                  transition={{ duration: 0.18 }}
                  className="flex-1 min-w-0 overflow-hidden"
                >
                  <p className={`text-[12px] font-bold truncate leading-none ${userNm}`}>{displayName}</p>
                  <p className={`text-[10px] mt-0.5 truncate ${userRl}`}>Fournisseur</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Actions */}
          <div className={`flex items-center mt-1 px-1 ${
            open ? "justify-around" : "justify-center flex-col gap-1.5"
          }`}>
            <button
              onClick={toggleDark}
              title={dark ? "Mode clair" : "Mode sombre"}
              className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors ${iconBtn}`}
            >
              {dark ? <Sun size={15} className="text-[#FFD600]" /> : <Moon size={15} />}
            </button>
            <button
              title="Déconnexion"
              onClick={() => logout.mutate()}
              disabled={logout.isPending}
              className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors ${
                dark
                  ? "text-white/30 hover:text-red-500 hover:bg-red-500/10"
                  : "text-black/30 hover:text-red-500 hover:bg-red-500/10"
              }`}
            >
              {logout.isPending
                ? <span className="w-3.5 h-3.5 border-2 border-red-500 border-t-transparent rounded-full animate-spin" />
                : <LogOut size={14} />
              }
            </button>
          </div>
        </div>
      </motion.aside>

      {/* ── Right side ── */}
      <div className={`flex-1 flex flex-col overflow-hidden ${pageBg}`}>

        {/* ── Header ── */}
        <header className={`flex-shrink-0 flex items-center gap-4 px-6 py-3.5 ${hdrBg}`}>
          <div className="min-w-0 flex-shrink-0">
            <div className="flex items-center gap-1.5 mb-0.5">
              <span className={`text-[10px] font-bold uppercase tracking-[0.12em] ${subCls}`}>
                Espace Fournisseur
              </span>
              <ChevronRight size={9} className={subCls} />
            </div>
            <h1 className={`text-[18px] font-black tracking-tight leading-tight ${titleCls}`}>
              {pageInfo.title}
            </h1>
            <p className={`text-[11px] leading-none mt-0.5 ${subCls}`}>{pageInfo.sub}</p>
          </div>

          <div className="flex-1" />

          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              onClick={toggleDark}
              title={dark ? "Mode clair" : "Mode sombre"}
              className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${btnG}`}
            >
              {dark ? <Sun size={16} className="text-[#FFD600]" /> : <Moon size={16} />}
            </button>

            <div className={`w-px h-6 ${dark ? "bg-white/[0.08]" : "bg-black/[0.08]"}`} />

            <div className={`flex items-center gap-2.5 pl-1 pr-3 py-1.5 rounded-xl cursor-pointer transition-colors ${
              dark ? "hover:bg-white/[0.05]" : "hover:bg-black/[0.03]"
            }`}>
              <div className="w-8 h-8 bg-[#FFD600] rounded-lg flex items-center justify-center text-black text-[11px] font-black flex-shrink-0">
                {initiales}
              </div>
              <div className="hidden sm:block min-w-0">
                <p className={`text-[12px] font-bold leading-none truncate max-w-[120px] ${titleCls}`}>
                  {displayName}
                </p>
                <p className={`text-[10px] mt-0.5 truncate max-w-[120px] ${subCls}`}>Fournisseur</p>
              </div>
            </div>

            <button
              title="Déconnexion"
              onClick={() => logout.mutate()}
              disabled={logout.isPending}
              className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${
                dark
                  ? "bg-[#1a1a1a] border border-white/[0.08] hover:bg-red-500/15 text-white/40 hover:text-red-500"
                  : "bg-white border border-black/[0.06] hover:bg-red-500/10 text-black/35 hover:text-red-500"
              }`}
            >
              {logout.isPending
                ? <span className="w-4 h-4 border-2 border-red-500 border-t-transparent rounded-full animate-spin" />
                : <LogOut size={15} />
              }
            </button>
          </div>
        </header>

        {/* ── Main ── */}
        <main className={`flex-1 overflow-y-auto ${pageBg}`}>
          <div className="max-w-5xl mx-auto px-6 py-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}