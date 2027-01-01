import { NextResponse } from "next/server";

import { getAuthenticatedUserId } from "@/lib/auth/api-session";
import { chatRepository } from "@/lib/database/repositories/chat.repository";

export async function GET() {
  try {
    const uid = await getAuthenticatedUserId();
    if (!uid) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const records = await chatRepository.listForUser(uid);
    const chats = records.map((record) => ({
      id: record.id,
      title: record.title,
      preview: record.preview,
      updatedAt: record.updated_at,
    }));

    return NextResponse.json({ success: true, chats });
  } catch (error) {
    console.error("Load chats error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to load chat history." },
      { status: 500 }
    );
  }
}

export async function POST() {
  try {
    const uid = await getAuthenticatedUserId();
    if (!uid) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const record = await chatRepository.createForUser(uid);

    return NextResponse.json({
      success: true,
      chat: {
        id: record.id,
        title: record.title,
        preview: record.preview,
        updatedAt: record.updated_at,
      },
    });
  } catch (error) {
    console.error("Create chat error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to create a new chat." },
      { status: 500 }
    );
  }
}
