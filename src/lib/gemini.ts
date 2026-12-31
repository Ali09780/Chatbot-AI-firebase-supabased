import "server-only";

import { GoogleGenAI, type Content } from "@google/genai";

export type GeminiMessage = {
  role: "user" | "model";
  content: string;
};

export class GeminiConfigurationError extends Error {}

const GEMINI_MODEL = "gemini-3.5-flash-lite";
const RESPONSE_INSTRUCTIONS =
  "Reply in clear English and organize answers as concise bullet points. " +
  "When code is requested, use fenced code blocks and explain it with relevant bullet points.";

let client: GoogleGenAI | undefined;

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new GeminiConfigurationError("GEMINI_API_KEY is not configured");
  }

  client ??= new GoogleGenAI({ apiKey });
  return client;
}

export async function generateGeminiResponse(
  messages: GeminiMessage[]
): Promise<string> {
  const contents: Content[] = messages.map(({ role, content }) => ({
    role,
    parts: [{ text: content }],
  }));

  const response = await getGeminiClient().models.generateContent({
    model: GEMINI_MODEL,
    contents,
    config: { systemInstruction: RESPONSE_INSTRUCTIONS },
  });
  const text = response.text?.trim();

  if (!text) {
    throw new Error("Gemini returned an empty response");
  }

  return text;
}
