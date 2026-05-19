"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Truck, LogOut, Sun, Moon, Settings, Menu } from "lucide-react";
import { useState } from "react";
import { useDarkMode, toggleDarkMode } from "@/hooks/useDarkMode";
import { useCurrentUser, useLogout } from "@/hooks/useAuth";

export default function LivreurLayout({ children }: { children: React.ReactNode }) {
  const dark = useDarkMode();
  const { data: user } = useCurrentUser();
  const logout = useLogout();
  const [open, setOpen] = useState(true);

  const initiales = user
    ? `${(user.prenom?.[0] ?? "").toUpperCase()}${(user.nom?.[0] ?? "").toUpperCase()}`
    : "??";
  const displayName = user ? `${user.prenom} ${user.nom}` : "—";

  /* tokens */
  const sidebarBg = dark
    ? "bg-[#0B0B0B] border-r border-white/[0.05]"
    : "bg-[#FCFCFC] border-r border-black/[0.06]";
  const headerBg = dark
    ? "bg-[#0f0f0f] border-b border-white/[0.06]"
    : "bg-[#FCFCFC] border-b border-black/[0.06]";
  const divColor  = dark ? "bg-white/[0.06]"  : "bg-black/[0.06]";
  const menuBtn   = dark ? "text-white/40 hover:text-white hover:bg-white/[0.07]" : "text-black/40 hover:text-black hover:bg-black/[0.05]";
  const iconBtn   = dark ? "text-white/40 hover:text-[#FFD600] hover:bg-[#FFD600]/10" : "text-black/40 hover:text-[#FFD600] hover:bg-[#FFD600]/10";
  const logoutBtn = dark ? "text-white/40 hover:text-red-500 hover:bg-red-500/10" : "text-black/40 hover:text-red-500 hover:bg-red-500/10";
  const txtMain   = dark ? "text-white"    : "text-[#111]";
  const txtSub    = dark ? "text-white/40" : "text-black/40";
  const navActive = "bg-[#FFD600]/12 text-[#FFD600] border border-[#FFD600]/15 shadow-[0_0_18px_rgba(255,214,0,0.08)]";

  return (
    <div className={`flex h-screen overflow-hidden ${dark ? "bg-[#0f0f0f]" : "bg-[#FAFAFA]"}`}>

      {/* ── SIDEBAR ── */}
      <motion.aside
        animate={{ width: open ? 255 : 72 }}
        transition={{ duration: 0.3 }}
        className={`h-screen flex flex-col overflow-hidden flex-shrink-0 ${sidebarBg}`}
      >
        {/* logo */}
        <div className="flex items-center gap-3 px-4 pt-5 pb-4">
          <button onClick={() => setOpen(o => !o)}
            className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${menuBtn}`}>
            <Menu size={18} />
          </button>
          <AnimatePresence>
            {open && (
              <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className={`text-[20px] font-black ${txtMain}`}>
                Stock<span className="text-[#FFD600]">Flow</span>
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        <div className={`mx-4 h-px ${divColor}`} />

        {/* nav — single link */}
        <nav className="flex-1 px-3 py-4">
          {open && (
            <p className="px-3 mb-3 text-[10px] uppercase tracking-[0.18em] font-bold text-white/25">
              LIVRAISONS
            </p>
          )}
          <div className={`flex items-center gap-3 rounded-2xl px-3 py-3 cursor-pointer ${navActive} ${!open ? "justify-center" : ""}`}>
            <Truck size={17} strokeWidth={2.5} className="text-[#FFD600] flex-shrink-0" />
            {open && <span className="text-[14px] font-semibold text-[#FFD600]">Mes livraisons</span>}
          </div>
        </nav>

        <div className={`mx-4 h-px ${divColor}`} />

        {/* user */}
        <div className="p-3">
          <div className={`flex items-center gap-3 rounded-xl px-2 py-2 ${dark ? "hover:bg-white/[0.05]" : "hover:bg-black/[0.03]"} cursor-pointer transition-colors`}>
            <div className="relative flex-shrink-0">
              <div className="w-9 h-9 bg-[#FFD600] rounded-lg flex items-center justify-center font-black text-black text-[11px]">
                {initiales}
              </div>
              <div className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#22c55e] border-2 ${dark ? "border-[#0B0B0B]" : "border-[#FCFCFC]"}`} />
            </div>
            {open && (
              <div className="flex-1 min-w-0">
                <p className={`text-[12px] font-bold truncate leading-none ${txtMain}`}>{displayName}</p>
                <p className={`text-[10px] mt-0.5 ${txtSub}`}>Livreur</p>
              </div>
            )}
          </div>

          <div className={`flex items-center mt-2 px-1 ${open ? "justify-around" : "justify-center flex-col gap-1"}`}>
            <button onClick={toggleDarkMode} title="Thème"
              className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all ${iconBtn}`}>
              {dark ? <Sun size={16} className="text-[#FFD600]" /> : <Moon size={16} />}
            </button>
            <button title="Paramètres"
              className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all ${menuBtn}`}>
              <Settings size={16} />
            </button>
            <button onClick={() => logout.mutate()} disabled={logout.isPending} title="Déconnexion"
              className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all ${logoutBtn}`}>
              {logout.isPending
                ? <span className="w-4 h-4 border-2 border-red-500 border-t-transparent rounded-full animate-spin" />
                : <LogOut size={16} />}
            </button>
          </div>
        </div>
      </motion.aside>

      {/* ── MAIN ── */}
      <div className="flex-1 flex flex-col overflow-hidden">

        {/* HEADER */}
        <header className={`flex items-center gap-4 px-6 py-3 flex-shrink-0 ${headerBg}`}>
          <div>
            <p className={`text-[11px] font-semibold uppercase tracking-[0.15em] ${txtSub}`}>Espace livreur</p>
            <h1 className={`text-[20px] font-black leading-tight ${txtMain}`}>
              Bonjour, {user?.prenom ?? "—"} 👋
            </h1>
          </div>
          <div className="flex-1" />
          <div className={`flex items-center gap-2 px-2 py-1 rounded-xl ${dark ? "hover:bg-white/[0.05]" : "hover:bg-black/[0.03]"} cursor-pointer`}>
            <div className="w-8 h-8 bg-[#FFD600] rounded-lg flex items-center justify-center text-black text-[11px] font-black">
              {initiales}
            </div>
            <div>
              <p className={`text-[12px] font-bold leading-none ${txtMain}`}>{displayName}</p>
              <p className={`text-[10px] ${txtSub}`}>Livreur</p>
            </div>
          </div>
          <button onClick={toggleDarkMode}
            className={`w-9 h-9 rounded-xl flex items-center justify-center border transition ${dark ? "bg-[#1a1a1a] border-white/[0.08] hover:bg-[#222]" : "bg-white border-black/[0.06] hover:bg-black/[0.03]"}`}>
            {dark ? <Sun size={16} className="text-[#FFD600]" /> : <Moon size={16} className="text-black/60" />}
          </button>
        </header>

        <main className="flex-1 overflow-y-auto p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
