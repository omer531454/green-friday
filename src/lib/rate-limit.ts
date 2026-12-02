import "server-only";
import { createHash } from "node:crypto";
import { serverEnv } from "@/lib/env";
import type { SupabaseClient } from "@supabase/supabase-js";

// Fast in-memory first line of defense (per server instance).
const memory = new Map<string, number[]>();

export function clientIp(headers: Headers) {
  return headers.get("x-forwarded-for")?.split(",")[0]?.trim() || headers.get("x-real-ip") || "unknown";
}

export function hashIp(ip: string) {
  return createHash("sha256").update(`${serverEnv().rateLimitSalt}:${ip}`).digest("hex");
}

export function memoryRateLimit(key: string, max: number, windowMs: number) {
  const now = Date.now();
  const hits = (memory.get(key) ?? []).filter((t) => now - t < windowMs);
  if (hits.length >= max) {
    memory.set(key, hits);
    return false;
  }
  hits.push(now);
  memory.set(key, hits);
  if (memory.size > 5000) memory.clear();
  return true;
}

/** Persistent rate limit across instances (backed by Postgres). */
export async function dbRateLimit(svc: SupabaseClient, ipHash: string, max: number, windowMinutes: number) {
  const { data, error } = await svc.rpc("check_registration_rate_limit", {
    p_ip_hash: ipHash,
    p_max: max,
    p_window_minutes: windowMinutes,
  });
  if (error) throw error;
  return data === true;
}
