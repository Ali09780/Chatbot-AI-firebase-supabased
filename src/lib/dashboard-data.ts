export type Role = "user" | "admin" | "superadmin";

export type RoleMeta = {
  id: Role;
  label: string;
  badge: string;
  description: string;
  permissions: string[];
};

export const ROLE_META: Record<Role, RoleMeta> = {
  user: {
    id: "user",
    label: "User",
    badge: "USER",
    description: "Chat with the assistant and manage your own conversations.",
    permissions: [
      "AI Chat",
      "Own chat history",
      "Profile",
      "Settings",
    ],
  },
  admin: {
    id: "admin",
    label: "Admin",
    badge: "ADMIN",
    description: "Monitor usage and conversations across all users.",
    permissions: [
      "All User features",
      "Total users & conversations",
      "Monitor conversations",
      "View chat activity",
    ],
  },
  superadmin: {
    id: "superadmin",
    label: "Superadmin",
    badge: "SUPERADMIN",
    description: "Full platform control, including user and role management.",
    permissions: [
      "All Admin features",
      "User management",
      "Add & deactivate users",
      "Role management",
    ],
  },
};

export const DASHBOARD_ROLES: Role[] = ["user", "admin", "superadmin"];

export type ChatMessage = {
  id: string;
  role: "assistant" | "user";
  content: string;
  time: string;
};

export type Conversation = {
  id: string;
  title: string;
  preview: string;
  updatedAt: string;
};

export function getUserDisplayName(
  name: string | null,
  email: string | null
) {
  return name?.trim() || email?.split("@")[0] || "User";
}

export function getUserInitials(
  name: string | null,
  email: string | null
) {
  const displayName = getUserDisplayName(name, email);
  const initials = displayName
    .split(/[\s._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  return initials || "U";
}

export const ADMIN_STATS = [
  {
    label: "Total Users",
    value: "2,481",
    change: "+12.4%",
    trend: "up" as const,
    hint: "Active accounts this month",
    icon: "users",
  },
  {
    label: "Total Conversations",
    value: "18,932",
    change: "+8.1%",
    trend: "up" as const,
    hint: "Across all workspaces",
    icon: "messages",
  },
  {
    label: "Avg. Response",
    value: "1.4s",
    change: "-0.3s",
    trend: "down" as const,
    hint: "Improved latency",
    icon: "zap",
  },
  {
    label: "Active Today",
    value: "864",
    change: "+5.7%",
    trend: "up" as const,
    hint: "Session-active users",
    icon: "activity",
  },
];

export const USERS_TABLE = [
  { id: "U-1042", name: "Jane Doe", email: "jane.doe@example.com", role: "User", status: "Active", chats: 128, lastActive: "2m ago" },
  { id: "U-1041", name: "Alex Rivera", email: "alex.rivera@example.com", role: "User", status: "Active", chats: 94, lastActive: "18m ago" },
  { id: "U-1039", name: "Priya Nair", email: "priya.nair@example.com", role: "Admin", status: "Active", chats: 211, lastActive: "1h ago" },
  { id: "U-1036", name: "Marcus Lee", email: "marcus.lee@example.com", role: "User", status: "Inactive", chats: 37, lastActive: "3 days ago" },
  { id: "U-1031", name: "Sofia Alvarez", email: "sofia.a@example.com", role: "Superadmin", status: "Active", chats: 342, lastActive: "Just now" },
];

export const ROLE_MANAGEMENT = [
  { role: "User", description: "Standard access to AI chat and own history.", current: 2180, change: "+42 this week" },
  { role: "Admin", description: "Monitoring and analytics across users.", current: 36, change: "+3 this week" },
  { role: "Superadmin", description: "Full platform administration.", current: 4, change: "No change" },
];

export const ACTIVITY = [
  { id: "a1", user: "Jane Doe", action: "started a conversation", detail: "Python decorators explained", time: "2m ago", color: "bg-indigo-500" },
  { id: "a2", user: "Alex Rivera", action: "sent 12 messages", detail: "Technical interview prep", time: "18m ago", color: "bg-violet-500" },
  { id: "a3", user: "Priya Nair", action: "reviewed 5 conversations", detail: "Admin analytics", time: "1h ago", color: "bg-sky-500" },
  { id: "a4", user: "Marcus Lee", action: "was deactivated", detail: "Account policy", time: "3h ago", color: "bg-amber-500" },
  { id: "a5", user: "Sofia Alvarez", action: "updated role permissions", detail: "Admin roster", time: "5h ago", color: "bg-emerald-500" },
];