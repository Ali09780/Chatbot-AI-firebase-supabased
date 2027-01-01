"use client";

import { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  Database,
  FileText,
} from "lucide-react";

import type { ChatMessage } from "@/lib/dashboard-data";
import { ChatInput } from "@/components/dashboard/ChatInput";
import { SuggestedPrompts } from "@/components/dashboard/SuggestedPrompts";

type SendResult = {
  assistantMessage: ChatMessage;
};

function timeNow() {
  return new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function ChatInterface({
  title,
  userInitials,
  initialMessages,
  onSend,
}: {
  title: string;
  userInitials: string;
  initialMessages: ChatMessage[];
  onSend: (
    content: string,
    history: ChatMessage[]
  ) => Promise<SendResult>;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, sending]);

  async function handleSend(content: string) {
    const text = content.trim();
    if (!text || sending) return;

    const userMessage: ChatMessage = {
      id: `u-${crypto.randomUUID()}`,
      role: "user",
      content: text,
      time: timeNow(),
    };
    const history = [...messages, userMessage];

    setSending(true);
    setError("");
    setMessages(history);
    try {
      const result = await onSend(text, history);
      setMessages((current) => [...current, result.assistantMessage]);
    } catch (sendError) {
      setMessages((current) =>
        current.filter((message) => message.id !== userMessage.id)
      );
      setError(
        sendError instanceof Error
          ? sendError.message
          : "Unable to send your message. Please try again."
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center gap-2 border-b border-slate-200/80 px-4 py-2.5 sm:px-6">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <FileText className="h-3.5 w-3.5" />
          </span>
          <div>
            <p className="text-xs font-semibold text-slate-900">{title}</p>
            <p className="text-[11px] text-slate-500">AI assistant · online</p>
          </div>
        </div>
        <button
          type="button"
          className="ml-auto flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 transition hover:bg-slate-50"
        >
          <Database className="h-3 w-3" />
          Python
          <ChevronDown className="h-3 w-3 text-slate-400" />
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-6">
        <div className="mx-auto flex max-w-3xl flex-col gap-4">
          {messages.length === 0 && !sending ? (
            <div className="flex flex-col items-center py-4 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-500/25">
                <FileText className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
                How can I help you today?
              </h2>
              <p className="mt-1.5 max-w-sm text-sm text-slate-500">
                Ask a question, explore a concept, or pick a suggested prompt to get started.
              </p>

              <div className="mt-5 w-full text-left">
                <SuggestedPrompts onSelect={handleSend} />
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {messages.map((message) => (
                <MessageBubble
                  key={message.id}
                  message={message}
                  userInitials={userInitials}
                />
              ))}
              {sending ? (
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <span className="flex items-center gap-1">
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-indigo-500 [animation-delay:-0.3s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-indigo-500 [animation-delay:-0.15s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-indigo-500" />
                  </span>
                  AI is typing...
                </div>
              ) : null}
              <div ref={endRef} />
            </div>
          )}
        </div>
      </div>

      {error ? (
        <p role="alert" className="border-t border-rose-100 bg-rose-50 px-4 py-2 text-xs text-rose-700 sm:px-6">
          {error}
        </p>
      ) : null}

      <ChatInput onSend={handleSend} disabled={sending} />
    </div>
  );
}

function MessageBubble({
  message,
  userInitials,
}: {
  message: ChatMessage;
  userInitials: string;
}) {
  const isUser = message.role === "user";
  return (
    <div className={`flex items-start gap-2.5 ${isUser ? "flex-row-reverse" : ""}`}>
      <span
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold text-white ${
          isUser
            ? "bg-slate-700"
            : "bg-gradient-to-br from-indigo-500 to-violet-600"
        }`}
      >
        {isUser ? userInitials : "AI"}
      </span>
      <div
        className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-sm ${
          isUser
            ? "rounded-br-md bg-indigo-600 text-white"
            : "rounded-bl-md border border-slate-200 bg-white text-slate-700"
        }`}
      >
        <p>{message.content}</p>
        <p className={`mt-1.5 text-[10px] ${isUser ? "text-indigo-200" : "text-slate-400"}`}>
          {message.time}
        </p>
      </div>
    </div>
  );
}
