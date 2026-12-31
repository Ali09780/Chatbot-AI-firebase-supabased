"use client";

import {
  Bell,
  Command,
  Search,
  ShieldCheck,
} from "lucide-react";

import type { UserSession } from "@/lib/auth/permissions";
import {
  getUserDisplayName,
  getUserInitials,
  ROLE_META,
  type Role,
} from "@/lib/dashboard-data";

export function Navbar({
  role,
  title,
  subtitle,
  user,
}: {
  role: Role;
  title: string;
  subtitle?: string;
  user: Pick<UserSession, "name" | "email">;
}) {
  const meta = ROLE_META[role];
  const displayName = getUserDisplayName(user.name, user.email);
  const initials = getUserInitials(user.name, user.email);

  return (
    <header className="flex flex-wrap items-center gap-3 border-b border-slate-200/80 bg-white/80 px-4 py-3.5 backdrop-blur sm:px-6">
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-base font-semibold tracking-tight text-slate-900 sm:text-lg">
          {title}
        </h1>
        {subtitle ? (
          <p className="mt-0.5 truncate text-xs text-slate-500">{subtitle}</p>
        ) : null}
      </div>

      <div className="hidden items-center gap-2 md:flex">
        <div className="relative">
          <Search
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
          />
          <input
            type="search"
            placeholder="Search chats, users..."
            aria-label="Search"
            className="h-9 w-56 rounded-xl border border-slate-200 bg-white pl-9 pr-8 text-xs text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 lg:w-64"
          />
          <kbd className="pointer-events-none absolute top-1/2 right-2.5 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded border border-slate-200 bg-slate-50 text-[10px] font-semibold text-slate-400">
            <Command className="h-3 w-3" />
          </kbd>
        </div>
      </div>

      <button
        type="button"
        aria-label="Notifications"
        className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-50 hover:text-slate-700"
      >
        <Bell className="h-4 w-4" />
        <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-rose-500 ring-2 ring-white" />
      </button>

      <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white py-1.5 pr-2.5 pl-1.5">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-xs font-semibold text-white">
          {initials}
        </span>
        <div className="hidden min-w-0 sm:block">
          <p className="truncate text-xs font-semibold text-slate-900">{displayName}</p>
          <p className="truncate text-[11px] text-slate-500">
            {user.email ?? "Email not provided"}
          </p>
        </div>
        <span className="ml-1 hidden items-center gap-1 rounded-md bg-indigo-50 px-2 py-1 text-[10px] font-semibold text-indigo-700 md:inline-flex">
          <ShieldCheck className="h-3 w-3" />
          {meta.badge}
        </span>
      </div>
    </header>
  );
}