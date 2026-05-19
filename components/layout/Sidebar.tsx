"use client";
import React from "react";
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

import { motion, AnimatePresence } from "framer-motion";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useLogout, useCurrentUser } from "@/hooks/useAuth";
import { Logo } from "@/components/layout/logo";

const CEO_ROLES = ["COMPANY_CEO"];

const BI_ROLES = [
  "COMPANY_CEO",
  "GERANT",
  "STOCK_MANAGER",
  "RESPONSABLE_DEPOT",
];

const NAV_ITEMS_BASE = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
    section: "OPÉRATIONS",
    roles: null,
  },
  {
    label: "Entrepôts",
    href: "/dashboard/warehouses",
    icon: Building2,
    section: "OPÉRATIONS",
    roles: null,
  },
  {
    label: "Stock",
    href: "/dashboard/stock",
    icon: Package,
    section: "OPÉRATIONS",
    roles: null,
  },
  {
    label: "Ventes",
    href: "/dashboard/sales",
    icon: ShoppingBag,
    section: "OPÉRATIONS",
    roles: null,
  },
  {
    label: "Transferts",
    href: "/dashboard/transfers",
    icon: ArrowLeftRight,
    section: "OPÉRATIONS",
    roles: null,
  },
  {
    label: "Fournisseurs",
    href: "/dashboard/purchases/fournisseurs",
    icon: Users,
    section: "ACHATS",
    roles: null,
  },
  {
    label: "Commande",
    icon: CreditCard,
    section: "COMMANDES",
    roles: null,
    submenu: [
      {
        label: "Clients",
        href: "/dashboard/purchases/commandein",
        icon: ShoppingCart,
      },
      {
        label: "Fournisseurs",
        href: "/dashboard/purchases/commandeout",
        icon: Users,
      },
    ],
  },
  {
    label: "Réceptions",
    href: "/dashboard/purchases/receptions",
    icon: ClipboardList,
    section: "ACHATS",
    roles: null,
  },
  {
    label: "Livraisons",
    href: "/dashboard/purchases/livraisons",
    icon: Truck,
    section: "ACHATS",
    roles: null,
  },
  {
    label: "Paiements",
    icon: CreditCard,
    section: "PAIEMENTS",
    roles: null,
    submenu: [
      {
        label: "Clients",
        href: "/dashboard/paiements/paiementsin",
        icon: ShoppingBag,
      },
      {
        label: "Fournisseurs",
        href: "/dashboard/paiements/paiementsout",
        icon: Users,
      },
    ],
  },
  {
    label: "BI & Analytics",
    href: "/dashboard/reports",
    icon: BarChart2,
    section: "RAPPORTS",
    roles: BI_ROLES,
  },
];

const EXACT_MATCH = ["/dashboard", "/dashboard/purchases"];
const SECTIONS = [...new Set(NAV_ITEMS_BASE.map((i) => i.section))];

const sectionAccent: Record<string, string> = {
  OPÉRATIONS: "#FFD600",
  ACHATS: "#FFD600",
  COMMANDES: "#FFD600",
  PAIEMENTS: "#FFD600",
  RAPPORTS: "#6366f1",
};

interface SidebarProps {
  dark?: boolean;
  onToggle?: () => void;
}

export default function Sidebar({
  dark = false,
  onToggle,
}: SidebarProps) {
  const pathname = usePathname();

  const [open, setOpen] = useState(true);
  const [openPayments, setOpenPayments] = useState(true);

  const logout = useLogout();
  const { data: user } = useCurrentUser();

  const userRole = user?.role || "";

  const NAV_ITEMS = NAV_ITEMS_BASE.filter(
    (item: any) =>
      item.roles === null ||
      item.roles === undefined ||
      item.roles.includes(userRole)
  );

  function isActive(href: string) {
    if (EXACT_MATCH.includes(href)) return pathname === href;

    return pathname === href || pathname.startsWith(href + "/");
  }

  const initiales = user
    ? `${(user.prenom?.[0] ?? "").toUpperCase()}${(
        user.nom?.[0] ?? ""
      ).toUpperCase()}`
    : "??";

  const displayName = user
    ? `${user.prenom} ${user.nom}`
    : "—";

  
  const sidebarBg = dark
    ? "bg-[#0B0B0B] border-r border-white/[0.05]"
    : "bg-[#FCFCFC] border-r border-black/[0.06]";

  const sectionLbl = dark
    ? "text-white/25"
    : "text-black/35";

  const navInact = dark
    ? "text-white/70 hover:text-white hover:bg-white/[0.05]"
    : "text-black/70 hover:text-black hover:bg-black/[0.04]";

  const navIcon = dark
    ? "text-white/50"
    : "text-black/55";

  const divColor = dark
    ? "bg-white/[0.06]"
    : "bg-black/[0.06]";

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

  const userNm = dark
    ? "text-white"
    : "text-[#111]";

  const userRl = dark
    ? "text-white/40"
    : "text-black/40";

  const glowStyle: React.CSSProperties = {
    position: "absolute",
    bottom: -40,
    left: "50%",
    transform: "translateX(-50%)",
    width: open ? 180 : 80,
    height: 160,
    borderRadius: "50%",
    background: dark
      ? "radial-gradient(ellipse at center, rgba(255,247,46,0.13) 0%, rgba(222,174,41,0.07) 50%, transparent 75%)"
      : "radial-gradient(ellipse at center, rgba(255,247,46,0.18) 0%, rgba(222,174,41,0.09) 50%, transparent 75%)",
    filter: "blur(18px)",
    pointerEvents: "none",
    transition: "width 0.3s ease",
    zIndex: 0,
  };

  return (
    <motion.aside
      animate={{ width: open ? 255 : 72 }}
      transition={{ duration: 0.3, ease: "easeInOut" }}
      className={`h-screen flex flex-col overflow-hidden flex-shrink-0 relative ${sidebarBg}`}
    >
      {/* Header */}
      <div
        className={`flex items-center px-3 pt-5 pb-4 ${
          open ? "justify-between" : "justify-center"
        }`}
      >
        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.2 }}
              className="flex-1 pl-1"
            >
              <Logo
                width={130}
                height={20}
                animated={false}
                dark={dark}
              />
            </motion.div>
          )}
        </AnimatePresence>

        <button
          onClick={() => setOpen((o) => !o)}
          className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors flex-shrink-0 ${menuBtn}`}
        >
          <Menu size={17} />
        </button>
      </div>

      <div className={`mx-4 h-px ${divColor}`} />

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {SECTIONS.map((sec) => {
          const sectionItems = NAV_ITEMS.filter(
            (i) => i.section === sec
          );

          if (sectionItems.length === 0) return null;

          const accent = sectionAccent[sec] || "#FFD600";

          return (
            <div key={sec}>
              <AnimatePresence>
                {open && (
                  <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    style={{ color: accent }}
                    className={`px-3 mb-3 text-[10px] uppercase tracking-[0.18em] font-bold ${sectionLbl}`}
                  >
                    {sec}
                  </motion.p>
                )}
              </AnimatePresence>

              <div className="space-y-1">
                {sectionItems.map((item: any) => {
                  if (item.submenu) {
                    const isParentActive =
                      item.submenu.some((sub: any) =>
                        isActive(sub.href)
                      );

                    return (
                      <div key={item.label}>
                        <button
                          onClick={() =>
                            setOpenPayments(!openPayments)
                          }
                          className={`w-full flex items-center gap-3 rounded-2xl text-[14px] font-medium transition-all duration-300 px-3 py-3 ${
                            isParentActive
                              ? "bg-[#FFD600]/12 text-[#FFD600] border border-[#FFD600]/15 shadow-[0_0_18px_rgba(255,214,0,0.08)] backdrop-blur-xl"
                              : navInact
                          }`}
                        >
                          <item.icon
                            size={17}
                            strokeWidth={
                              isParentActive ? 2.5 : 2
                            }
                            className={
                              isParentActive
                                ? "text-[#FFD600]"
                                : navIcon
                            }
                          />

                          {open && (
                            <>
                              <span className="font-semibold flex-1 text-left">
                                {item.label}
                              </span>

                              <ChevronDown
                                size={16}
                                className={`transition-transform duration-200 ${
                                  openPayments
                                    ? "rotate-180"
                                    : ""
                                }`}
                              />
                            </>
                          )}
                        </button>

                        <AnimatePresence>
                          {openPayments && open && (
                            <motion.div
                              initial={{
                                height: 0,
                                opacity: 0,
                              }}
                              animate={{
                                height: "auto",
                                opacity: 1,
                              }}
                              exit={{
                                height: 0,
                                opacity: 0,
                              }}
                              transition={{ duration: 0.2 }}
                              className="ml-8 mt-1 space-y-1 border-l border-white/10 pl-4"
                            >
                              {item.submenu.map((sub: any) => {
                                const active =
                                  isActive(sub.href);

                                return (
                                  <Link
                                    key={sub.href}
                                    href={sub.href}
                                  >
                                    <motion.div
                                      whileHover={{ x: 3 }}
                                      className={`flex items-center gap-3 rounded-xl py-2.5 px-3 text-[13.5px] transition-all ${
                                        active
                                          ? "bg-[#FFD600]/12 text-[#FFD600] border border-[#FFD600]/15"
                                          : navInact
                                      }`}
                                    >
                                      <sub.icon
                                        size={16}
                                        className={
                                          active
                                            ? "text-[#FFD600]"
                                            : navIcon
                                        }
                                      />

                                      <span className="font-medium">
                                        {sub.label}
                                      </span>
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

                  const active = isActive(item.href);

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                    >
                      <motion.div
                        whileHover={{
                          x: active ? 0 : 3,
                        }}
                        className={`relative overflow-hidden flex items-center gap-3 rounded-2xl text-[14px] font-medium transition-all duration-300 cursor-pointer ${
                          open
                            ? "px-3 py-3"
                            : "justify-center py-3"
                        } ${
                          active
                            ? "bg-[#FFD600]/12 text-[#FFD600] border border-[#FFD600]/15 shadow-[0_0_18px_rgba(255,214,0,0.08)] backdrop-blur-xl"
                            : navInact
                        }`}
                      >
                        <item.icon
                          size={17}
                          strokeWidth={active ? 2.5 : 2}
                          className={
                            active
                              ? "text-[#FFD600]"
                              : navIcon
                          }
                        />

                        {open && (
                          <span className="font-semibold">
                            {item.label}
                          </span>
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

      {/* User */}
      <div className="p-3 relative">
        <div style={glowStyle} />

        <div
          className={`relative z-10 flex items-center gap-3 rounded-xl px-2 py-2 transition-colors cursor-pointer ${
            dark
              ? "hover:bg-white/[0.05]"
              : "hover:bg-black/[0.03]"
          }`}
        >
          <div className="relative flex-shrink-0">
            <div className="w-9 h-9 bg-[#FFD600] rounded-lg flex items-center justify-center font-black text-black text-[11px]">
              {initiales}
            </div>

            <div
              className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#22c55e] border-2 ${
                dark
                  ? "border-[#0B0B0B]"
                  : "border-[#FCFCFC]"
              }`}
            />
          </div>

          {open && (
            <div className="flex-1 min-w-0">
              <p
                className={`text-[12px] font-bold truncate leading-none ${userNm}`}
              >
                {displayName}
              </p>

              <p
                className={`text-[10px] mt-0.5 truncate ${userRl}`}
              >
               
              </p>
            </div>
          )}
        </div>

        <div
          className={`relative z-10 flex items-center mt-2 px-1 ${
            open
              ? "justify-around"
              : "justify-center flex-col gap-1"
          }`}
        >
          <button
            onClick={onToggle}
            title="Thème"
            className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-200 ${
              dark
                ? "bg-[#FFD600] hover:bg-yellow-300"
                : "bg-[#111] hover:bg-[#333]"
            }`}
          >
            {dark ? (
              <Sun
                size={16}
                className="text-black"
              />
            ) : (
              <Moon
                size={16}
                className="text-white"
              />
            )}
          </button>

          <button
            title="Paramètres"
            className={`w-9 h-9 rounded-xl flex items-center justify-center hover:scale-[1.05] transition-all duration-200 ${settingsBtn}`}
          >
            <Settings size={16} />
          </button>

          <button
            onClick={() => logout.mutate()}
            disabled={logout.isPending}
            title="Déconnexion"
            className={`w-9 h-9 rounded-xl flex items-center justify-center hover:scale-[1.05] transition-all duration-200 ${logoutBtn}`}
          >
            {logout.isPending ? (
              <span className="w-4 h-4 border-2 border-red-500 border-t-transparent rounded-full animate-spin" />
            ) : (
              <LogOut size={16} />
            )}
          </button>
        </div>
      </div>
    </motion.aside>
  );
}