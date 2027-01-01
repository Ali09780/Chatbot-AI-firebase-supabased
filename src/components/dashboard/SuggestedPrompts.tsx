"use client";

import { useState } from "react";
import {
  CircleHelp,
  Code2,
  PenLine,
  Search,
  Sparkles,
  Zap,
} from "lucide-react";

const SUGGESTIONS = [
  {
    id: "decorators",
    title: "Explain Python decorators.",
    icon: Code2,
    prompt:
      "Explain Python decorators with a simple example, including how they preserve function metadata.",
  },
  {
    id: "interview",
    title: "Help me prepare for a technical interview.",
    icon: CircleHelp,
    prompt:
      "Help me prepare for a technical backend interview: give me a realistic question, a model answer, and follow-up probes.",
  },
  {
    id: "drf",
    title: "Explain Django REST Framework.",
    icon: Zap,
    prompt:
      "Explain Django REST Framework, from serializers and viewsets to routers, with a small example.",
  },
  {
    id: "function",
    title: "Write a Python function.",
    icon: PenLine,
    prompt:
      "Write a Python function that removes duplicates from a list while preserving order, and explain its complexity.",
  },
];

export function SuggestedPrompts({
  onSelect,
}: {
  onSelect: (prompt: string) => void;
}) {
  const [selected, setSelected] = useState<string | null>(null);

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-gradient-to-br from-white to-indigo-50/40 p-4 sm:p-5">
      <div className="mb-3 flex items-center gap-2">
        <Sparkles className="h-4 w-4 text-indigo-500" />
        <h2 className="text-sm font-semibold text-slate-900">Suggested prompts</h2>
        <span className="ml-auto text-[11px] text-slate-400">Try one to get started</span>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {SUGGESTIONS.map((suggestion) => {
          const Icon = suggestion.icon;
          const isSelected = selected === suggestion.id;
          return (
            <button
              key={suggestion.id}
              type="button"
              onClick={() => {
                setSelected(suggestion.id);
                onSelect(suggestion.prompt);
              }}
              aria-pressed={isSelected}
              className={`flex items-start gap-2.5 rounded-xl border bg-white/80 p-3 text-left transition ${
                isSelected
                  ? "border-indigo-400 ring-2 ring-indigo-100"
                  : "border-slate-200 hover:border-indigo-300 hover:shadow-sm"
              }`}
            >
              <span
                className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                  isSelected ? "bg-indigo-600 text-white" : "bg-indigo-50 text-indigo-600"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
              </span>
              <span className="text-xs font-medium leading-relaxed text-slate-700">
                {suggestion.title}
              </span>
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex items-center gap-2 text-[11px] text-slate-400">
        <Search className="h-3 w-3" />
        You can also ask anything, from code review to architecture advice.
      </div>
    </div>
  );
}