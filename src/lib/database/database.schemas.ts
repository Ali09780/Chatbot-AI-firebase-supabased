import { z } from "zod";

import type { JsonValue } from "@/lib/database/database.types";

const jsonValueSchema: z.ZodType<JsonValue> = z.lazy(() =>
  z.union([
    z.string(),
    z.number(),
    z.boolean(),
    z.null(),
    z.array(jsonValueSchema),
    z.record(z.string(), jsonValueSchema),
  ])
);

export const userProfileRecordSchema = z.object({
  uid: z.string().min(1),
  email: z.string().nullable(),
  name: z.string().nullable(),
  photo_url: z.string().nullable(),
  role: z.enum(["user", "admin", "superadmin"]),
  status: z.string().min(1),
  provider: z.string().min(1),
  permissions: jsonValueSchema,
  metadata: z.record(z.string(), jsonValueSchema),
  created_at: z.string(),
  updated_at: z.string(),
});

export const chatRecordSchema = z.object({
  id: z.string().min(1),
  uid: z.string().min(1),
  title: z.string(),
  preview: z.string(),
  message_count: z.number().int().nonnegative(),
  created_at: z.string(),
  updated_at: z.string(),
});

export const chatMessageRecordSchema = z.object({
  id: z.string().min(1),
  chat_id: z.string().min(1),
  message_order: z.number().int().nonnegative(),
  role: z.enum(["user", "assistant"]),
  content: z.string(),
  created_at: z.string(),
});
