import "server-only";
import { createHash } from "node:crypto";
import { NextResponse } from "next/server";

type Bucket = { count: number; expiresAt: number };
type Store = Map<string, Bucket>;
type LimitResult = { allowed: boolean; remaining: number; retryAfter: number };

const globalStore = globalThis as typeof globalThis & { __codewrappedRateLimits?: Store };
const localStore = globalStore.__codewrappedRateLimits ??= new Map();

function identifier(request: Request, subject?: string) {
  if (subject) return subject;
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const realIp = request.headers.get("x-real-ip")?.trim();
  return (forwarded || realIp || "unattributed").slice(0, 128);
}

function keyFor(scope: string, identity: string) {
  const digest = createHash("sha256").update(`${scope}\u0000${identity}`).digest("hex");
  return `codewrapped:rate:${digest}`;
}

async function redisCommand(command: string, ...args: string[]) {
  const endpoint = process.env.SHARE_KV_REST_API_URL?.trim();
  const token = process.env.SHARE_KV_REST_API_TOKEN?.trim();
  if (!endpoint || !token) throw new Error("RATE_LIMIT_STORE_NOT_CONFIGURED");
  const response = await fetch(`${endpoint.replace(/\/$/, "")}/${[command, ...args].map(encodeURIComponent).join("/")}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
    signal: AbortSignal.timeout(2500),
  });
  if (!response.ok) throw new Error("RATE_LIMIT_STORE_UNAVAILABLE");
  return (await response.json() as { result: unknown }).result;
}

function localLimit(key: string, limit: number, windowSeconds: number): LimitResult {
  const now = Date.now();
  let bucket = localStore.get(key);
  if (!bucket || bucket.expiresAt <= now) {
    bucket = { count: 0, expiresAt: now + windowSeconds * 1000 };
    localStore.set(key, bucket);
  }
  bucket.count += 1;
  if (localStore.size > 10_000) {
    for (const [candidate, value] of localStore) if (value.expiresAt <= now) localStore.delete(candidate);
  }
  const retryAfter = Math.max(1, Math.ceil((bucket.expiresAt - now) / 1000));
  return { allowed: bucket.count <= limit, remaining: Math.max(0, limit - bucket.count), retryAfter };
}

async function checkLimit(request: Request, scope: string, limit: number, windowSeconds: number, subject?: string): Promise<LimitResult> {
  const key = keyFor(scope, identifier(request, subject));
  if (process.env.SHARE_KV_REST_API_URL?.trim() && process.env.SHARE_KV_REST_API_TOKEN?.trim()) {
    try {
      const created = await redisCommand("set", key, "1", "ex", String(windowSeconds), "nx");
      const count = created === "OK" ? 1 : Number(await redisCommand("incr", key));
      const ttl = Number(await redisCommand("ttl", key));
      return { allowed: count <= limit, remaining: Math.max(0, limit - count), retryAfter: Math.max(1, Number.isFinite(ttl) ? ttl : windowSeconds) };
    } catch {
      // Keep the application usable if the optional shared limiter is down.
    }
  }
  return localLimit(key, limit, windowSeconds);
}

export async function enforceRateLimit(request: Request, options: { scope: string; limit: number; windowSeconds: number; subject?: string }) {
  const result = await checkLimit(request, options.scope, options.limit, options.windowSeconds, options.subject);
  if (result.allowed) return null;
  return NextResponse.json(
    { error: "rate_limited", message: "Too many requests. Please wait before trying again.", retryAfter: result.retryAfter },
    { status: 429, headers: { "Cache-Control": "no-store", "Retry-After": String(result.retryAfter), "X-RateLimit-Limit": String(options.limit), "X-RateLimit-Remaining": "0" } },
  );
}

export function clearLocalRateLimitStore() { localStore.clear(); }
