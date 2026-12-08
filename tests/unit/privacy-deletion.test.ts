import { createHash } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { GeneratedStory } from "@/shared/types/story";

vi.mock("server-only", () => ({}));

let dataDirectory = "";

beforeEach(async () => {
  dataDirectory = await mkdtemp(path.join(tmpdir(), "codewrapped-delete-test-"));
  process.env.CODEWRAPPED_DATA_DIR = dataDirectory;
  delete process.env.SHARE_KV_REST_API_URL;
  delete process.env.SHARE_KV_REST_API_TOKEN;
  vi.resetModules();
});

afterEach(async () => {
  await rm(dataDirectory, { recursive: true, force: true });
  delete process.env.CODEWRAPPED_DATA_DIR;
  delete process.env.SHARE_KV_REST_API_URL;
  delete process.env.SHARE_KV_REST_API_TOKEN;
  vi.unstubAllGlobals();
});

describe("privacy data cleanup", () => {
  it("deletes only the selected owner's local share links", async () => {
    const store = await import("@/server/story/share-store");
    const story: GeneratedStory = { schemaVersion: 1, year: 2026, generatedAt: new Date().toISOString(), slides: [] };
    const ownerShare = await store.createShare(123, story);
    const otherShare = await store.createShare(456, story);

    expect(await store.deleteSharesForOwner(123)).toBe(1);
    expect(await store.readShare(ownerShare)).toBeNull();
    expect(await store.readShare(otherShare)).not.toBeNull();
  });

  it("indexes durable shares so account deletion can remove their Redis records", async () => {
    process.env.SHARE_KV_REST_API_URL = "https://redis.example.test";
    process.env.SHARE_KV_REST_API_TOKEN = "test-token";
    vi.resetModules();
    const requests: string[] = [];
    const id = "abcdefghijklmnopqrstuvwx12345678";
    vi.stubGlobal("fetch", vi.fn(async (input: string | URL | Request) => {
      const url = new URL(String(input));
      const command = decodeURIComponent(url.pathname.split("/")[1] ?? "");
      requests.push(command);
      const result = command === "smembers" ? [id] : "OK";
      return new Response(JSON.stringify({ result }), { status: 200 });
    }));

    const store = await import("@/server/story/share-store");
    const story: GeneratedStory = { schemaVersion: 1, year: 2026, generatedAt: new Date().toISOString(), slides: [] };
    await store.createShare(123, story);
    expect(await store.deleteSharesForOwner(123)).toBe(1);
    expect(requests).toEqual(["set", "sadd", "smembers", "del", "del"]);
  });

  it("clears every cached year for one GitHub token", async () => {
    const cache = await import("@/server/github/cache");
    const collector = await import("@/server/github/collect");
    const token = "delete-this-token";
    const hash = createHash("sha256").update(token).digest("hex");
    cache.setCached(`github-collection:${hash}:2020`, { private: "cached recap data" });
    cache.setCached(`github-collection:${hash}:2026`, { private: "cached recap data" });
    cache.setCached("github-collection:another-user:2026", { private: "keep this data" });

    collector.clearCollectionCache(token);

    expect(cache.getCached(`github-collection:${hash}:2020`)).toBeNull();
    expect(cache.getCached(`github-collection:${hash}:2026`)).toBeNull();
    expect(cache.getCached("github-collection:another-user:2026")).toEqual({ private: "keep this data" });
  });
});
