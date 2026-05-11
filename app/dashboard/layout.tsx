"use client";

import { useAuth } from "@/hooks/useAuth";
import Sidebar from "@/components/layout/Sidebar";
import Header from "@/components/layout/Header";
import { useDarkMode, toggleDarkMode } from "@/hooks/useDarkMode";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  useAuth();
  const dark = useDarkMode();

  return (
    <div className={`flex h-screen overflow-hidden ${
dark ? "bg-[#0f0f0f]" : "bg-[#FAFAFA]"   }`}>
      <Sidebar dark={dark} onToggle={toggleDarkMode} />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header dark={dark} onToggle={toggleDarkMode} />
        <main className="flex-1 overflow-y-auto p-6">
          {children}
        </main>
      </div>
    </div>
  );
}