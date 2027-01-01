import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";

import { loginWithEmail } from "@/lib/firebase-auth";
import { adminAuth } from "@/lib/firebase-admin";
import { userRepository } from "@/lib/database/repositories/user.repository";
import type { Role } from "@/lib/dashboard-data";
import type { UserSession } from "./permissions";

import { FieldValue } from "firebase-admin/firestore";

import { loginWithEmail } from "@/lib/firebase-auth";
import { adminAuth } from "@/lib/firebase-admin";
import { usersCollection } from "@/lib/firestore";
import { type Role } from "@/lib/dashboard-data";
import type { UserSession } from "./permissions";

function isRole(value: unknown): value is Role {
  return value === "user" || value === "admin" || value === "superadmin";
}

async function getOrCreateProfile(
  uid: string,
  email: string | null,
  name: string | null,
  signInProvider: "password" | "google" = "password",
  photoURL: string | null = null
) {
  const profile = await userRepository.resolveAuthProfile({
    uid,
    email,
    name,
    provider: signInProvider,
    photoURL,
  });

  return {
    uid,
    email: profile.email,
    name: profile.name,
    role: profile.role,
    status: profile.status,
    provider: profile.provider,
  const userDoc = await usersCollection.doc(uid).get();
  let role: Role = "user";
  let status = "active";
  let provider = signInProvider;
  let profileEmail = email;
  let profileName = name;

  if (userDoc.exists) {
    const data = userDoc.data();
    role = isRole(data?.role) ? data.role : "user";
    status = data?.status ?? "active";
    provider =
      signInProvider === "google"
        ? "google"
        : data?.provider ?? signInProvider;
    profileEmail = email ?? data?.email ?? null;
    profileName = name ?? data?.name ?? null;

    if (signInProvider === "google") {
      await usersCollection.doc(uid).set(
        {
          email: profileEmail,
          name: profileName,
          photoURL: photoURL ?? data?.photoURL ?? null,
          provider,
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      );
    }
  } else {
    await usersCollection.doc(uid).set({
      uid,
      name: profileName,
      email: profileEmail,
      ...(signInProvider === "google" ? { photoURL } : {}),
      role: "user",
      status: "active",
      provider: signInProvider,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
  }

  return {
    uid,
    email: profileEmail,
    name: profileName,
    role,
    status,
    provider,
  };
}

export const authOptions = {
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        firebaseIdToken: { label: "Firebase ID token", type: "text" },
      },
      async authorize(credentials) {
        const creds = credentials as { email?: string; password?: string } | undefined;

        if (typeof credentials?.firebaseIdToken === "string") {
          try {
            const decoded = await adminAuth.verifyIdToken(
              credentials.firebaseIdToken,
              true
            );

            if (decoded.firebase.sign_in_provider !== "google.com") {
              return null;
            }

            const profile = await getOrCreateProfile(
              decoded.uid,
              decoded.email ?? null,
              decoded.name ?? null,
              "google",
              decoded.picture ?? null
            );

            if (profile.status !== "active") {
              return null;
            }

            return {
              id: decoded.uid,
              ...profile,
            } as UserSession;
          } catch (error) {
            const message = error instanceof Error ? error.message : "";
            if (
              [
                "auth/argument-error",
                "auth/id-token-expired",
                "auth/id-token-revoked",
                "auth/invalid-id-token",
                "auth/user-disabled",
              ].some((code) => message.includes(code))
            ) {
              return null;
            }

            console.error("Firebase token sign-in error:", error);
            throw new Error("Unable to sign in. Please try again.");
          }
        }

        if (!creds?.email || !creds?.password) {
          return null;
        }

        try {
          const firebaseUser = await loginWithEmail(
            creds.email,
            creds.password
          );

          const idToken = firebaseUser.idToken;
          const decoded = await adminAuth.verifyIdToken(idToken, true);

          const profile = await getOrCreateProfile(
            decoded.uid,
            decoded.email ?? null,
            decoded.name ?? null
          );

          if (profile.status !== "active") {
            return null;
          }

          return {
            id: decoded.uid,
            uid: decoded.uid,
            email: profile.email,
            name: profile.name,
            role: profile.role,
            status: profile.status,
            provider: profile.provider,
          } as UserSession;
        } catch (error) {
          const message = error instanceof Error ? error.message : "";
          if (
            [
              "INVALID_LOGIN_CREDENTIALS",
              "INVALID_PASSWORD",
              "USER_NOT_FOUND",
              "EMAIL_NOT_FOUND",
              "USER_DISABLED",
            ].some((code) => message.includes(code))
          ) {
            return null;
          }

          console.error("Credentials sign-in error:", error);
          throw new Error("Unable to sign in. Please try again.");
        }
      },
    }),
  ],
  pages: {
    signIn: "/login",
    error: "/login",
  },
    callbacks: {
      async jwt(params: unknown) {
        const { token, user } = params as {
          token: Record<string, unknown>;
          user?: Partial<UserSession>;
        };

        if (user) {
          token.uid = user.uid ?? token.uid;
          token.role = user.role ?? token.role;
          token.status = user.status ?? token.status;
          token.provider = user.provider ?? token.provider;
          token.email = user.email ?? token.email;
          token.name = user.name ?? token.name;
        }

        return token;
      },
      async session(params: unknown): Promise<{ user: UserSession; expires: string }> {
        const { session, token } = params as {
          session: { user?: Record<string, unknown>; expires?: string };
          token?: Record<string, unknown>;
        };

        if (token) {
          session.user = {
            id: String(token.sub ?? token.uid ?? ""),
            uid: String(token.uid ?? ""),
            email: ((token.email as string) ?? null),
            name: ((token.name as string) ?? null),
            role: ((token.role as Role) ?? "user"),
            status: String(token.status ?? "active"),
            provider: String(token.provider ?? "password"),
          } as UserSession;
        }

        return {
          user: session.user as UserSession,
          expires: String(session.expires ?? new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()),
        };
      },
    },
};

const nextAuth = NextAuth(authOptions);

export const { handlers, auth, signIn, signOut } = nextAuth;
export default nextAuth;