import "server-only";

type RedisRestResponse = { result?: unknown; error?: string };

export function redisRestConfigured() {
  const url = process.env.SHARE_KV_REST_API_URL?.trim();
  const token = process.env.SHARE_KV_REST_API_TOKEN?.trim();
  if (Boolean(url) !== Boolean(token)) throw new Error("REDIS_REST_CONFIGURATION_INCOMPLETE");
  return Boolean(url && token);
}

export async function redisCommand<T = unknown>(...command: Array<string | number>): Promise<T> {
  const rawUrl = process.env.SHARE_KV_REST_API_URL?.trim();
  const token = process.env.SHARE_KV_REST_API_TOKEN?.trim();
  if (!rawUrl || !token) throw new Error("REDIS_REST_NOT_CONFIGURED");

  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new Error("REDIS_REST_CONFIGURATION_INVALID");
  }
  if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash) {
    throw new Error("REDIS_REST_CONFIGURATION_INVALID");
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(command),
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });
  } catch {
    throw new Error("REDIS_REST_UNAVAILABLE");
  }

  let payload: RedisRestResponse;
  try {
    payload = await response.json() as RedisRestResponse;
  } catch {
    throw new Error("REDIS_REST_UNAVAILABLE");
  }
  if (!response.ok || typeof payload.error === "string" || !Object.hasOwn(payload, "result")) {
    throw new Error("REDIS_REST_UNAVAILABLE");
  }
  return payload.result as T;
}
