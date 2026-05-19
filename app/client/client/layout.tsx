"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";
import { useDarkMode } from "@/hooks/useDarkMode";
import { useCurrentUser, useLogout } from "@/hooks/useAuth";
import { ShoppingCart, Menu, LogOut, Sun, Moon, Package } from "lucide-react";

const NAV_ITEMS = [
  { label: "Mes commandes", href: "/client/client", icon: ShoppingCart },
];

export default function ClientLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const dark = useDarkMode();

  const [open, setOpen] = useState(true);
  const logout = useLogout();
  const { data: user } = useCurrentUser();

  const initiales = user
    ? `${(user.prenom?.[0] ?? "").toUpperCase()}${(user.nom?.[0] ?? "").toUpperCase()}`
    : "SS";
  const displayName = user ? `${user.prenom} ${user.nom}` : "—";

  const sidebarBg = dark
    ? "bg-[#0B0B0B] border-r border-white/[0.05]"
    : "bg-[#FCFCFC] border-r border-black/[0.06]";

  const txt = dark ? "text-white" : "text-[#111]";
  const sub = dark ? "text-white/40" : "text-black/40";

  const navInactive = dark
    ? "text-white/60 hover:text-white hover:bg-white/[0.05]"
    : "text-black/60 hover:text-black hover:bg-black/[0.04]";

  const headerBg = dark
    ? "bg-[#0f0f0f] border-b border-white/[0.06]"
    : "bg-[#FCFCFC] border-b border-black/[0.06]";

  const pageTitle = "Mes commandes";
  const pageSub = "Vue d'ensemble de vos commandes";

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");


  return (
    <div className="flex h-screen overflow-hidden">
      <motion.aside
        animate={{ width: open ? 240 : 70 }}
        className={`h-full flex flex-col ${sidebarBg}`}
      >
        <div className="flex items-center gap-3 px-4 py-5">
          <button
            onClick={() => setOpen(!open)}
            className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-black/[0.05]"
          >
            <Menu size={18} />
          </button>

          <AnimatePresence>
            {open && (
              <motion.div className="flex items-center gap-2">
                <div className="w-7 h-7 bg-[#FFD600] rounded-lg flex items-center justify-center">
                  <Package size={13} className="text-black" />
                </div>
                <span className={`font-black ${txt}`}>
                  Stock<span className="text-[#FFD600]">Flow</span>
                </span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <nav className="flex-1 px-2 space-y-1">
          {NAV_ITEMS.map(({ label, href, icon: Icon }) => {
            const active = isActive(href);
            return (
              <Link key={href} href={href}>
                <div
                  className={`
                    flex items-center gap-3 px-3 py-2.5 rounded-xl
                    transition-all cursor-pointer
                    ${
                      active
                        ? "bg-[#FFD600]/15 text-[#FFD600] font-bold"
                        : navInactive
                    }
                  `}
                >
                  <Icon size={16} />
                  {open && <span className="text-[13px]">{label}</span>}
                </div>
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-black/[0.06]">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-[#FFD600] rounded-lg flex items-center justify-center text-black font-black">
              {initiales}
            </div>

            {open && (
              <div>
                <p className={`text-[12px] font-bold ${txt}`}>{displayName}</p>
                <p className={`text-[10px] ${sub}`}>Client</p>
              </div>
            )}
          </div>

          <div className="flex justify-around mt-3">
            <button
              onClick={() => document.documentElement.classList.toggle("dark")}
              className="w-8 h-8 rounded-xl hover:bg-black/[0.05] flex items-center justify-center"
            >
              {dark ? <Sun size={15} className="text-[#FFD600]" /> : <Moon size={15} />}
            </button>

            <button
              onClick={() => logout.mutate()}
              className="w-8 h-8 rounded-xl hover:bg-red-500/10 hover:text-red-500 flex items-center justify-center"
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </motion.aside>

      <div className="flex-1 flex flex-col">
        <header className={`flex items-center px-6 py-3 ${headerBg}`}>
          <div>
            <h1 className={`text-[18px] font-black ${txt}`}>{pageTitle}</h1>
            <p className={`text-[11px] ${sub}`}>{pageSub}</p>
          </div>
        </header>

        <main className="flex-1 bg-[#FCFCFC] p-6 overflow-auto">{children}</main>
      </div>
    </div>
  );
}

