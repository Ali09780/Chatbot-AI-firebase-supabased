import type { ZodType } from "zod";

import type { AbstractDatabase } from "@/lib/database/abstract/database.abstract";
import type { ChatDataStore } from "@/lib/database/database.types";
import type {
  ChatRecord,
  UserProfileRecord,
} from "@/lib/database/database.types";
import {
  chatRecordSchema,
  userProfileRecordSchema,
} from "@/lib/database/providers/supabase/supabase.types";

import { SupabaseChatDataStore } from "./providers/supabase/supabase-chat-data.store";
import { SupabaseDatabase } from "./providers/supabase/supabase.database";

export function createDatabase<T>(
  tableName: string,
  idColumn: keyof T & string,
  recordSchema: ZodType<T>
): AbstractDatabase<T> {
  return new SupabaseDatabase(tableName, idColumn, recordSchema);
}

export function createUserDatabase(): AbstractDatabase<UserProfileRecord> {
  return createDatabase("users", "uid", userProfileRecordSchema);
}

export function createChatDatabase(): AbstractDatabase<ChatRecord> {
  return createDatabase("chats", "id", chatRecordSchema);
}

export function createChatDataStore(): ChatDataStore {
  return new SupabaseChatDataStore();
}
