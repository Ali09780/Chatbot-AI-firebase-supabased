import type { Role } from "@/lib/dashboard-data";

export type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue | undefined };

type ScalarFilterValue = string | number | boolean | null;

export type DatabaseFilter<T> =
  | {
      field: keyof T & string;
      operator: "eq" | "neq" | "gt" | "gte" | "lt" | "lte";
      value: Exclude<ScalarFilterValue, null>;
    }
  | {
      field: keyof T & string;
      operator: "like" | "ilike";
      value: string;
    }
  | {
      field: keyof T & string;
      operator: "in";
      value: readonly Exclude<ScalarFilterValue, null>[];
    }
  | {
      field: keyof T & string;
      operator: "is";
      value: boolean | null;
    };

export type FindOptions<T> = {
  filters?: readonly DatabaseFilter<T>[];
  orderBy?: keyof T & string;
  ascending?: boolean;
  limit?: number;
};

export type UserProfileRecord = {
  uid: string;
  email: string | null;
  name: string | null;
  photo_url: string | null;
  role: Role;
  status: string;
  provider: string;
  permissions: JsonValue;
  metadata: Record<string, JsonValue>;
  created_at: string;
  updated_at: string;
};

export type ChatRecord = {
  id: string;
  uid: string;
  title: string;
  preview: string;
  message_count: number;
  created_at: string;
  updated_at: string;
};

export type ChatMessageRecord = {
  id: string;
  chat_id: string;
  message_order: number;
  role: "user" | "assistant";
  content: string;
  created_at: string;
};

export type NewChatMessage = Pick<ChatMessageRecord, "role" | "content">;

export interface ChatDataStore {
  findMessages(chatId: string): Promise<ChatMessageRecord[]>;
  appendMessages(
    chatId: string,
    uid: string,
    messages: readonly NewChatMessage[]
  ): Promise<ChatMessageRecord[]>;
}
