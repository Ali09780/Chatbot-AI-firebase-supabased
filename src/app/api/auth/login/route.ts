import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
 
import { loginWithEmail } from "@/lib/firebase-auth";
import { adminAuth } from "@/lib/firebase-admin";
import { userRepository } from "@/lib/database/repositories/user.repository";
import { FieldValue } from "firebase-admin/firestore";
 
import { loginWithEmail } from "@/lib/firebase-auth";
import { adminAuth } from "@/lib/firebase-admin";
import { usersCollection } from "@/lib/firestore";
 
const SESSION_DURATION_MS = 5 * 24 * 60 * 60 * 1000; // 5 days
 
const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address"),
  password: z.string().min(1, "Please enter your password"),
});
 
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
 
    const validation = loginSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Validation failed",
          errors: validation.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }
 
    const { email, password } = validation.data;
 
    // Check the email and password with Firebase
    const firebaseUser = await loginWithEmail(email, password);
    const idToken = firebaseUser.idToken;
 
    if (!idToken) {
      throw new Error("Firebase did not return an identity token");
    }
 
    const decoded = await adminAuth.verifyIdToken(idToken, true);
    const uid = decoded.uid;
    const profile = await userRepository.resolveAuthProfile({
      uid,
      email: decoded.email ?? email,
      name: decoded.name ?? null,
      provider: "password",
      photoURL: decoded.picture ?? null,
    });
 
    if (profile.status !== "active") {
 
    const userDoc = await usersCollection.doc(uid).get();
    let role = "user";
    let status = "active";
    let provider = "password";
    let name = decoded.name ?? null;
 
    if (userDoc.exists) {
      const data = userDoc.data();
      role = data?.role ?? "user";
      status = data?.status ?? "active";
      provider = data?.provider ?? "password";
      name = data?.name ?? decoded.name ?? null;
    } else {
      await usersCollection.doc(uid).set({
        uid,
        name,
        email,
        role,
        status,
        provider,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });
    }
 
    if (status !== "active") {
      return NextResponse.json(
        {
          success: false,
          message: "Your account has been deactivated. Please contact support.",
        },
        { status: 403 }
      );
    }
 
    // Create a session so the user stays signed in
    const sessionCookie = await adminAuth.createSessionCookie(idToken, {
      expiresIn: SESSION_DURATION_MS,
    });
 
    const response = NextResponse.json({
      success: true,
      message: "Signed in successfully.",
      user: {
        uid,
        id: uid,
        email: profile.email,
        name: profile.name,
        role: profile.role,
        status: profile.status,
        provider: profile.provider,
        email,
        name,
        role,
        status,
        provider,
      },
    });
 
    response.cookies.set("session", sessionCookie, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_DURATION_MS / 1000,
    });
 
    return response;
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Login failed";
 
    if (
      errorMessage.includes("INVALID_LOGIN_CREDENTIALS") ||
      errorMessage.includes("INVALID_PASSWORD") ||
      errorMessage.includes("USER_NOT_FOUND") ||
      errorMessage.includes("EMAIL_NOT_FOUND")
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid email or password." },
        { status: 401 }
      );
    }
 
    if (errorMessage.includes("USER_DISABLED")) {
      return NextResponse.json(
        {
          success: false,
          message: "Your account has been deactivated. Please contact support.",
        },
        { status: 403 }
      );
    }
 
    if (errorMessage.includes("TOO_MANY_ATTEMPTS_TRY_LATER")) {
      return NextResponse.json(
        { success: false, message: "Too many attempts. Please try again later." },
        { status: 429 }
      );
    }
 
    console.error("Login error:", error);
 
    return NextResponse.json(
      { success: false, message: "Unable to sign in. Please try again." },
      { status: 500 }
    );
  }
}
 