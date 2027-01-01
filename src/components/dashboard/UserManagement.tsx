"use client";

import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  MoreHorizontal,
  Plus,
  Search,
  ShieldCheck,
  ShieldOff,
  UserPlus,
} from "lucide-react";

import { USERS_TABLE, type Role } from "@/lib/dashboard-data";
import { Badge, Card, CardHeader } from "@/components/ui/Card";

const ROLE_MANAGEMENT = [
  {
    role: "User",
    description: "Standard access to AI chat and own history.",
    current: 2180,
    change: "+42 this week",
  },
  {
    role: "Admin",
    description: "Monitoring and analytics across users.",
    current: 36,
    change: "+3 this week",
  },
  {
    role: "Superadmin",
    description: "Full platform administration.",
    current: 4,
    change: "No change",
  },
];

function StatusBadge({ status }: { status: string }) {
  return (
    <Badge tone={status === "Active" ? "green" : "slate"}>
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          status === "Active" ? "bg-emerald-500" : "bg-slate-400"
        }`}
      />
      {status}
    </Badge>
  );
}

export function UserManagement() {
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<"All" | Role>("All");
  const [showAdd, setShowAdd] = useState(false);
  const [activated, setActivated] = useState<Record<string, boolean>>({});

  const rows = useMemo(() => {
    return USERS_TABLE.filter((user) => {
      const matchesQuery =
        !query ||
        user.name.toLowerCase().includes(query.toLowerCase()) ||
        user.email.toLowerCase().includes(query.toLowerCase());
      const matchesRole = roleFilter === "All" || user.role === roleFilter;
      return matchesQuery && matchesRole;
    });
  }, [query, roleFilter]);

  return (
    <div className="space-y-3">
      <Card>
        <CardHeader
          title="User management"
          description="Invite, review and control access across your workspace."
          action={
            <button
              type="button"
              onClick={() => setShowAdd((prev) => !prev)}
              className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-500"
            >
              {showAdd ? <ArrowUpRight className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
              {showAdd ? "Close" : "Add user"}
            </button>
          }
        />

        {showAdd ? (
          <form
            onSubmit={(event) => event.preventDefault()}
            className="mx-5 mt-1 grid gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4 sm:grid-cols-2"
          >
            <label className="block text-xs font-medium text-slate-600">
              Full name
              <input
                required
                placeholder="New user"
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
              />
            </label>
            <label className="block text-xs font-medium text-slate-600">
              Email address
              <input
                required
                type="email"
                placeholder="user@example.com"
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
              />
            </label>
            <label className="block text-xs font-medium text-slate-600">
              Role
              <select className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100">
                <option>User</option>
                <option>Admin</option>
                <option>Superadmin</option>
              </select>
            </label>
            <div className="flex items-end gap-2">
              <button
                type="submit"
                className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 text-xs font-semibold text-white transition hover:bg-indigo-500"
              >
                <UserPlus className="h-3.5 w-3.5" />
                Create user
              </button>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : null}

        <div className="mt-3 flex flex-wrap items-center gap-2 px-5 pb-4">
          <div className="relative min-w-45 flex-1">
            <Search
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
            />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search users by name or email..."
              aria-label="Search users"
              className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-xs outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
            />
          </div>
          <select
            value={roleFilter}
            onChange={(event) => setRoleFilter(event.target.value as "All" | Role)}
            aria-label="Filter by role"
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-600 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
          >
            <option>All</option>
            <option>User</option>
            <option>Admin</option>
            <option>Superadmin</option>
          </select>
          <span className="text-xs text-slate-400">{rows.length} users</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-xs">
            <thead>
              <tr className="border-y border-slate-200 bg-slate-50/80 text-[11px] uppercase tracking-wider text-slate-500">
                <th className="px-5 py-2.5 font-semibold">User</th>
                <th className="px-4 py-2.5 font-semibold">Role</th>
                <th className="px-4 py-2.5 font-semibold">Status</th>
                <th className="px-4 py-2.5 font-semibold">Conversations</th>
                <th className="px-4 py-2.5 font-semibold">Last active</th>
                <th className="px-5 py-2.5 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((user) => {
                const isActive = activated[user.id] ?? user.status === "Active";
                return (
                  <tr key={user.id} className="transition hover:bg-slate-50/60">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[11px] font-semibold text-slate-600">
                          {user.name
                            .split(" ")
                            .map((part) => part[0])
                            .join("")}
                        </span>
                        <div className="min-w-0">
                          <p className="font-medium text-slate-900">{user.name}</p>
                          <p className="truncate text-[11px] text-slate-500">
                            {user.email} · {user.id}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        tone={
                          user.role === "Superadmin"
                            ? "indigo"
                            : user.role === "Admin"
                              ? "amber"
                              : "slate"
                        }
                      >
                        {user.role}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={isActive ? "Active" : "Inactive"} />
                    </td>
                    <td className="px-4 py-3 text-slate-600">{user.chats}</td>
                    <td className="px-4 py-3 text-slate-500">{user.lastActive}</td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            setActivated((prev) => ({
                              ...prev,
                              [user.id]: !isActive,
                            }))
                          }
                          aria-label={`${isActive ? "Deactivate" : "Activate"} ${user.name}`}
                          className={`flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-semibold transition ${
                            isActive
                              ? "text-amber-600 hover:bg-amber-50"
                              : "text-emerald-600 hover:bg-emerald-50"
                          }`}
                        >
                          {isActive ? (
                            <ShieldOff className="h-3.5 w-3.5" />
                          ) : (
                            <ShieldCheck className="h-3.5 w-3.5" />
                          )}
                          {isActive ? "Deactivate" : "Activate"}
                        </button>
                        <button
                          type="button"
                          aria-label={`More actions for ${user.name}`}
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-slate-400">
                    No users match your filters.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </Card>

      <Card>
        <CardHeader
          title="Role management"
          description="Assign capabilities to each role on the platform."
        />
        <div className="grid gap-3 p-5 sm:grid-cols-3">
          {ROLE_MANAGEMENT.map((entry) => (
            <div key={entry.role} className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-indigo-600" />
                  <p className="text-sm font-semibold text-slate-900">{entry.role}</p>
                </div>
                <Badge tone="indigo">{entry.current.toLocaleString()}</Badge>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-500">
                {entry.description}
              </p>
              <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400">
                <span>{entry.change}</span>
                <button
                  type="button"
                  className="font-semibold text-indigo-600 transition hover:text-indigo-500"
                >
                  Edit
                </button>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}