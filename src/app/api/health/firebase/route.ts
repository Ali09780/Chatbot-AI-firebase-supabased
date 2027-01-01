import { NextResponse } from "next/server";
import { adminAuth } from "@/lib/firebase-admin";
import { supabaseAdmin } from "@/lib/supabase-admin";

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
    const { error } = await supabaseAdmin.from("users").select("uid").limit(1);
    if (error) {
      throw error;
    }

    return NextResponse.json({
      success: true,
      message: "Authentication and database connected successfully!",
      services: {
        authentication: "Connected",
        database: "Connected",
      },
    });
  } catch (error) {
    console.error("Firebase connection error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Service connection failed",
      },
      { status: 500 }
    );
  }
}