import { adminAuth } from "@/lib/firebase-admin";
import { usersCollection } from "@/lib/firestore";
import { type Role } from "@/lib/dashboard-data";
import type { UserSession } from "./permissions";

type SessionUserLike = {
  id?: unknown;
  uid?: unknown;
  email?: unknown;
  name?: unknown;
  role?: unknown;
  status?: unknown;
  provider?: unknown;
};

type SessionLike = {
  user?: SessionUserLike | null;
};

export async function getCurrentUserFromSession(session: unknown): Promise<UserSession | null> {
  const s = session as SessionLike | undefined;
  const user = s?.user;
  if (!user) return null;

  return {
    id: String(user.id ?? ""),
    uid: String(user.uid ?? ""),
    email: ((user.email as string) ?? null),
    name: ((user.name as string) ?? null),
    role: ((user.role as Role) ?? "user"),
    status: String(user.status ?? "active"),
    provider: String(user.provider ?? "password"),
  };
}

export async function verifyFirebaseIdToken(idToken: string) {
  const decoded = await adminAuth.verifyIdToken(idToken, true);

  const uid = decoded.uid;
  const email = decoded.email ?? null;
  const name = decoded.name ?? null;

  const userDoc = await usersCollection.doc(uid).get();
  let role: Role = "user";
  let status = "active";
  let provider = "password";

  if (userDoc.exists) {
    const data = userDoc.data();
    role = (data?.role as Role) ?? "user";
    status = data?.status ?? "active";
    provider = data?.provider ?? "password";
  } else {
    await usersCollection.doc(uid).set({
      uid,
      name,
      email,
      role: "user",
      status: "active",
      provider: "password",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  }

  return {
    uid,
    email,
    name,
    role,
    status,
    provider,
  };
}

export async function resolveSessionUser(token: unknown): Promise<UserSession | null> {
  const t = token as {
    uid?: unknown;
    sub?: unknown;
    email?: unknown;
    name?: unknown;
  } | undefined;

  if (!t?.uid) return null;

  const userDoc = await usersCollection.doc(String(t.uid)).get();
  if (!userDoc.exists) return null;

  const data = userDoc.data();

  return {
    id: String(t.sub ?? t.uid),
    uid: String(t.uid),
    email: String(t.email ?? data?.email ?? null),
    name: String(t.name ?? data?.name ?? null),
    role: ((data?.role as Role) ?? "user"),
    status: String(data?.status ?? "active"),
    provider: String(data?.provider ?? "password"),
  };
}