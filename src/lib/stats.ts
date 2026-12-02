import "server-only";
import { createClient } from "@supabase/supabase-js";
import { publicEnv, isSupabaseConfigured } from "@/lib/env";
import type { CampaignStats } from "@/lib/types";

/** Reads ONLY the aggregated stats row with the anon key (RLS-protected). */
export async function fetchPublicStats(): Promise<CampaignStats | null> {
  if (!isSupabaseConfigured()) return null;
  const sb = createClient(publicEnv.supabaseUrl, publicEnv.supabaseAnonKey, { auth: { persistSession: false } });
  const { data, error } = await sb
    .from("campaign_stats")
    .select("campaign_name,campaign_status,campaign_goal,participants,trees_pledged,trees_planted,updated_at")
    .eq("id", 1)
    .maybeSingle<CampaignStats>();
  if (error) {
    console.error("[stats]", error.message);
    return null;
  }
  return data;
}
