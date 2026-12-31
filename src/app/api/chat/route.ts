import { ApiError } from "@google/genai";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { auth } from "@/lib/auth/options";
import {
  generateGeminiResponse,
  GeminiConfigurationError,
} from "@/lib/gemini";

const MAX_REQUEST_BYTES = 64 * 1024;
const MAX_MESSAGES = 30;
const MAX_TOTAL_MESSAGE_CHARACTERS = 30_000;

const chatRequestSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "model"]),
        content: z.string().trim().min(1).max(4_000),
      })
    )
    .min(1)
    .max(MAX_MESSAGES),
});

function invalidRequest() {
  return NextResponse.json(
    { success: false, message: "Invalid chat request." },
    { status: 400 }
  );
}

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.uid || session.user.status !== "active") {
    return NextResponse.json(
      { success: false, message: "Unauthorized" },
      { status: 401 }
    );
  }

  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > MAX_REQUEST_BYTES) {
    return NextResponse.json(
      { success: false, message: "Chat request is too large." },
      { status: 413 }
    );
  }

  const rawBody = await request.text();
  if (new TextEncoder().encode(rawBody).byteLength > MAX_REQUEST_BYTES) {
    return NextResponse.json(
      { success: false, message: "Chat request is too large." },
      { status: 413 }
    );
  }

  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return invalidRequest();
  }

  const validation = chatRequestSchema.safeParse(body);
  if (!validation.success) {
    return invalidRequest();
  }

  const { messages } = validation.data;
  const messageCharacters = messages.reduce(
    (total, message) => total + message.content.length,
    0
  );
  if (
    messageCharacters > MAX_TOTAL_MESSAGE_CHARACTERS ||
    messages[0].role !== "user" ||
    messages[messages.length - 1].role !== "user" ||
    messages.some(
      (message, index) =>
        index > 0 && message.role === messages[index - 1].role
    )
  ) {
    return invalidRequest();
  }

  try {
    const reply = await generateGeminiResponse(messages);
    return NextResponse.json({ success: true, reply });
  } catch (error) {
    if (error instanceof GeminiConfigurationError) {
      console.error("Gemini chat is not configured.");
      return NextResponse.json(
        {
          success: false,
          message: "The AI service is not configured. Please contact support.",
        },
        { status: 503 }
      );
    }

    if (error instanceof ApiError && error.status === 429) {
      console.error("Gemini chat request was rate limited.");
      return NextResponse.json(
        {
          success: false,
          message: "The AI service is busy. Please wait a moment and try again.",
        },
        { status: 429 }
      );
    }

    console.error("Gemini chat generation failed:", {
      name: error instanceof Error ? error.name : "UnknownError",
      status: error instanceof ApiError ? error.status : undefined,
    });
    return NextResponse.json(
      {
        success: false,
        message: "The AI service could not generate a response. Please try again.",
      },
      { status: 502 }
    );
  }
}
