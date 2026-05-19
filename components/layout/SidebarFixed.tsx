"use client";

import Link from "next/link";
import {
  LayoutDashboard,
  Building2,
  Package,
  ArrowLeftRight,
  ShoppingCart,
  ShoppingBag,
  BarChart2,
  CreditCard,
  Truck,
  ClipboardList,
  Users,
  Settings,
  LogOut,
  Sun,
  Moon,
  Crown,
  Menu,
  ChevronDown,
} from "lucide-react";

import { AnimatePresence, motion } from "framer-motion";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useLogout, useCurrentUser } from "@/hooks/useAuth";

const NAV_ITEMS = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
    section: "OPÉRATIONS",
  },
  { label: "Entrepôts", href: "/dashboard/warehouses", icon: Building2, section: "OPÉRATIONS" },
  { label: "Stock", href: "/dashboard/stock", icon: Package, section: "OPÉRATIONS" },
  { label: "Ventes", href: "/dashboard/sales", icon: ShoppingBag, section: "OPÉRATIONS" },
  { label: "Transferts", href: "/dashboard/transfers", icon: ArrowLeftRight, section: "OPÉRATIONS" },
  {
    label: "Fournisseurs",
    href: "/dashboard/purchases/fournisseurs",
    icon: Users,
    section: "ACHATS",
  },
  { label: "Commandes", href: "/dashboard/purchases", icon: ShoppingCart, section: "ACHATS" },
  { label: "Réceptions", href: "/dashboard/purchases/receptions", icon: ClipboardList, section: "ACHATS" },
  { label: "Livraisons", href: "/dashboard/purchases/livraisons", icon: Truck, section: "ACHATS" },
  {
    label: "Paiements",
    icon: CreditCard,
    section: "PAIEMENTS",
    submenu: [
      { label: "Clients", href: "/dashboard/paiements/paiementsin", icon: ShoppingBag },
      { label: "Fournisseurs", href: "/dashboard/paiements/paiementsout", icon: Users },
    ],
  },
  { label: "BI & Analytics", href: "/dashboard/reports", icon: BarChart2, section: "RAPPORTS" },
];

const EXACT_MATCH = ["/dashboard", "/dashboard/purchases"];
const SECTIONS = [...new Set(NAV_ITEMS.map((i) => i.section))];

interface SidebarProps {
  dark?: boolean;
  onToggle?: () => void;
}

function SidebarItemNormal({
  item,
  active,
  open,
  navInact,
  navIcon,
}: {
  item: any;
  active: boolean;
  open: boolean;
  navInact: string;
  navIcon: string;
}) {
  return (
    <Link key={item.href} href={item.href}>
      <motion.div
        whileHover={{ x: active ? 0 : 3 }}
        className={`
          relative overflow-hidden flex items-center gap-3
          rounded-2xl text-[14px] font-medium
          transition-all duration-300 cursor-pointer
          ${open ? "px-3 py-3" : "justify-center py-3"}
          ${active
            ? "bg-[#FFD600]/12 text-[#FFD600] border border-[#FFD600]/15 shadow-[0_0_18px_rgba(255,214,0,0.08)] backdrop-blur-xl"
            : navInact}
        `}
      >
        <item.icon
          size={17}
          strokeWidth={active ? 2.5 : 2}
          className={active ? "text-[#FFD600]" : navIcon}
        />
        {open && <span className="font-semibold">{item.label}</span>}
      </motion.div>
    </Link>
  );
}

function SidebarItemPayments({
  item,
  isParentActive,
  open,
  openPayments,
  setOpenPayments,
  navInact,
  navIcon,
  active,
  isActive,
}: {
  item: any;
  isParentActive: boolean;
  open: boolean;
  openPayments: boolean;
  setOpenPayments: (v: boolean) => void;
  navInact: string;
  navIcon: string;
  active: boolean;
  isActive: (href: string) => boolean;
}) {
  return (
    <div key="paiements-group">
      <button
        onClick={() => setOpenPayments(!openPayments)}
        className={`w-full flex items-center gap-3 rounded-2xl text-[14px] font-medium transition-all duration-300 px-3 py-3 ${
          isParentActive
            ? "bg-[#FFD600]/12 text-[#FFD600] border border-[#FFD600]/15 shadow-[0_0_18px_rgba(255,214,0,0.08)] backdrop-blur-xl"
            : navInact
        }`}
      >
        <item.icon
          size={17}
          strokeWidth={isParentActive ? 2.5 : 2}
          className={isParentActive ? "text-[#FFD600]" : navIcon}
        />
        {open && (
          <>
            <span className="font-semibold flex-1 text-left">{item.label}</span>
            <ChevronDown
              size={16}
              className={`transition-transform duration-200 ${openPayments ? "rotate-180" : ""}`}
            />
          </>
        )}
      </button>

      <AnimatePresence>
        {openPayments && open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="ml-8 mt-1 space-y-1 border-l border-white/10 dark:border-white/10 pl-4"
          >
            {item.submenu.map((sub: any) => {
              const isSubActive = isActive(sub.href);
              return (
                <Link key={sub.href} href={sub.href}>
                  <motion.div
                    whileHover={{ x: 3 }}
                    className={`flex items-center gap-3 rounded-xl py-2.5 px-3 text-[13.5px] transition-all ${
                      isSubActive
                        ? "bg-[#FFD600]/12 text-[#FFD600] border border-[#FFD600]/15"
                        : navInact
                    }`}
                  >
                    <sub.icon
                      size={16}
                      className={isSubActive ? "text-[#FFD600]" : navIcon}
                    />
                    <span className="font-medium">{sub.label}</span>
                  </motion.div>
                </Link>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function SidebarFixed({ dark = false, onToggle }: SidebarProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(true);
  const [openPayments, setOpenPayments] = useState(true);
  const logout = useLogout();
  const { data: user } = useCurrentUser();

  function isActive(href: string) {
    if (EXACT_MATCH.includes(href)) return pathname === href;
    return pathname === href || pathname.startsWith(href + "/");
  }

  const initiales = user
    ? `${(user.prenom?.[0] ?? "").toUpperCase()}${(user.nom?.[0] ?? "").toUpperCase()}`
    : "??";
  const displayName = user ? `${user.prenom} ${user.nom}` : "—";
  const displayRole = user?.role ?? "—";

  const sidebarBg = dark
    ? "bg-[#0B0B0B] border-r border-white/[0.05]"
    : "bg-[#FCFCFC] border-r border-black/[0.06]";
  const logoTxt = dark ? "text-white" : "text-[#111]";
  const sectionLbl = dark ? "text-white/25" : "text-black/35";
  const navInact = dark
    ? "text-white/70 hover:text-white hover:bg-white/[0.05]"
    : "text-black/70 hover:text-black hover:bg-black/[0.04]";
  const navIcon = dark ? "text-white/50" : "text-black/55";
  const divColor = dark ? "bg-white/[0.06]" : "bg-black/[0.06]";
  const menuBtn = dark
    ? "text-white/40 hover:text-white hover:bg-white/[0.07]"
    : "text-black/40 hover:text-black hover:bg-black/[0.05]";
  const iconBtn = dark
    ? "text-white/40 hover:text-[#FFD600] hover:bg-[#FFD600]/10"
    : "text-black/40 hover:text-[#FFD600] hover:bg-[#FFD600]/10";
  const settingsBtn = dark
    ? "text-white/40 hover:text-white hover:bg-white/[0.07]"
    : "text-black/40 hover:text-white hover:bg-black/[0.05]";
  const logoutBtn = dark
    ? "text-white/40 hover:text-red-500 hover:bg-red-500/10"
    : "text-black/40 hover:text-red-500 hover:bg-red-500/10";
  const premBg = dark
    ? "bg-[#FFD600]/8 border border-[#FFD600]/15"
    : "bg-[#FFFBE6] border border-[#FFD600]/20";
  const premTxt = dark ? "text-white" : "text-[#111]";
  const userNm = dark ? "text-white" : "text-[#111]";
  const userRl = dark ? "text-white/40" : "text-black/40";

  return (
    <motion.aside
      animate={{ width: open ? 255 : 72 }}
      transition={{ duration: 0.3 }}
      className={`h-screen flex flex-col overflow-hidden ${sidebarBg}`}
    >
      <div className="flex items-center gap-3 px-4 pt-5 pb-4">
        <button
          onClick={() => setOpen((o) => !o)}
          className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${menuBtn}`}
        >
          <Menu size={18} />
        </button>

        <AnimatePresence>
          {open && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className={`text-[20px] font-black ${logoTxt}`}
            >
              Stock<span className="text-[#FFD600]">Flow</span>
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      <div className={`mx-4 h-px ${divColor}`} />

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {SECTIONS.map((sec) => (
          <div key={sec}>
            {open && (
              <p
                className={`px-3 mb-3 text-[10px] uppercase tracking-[0.18em] font-bold ${sectionLbl}`}
              >
                {sec}
              </p>
            )}

            <div className="space-y-1">
              {NAV_ITEMS.filter((i) => i.section === sec).map((item) => {
                if (item.submenu) {
                  const isParentActive = item.submenu.some((sub: any) => isActive(sub.href));
                  return (
                    <SidebarItemPayments
                      key={item.label}
                      item={item}
                      isParentActive={isParentActive}
                      open={open}
                      openPayments={openPayments}
                      setOpenPayments={setOpenPayments}
                      navInact={navInact}
                      navIcon={navIcon}
                      active={false}
                      isActive={isActive}
                    />
                  );
                }

                const active = isActive(item.href);
                return (
                  <SidebarItemNormal
                    key={item.href}
                    item={item}
                    active={active}
                    open={open}
                    navInact={navInact}
                    navIcon={navIcon}
                  />
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className={`mx-4 h-px ${divColor}`} />

      <div className="p-3">
        {open && (
          <div className={`rounded-2xl p-3 mb-3 ${premBg}`}>
            <div className="flex items-center gap-2">
              <Crown size={14} className="text-[#FFD600]" />
              <p className={`text-[11px] font-bold ${premTxt}`}>{displayRole}</p>
            </div>
          </div>
        )}

        <div className={`flex items-center gap-3 rounded-xl px-2 py-2 cursor-pointer transition-colors ${dark ? "hover:bg-white/[0.05]" : "hover:bg-black/[0.03]"}`}>
          <div className="relative flex-shrink-0">
            <div className="w-9 h-9 bg-[#FFD600] rounded-lg flex items-center justify-center font-black text-black text-[11px]">
              {initiales}
            </div>
            <div className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#22c55e] border-2 ${dark ? "border-[#0B0B0B]" : "border-[#FCFCFC]"}`} />
          </div>
          {open && (
            <div className="flex-1 min-w-0">
              <p className={`text-[12px] font-bold truncate leading-none ${userNm}`}>{displayName}</p>
              <p className={`text-[10px] mt-0.5 ${userRl}`}>{displayRole}</p>
            </div>
          )}
        </div>

        <div className={`flex items-center mt-2 px-1 ${open ? "justify-around" : "justify-center flex-col gap-1"}`}>
          <button
            onClick={() => logout.mutate()}
            disabled={logout.isPending}
            title="Déconnexion"
            className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all ${logoutBtn}`}
          >
            {logout.isPending
              ? <span className="w-4 h-4 border-2 border-red-500 border-t-transparent rounded-full animate-spin" />
              : <LogOut size={16} />}
          </button>
        </div>
      </div>
    </motion.aside>
  );
}
