import { NextResponse } from "next/server";

import {
  createUserDatabase,
  getDatabaseProvider,
} from "@/lib/database/database.factory";
import { adminAuth } from "@/lib/firebase-admin";
import { adminAuth, adminDb } from "@/lib/firebase-admin";

export async function GET() {
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json(
      { error: "Not found" },
      { status: 404 }
    );
  }

  try {
    // Test Firebase Authentication
    await adminAuth.listUsers(1);

    // Test the application database
    await createUserDatabase().findAll({ limit: 1 });

    return NextResponse.json({
      success: true,
      message: "Authentication and database connected successfully!",
      services: {
        authentication: "Connected",
        database: "Connected",
        databaseProvider: getDatabaseProvider(),
      },
    });
  } catch (error) {
    console.error("Health check error:", error);
    // Test Firestore
    await adminDb.collection("users").limit(1).get();

    return NextResponse.json({
      success: true,
      message: "Firebase connected successfully!",
      services: {
        authentication: "Connected",
        firestore: "Connected",
      },
    });
  } catch (error) {
    console.error("Firebase connection error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Service connection failed",
        message: "Firebase connection failed",
      },
      { status: 500 }
    );
  }
}