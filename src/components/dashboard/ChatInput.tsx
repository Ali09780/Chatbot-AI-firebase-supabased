"use client";

import { useEffect, useRef, useState } from "react";
import {
  Check,
  Paperclip,
  RotateCcw,
  Send,
} from "lucide-react";

export function ChatInput({
  onSend,
  disabled,
  placeholder = "Message AI Role Chatbot...",
}: {
  onSend: (content: string) => void;
  disabled?: boolean;
  placeholder?: string;
}) {
  const [value, setValue] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }, [value]);

  function submit() {
    const content = value.trim();
    if (!content || isTyping) return;
    onSend(content);
    setValue("");
    setIsTyping(true);
    window.setTimeout(() => setIsTyping(false), 700);
  }

  return (
    <div className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 px-3 py-3 backdrop-blur sm:px-5 lg:left-64">
      <div className="mx-auto max-w-3xl">
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm transition focus-within:border-indigo-400 focus-within:ring-4 focus-within:ring-indigo-100">
          <div className="flex items-end gap-1.5 px-2.5 pt-2">
            <button
              type="button"
              aria-label="Attach a file"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-indigo-600"
            >
              <Paperclip className="h-4 w-4" />
            </button>
            <textarea
              ref={textareaRef}
              rows={1}
              value={value}
              placeholder={placeholder}
              aria-label="Message"
              disabled={disabled}
              onChange={(event) => setValue(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  submit();
                }
              }}
              className="max-h-35 min-h-11 flex-1 resize-none bg-transparent px-1 py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400 disabled:opacity-60"
            />
            <button
              type="button"
              onClick={submit}
              disabled={!value.trim() || disabled}
              aria-label="Send message"
              className="mb-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
          <div className="flex items-center justify-between gap-2 px-3 pb-2">
            <p className="text-[11px] text-slate-400">
              Press <kbd className="rounded border border-slate-200 bg-slate-50 px-1 font-semibold text-slate-500">Enter</kbd> to send,{" "}
              <kbd className="rounded border border-slate-200 bg-slate-50 px-1 font-semibold text-slate-500">Shift + Enter</kbd> for a new line.
            </p>
            <button
              type="button"
              onClick={() => setValue("")}
              aria-label="Clear message"
              className="hidden items-center gap-1 text-[11px] font-medium text-slate-400 transition hover:text-slate-600 sm:flex"
            >
              <RotateCcw className="h-3 w-3" />
              Clear
            </button>
          </div>
        </div>
        <div className="mt-2 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
          {isTyping ? (
            <>
              <span className="flex items-center gap-1">
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-indigo-500 [animation-delay:-0.3s]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-indigo-500 [animation-delay:-0.15s]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-indigo-500" />
              </span>
              AI is typing...
            </>
          ) : (
            <>
              <Check className="h-3 w-3 text-emerald-500" />
              AI responses are generated with Gemini.
            </>
          )}
        </div>
      </div>
    </div>
  );
}
