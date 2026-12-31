"use client";

import {
  Bell,
  Check,
  Shield,
  Sparkles,
} from "lucide-react";

import { ACTIVITY, getUserDisplayName, getUserInitials } from "@/lib/dashboard-data";
import { ChatPanel } from "@/components/dashboard/ChatPanel";
import { UserManagement } from "@/components/dashboard/UserManagement";
import { Badge, Card, CardHeader } from "@/components/ui/Card";
import type { Role } from "@/lib/dashboard-data";
import type { UserSession } from "@/lib/auth/permissions";

function ActivityFeed() {
  return (
    <Card>
      <CardHeader
        title="Recent activity"
        description="Latest events across the platform."
        action={
          <button
            type="button"
            className="flex items-center gap-1 text-[11px] font-semibold text-indigo-600 transition hover:text-indigo-500"
          >
            View all <Bell className="h-3 w-3" />
          </button>
        }
      />
      <ul className="mt-2 divide-y divide-slate-100">
        {ACTIVITY.map((entry) => (
          <li key={entry.id} className="flex items-start gap-3 px-5 py-3">
            <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${entry.color}`} />
            <div className="min-w-0 flex-1">
              <p className="text-xs text-slate-700">
                <span className="font-semibold text-slate-900">{entry.user}</span>{" "}
                {entry.action}
              </p>
              <p className="mt-0.5 truncate text-[11px] text-slate-400">{entry.detail}</p>
            </div>
            <span className="shrink-0 text-[11px] text-slate-400">{entry.time}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function RoleSummary({ role }: { role: Role }) {
  return (
    <Card className="p-5">
      <div className="flex items-center gap-2">
        <Shield className="h-4 w-4 text-indigo-600" />
        <h3 className="text-sm font-semibold text-slate-900">Role overview</h3>
        <Badge tone="indigo" className="ml-auto">
          {role.toUpperCase()}
        </Badge>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-slate-500">
        You are previewing the <span className="font-semibold text-slate-700">{role}</span> experience.
        This is a UI preview only; no authorization is enforced.
      </p>
      <ul className="mt-3 space-y-2">
        {[
          "AI Chat",
          "Own chat history",
          "Profile",
          "Settings",
          ...(role === "admin" ? ["Monitor conversations", "View chat activity"] : []),
          ...(role === "superadmin" ? ["User management", "Role management", "Add / deactivate users"] : []),
        ].map((item) => (
          <li key={item} className="flex items-center gap-2 text-xs text-slate-600">
            <Check className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
            {item}
          </li>
        ))}
      </ul>
      <div className="mt-4 flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-700">
        <Sparkles className="h-3.5 w-3.5 shrink-0" />
        Switch roles in the sidebar to compare experiences.
      </div>
    </Card>
  );
}

function StatGrid() {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Card className="p-4">
        <p className="text-xs font-medium text-slate-500">Total users</p>
        <p className="mt-1.5 text-xl font-semibold text-slate-900">2,481</p>
        <Badge tone="green" className="mt-2">+12.4% this month</Badge>
      </Card>
      <Card className="p-4">
        <p className="text-xs font-medium text-slate-500">Total conversations</p>
        <p className="mt-1.5 text-xl font-semibold text-slate-900">18,932</p>
        <Badge tone="green" className="mt-2">+8.1% this month</Badge>
      </Card>
      <Card className="p-4">
        <p className="text-xs font-medium text-slate-500">Avg. response</p>
        <p className="mt-1.5 text-xl font-semibold text-slate-900">1.4s</p>
        <Badge tone="indigo" className="mt-2">Improved latency</Badge>
      </Card>
      <Card className="p-4">
        <p className="text-xs font-medium text-slate-500">Active today</p>
        <p className="mt-1.5 text-xl font-semibold text-slate-900">864</p>
        <Badge tone="indigo" className="mt-2">Session-active users</Badge>
      </Card>
    </div>
  );
}

function ChatWorkspace({ user }: { user: UserSession }) {
  return (
    <div className="flex h-[600px] min-h-[480px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <ChatPanel userInitials={getUserInitials(user.name, user.email)} />
    </div>
  );
}

export function AdminView({ user }: { user: UserSession }) {
  return (
    <div className="space-y-3">
      <StatGrid />
      <div className="grid gap-3 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <UserManagement />
        </div>
        <div className="space-y-3">
          <RoleSummary role="admin" />
          <ActivityFeed />
        </div>
      </div>
      <ChatWorkspace user={user} />
    </div>
  );
}

export function SuperadminView({ user }: { user: UserSession }) {
  return (
    <div className="space-y-3">
      <StatGrid />
      <div className="grid gap-3 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <UserManagement />
        </div>
        <div className="space-y-3">
          <RoleSummary role="superadmin" />
          <ActivityFeed />
        </div>
      </div>
      <ChatWorkspace user={user} />
    </div>
  );
}

export function UserView({ user }: { user: UserSession }) {
  const displayName = getUserDisplayName(user.name, user.email);
  const signInMethod =
    user.provider === "password"
      ? "Email and password"
      : user.provider === "google"
        ? "Google"
        : user.provider;

  return (
    <div className="space-y-3">
      <Card className="p-5">
        <h2 className="text-sm font-semibold text-slate-900">Your account</h2>
        <dl className="mt-3 grid gap-3 text-xs sm:grid-cols-2 xl:grid-cols-4">
          <div>
            <dt className="text-slate-500">Name</dt>
            <dd className="mt-1 truncate font-medium text-slate-900">{displayName}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Email</dt>
            <dd className="mt-1 truncate font-medium text-slate-900">
              {user.email ?? "Email not provided"}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Role</dt>
            <dd className="mt-1 font-medium capitalize text-slate-900">
              {user.role}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Sign-in method</dt>
            <dd className="mt-1 font-medium capitalize text-slate-900">
              {signInMethod}
            </dd>
          </div>
        </dl>
      </Card>

      <ChatWorkspace user={user} />
    </div>
  );
}
