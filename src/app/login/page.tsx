import type { Metadata } from "next";
import { connection } from "next/server";
import { redirect } from "next/navigation";

import { AuthShell } from "@/components/auth/AuthShell";
import { LoginForm } from "@/components/auth/LoginForm";
import { auth } from "@/lib/auth/options";
import type { UserSession } from "@/lib/auth/permissions";

export const instant = false;

export const metadata: Metadata = {
  title: "Sign In | AI Role Chatbot",
  description: "Sign in to your AI Role Chatbot workspace.",
};

export default async function LoginPage() {
  await connection();
  const session = await auth();
  const user = session?.user as UserSession | undefined;

  if (user?.uid && user.status === "active") {
    redirect("/dashboard");
  }

  return (
    <AuthShell variant="login">
      <LoginForm />
    </AuthShell>
  );
}
