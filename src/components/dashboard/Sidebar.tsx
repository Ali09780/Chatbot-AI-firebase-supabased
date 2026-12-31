"use client";

import Link from "next/link";
import { signOut } from "next-auth/react";
import {
  Home,
  LogOut,
  MessageSquarePlus,
  Settings,
  UserRound,
} from "lucide-react";
import { usePathname } from "next/navigation";

import { Logo } from "@/components/Logo";
import { ROLE_META, type Role } from "@/lib/dashboard-data";

type NavItem = {
  label: string;
  href: string;
  icon: typeof Home;
  badge?: string;
};

export function Sidebar({
  role,
  onRoleChange,
  className = "",
}: {
  role: Role;
  onRoleChange: (role: Role) => void;
  className?: string;
}) {
  const pathname = usePathname();
  const meta = ROLE_META[role];

  const items: NavItem[] = [
    { label: "New Chat", href: "/dashboard", icon: MessageSquarePlus },
    { label: "Chat History", href: "/dashboard/history", icon: MessageSquarePlus, badge: "12" },
    { label: "Dashboard", href: "/dashboard", icon: Home },
    { label: "Profile", href: "/dashboard/profile", icon: UserRound },
    { label: "Settings", href: "/dashboard/settings", icon: Settings },
  ];

  return (
    <aside className={`flex w-64 shrink-0 flex-col bg-navy text-slate-300 ${className}`}>
      <div className="px-5 pt-6">
        <Logo light />
      </div>

      <div className="px-4 pt-6">
        <Link
          href="/dashboard"
          className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white shadow-lg shadow-indigo-900/40 transition hover:bg-indigo-500"
        >
          <MessageSquarePlus className="h-4 w-4" />
          New Chat
        </Link>
      </div>

      <nav className="mt-6 flex-1 space-y-1 px-3">
        {items.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.label}
              href={item.href}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                active
                  ? "bg-white/10 text-white"
                  : "text-slate-400 hover:bg-white/5 hover:text-white"
              }`}
            >
              <item.icon className="h-4 w-4 shrink-0" />
              <span className="flex-1">{item.label}</span>
              {item.badge ? (
                <span className="rounded-full bg-indigo-500/20 px-2 py-0.5 text-[10px] font-semibold text-indigo-200">
                  {item.badge}
                </span>
              ) : null}
            </Link>
          );
        })}
      </nav>

      <div className="mx-3 my-2 h-px bg-white/10" />

      <div className="px-3 pb-4">
        <div className="rounded-xl bg-white/5 p-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Preview role
          </p>
          <div className="mt-2 flex gap-1.5">
            {(["user", "admin", "superadmin"] as Role[]).map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => onRoleChange(value)}
                aria-pressed={role === value}
                className={`flex-1 rounded-lg px-2 py-1.5 text-[10px] font-semibold capitalize transition ${
                  role === value
                    ? "bg-indigo-500 text-white"
                    : "bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white"
                }`}
              >
                {value === "superadmin" ? "SA" : value}
              </button>
            ))}
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
            {meta.description}
          </p>
        </div>

        <button
          type="button"
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="mt-3 flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-400 transition hover:bg-white/5 hover:text-white"
        >
          <LogOut className="h-4 w-4" />
          Logout
        </button>
      </div>
    </aside>
  );
}