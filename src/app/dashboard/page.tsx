import { redirect } from "next/navigation";

import { auth } from "@/lib/auth/options";
import type { UserSession } from "@/lib/auth/permissions";
import { DashboardClient } from "./DashboardClient";

export const instant = false;

export default async function DashboardPage() {
  const session = await auth();
  const user = session?.user as UserSession | undefined;

  if (!user?.uid || user.status !== "active") {
    redirect("/login");
  }

  return <DashboardClient user={user} />;
}
