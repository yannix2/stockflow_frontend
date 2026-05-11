"use client";

import Link from "next/link";
import {
  LayoutDashboard, Building2, Package, ArrowLeftRight,
  ShoppingCart, BarChart2, CreditCard, Truck,
  ClipboardList, Users, Settings, LogOut,
  Sun, Moon, Crown, Menu, TrendingUp, Home,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useLogout, useCurrentUser } from "@/hooks/useAuth";

const CEO_ROLES    = ["COMPANY_CEO"];
const BI_ROLES     = ["COMPANY_CEO", "GERANT", "STOCK_MANAGER", "RESPONSABLE_DEPOT"];

const NAV_ITEMS_BASE = [
  { label:"Accueil",       href:"/dashboard",                               icon:Home,          section:"OPÉRATIONS", roles:null },
  { label:"Entrepôts",     href:"/dashboard/warehouses",               icon:Building2,      section:"OPÉRATIONS", roles:null },
  { label:"Stock",         href:"/dashboard/stock",                    icon:Package,        section:"OPÉRATIONS", roles:null },
  { label:"Transferts",    href:"/dashboard/transfers",                icon:ArrowLeftRight, section:"OPÉRATIONS", roles:null },
  { label:"Fournisseurs",  href:"/dashboard/purchases/fournisseurs",   icon:Users,          section:"ACHATS",      roles:null },
  { label:"Commandes",     href:"/dashboard/purchases",                icon:ShoppingCart,   section:"ACHATS",      roles:null },
  { label:"Réceptions",    href:"/dashboard/purchases/receptions",     icon:ClipboardList,  section:"ACHATS",      roles:null },
  { label:"Paiements",     href:"/dashboard/purchases/paiements",      icon:CreditCard,     section:"ACHATS",      roles:null },
  { label:"Livraisons",    href:"/dashboard/purchases/livraisons",     icon:Truck,          section:"ACHATS",      roles:null },
  { label:"KPIs CEO",      href:"/bi/ceo-kpis",                        icon:Crown,          section:"BI & ANALYTICS", roles:CEO_ROLES },
  { label:"Analytics",     href:"/bi",                                 icon:BarChart2,      section:"BI & ANALYTICS", roles:BI_ROLES  },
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

  // Filtrer les items selon le rôle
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
  const displayRole = user?.role ?? "—";

  const sidebarBg   = dark ? "bg-[#0B0B0B] border-r border-white/[0.05]"  : "bg-[#FCFCFC] border-r border-black/[0.06]";
  const logoTxt     = dark ? "text-white"    : "text-[#111]";
  const sectionLbl  = dark ? "text-white/25" : "text-black/35";
  const navInact    = dark
    ? "text-white/70 hover:text-white hover:bg-white/[0.05]"
    : "text-black/70 hover:text-black hover:bg-black/[0.04]";
  const navIcon     = dark ? "text-white/50" : "text-black/55";
  const divColor    = dark ? "bg-white/[0.06]"  : "bg-black/[0.06]";
  const menuBtn     = dark
    ? "text-white/40 hover:text-white hover:bg-white/[0.07]"
    : "text-black/40 hover:text-black hover:bg-black/[0.05]";
  const iconBtn     = dark
    ? "text-white/40 hover:text-[#FFD600] hover:bg-[#FFD600]/10"
    : "text-black/40 hover:text-[#FFD600] hover:bg-[#FFD600]/10";
  const settingsBtn = dark
    ? "text-white/40 hover:text-white hover:bg-white/[0.07]"
    : "text-black/40 hover:text-black hover:bg-black/[0.05]";
  const logoutBtn   = dark
    ? "text-white/40 hover:text-red-500 hover:bg-red-500/10"
    : "text-black/40 hover:text-red-500 hover:bg-red-500/10";
  const premBg      = dark
    ? "bg-[#FFD600]/8 border border-[#FFD600]/15"
    : "bg-[#FFFBE6] border border-[#FFD600]/20";
  const premTxt     = dark ? "text-white"    : "text-[#111]";
  const userNm      = dark ? "text-white"    : "text-[#111]";
  const userRl      = dark ? "text-white/40" : "text-black/40";

  return (
    <motion.aside
      animate={{ width: open ? 255 : 72 }}
      transition={{ duration: 0.3 }}
      className={`h-screen flex flex-col overflow-hidden ${sidebarBg}`}
    >
      {/* ── Header ── */}
      <div className="flex items-center gap-3 px-4 pt-5 pb-4">
        <button onClick={() => setOpen(o => !o)}
          className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${menuBtn}`}>
          <Menu size={18} />
        </button>
        <AnimatePresence>
          {open && (
            <motion.p initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
              className={`text-[20px] font-black ${logoTxt}`}>
              Stock<span className="text-[#FFD600]">Flow</span>
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      <div className={`mx-4 h-px ${divColor}`} />

      {/* ── Nav ── */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {SECTIONS.map(sec => {
          const sectionItems = NAV_ITEMS.filter(i => i.section === sec);
          if (sectionItems.length === 0) return null;

          const accent = sectionAccent[sec] || "#FFD600";
          const isBi   = sec === "BI & ANALYTICS";

          return (
            <div key={sec}>
              {open && (
                <div className="flex items-center gap-2 px-3 mb-3">
                  {isBi && (
                    <div style={{ width:6, height:6, borderRadius:"50%",
                      background:accent, flexShrink:0 }} />
                  )}
                  <p style={{ color: isBi ? accent : undefined }}
                    className={`text-[10px] uppercase tracking-[0.18em] font-bold ${
                      isBi ? "" : sectionLbl
                    }`}>
                    {sec}
                  </p>
                </div>
              )}

              <div className="space-y-1">
                {sectionItems.map(({ label, href, icon: Icon }) => {
                  const active      = isActive(href);
                  const activeColor  = isBi ? "#6366f1" : "#FFD600";
                  const activeBg     = isBi ? "rgba(99,102,241,0.12)" : "rgba(255,214,0,0.12)";
                  const activeBorder = isBi ? "rgba(99,102,241,0.2)"  : "rgba(255,214,0,0.15)";
                  const activeShadow = isBi
                    ? "0 0 18px rgba(99,102,241,0.12)"
                    : "0 0 18px rgba(255,214,0,0.08)";

                  return (
                    <Link key={href} href={href}>
                      <motion.div whileHover={{ x: active ? 0 : 3 }}
                        style={active ? {
                          backgroundColor: activeBg,
                          color:           activeColor,
                          borderColor:     activeBorder,
                          boxShadow:       activeShadow,
                        } : {}}
                        className={`
                          relative overflow-hidden flex items-center gap-3
                          rounded-2xl text-[14px] font-medium
                          transition-all duration-300 cursor-pointer
                          ${open ? "px-3 py-3" : "justify-center py-3"}
                          ${active ? "border backdrop-blur-xl" : navInact}
                        `}>
                        <Icon size={17} strokeWidth={active ? 2.5 : 2}
                          style={active ? { color: activeColor } : {}}
                          className={active ? "" : navIcon} />
                        {open && <span className="font-semibold">{label}</span>}
                        {open && isBi && !active && (
                          <span style={{
                            marginLeft:"auto", fontSize:9, fontWeight:800,
                            background:"rgba(99,102,241,0.12)", color:"#6366f1",
                            borderRadius:999, padding:"1px 6px",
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

      {/* ── Role badge ── */}
      {open && userRole && (
        <div className="mx-3 mb-2">
          <div className={`px-3 py-2 rounded-xl text-center ${
            userRole === "COMPANY_CEO"
              ? "bg-[#FFD600]/10 border border-[#FFD600]/20"
              : "bg-[#6366f1]/10 border border-[#6366f1]/20"
          }`}>
            <p className={`text-[10px] font-black uppercase tracking-wider ${
              userRole === "COMPANY_CEO" ? "text-[#FFD600]" : "text-[#6366f1]"
            }`}>
              {userRole === "COMPANY_CEO"    ? "CEO — Accès complet"
               : userRole === "GERANT"       ? "Gérant"
               : userRole === "STOCK_MANAGER"? "Stock Manager"
               : userRole === "RESPONSABLE_DEPOT" ? "Responsable Dépôt"
               : userRole}
            </p>
          </div>
        </div>
      )}

      <div className={`mx-4 h-px ${divColor}`} />

      {/* ── Premium ── */}
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity:0, height:0 }} animate={{ opacity:1, height:"auto" }}
            exit={{ opacity:0, height:0 }} transition={{ duration:0.2 }}
            className="overflow-hidden">
            <div className={`mx-3 my-3 p-4 rounded-3xl ${premBg}`}>
              <Crown size={16} className="text-[#FFD600] mb-2" />
              <p className={`font-bold text-[13px] ${premTxt}`}>Passez à Premium</p>
              <p className={`text-[11px] mt-1 mb-3 ${dark ? "text-white/35" : "text-black/45"}`}>
                Débloquez plus de fonctionnalités.
              </p>
              <button className="w-full flex items-center justify-center gap-1.5 py-2 bg-[#FFD600] text-black text-[12px] font-black rounded-xl hover:bg-yellow-300 transition-colors">
                <Crown size={11} /> Mettre à niveau
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {!open && (
        <div className="flex justify-center py-3">
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
            dark ? "bg-[#FFD600]/10" : "bg-[#FFD600]/15"
          }`}>
            <Crown size={16} className="text-[#FFD600]" />
          </div>
        </div>
      )}

      {/* ── User ── */}
      <div className={`mx-4 h-px ${divColor}`} />
      <div className="p-3">
        <div className={`flex items-center gap-3 rounded-xl px-2 py-2 transition-colors cursor-pointer ${
          dark ? "hover:bg-white/[0.05]" : "hover:bg-black/[0.03]"
        }`}>
          <div className="relative flex-shrink-0">
            <div className="w-9 h-9 bg-[#FFD600] rounded-lg flex items-center justify-center font-black text-black text-[11px]">
              {initiales}
            </div>
            <div className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#22c55e] border-2 ${
              dark ? "border-[#0B0B0B]" : "border-[#FCFCFC]"
            }`} />
          </div>
          {open && (
            <div className="flex-1 min-w-0">
              <p className={`text-[12px] font-bold truncate leading-none ${userNm}`}>
                {displayName}
              </p>
              <p className={`text-[10px] mt-0.5 truncate ${userRl}`}>{displayRole}</p>
            </div>
          )}
        </div>
        <div className={`flex items-center mt-2 px-1 ${
          open ? "justify-around" : "justify-center flex-col gap-1"
        }`}>
          <button onClick={onToggle} title="Thème"
            className={`w-9 h-9 rounded-xl flex items-center justify-center hover:scale-[1.05] transition-all duration-200 ${iconBtn}`}>
            {dark ? <Sun size={16} className="text-[#FFD600]" /> : <Moon size={16} />}
          </button>
          <button title="Paramètres"
            className={`w-9 h-9 rounded-xl flex items-center justify-center hover:scale-[1.05] transition-all duration-200 ${settingsBtn}`}>
            <Settings size={16} />
          </button>
          <button onClick={() => logout.mutate()} disabled={logout.isPending} title="Déconnexion"
            className={`w-9 h-9 rounded-xl flex items-center justify-center hover:scale-[1.05] transition-all duration-200 ${logoutBtn}`}>
            {logout.isPending
              ? <span className="w-4 h-4 border-2 border-red-500 border-t-transparent rounded-full animate-spin" />
              : <LogOut size={16} />}
          </button>
        </div>
      </div>
    </motion.aside>
  );
}