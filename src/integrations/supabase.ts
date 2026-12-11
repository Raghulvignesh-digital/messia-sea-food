import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(url && key);

// Only the public (publishable) key is used here. Never put a secret key in frontend code.
export const supabase = createClient(url || "http://localhost:54321", key || "not-configured");

export const productImageUrl = (path: string) =>
  supabase.storage.from("product-images").getPublicUrl(path).data.publicUrl;
