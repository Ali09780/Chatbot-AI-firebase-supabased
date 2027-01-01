import { connection, NextResponse } from "next/server";
import { auth } from "@/lib/auth/options";
import { userRepository } from "@/lib/database/repositories/user.repository";

export async function GET() {
  await connection();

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

    const profile = await userRepository.findById(uid);
    if (!profile) {
      return NextResponse.json(
        { success: false, message: "User profile not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      user: {
        uid,
        id: uid,
        email: profile.email ?? sessionUser.email ?? null,
        name: profile.name ?? sessionUser.name ?? null,
        role: profile.role ?? sessionUser.role ?? "user",
        status: profile.status ?? sessionUser.status ?? "active",
        provider: profile.provider ?? sessionUser.provider ?? "password",
        createdAt: profile.created_at,
        updatedAt: profile.updated_at,
      },
    });
  } catch (error) {
    console.error("Load user profile error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to load profile." },
      { status: 500 }
    );
  }
}