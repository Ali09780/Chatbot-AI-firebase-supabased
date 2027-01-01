import "server-only";

import { FieldValue, Timestamp } from "firebase-admin/firestore";

import { ChatNotFoundError, DatabaseError } from "@/lib/database/database.errors";
import type {
  ChatDataStore,
  ChatMessageRecord,
  NewChatMessage,
} from "@/lib/database/database.types";
import { chatMessageRecordSchema } from "@/lib/database/database.schemas";
import { adminDb } from "@/lib/firebase-admin";
import { toFirebaseDatabaseError } from "./firebase.database";

function timestampToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (typeof value === "string" && !Number.isNaN(Date.parse(value))) {
    return new Date(value).toISOString();
  }
  return new Date(0).toISOString();
}

function messageRecord(
  chatId: string,
  documentId: string,
  data: Record<string, unknown>,
  fallbackOrder: number
): ChatMessageRecord {
  const parsedId = Number(documentId);
  const order =
    Number.isSafeInteger(data.order) && Number(data.order) >= 0
      ? Number(data.order)
      : Number.isSafeInteger(parsedId) && parsedId >= 0
        ? parsedId
        : fallbackOrder;
  const parsed = chatMessageRecordSchema.safeParse({
    id: documentId,
    chat_id: chatId,
    message_order: order,
    role: data.role,
    content: data.content,
    created_at: timestampToIso(data.createdAt),
  });
  if (!parsed.success) {
    throw new DatabaseError(
      "Find chat messages",
      `Firestore returned an invalid message: ${parsed.error.message}`,
      "INVALID_DATABASE_RECORD"
    );
  }
  return parsed.data;
}

function messageDocumentId(order: number): string {
  return String(order).padStart(12, "0");
}

export class FirebaseChatDataStore implements ChatDataStore {
  async findMessages(chatId: string): Promise<ChatMessageRecord[]> {
    try {
      const snapshot = await adminDb
        .collection("chats")
        .doc(chatId)
        .collection("messages")
        .orderBy("order", "asc")
        .get();

      return snapshot.docs.map((document, index) =>
        messageRecord(chatId, document.id, document.data(), index)
      );
    } catch (error) {
      throw toFirebaseDatabaseError("Find chat messages", error);
    }
  }

  async appendMessages(
    chatId: string,
    uid: string,
    messages: readonly NewChatMessage[]
  ): Promise<ChatMessageRecord[]> {
    const chatReference = adminDb.collection("chats").doc(chatId);
    let firstOrder = 0;
    const createdAt = new Date().toISOString();

    try {
      await adminDb.runTransaction(async (transaction) => {
        const snapshot = await transaction.get(chatReference);
        const chat = snapshot.data();
        if (!snapshot.exists || chat?.uid !== uid) {
          throw new ChatNotFoundError();
        }

        firstOrder = Number(chat.messageCount ?? 0);
        const firstUserMessage = messages.find(
          (message) => message.role === "user"
        );
        const lastMessage = messages.at(-1);

        messages.forEach((message, index) => {
          const order = firstOrder + index;
          transaction.set(
            chatReference
              .collection("messages")
              .doc(messageDocumentId(order)),
            {
              role: message.role,
              content: message.content,
              order,
              createdAt: FieldValue.serverTimestamp(),
            }
          );
        });

        transaction.update(chatReference, {
          title:
            chat.title === "New chat" && firstUserMessage
              ? firstUserMessage.content.slice(0, 57).trimEnd() +
                (firstUserMessage.content.length > 57 ? "..." : "")
              : chat.title ?? "New chat",
          preview: lastMessage?.content.slice(0, 200) ?? "",
          updatedAt: FieldValue.serverTimestamp(),
          messageCount: firstOrder + messages.length,
        });
      });
    } catch (error) {
      if (error instanceof ChatNotFoundError) {
        throw error;
      }
      throw toFirebaseDatabaseError("Append chat messages", error);
    }

    return messages.map((message, index) => ({
      id: messageDocumentId(firstOrder + index),
      chat_id: chatId,
      message_order: firstOrder + index,
      role: message.role,
      content: message.content,
      created_at: createdAt,
    }));
  }
}
