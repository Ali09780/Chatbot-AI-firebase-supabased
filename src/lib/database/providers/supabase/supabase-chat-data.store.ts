import "server-only";

import { ChatNotFoundError, DatabaseError } from "@/lib/database/database.errors";
import type {
  ChatDataStore,
  ChatMessageRecord,
  JsonValue,
  NewChatMessage,
} from "@/lib/database/database.types";
import { chatMessageRecordSchema } from "@/lib/database/providers/supabase/supabase.types";
import { supabaseAdmin } from "@/lib/supabase-admin";

function parseMessages(value: unknown): ChatMessageRecord[] {
  if (!Array.isArray(value)) {
    throw new DatabaseError(
      "Append chat messages",
      "Supabase returned an invalid message list.",
      "INVALID_DATABASE_RESULT"
    );
  }

  return value.map((message) => {
    const result = chatMessageRecordSchema.safeParse(message);
    if (!result.success) {
      throw new DatabaseError(
        "Append chat messages",
        `Supabase returned an invalid message: ${result.error.message}`,
        "INVALID_DATABASE_RECORD"
      );
    }
    return result.data;
  });
}

export class SupabaseChatDataStore implements ChatDataStore {
  async findMessages(chatId: string): Promise<ChatMessageRecord[]> {
    const { data, error } = await supabaseAdmin
      .from("messages")
      .select("*")
      .eq("chat_id", chatId)
      .order("message_order", { ascending: true });

    if (error) {
      throw new DatabaseError("Find chat messages", error.message, error.code);
    }

    return parseMessages(data);
  }

  async appendMessages(
    chatId: string,
    uid: string,
    messages: readonly NewChatMessage[]
  ): Promise<ChatMessageRecord[]> {
    const p_messages: JsonValue[] = messages.map((message) => ({
      role: message.role,
      content: message.content,
    }));

    const { data, error } = await supabaseAdmin.rpc("append_chat_messages", {
      p_chat_id: chatId,
      p_uid: uid,
      p_messages,
    });

    if (error) {
      if (error.code === "P0002" || error.message.includes("CHAT_NOT_FOUND")) {
        throw new ChatNotFoundError();
      }
      throw new DatabaseError("Append chat messages", error.message, error.code);
    }

    return parseMessages(data);
  }
}
