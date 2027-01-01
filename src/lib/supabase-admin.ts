import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import type { SupabaseSchema } from "@/lib/database/providers/supabase/supabase.types";

function requiredEnvironmentVariable(name: string): string {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

let supabaseAdmin: SupabaseClient<SupabaseSchema> | undefined;

export function getSupabaseAdmin(): SupabaseClient<SupabaseSchema> {
  if (!supabaseAdmin) {
    supabaseAdmin = createClient<SupabaseSchema>(
      requiredEnvironmentVariable("NEXT_PUBLIC_SUPABASE_URL"),
      requiredEnvironmentVariable("SUPABASE_SECRET_KEY"),
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }
    );
  }

  return supabaseAdmin;
}