import { NextResponse } from "next/server";

import { getAuthenticatedUserId } from "@/lib/auth/api-session";
import { chatRepository } from "@/lib/database/repositories/chat.repository";
import { FieldValue } from "firebase-admin/firestore";
import { NextResponse } from "next/server";

import { getAuthenticatedUserId } from "@/lib/auth/api-session";
import { chatsCollection } from "@/lib/firestore";

function timestampToIso(value: unknown): string {
  if (typeof value === "string") return value;
  if (value instanceof Date) return value.toISOString();
  if (
    value &&
    typeof value === "object" &&
    "toDate" in value &&
    typeof value.toDate === "function"
  ) {
    return value.toDate().toISOString();
  }
  return new Date(0).toISOString();
}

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
    const snapshot = await chatsCollection.where("uid", "==", uid).get();
    const chats = snapshot.docs
      .map((doc) => {
        const data = doc.data();
        return {
          id: doc.id,
          title: String(data.title ?? "New chat"),
          preview: String(data.preview ?? ""),
          updatedAt: timestampToIso(data.updatedAt),
        };
      })
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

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
    const chatRef = chatsCollection.doc();
    const now = new Date().toISOString();
    await chatRef.set({
      uid,
      title: "New chat",
      preview: "",
      messageCount: 0,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    return NextResponse.json({
      success: true,
      chat: {
        id: record.id,
        title: record.title,
        preview: record.preview,
        updatedAt: record.updated_at,
        id: chatRef.id,
        title: "New chat",
        preview: "",
        updatedAt: now,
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
