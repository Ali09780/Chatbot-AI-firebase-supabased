import { ChatNotFoundError } from "@/lib/database/database.errors";
import { createChatDataStore, createChatDatabase } from "@/lib/database/database.factory";
import type {
  ChatMessageRecord,
  ChatRecord,
  NewChatMessage,
} from "@/lib/database/database.types";

const chats = createChatDatabase();
const messages = createChatDataStore();

export class ChatRepository {
  listForUser(uid: string): Promise<ChatRecord[]> {
    return chats.findAll({
      filters: [{ field: "uid", operator: "eq", value: uid }],
      orderBy: "updated_at",
      ascending: false,
    });
  }

  async findOwnedById(id: string, uid: string): Promise<ChatRecord> {
    const chat = await chats.findOne([
      { field: "id", operator: "eq", value: id },
      { field: "uid", operator: "eq", value: uid },
    ]);
    if (!chat) {
      throw new ChatNotFoundError();
    }
    return chat;
  }

  createForUser(uid: string): Promise<ChatRecord> {
    const now = new Date().toISOString();
    return chats.create({
      id: crypto.randomUUID(),
      uid,
      title: "New chat",
      preview: "",
      message_count: 0,
      created_at: now,
      updated_at: now,
    });
  }

  async findMessages(
    chatId: string,
    uid: string
  ): Promise<ChatMessageRecord[]> {
    await this.findOwnedById(chatId, uid);
    return messages.findMessages(chatId);
  }

  appendMessages(
    chatId: string,
    uid: string,
    records: readonly NewChatMessage[]
  ): Promise<ChatMessageRecord[]> {
    return messages.appendMessages(chatId, uid, records);
  }
}

export const chatRepository = new ChatRepository();
