"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bot,
  ExternalLink,
  FileText,
  LogOut,
  Radio,
  Settings,
  Sliders,
  Terminal,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/admin", label: "Command Center", icon: Terminal },
  { href: "/admin/parameters", label: "Research Parameters", icon: Sliders },
  { href: "/admin/articles", label: "Editorial Queue", icon: FileText },
  { href: "/admin/settings", label: "Operations & Bots", icon: Settings },
];

export function AdminShell({
  children,
  title,
  subtitle,
  autoPilot = false,
}: {
  children: React.ReactNode;
  title: string;
  subtitle?: string;
  autoPilot?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#F3F4F6] text-[#111827]">
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-[#111827] text-white shrink-0 flex flex-col justify-between">
        <div>
          <div className="p-5 border-b border-slate-800">
            <Link href="/" className="block mb-3 bg-white rounded-md px-2.5 py-1.5">
              <Image
                src="/logo.jpeg"
                alt="AVS VISTA"
                width={1600}
                height={533}
                className="w-full h-auto object-contain"
              />
            </Link>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-red-400">
              <Bot className="w-4 h-4" />
              AVS Newsroom OS
            </div>
            <h1 className="mt-1 font-display text-xl font-bold tracking-tight text-white">
              Agent Control Desk
            </h1>
            <div className="mt-2 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-slate-800 text-[11px] text-slate-300">
              <Radio
                className={`w-3 h-3 ${
                  autoPilot ? "text-emerald-400 animate-pulse" : "text-amber-400"
                }`}
              />
              {autoPilot ? "Auto-Pilot Active" : "Review Mode Active"}
            </div>
          </div>

          <nav className="p-3 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-[#B91C1C] text-white"
                      : "text-slate-300 hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-800 space-y-2">
          <Link
            href="/"
            className="flex items-center justify-center gap-2 w-full px-3 py-2 bg-slate-800 hover:bg-slate-700 text-xs font-semibold uppercase tracking-wider text-white rounded-md transition-colors"
          >
            View Live News Portal
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="flex items-center justify-center gap-2 w-full px-3 py-1.5 border border-slate-700 hover:bg-slate-800 text-[11px] font-semibold uppercase tracking-wider text-slate-300 rounded-md transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-gray-200 px-6 py-4">
          <h2 className="font-display text-2xl font-bold text-[#111827]">{title}</h2>
          {subtitle && <p className="text-xs sm:text-sm text-gray-500 mt-0.5">{subtitle}</p>}
        </header>

        <main className="flex-1 p-5 sm:p-6 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
