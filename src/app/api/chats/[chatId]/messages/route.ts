import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { getAuthenticatedUserId } from "@/lib/auth/api-session";
import { ChatNotFoundError } from "@/lib/database/database.errors";
import { chatRepository } from "@/lib/database/repositories/chat.repository";

const messageContent = z.string().trim().min(1).max(10_000);
const messagesSchema = z.object({
  messages: z.tuple([
    z.object({ role: z.literal("user"), content: messageContent }),
    z.object({ role: z.literal("assistant"), content: messageContent }),
  ]),
});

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
      return NextResponse.json(
        { success: false, message: "Chat not found." },
        { status: 404 }
      );
    }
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
