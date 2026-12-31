import { auth } from "@/lib/auth/options";

export async function getAuthenticatedUserId(): Promise<string | null> {
  const session = await auth();
  const user = session?.user as
    | { uid?: string; status?: string }
    | undefined;

  if (user?.status !== "active" || !user.uid) {
    return null;
  }

  return user.uid;
}
