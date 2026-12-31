import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { FieldValue } from "firebase-admin/firestore";

import { loginWithEmail } from "@/lib/firebase-auth";
import { adminAuth } from "@/lib/firebase-admin";
import { usersCollection } from "@/lib/firestore";
import { type Role } from "@/lib/dashboard-data";
import type { UserSession } from "./permissions";

const FIREBASE_AUTH_URL =
  "https://identitytoolkit.googleapis.com/v1/accounts";

const FIREBASE_API_KEY = process.env.FIREBASE_WEB_API_KEY;

async function signInWithIdp(idToken: string) {
  if (!FIREBASE_API_KEY) {
    throw new Error("Firebase web API key is missing");
  }

  const response = await fetch(
    `${FIREBASE_AUTH_URL}:signInWithIdp?key=${FIREBASE_API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        postBody: `id_token=${idToken}&providerId=google.com`,
        requestUri: "http://localhost",
        returnSecureToken: true,
      }),
      cache: "no-store",
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error?.message || "Google sign-in failed");
  }

  return data.idToken;
}

async function getOrCreateProfile(
  uid: string,
  email: string | null,
  name: string | null,
  signInProvider: "password" | "google" = "password"
) {
  const userDoc = await usersCollection.doc(uid).get();
  let role: Role = "user";
  let status = "active";
  let provider = signInProvider;

  if (userDoc.exists) {
    const data = userDoc.data();
    role = (data?.role as Role) ?? "user";
    status = data?.status ?? "active";
    provider = signInProvider === "google"
      ? "google"
      : data?.provider ?? signInProvider;

    if (signInProvider === "google") {
      await usersCollection.doc(uid).set(
        {
          email: email ?? data?.email ?? null,
          name: name ?? data?.name ?? null,
          provider,
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      );
    }
  } else {
    await usersCollection.doc(uid).set({
      uid,
      name,
      email,
      role: "user",
      status: "active",
      provider: signInProvider,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
  }

  return { uid, email, name, role, status, provider };
}

export const authOptions = {
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const creds = credentials as { email?: string; password?: string } | undefined;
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
    Google({
      clientId: process.env.AUTH_GOOGLE_ID || process.env.GOOGLE_CLIENT_ID,
      clientSecret:
        process.env.AUTH_GOOGLE_SECRET || process.env.GOOGLE_CLIENT_SECRET,
    }),
  ],
  pages: {
    signIn: "/login",
    error: "/login",
  },
    callbacks: {
      async signIn(params: unknown) {
        const { account, profile, user } = params as {
          account?: { provider?: string; id_token?: string } | null;
          profile?: Record<string, unknown>;
          user?: Record<string, unknown>;
        };

        if (account?.provider === "google") {
          const idToken = account.id_token;
          if (!idToken) {
            return false;
          }

          try {
            const firebaseIdToken = await signInWithIdp(idToken);
            const decoded = await adminAuth.verifyIdToken(firebaseIdToken, true);

            const profileData = await getOrCreateProfile(
              decoded.uid,
              decoded.email ?? null,
              decoded.name ?? null,
              "google"
            );

            if (profileData.status !== "active") {
              return false;
            }

            const sessionUser = {
              id: decoded.uid,
              uid: profileData.uid,
              email: profileData.email,
              name: profileData.name,
              role: profileData.role,
              status: profileData.status,
              provider: profileData.provider,
            };

            if (user) {
              Object.assign(user, sessionUser);
            }
            if (profile) {
              Object.assign(profile, sessionUser);
            }

            return true;
          } catch (error) {
            console.error("Google sign-in error:", error);
            return false;
          }
        }

        return true;
      },
      async jwt(params: unknown) {
        const { token, user, account, profile } = params as {
          token: Record<string, unknown>;
          user?: Partial<UserSession>;
          account?: { provider?: string } | null;
          profile?: Record<string, unknown>;
        };

        if (user) {
          token.uid = user.uid ?? token.uid;
          token.role = user.role ?? token.role;
          token.status = user.status ?? token.status;
          token.provider = user.provider ?? token.provider;
          token.email = user.email ?? token.email;
          token.name = user.name ?? token.name;
        }

        if (account?.provider === "google" && profile) {
          token.uid = profile.uid ?? token.uid;
          token.role = profile.role ?? token.role;
          token.status = profile.status ?? token.status;
          token.provider = profile.provider ?? token.provider;
          token.email = profile.email ?? token.email;
          token.name = profile.name ?? token.name;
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