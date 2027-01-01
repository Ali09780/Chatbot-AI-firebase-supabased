import { type Role } from "@/lib/dashboard-data";

export type UserSession = {
  id: string;
  uid: string;
  email: string | null;
  name: string | null;
  role: Role;
  status: string;
  provider: string;
};

export type SessionContext = {
  user: UserSession;
};

export function requireRole(
  allowed: Role | Role[]
): (context: SessionContext) => { allowed: boolean; user?: UserSession } {
  const roles = Array.isArray(allowed) ? allowed : [allowed];

  return (context: SessionContext) => {
    const { user } = context;

    if (!user) {
      return { allowed: false };
    }

    if (user.status !== "active") {
      return { allowed: false };
    }

    return { allowed: roles.includes(user.role), user };
  };
}

export function hasRole(user: UserSession | null | undefined, role: Role) {
  return Boolean(user && user.status === "active" && user.role === role);
}

export function canManageRoles(user: UserSession | null | undefined) {
  return hasRole(user, "superadmin");
}

export function canViewAllUsers(user: UserSession | null | undefined) {
  return hasRole(user, "admin") || hasRole(user, "superadmin");
}