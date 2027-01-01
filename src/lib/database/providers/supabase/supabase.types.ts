import type { JsonValue } from "@/lib/database/database.types";

type AppendChatMessagesFunction = {
  Args: {
    p_chat_id: string;
    p_uid: string;
    p_messages: JsonValue[];
  };
  Returns: Record<string, unknown>[];
};

type DynamicTable = {
  Row: Record<string, unknown>;
  Insert: Record<string, unknown>;
  Update: Record<string, unknown>;
  Relationships: [];
};

export type SupabaseSchema = {
  public: {
    Tables: Record<string, DynamicTable>;
    Views: Record<string, never>;
    Functions: {
      append_chat_messages: AppendChatMessagesFunction;
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
