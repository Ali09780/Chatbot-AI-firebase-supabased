import { FieldValue } from "firebase-admin/firestore";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { getAuthenticatedUserId } from "@/lib/auth/api-session";
import { ChatNotFoundError } from "@/lib/database/database.errors";
import { chatRepository } from "@/lib/database/repositories/chat.repository";
import { adminDb } from "@/lib/firebase-admin";
import { chatsCollection } from "@/lib/firestore";

const messageContent = z.string().trim().min(1).max(10_000);
const messagesSchema = z.object({
  messages: z.tuple([
    z.object({ role: z.literal("user"), content: messageContent }),
    z.object({ role: z.literal("assistant"), content: messageContent }),
  ]),
});

class ChatNotFoundError extends Error {}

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

function messageDocumentId(order: number) {
  return String(order).padStart(12, "0");
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ chatId: string }> }
) {
  try {
    const uid = await getAuthenticatedUserId();
    if (!uid) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const { chatId } = await params;
    const records = await chatRepository.findMessages(chatId, uid);
    const messages = records.map((record) => ({
      id: record.id,
      role: record.role,
      content: record.content,
      createdAt: record.created_at,
    }));

    return NextResponse.json({ success: true, messages });
  } catch (error) {
    if (error instanceof ChatNotFoundError) {
    const chatRef = chatsCollection.doc(chatId);
    const chatSnapshot = await chatRef.get();
    if (!chatSnapshot.exists || chatSnapshot.data()?.uid !== uid) {
      return NextResponse.json(
        { success: false, message: "Chat not found." },
        { status: 404 }
      );
    }

    const snapshot = await chatRef
      .collection("messages")
      .orderBy("order", "asc")
      .get();
    const messages = snapshot.docs.map((doc) => {
      const data = doc.data();
      return {
        id: doc.id,
        role: data.role,
        content: String(data.content ?? ""),
        createdAt: timestampToIso(data.createdAt),
      };
    });

    return NextResponse.json({ success: true, messages });
  } catch (error) {
    console.error("Load chat messages error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to load this conversation." },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ chatId: string }> }
) {
  try {
    const uid = await getAuthenticatedUserId();
    if (!uid) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const validation = messagesSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid messages.",
          errors: validation.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { chatId } = await params;
    const { messages } = validation.data;
    const records = await chatRepository.appendMessages(chatId, uid, messages);
    return NextResponse.json({
      success: true,
      messages: records.map((record) => ({
        id: record.id,
        role: record.role,
        content: record.content,
        createdAt: record.created_at,
    const chatRef = chatsCollection.doc(chatId);
    const { messages } = validation.data;
    const firstUserMessage = messages.find((message) => message.role === "user");
    const lastMessage = messages[messages.length - 1];
    let firstOrder = 0;

    await adminDb.runTransaction(async (transaction) => {
      const chatSnapshot = await transaction.get(chatRef);
      const chat = chatSnapshot.data();
      if (!chatSnapshot.exists || chat?.uid !== uid) {
        throw new ChatNotFoundError();
      }

      firstOrder = Number(chat.messageCount ?? 0);
      messages.forEach((message, index) => {
        const order = firstOrder + index;
        transaction.set(
          chatRef.collection("messages").doc(messageDocumentId(order)),
          {
            role: message.role,
            content: message.content,
            order,
            createdAt: FieldValue.serverTimestamp(),
          }
        );
      });

      const title =
        chat.title === "New chat" && firstUserMessage
          ? firstUserMessage.content.slice(0, 57).trimEnd() +
            (firstUserMessage.content.length > 57 ? "..." : "")
          : chat.title ?? "New chat";

      transaction.update(chatRef, {
        title,
        preview: lastMessage.content.slice(0, 200),
        updatedAt: FieldValue.serverTimestamp(),
        messageCount: firstOrder + messages.length,
      });
    });

    const createdAt = new Date().toISOString();
    return NextResponse.json({
      success: true,
      messages: messages.map((message, index) => ({
        id: messageDocumentId(firstOrder + index),
        role: message.role,
        content: message.content,
        createdAt,
      })),
    });
  } catch (error) {
    if (error instanceof ChatNotFoundError) {
      return NextResponse.json(
        { success: false, message: "Chat not found." },
        { status: 404 }
      );
    }
    console.error("Save chat messages error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to save your messages." },
      { status: 500 }
    );
  }
}
