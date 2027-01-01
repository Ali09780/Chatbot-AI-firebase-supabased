import { type DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      uid: string;
      email: string | null;
      name: string | null;
      role: "user" | "admin" | "superadmin";
      status: string;
      provider: string;
    } & DefaultSession["user"];
  }

  interface User {
    id: string;
    uid: string;
    email: string | null;
    name: string | null;
    role: "user" | "admin" | "superadmin";
    status: string;
    provider: string;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    uid?: string;
    role?: "user" | "admin" | "superadmin";
    status?: string;
    provider?: string;
  }
}