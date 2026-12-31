import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/options";
import { usersCollection } from "@/lib/firestore";

export async function GET() {
  try {
    const session = await auth();

    if (!session?.user) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const sessionUser = session.user as {
      uid?: string;
      email?: string | null;
      name?: string | null;
      role?: string;
      status?: string;
      provider?: string;
    };

    const uid = sessionUser.uid;

    if (!uid) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const userDoc = await usersCollection.doc(uid).get();

    if (!userDoc.exists) {
      return NextResponse.json(
        { success: false, message: "User profile not found" },
        { status: 404 }
      );
    }

    const data = userDoc.data();

    return NextResponse.json({
      success: true,
      user: {
        uid,
        id: uid,
        email: data?.email ?? sessionUser.email ?? null,
        name: data?.name ?? sessionUser.name ?? null,
        role: data?.role ?? sessionUser.role ?? "user",
        status: data?.status ?? sessionUser.status ?? "active",
        provider: data?.provider ?? sessionUser.provider ?? "password",
        createdAt: data?.createdAt ?? null,
        updatedAt: data?.updatedAt ?? null,
      },
    });
  } catch {
    return NextResponse.json(
      { success: false, message: "Unable to load profile." },
      { status: 500 }
    );
  }
}