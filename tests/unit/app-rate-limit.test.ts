import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearLocalRateLimitStore, enforceRateLimit } from "@/server/security/rate-limit";

vi.mock("server-only", () => ({}));

const req = (ip: string) => new Request("http://localhost/api/test", { headers: { "x-forwarded-for": ip } });

describe("application rate limiting", () => {
  beforeEach(() => {
    clearLocalRateLimitStore();
    delete process.env.SHARE_KV_REST_API_URL;
    delete process.env.SHARE_KV_REST_API_TOKEN;
  });
  afterEach(() => {
    delete process.env.SHARE_KV_REST_API_URL;
    delete process.env.SHARE_KV_REST_API_TOKEN;
    vi.unstubAllGlobals();
  });

  it("limits requests by client and scope, returning retry metadata", async () => {
    const options = { scope: "profile-lookup-test", limit: 1, windowSeconds: 60 };

    expect(await enforceRateLimit(req("203.0.113.4"), options)).toBeNull();
    const blocked = await enforceRateLimit(req("203.0.113.4"), options);
    const independent = await enforceRateLimit(req("203.0.113.5"), options);

    expect(blocked?.status).toBe(429);
    expect(blocked?.headers.get("retry-after")).toBeTruthy();
    expect(independent).toBeNull();
  });

  it("uses the shared Redis counter when configured", async () => {
    process.env.SHARE_KV_REST_API_URL = "https://redis.example.test";
    process.env.SHARE_KV_REST_API_TOKEN = "test-token";
    const results: unknown[] = ["OK", 60, null, 2, 60];
    const commands: string[] = [];
    vi.stubGlobal("fetch", vi.fn(async (input: string | URL | Request) => {
      const url = new URL(String(input));
      commands.push(decodeURIComponent(url.pathname.split("/")[1] ?? ""));
      return new Response(JSON.stringify({ result: results.shift() }), { status: 200 });
    }));

    const options = { scope: "collection-test", subject: "account-42", limit: 1, windowSeconds: 60 };
    expect(await enforceRateLimit(req("203.0.113.4"), options)).toBeNull();
    const blocked = await enforceRateLimit(req("203.0.113.99"), options);

    expect(blocked?.status).toBe(429);
    expect(commands).toEqual(["set", "ttl", "set", "incr", "ttl"]);
  });
});
