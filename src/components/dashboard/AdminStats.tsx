"use client";

import {
  Activity,
  MessagesSquare,
  Sparkles,
  Users,
  Zap,
} from "lucide-react";

import { ADMIN_STATS } from "@/lib/dashboard-data";
import { Badge, Card } from "@/components/ui/Card";

const ICONS = {
  users: Users,
  messages: MessagesSquare,
  zap: Zap,
  activity: Activity,
} as const;

export function AdminStats() {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {ADMIN_STATS.map((stat) => {
        const Icon = ICONS[stat.icon as keyof typeof ICONS] ?? Sparkles;
        const trendUp = stat.trend === "up";
        return (
          <Card key={stat.label} className="p-4">
            <div className="flex items-start justify-between">
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-500">{stat.label}</p>
                <p className="mt-1.5 text-xl font-semibold tracking-tight text-slate-900">
                  {stat.value}
                </p>
                <div className="mt-2 flex items-center gap-2">
                  <Badge tone={trendUp ? "green" : "indigo"}>
                    {stat.change}
                  </Badge>
                  <span className="text-[11px] text-slate-400">{stat.hint}</span>
                </div>
              </div>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <Icon className="h-4 w-4" />
              </span>
            </div>
          </Card>
        );
      })}
    </div>
  );
}