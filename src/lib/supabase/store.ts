import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AuditEntry, AuditSink, CacheStore } from "@/lib/http/fetcher";
import { assertDb } from "./server";

/** Cache des réponses d'API et archive des réponses brutes, propres à chaque utilisateur (RLS). */
export function supabaseCache(db: SupabaseClient, userId: string): CacheStore {
  return {
    async get(cacheKey) {
      const { data, error } = await db
        .from("api_cache")
        .select("response_sha256, fetched_at")
        .eq("user_id", userId)
        .eq("cache_key", cacheKey)
        .gt("expires_at", new Date().toISOString())
        .maybeSingle();
      assertDb(error);
      if (!data) return null;
      const r = await db
        .from("api_responses")
        .select("body")
        .eq("user_id", userId)
        .eq("sha256", data.response_sha256)
        .maybeSingle();
      assertDb(r.error);
      if (!r.data) return null;
      return { text: r.data.body as string, responseSha256: data.response_sha256, fetchedAt: data.fetched_at };
    },
    async archive(text, responseSha256) {
      const { error } = await db
        .from("api_responses")
        .upsert(
          { user_id: userId, sha256: responseSha256, body: text, byte_size: Buffer.byteLength(text) },
          { onConflict: "user_id,sha256", ignoreDuplicates: true },
        );
      assertDb(error);
    },
    async put(e) {
      const now = new Date();
      const { error } = await db.from("api_cache").upsert({
        user_id: userId,
        cache_key: e.cacheKey,
        provider: e.provider,
        request_url: e.requestUrl,
        response_sha256: e.responseSha256,
        fetched_at: now.toISOString(),
        expires_at: new Date(now.getTime() + e.ttlSeconds * 1000).toISOString(),
      });
      assertDb(error);
    },
  };
}

/** Journal d'audit : insertion seule (modification et suppression bloquées par la base). */
export function supabaseAudit(db: SupabaseClient, userId: string): AuditSink {
  return {
    async log(e: AuditEntry) {
      const { error } = await db.from("audit_log").insert({
        user_id: userId,
        action: e.action,
        chain: e.chain,
        address: e.address,
        source: e.source,
        request_url: e.requestUrl,
        cache_key: e.cacheKey,
        response_sha256: e.responseSha256,
        from_cache: e.fromCache,
        http_status: e.httpStatus,
        cached_at: e.cachedAt,
      });
      assertDb(error);
    },
  };
}
