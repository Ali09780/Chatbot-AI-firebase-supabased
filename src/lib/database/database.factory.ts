import "server-only";

import type { ZodType } from "zod";

import type { AbstractDatabase } from "@/lib/database/abstract/database.abstract";
import type { ChatDataStore } from "@/lib/database/database.types";
import {
  chatRecordSchema,
  userProfileRecordSchema,
} from "@/lib/database/database.schemas";
import type {
  ChatRecord,
  UserProfileRecord,
} from "@/lib/database/database.types";

import { FirebaseChatDataStore } from "./providers/firebase/firebase-chat-data.store";
import { FirebaseDatabase } from "./providers/firebase/firebase.database";
import { SupabaseChatDataStore } from "./providers/supabase/supabase-chat-data.store";
import { SupabaseDatabase } from "./providers/supabase/supabase.database";

export type DatabaseProvider = "firebase" | "supabase";

export function getDatabaseProvider(): DatabaseProvider {
  const provider = process.env.DATABASE_PROVIDER?.trim() || "supabase";
  if (provider === "firebase" || provider === "supabase") {
    return provider;
  }
  throw new Error(
    `Unsupported DATABASE_PROVIDER "${provider}". Use "firebase" or "supabase".`
  );
}

export function createDatabase<T>(
  tableName: string,
  idColumn: keyof T & string,
  recordSchema: ZodType<T>
): AbstractDatabase<T> {
  switch (getDatabaseProvider()) {
    case "firebase":
      return new FirebaseDatabase(tableName, idColumn, recordSchema);
    case "supabase":
      return new SupabaseDatabase(tableName, idColumn, recordSchema);
  }
}

export function createUserDatabase(): AbstractDatabase<UserProfileRecord> {
  return createDatabase("users", "uid", userProfileRecordSchema);
}

export function createChatDatabase(): AbstractDatabase<ChatRecord> {
  return createDatabase("chats", "id", chatRecordSchema);
}

export function createChatDataStore(): ChatDataStore {
  switch (getDatabaseProvider()) {
    case "firebase":
      return new FirebaseChatDataStore();
    case "supabase":
      return new SupabaseChatDataStore();
  }
}
