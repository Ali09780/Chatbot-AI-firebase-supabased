import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { adminAuth } from "@/lib/firebase-admin";
import { userRepository } from "@/lib/database/repositories/user.repository";
import { FieldValue } from "firebase-admin/firestore";

import { adminAuth } from "@/lib/firebase-admin";
import { usersCollection } from "@/lib/firestore";
import { registerWithEmail } from "@/lib/firebase-auth";

// 1. Validate incoming registration data
const registerSchema = z.object({
  fullName: z.string().trim().min(3, "Name must be at least 3 characters"),
  email: z.string().trim().email("Please enter a valid email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

// 2. Handle registration request
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Validate request body
    const validation = registerSchema.safeParse(body);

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

    const { fullName, email, password } = validation.data;

    // 3. Create user in Firebase Authentication
    const firebaseUser = await registerWithEmail(email, password);

    const uid = firebaseUser.localId;

    if (!uid) {
      throw new Error("Firebase did not return a user ID");
    }

    try {
      // 4. Create the application profile in Supabase
      const now = new Date().toISOString();
      await userRepository.create({
        uid,
        name: fullName,
        email,
        photo_url: null,
        role: "user",
        status: "active",
        provider: "password",
        permissions: {},
        metadata: {},
        created_at: now,
        updated_at: now,
      });
    } catch (databaseError) {
      // Roll back the Authentication account if profile creation fails.
      // 4. Create user profile in Firestore
      await usersCollection.doc(uid).set({
        uid,
        name: fullName,
        email,
        role: "user",
        status: "active",
        createdAt: FieldValue.serverTimestamp(),
      });
    } catch (firestoreError) {
      // Roll back Authentication account if Firestore creation fails
      try {
        await adminAuth.deleteUser(uid);
      } catch (rollbackError) {
        console.error("User rollback failed:", rollbackError);
      }

      throw databaseError;
      throw firestoreError;
    }

    // 5. Return successful response
    return NextResponse.json(
      {
        success: true,
        message: "Account created successfully!",
        user: {
          uid,
          name: fullName,
          email,
          role: "user",
          status: "active",
        },
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    console.error("Registration error:", error);

    const errorMessage =
      error instanceof Error ? error.message : "Registration failed";

    if (errorMessage.includes("EMAIL_EXISTS")) {
      return NextResponse.json(
        {
          success: false,
          message: "This email is already registered.",
        },
        { status: 409 }
      );
    }

    if (errorMessage.includes("INVALID_EMAIL")) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid email address.",
        },
        { status: 400 }
      );
    }

    if (errorMessage.includes("WEAK_PASSWORD")) {
      return NextResponse.json(
        {
          success: false,
          message: "Password is too weak.",
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        message: "Unable to create account. Please try again.",
      },
      { status: 500 }
    );
  }
}