import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    supabaseUrl !== "your_supabase_url" &&
    supabaseAnonKey !== "your_supabase_anon_key"
);

export const supabase = supabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    })
  : null;

/** Columns needed for admin table — avoids fetching full records on list load */
export const ADMIN_LIST_COLUMNS =
  "id, full_name, phone, project_name, payment_status, created_at, signature_image_path";

export const ADMIN_LIST_LIMIT = 200;

export const edgeFunctionUrl = supabaseConfigured
  ? `${supabaseUrl}/functions/v1`
  : null;
