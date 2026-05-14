"use client";

import Link from "next/link";
import {
  Building2, Package, ArrowLeftRight,
  ShoppingCart, BarChart2, CreditCard, Truck,
  ClipboardList, Users, Settings, LogOut,
  Sun, Moon, Crown, Menu, Home,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useLogout, useCurrentUser } from "@/hooks/useAuth";
import { Logo } from "@/components/layout/logo";

const CEO_ROLES = ["COMPANY_CEO"];
const BI_ROLES  = ["COMPANY_CEO", "GERANT", "STOCK_MANAGER", "RESPONSABLE_DEPOT"];

const NAV_ITEMS_BASE = [
  { label: "Accueil",      href: "/dashboard/",                       icon: Home,          section: "OPÉRATIONS",    roles: null      },
  { label: "Entrepôts",    href: "/dashboard/warehouses",             icon: Building2,     section: "OPÉRATIONS",    roles: null      },
  { label: "Stock",        href: "/dashboard/stock",                  icon: Package,       section: "OPÉRATIONS",    roles: null      },
  { label: "Transferts",   href: "/dashboard/transfers",              icon: ArrowLeftRight,section: "OPÉRATIONS",    roles: null      },
  { label: "Fournisseurs", href: "/dashboard/purchases/fournisseurs", icon: Users,         section: "ACHATS",        roles: null      },
  { label: "Commandes",    href: "/dashboard/purchases",              icon: ShoppingCart,  section: "ACHATS",        roles: null      },
  { label: "Réceptions",   href: "/dashboard/purchases/receptions",   icon: ClipboardList, section: "ACHATS",        roles: null      },
  { label: "Paiements",    href: "/dashboard/purchases/paiements",    icon: CreditCard,    section: "ACHATS",        roles: null      },
  { label: "Livraisons",   href: "/dashboard/purchases/livraisons",   icon: Truck,         section: "ACHATS",        roles: null      },
  { label: "KPIs CEO",     href: "/bi/ceo-kpis",                      icon: Crown,         section: "BI & ANALYTICS",roles: CEO_ROLES },
  { label: "Analytics",    href: "/bi",                               icon: BarChart2,     section: "BI & ANALYTICS",roles: BI_ROLES  },
];

const EXACT_MATCH = ["/dashboard", "/bi"];
const SECTIONS    = [...new Set(NAV_ITEMS_BASE.map(i => i.section))];

const sectionAccent: Record<string, string> = {
  "OPÉRATIONS":     "#FFD600",
  "ACHATS":         "#FFD600",
  "BI & ANALYTICS": "#6366f1",
};

interface SidebarProps {
  dark?: boolean;
  onToggle?: () => void;
}

export default function Sidebar({ dark = false, onToggle }: SidebarProps) {
  const pathname        = usePathname();
  const [open, setOpen] = useState(true);
  const logout          = useLogout();
  const { data: user }  = useCurrentUser();

  const userRole = user?.role || "";

  const NAV_ITEMS = NAV_ITEMS_BASE.filter(item =>
    item.roles === null || item.roles.includes(userRole)
  );

  function isActive(href: string) {
    if (EXACT_MATCH.includes(href)) return pathname === href;
    return pathname === href || pathname.startsWith(href + "/");
  }

  const initiales   = user
    ? `${(user.prenom?.[0] ?? "").toUpperCase()}${(user.nom?.[0] ?? "").toUpperCase()}`
    : "??";
  const displayName = user ? `${user.prenom} ${user.nom}` : "—";
  const displayRole = user?.role_display ?? user?.role ?? "—";

  const sidebarBg   = dark
    ? "bg-[#0B0B0B] border-r border-white/[0.05]"
    : "bg-[#FCFCFC] border-r border-black/[0.06]";
  const sectionLbl  = dark ? "text-white/40"   : "text-black/35";
  const navInact    = dark
    ? "text-white hover:text-white hover:bg-white/[0.05]"
    : "text-black/60 hover:text-black hover:bg-black/[0.04]";
  const navIcon     = dark ? "text-white/70"   : "text-black/45";
  const divColor    = dark ? "bg-white/[0.06]" : "bg-black/[0.06]";
  const menuBtn     = dark
    ? "text-white hover:text-white hover:bg-white/[0.07]"
    : "text-black/40 hover:text-black hover:bg-black/[0.05]";
  const settingsBtn = dark
    ? "text-white hover:text-white hover:bg-white/[0.07]"
    : "text-black/40 hover:text-black hover:bg-black/[0.05]";
  const logoutBtn   = dark
    ? "text-white hover:text-red-500 hover:bg-red-500/10"
    : "text-black/40 hover:text-red-500 hover:bg-red-500/10";
  const userNm      = dark ? "text-white"      : "text-[#111]";
  const userRl      = dark ? "text-white/60"   : "text-black/40";

  const activeTextColor = dark ? "#ffffff" : "#111111";

  // Dégradé flou inspiré du logo : #fff72e → #deae29
  const glowStyle: React.CSSProperties = {
    position:        "absolute",
    bottom:          -40,
    left:            "50%",
    transform:       "translateX(-50%)",
    width:           open ? 180 : 80,
    height:          160,
    borderRadius:    "50%",
    background:      dark
      ? "radial-gradient(ellipse at center, rgba(255,247,46,0.13) 0%, rgba(222,174,41,0.07) 50%, transparent 75%)"
      : "radial-gradient(ellipse at center, rgba(255,247,46,0.18) 0%, rgba(222,174,41,0.09) 50%, transparent 75%)",
    filter:          "blur(18px)",
    pointerEvents:   "none",
    transition:      "width 0.3s ease",
    zIndex:          0,
  };

  return (
    <motion.aside
      animate={{ width: open ? 255 : 72 }}
      transition={{ duration: 0.3, ease: "easeInOut" }}
      className={`h-screen flex flex-col overflow-hidden flex-shrink-0 relative ${sidebarBg}`}
    >
      {/* ── HEADER ── */}
      <div className={`flex items-center px-3 pt-5 pb-4 ${open ? "justify-between" : "justify-center"}`}>
        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.2 }}
              className="flex-1 pl-1"
            >
              <Logo width={130} height={20} animated={false} dark={dark} />
            </motion.div>
          )}
        </AnimatePresence>

        <button
          onClick={() => setOpen(o => !o)}
          className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors flex-shrink-0 ${menuBtn}`}
        >
          <Menu size={17} />
        </button>
      </div>

      <div className={`mx-4 h-px ${divColor}`} />

      {/* ── Nav ── */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {SECTIONS.map(sec => {
          const sectionItems = NAV_ITEMS.filter(i => i.section === sec);
          if (sectionItems.length === 0) return null;

          const accent = sectionAccent[sec] || "#FFD600";
          const isBi   = sec === "BI & ANALYTICS";

          return (
            <div key={sec}>
              <AnimatePresence>
                {open && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex items-center gap-2 px-2 mb-2"
                  >
                    {isBi && (
                      <div style={{
                        width: 5, height: 5, borderRadius: "50%",
                        background: accent, flexShrink: 0,
                      }} />
                    )}
                    <p
                      style={{ color: isBi ? accent : undefined }}
                      className={`text-[10px] uppercase tracking-[0.18em] font-bold ${isBi ? "" : sectionLbl}`}
                    >
                      {sec}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="space-y-0.5">
                {sectionItems.map(({ label, href, icon: Icon }) => {
                  const active       = isActive(href);
                  const activeBg     = isBi ? "rgba(99,102,241,0.12)"  : "rgba(255,214,0,0.12)";
                  const activeBorder = isBi ? "rgba(99,102,241,0.2)"   : "rgba(255,214,0,0.15)";
                  const activeShadow = isBi
                    ? "0 0 18px rgba(99,102,241,0.12)"
                    : "0 0 18px rgba(255,214,0,0.08)";

                  return (
                    <Link key={href} href={href}>
                      <motion.div
                        whileHover={{ x: active ? 0 : 2 }}
                        style={active ? {
                          backgroundColor: activeBg,
                          color:           activeTextColor,
                          borderColor:     activeBorder,
                          boxShadow:       activeShadow,
                        } : {}}
                        className={`
                          relative flex items-center gap-3 rounded-xl text-[13px] font-medium
                          transition-all duration-200 cursor-pointer select-none
                          ${open ? "px-3 py-2.5" : "justify-center py-2.5"}
                          ${active ? "border" : navInact}
                        `}
                      >
                        <Icon
                          size={16}
                          strokeWidth={active ? 2.5 : 2}
                          style={active ? { color: activeTextColor } : {}}
                          className={active ? "" : navIcon}
                        />
                        {open && (
                          <span
                            className="font-semibold truncate"
                            style={active ? { color: activeTextColor } : {}}
                          >
                            {label}
                          </span>
                        )}
                        {open && isBi && !active && (
                          <span style={{
                            marginLeft: "auto",
                            fontSize: 9,
                            fontWeight: 800,
                            background: "rgba(99,102,241,0.12)",
                            color: "#6366f1",
                            borderRadius: 999,
                            padding: "1px 6px",
                          }}>BI</span>
                        )}
                      </motion.div>
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      <div className={`mx-4 h-px ${divColor}`} />

      {/* ── User ── */}
      <div className="p-3 relative">
        {/* Glow jaune logo en bas */}
        <div style={glowStyle} />

        <div className={`relative z-10 flex items-center gap-2.5 rounded-xl px-2 py-2 transition-colors cursor-pointer ${
          dark ? "hover:bg-white/[0.05]" : "hover:bg-black/[0.03]"
        }`}>
          <div className="relative flex-shrink-0">
            <div className="w-8 h-8 bg-[#FFD600] rounded-lg flex items-center justify-center font-black text-black text-[10px]">
              {initiales}
            </div>
            <div className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#22c55e] border-2 ${
              dark ? "border-[#0B0B0B]" : "border-[#FCFCFC]"
            }`} />
          </div>
          <AnimatePresence>
            {open && (
              <motion.div
                initial={{ opacity: 0, width: 0 }}
                animate={{ opacity: 1, width: "auto" }}
                exit={{ opacity: 0, width: 0 }}
                className="flex-1 min-w-0 overflow-hidden"
              >
                <p className={`text-[11px] font-bold truncate leading-none ${userNm}`}>
                  {displayName}
                </p>
                <p className={`text-[10px] mt-0.5 truncate ${userRl}`}>{displayRole}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* ── Actions ── */}
        <div className={`relative z-10 flex items-center mt-2 px-1 ${
          open ? "justify-around" : "justify-center flex-col gap-1"
        }`}>
          <button
            onClick={onToggle}
            title="Changer le thème"
            className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all duration-200 ${
              dark
                ? "bg-[#FFD600] hover:bg-yellow-300"
                : "bg-[#111] hover:bg-[#333]"
            }`}
          >
            {dark
              ? <Sun  size={15} className="text-black" />
              : <Moon size={15} className="text-white" />
            }
          </button>

          <button
            title="Paramètres"
            className={`w-8 h-8 rounded-xl flex items-center justify-center hover:scale-[1.05] transition-all duration-200 ${settingsBtn}`}
          >
            <Settings size={15} />
          </button>

          <button
            onClick={() => logout.mutate()}
            disabled={logout.isPending}
            title="Déconnexion"
            className={`w-8 h-8 rounded-xl flex items-center justify-center hover:scale-[1.05] transition-all duration-200 ${logoutBtn}`}
          >
            {logout.isPending
              ? <span className="w-3.5 h-3.5 border-2 border-red-500 border-t-transparent rounded-full animate-spin" />
              : <LogOut size={15} />
            }
          </button>
        </div>
      </div>
    </motion.aside>
  );
}