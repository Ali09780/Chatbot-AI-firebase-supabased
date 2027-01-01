"use client";

import { useState } from "react";

import { Sidebar } from "@/components/dashboard/Sidebar";
import { Navbar } from "@/components/dashboard/Navbar";
import {
  AdminView,
  SuperadminView,
  UserView,
} from "@/components/dashboard/Views";
import type { UserSession } from "@/lib/auth/permissions";
import {
  getUserDisplayName,
  ROLE_META,
  type Role,
} from "@/lib/dashboard-data";

export function DashboardClient({ user }: { user: UserSession }) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const role: Role = user.role;

  function changeRole() {
    // Role switching is for UI preview only; do not change the real session.
  }

  const meta = ROLE_META[role];

  let content: React.ReactNode;
  if (role === "admin") content = <AdminView user={user} />;
  else if (role === "superadmin") content = <SuperadminView user={user} />;
  else content = <UserView user={user} />;

  return (
    <div className="flex min-h-screen bg-slate-50">
      <div className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex">
        <Sidebar role={role} onRoleChange={changeRole} />
      </div>

      {mobileNavOpen ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            onClick={() => setMobileNavOpen(false)}
          />
          <div className="absolute inset-y-0 left-0">
            <Sidebar role={role} onRoleChange={changeRole} />
          </div>
        </div>
      ) : null}

      <div className="flex min-h-screen min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-20 flex items-center gap-2 border-b border-slate-200/80 bg-white/85 px-3 py-3 backdrop-blur sm:px-5">
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            aria-label="Open navigation"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:bg-slate-50 lg:hidden"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="h-4 w-4"
            >
              <path d="M4 6h16M4 12h16M4 18h16" strokeLinecap="round" />
            </svg>
          </button>
          <Navbar
            role={role}
            title={`${meta.label} workspace`}
            subtitle={meta.description}
            user={user}
          />
        </header>

        <main className="min-h-0 flex-1 overflow-y-auto p-3 pb-32 sm:p-4 sm:pb-32 lg:p-6 lg:pb-32">
          <div className="mx-auto flex max-w-6xl flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700">
                <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
                Signed in as {getUserDisplayName(user.name, user.email)} · {meta.label}
              </span>
              <span className="text-[11px] text-slate-400">
                Role is loaded from your server-side profile.
              </span>
            </div>
            {content}
          </div>
        </main>
      </div>
    </div>
  );
}
