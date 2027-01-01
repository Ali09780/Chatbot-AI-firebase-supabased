"use client";

import { useEffect, useState } from "react";
import {
  Check,
  Copy,
  MessageSquare,
  Plus,
  Search,
} from "lucide-react";

import { ChatInterface } from "@/components/dashboard/ChatInterface";
import type { ChatMessage, Conversation } from "@/lib/dashboard-data";

type ApiResponse = {
  success: boolean;
  message?: string;
};

type ChatsResponse = ApiResponse & {
  chats: Conversation[];
};

type ChatResponse = ApiResponse & {
  chat: Conversation;
};

type StoredMessage = {
  id: string;
  role: ChatMessage["role"];
  content: string;
  createdAt: string;
};

type MessagesResponse = ApiResponse & {
  messages: StoredMessage[];
};

type GeminiResponse = ApiResponse & {
  reply: string;
};

type SendResponse = {
  assistantMessage: ChatMessage;
};

async function readResponse<T extends ApiResponse>(
  response: Response
): Promise<T> {
  const data = (await response.json()) as T;
  if (!response.ok || !data.success) {
    throw new Error(data.message ?? "The request could not be completed.");
  }
  return data;
}

async function loadConversations() {
  const response = await fetch("/api/chats");
  const data = await readResponse<ChatsResponse>(response);
  return data.chats;
}

async function createConversation() {
  const response = await fetch("/api/chats", { method: "POST" });
  const data = await readResponse<ChatResponse>(response);
  return data.chat;
}

function toChatMessage(message: StoredMessage): ChatMessage {
  return {
    id: message.id,
    role: message.role,
    content: message.content,
    time: new Date(message.createdAt).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    }),
  };
}

function titleFromMessage(content: string) {
  const trimmed = content.trim();
  return trimmed.slice(0, 57).trimEnd() + (trimmed.length > 57 ? "..." : "");
}

export function ChatPanel({ userInitials }: { userInitials: string }) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function initialize() {
      setLoading(true);
      setError("");
      try {
        let chats = await loadConversations();
        if (chats.length === 0) {
          chats = [await createConversation()];
        }
        if (active) {
          setConversations(chats);
          setSelected(chats[0]?.id ?? null);
        }
      } catch (loadError) {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Unable to load chat history."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void initialize();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selected) return;
    let active = true;

    async function loadMessages() {
      setLoadingMessages(true);
      setMessages([]);
      setError("");
      try {
        const response = await fetch(`/api/chats/${selected}/messages`);
        const data = await readResponse<MessagesResponse>(response);
        if (active) setMessages(data.messages.map(toChatMessage));
      } catch (loadError) {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Unable to load this conversation."
          );
        }
      } finally {
        if (active) setLoadingMessages(false);
      }
    }

    void loadMessages();
    return () => {
      active = false;
    };
  }, [selected]);

  const filtered = conversations.filter(
    (conversation) =>
      conversation.title.toLowerCase().includes(query.toLowerCase()) ||
      conversation.preview.toLowerCase().includes(query.toLowerCase())
  );

  async function handleNewChat() {
    setCreating(true);
    setError("");
    try {
      const conversation = await createConversation();
      setConversations((current) => [conversation, ...current]);
      setSelected(conversation.id);
    } catch (createError) {
      setError(
        createError instanceof Error
          ? createError.message
          : "Unable to create a new chat."
      );
    } finally {
      setCreating(false);
    }
  }

  async function handleSend(
    content: string,
    history: ChatMessage[]
  ): Promise<SendResponse> {
    if (!selected) {
      throw new Error("Select or create a chat before sending a message.");
    }

    const geminiMessages = history
      .slice(-30)
      .map(({ role, content: messageContent }) => ({
        role: role === "assistant" ? ("model" as const) : ("user" as const),
        content: messageContent,
      }));
    if (geminiMessages[0]?.role === "model") {
      geminiMessages.shift();
    }

    const geminiResponse = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: geminiMessages }),
    });
    const { reply } = await readResponse<GeminiResponse>(geminiResponse);
    if (!reply?.trim()) {
      throw new Error("The AI service returned an empty response. Please try again.");
    }

    const saveResponse = await fetch(`/api/chats/${selected}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messages: [
          { role: "user", content },
          { role: "assistant", content: reply },
        ],
      }),
    });
    const data = await readResponse<MessagesResponse>(saveResponse);
    const assistantMessage = toChatMessage(data.messages[1]);

    setConversations((current) =>
      current
        .map((conversation) =>
          conversation.id === selected
            ? {
                ...conversation,
                title:
                  conversation.title === "New chat"
                    ? titleFromMessage(content)
                    : conversation.title,
                preview: reply.slice(0, 200),
                updatedAt: new Date().toISOString(),
              }
            : conversation
        )
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    );

    return { assistantMessage };
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(
        messages.map((message) => message.content).join("\n\n")
      );
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setError("Unable to copy this conversation to the clipboard.");
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center gap-2 border-b border-slate-200/80 px-3 py-2 sm:px-4">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search conversations..."
            aria-label="Search conversations"
            className="h-8 w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 text-xs outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
          />
        </div>
        <button
          type="button"
          onClick={handleCopy}
          disabled={messages.length === 0}
          className="flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {copied ? (
            <Check className="h-3 w-3 text-emerald-500" />
          ) : (
            <Copy className="h-3 w-3" />
          )}
          {copied ? "Copied" : "Copy"}
        </button>
        <button
          type="button"
          onClick={handleNewChat}
          disabled={creating || loading}
          aria-label="New chat"
          title="New chat"
          className="flex shrink-0 items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Plus className="h-3 w-3" />
          New chat
        </button>
      </div>

      {error ? (
        <p role="alert" className="border-b border-rose-100 bg-rose-50 px-4 py-2 text-xs text-rose-700">
          {error}
        </p>
      ) : null}

      <div className="flex min-h-0 flex-1">
        <aside className="hidden w-56 shrink-0 flex-col overflow-y-auto border-r border-slate-200/80 bg-slate-50/60 p-2 lg:flex">
          <p className="px-2 pb-1.5 pt-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Chat history
          </p>
          {filtered.map((conversation) => (
            <button
              key={conversation.id}
              type="button"
              onClick={() => setSelected(conversation.id)}
              className={`mb-1 rounded-xl px-2.5 py-2 text-left transition ${
                selected === conversation.id
                  ? "bg-white shadow-sm ring-1 ring-indigo-200"
                  : "hover:bg-white/70"
              }`}
            >
              <div className="flex items-center gap-1.5">
                <MessageSquare className="h-3 w-3 shrink-0 text-indigo-500" />
                <p className="truncate text-[11px] font-medium text-slate-700">
                  {conversation.title}
                </p>
              </div>
              <p className="mt-0.5 truncate pl-4 text-[10px] text-slate-400">
                {conversation.preview || "No messages yet"}
              </p>
            </button>
          ))}
          {!loading && filtered.length === 0 ? (
            <p className="px-2 py-4 text-center text-[11px] text-slate-400">
              No conversations found.
            </p>
          ) : null}
        </aside>

        <div className="flex min-h-0 flex-1 flex-col">
          {loading || loadingMessages ? (
            <div className="flex flex-1 items-center justify-center text-xs text-slate-400">
              Loading conversation…
            </div>
          ) : selected ? (
            <ChatInterface
              key={selected}
              title={
                conversations.find(
                  (conversation) => conversation.id === selected
                )?.title ?? "New chat"
              }
              userInitials={userInitials}
              initialMessages={messages}
              onSend={handleSend}
            />
          ) : (
            <div className="flex flex-1 items-center justify-center text-xs text-slate-400">
              Choose a conversation or select New chat to get started.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
