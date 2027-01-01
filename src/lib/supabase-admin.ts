import "server-only";

import { createClient } from "@supabase/supabase-js";

import type { SupabaseSchema } from "@/lib/database/providers/supabase/supabase.types";

function requiredEnvironmentVariable(name: string): string {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

const supabaseUrl = requiredEnvironmentVariable("NEXT_PUBLIC_SUPABASE_URL");
const supabaseSecretKey = requiredEnvironmentVariable("SUPABASE_SECRET_KEY");

export const supabaseAdmin = createClient<SupabaseSchema>(
  supabaseUrl,
  supabaseSecretKey,
  {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  }
);
