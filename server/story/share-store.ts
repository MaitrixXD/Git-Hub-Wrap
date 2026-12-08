import "server-only";
import { randomBytes } from "node:crypto";
import type { GeneratedStory } from "@/shared/types/story";

type Share = { id: string; ownerId: number; active: boolean; createdAt: string; expiresAt: string | null; story: GeneratedStory };
export type ShareListing = { id: string; year: number; createdAt: string; expiresAt: string | null; expired: boolean };
type RedisResult = { result: unknown };

const endpoint = process.env.SHARE_KV_REST_API_URL?.trim();
const token = process.env.SHARE_KV_REST_API_TOKEN?.trim();
const directory = process.env.CODEWRAPPED_DATA_DIR ?? (process.env.NODE_ENV === "development" ? ".data" : undefined);
const SHARE_PREFIX = "codewrapped:share:";
const OWNER_PREFIX = "codewrapped:owner-shares:";

function ownerIndexKey(ownerId: number) { return `${OWNER_PREFIX}${ownerId}`; }

async function remote(command: string, ...args: string[]): Promise<RedisResult> {
  if (!endpoint || !token) throw new Error("SHARE_STORE_NOT_CONFIGURED");
  const response = await fetch(`${endpoint.replace(/\/$/, "")}/${[command, ...args].map(encodeURIComponent).join("/")}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!response.ok) throw new Error("SHARE_STORE_UNAVAILABLE");
  return response.json() as Promise<RedisResult>;
}

export async function createShare(ownerId: number, story: GeneratedStory, expiryDays: 1 | 7 | 30 | null = 30) {
  const id = randomBytes(24).toString("base64url");
  const createdAt = new Date();
  const expiresAt = expiryDays === null ? null : new Date(createdAt.getTime() + expiryDays * 86_400_000).toISOString();
  const record: Share = { id, ownerId, active: true, createdAt: createdAt.toISOString(), expiresAt, story };
  if (endpoint && token) {
    const ttl = expiryDays === null ? [] : ["ex", String(expiryDays * 86_400)];
    await remote("set", `${SHARE_PREFIX}${id}`, JSON.stringify(record), ...ttl);
    try {
      await remote("sadd", ownerIndexKey(ownerId), id);
    } catch (error) {
      await remote("del", `${SHARE_PREFIX}${id}`).catch(() => undefined);
      throw error;
    }
    return id;
  }
  if (!directory) throw new Error("SHARE_STORE_NOT_CONFIGURED");
  const { promises: fs } = await import("node:fs");
  const path = await import("node:path");
  const dir = path.join(directory, "shares");
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, `${id}.json`), JSON.stringify(record), { mode: 0o600, flag: "wx" });
  return id;
}

export async function readShare(id: string): Promise<Share | null> {
  if (!/^[A-Za-z0-9_-]{32}$/.test(id)) return null;
  try {
    let raw: string | null = null;
    if (endpoint && token) {
      const result = await remote("get", `${SHARE_PREFIX}${id}`);
      raw = typeof result.result === "string" ? result.result : null;
    } else if (directory) {
      const { promises: fs } = await import("node:fs");
      const path = await import("node:path");
      raw = await fs.readFile(path.join(directory, "shares", `${id}.json`), "utf8");
    } else return null;
    if (!raw) return null;
    const record = JSON.parse(raw) as Share;
    if (!record.active || (record.expiresAt && Date.now() >= Date.parse(record.expiresAt))) return null;
    return record;
  } catch {
    return null;
  }
}

export async function listSharesForOwner(ownerId: number): Promise<ShareListing[]> {
  const records: Share[] = [];
  if (endpoint && token) {
    const index = await remote("smembers", ownerIndexKey(ownerId));
    const ids = Array.isArray(index.result) ? index.result.filter((id): id is string => typeof id === "string" && /^[A-Za-z0-9_-]{32}$/.test(id)) : [];
    const expiredIds: string[] = [];
    for (const id of ids) {
      try {
        const response = await remote("get", `${SHARE_PREFIX}${id}`);
        if (typeof response.result !== "string") { expiredIds.push(id); continue; }
        const record = JSON.parse(response.result) as Share;
        if (record.ownerId === ownerId) records.push(record);
      } catch {
        expiredIds.push(id);
      }
    }
    if (expiredIds.length) await remote("srem", ownerIndexKey(ownerId), ...expiredIds).catch(() => undefined);
  } else if (directory) {
    const { promises: fs } = await import("node:fs");
    const path = await import("node:path");
    const dir = path.join(directory, "shares");
    let files: string[];
    try { files = await fs.readdir(dir); } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
      throw error;
    }
    for (const file of files) {
      if (!/^[A-Za-z0-9_-]{32}\.json$/.test(file)) continue;
      try {
        const record = JSON.parse(await fs.readFile(path.join(dir, file), "utf8")) as Share;
        if (record.ownerId === ownerId) records.push(record);
      } catch { /* Ignore unreadable share records; deletion can still remove them. */ }
    }
  } else {
    throw new Error("SHARE_STORE_NOT_CONFIGURED");
  }
  return records.filter((record) => record.active).map((record) => ({
    id: record.id,
    year: record.story.year,
    createdAt: record.createdAt,
    expiresAt: record.expiresAt ?? null,
    expired: Boolean(record.expiresAt && Date.now() >= Date.parse(record.expiresAt)),
  })).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function revokeShare(id: string, ownerId: number) {
  const record = await readShare(id);
  if (!record || record.ownerId !== ownerId) return false;
  record.active = false;
  if (endpoint && token) {
    await remote("set", `${SHARE_PREFIX}${id}`, JSON.stringify(record));
    return true;
  }
  if (!directory) return false;
  const { promises: fs } = await import("node:fs");
  const path = await import("node:path");
  await fs.writeFile(path.join(directory, "shares", `${id}.json`), JSON.stringify(record), { mode: 0o600 });
  return true;
}

export async function deleteSharesForOwner(ownerId: number): Promise<number> {
  if (endpoint && token) {
    const index = await remote("smembers", ownerIndexKey(ownerId));
    const ids = Array.isArray(index.result) ? index.result.filter((id): id is string => typeof id === "string" && /^[A-Za-z0-9_-]{32}$/.test(id)) : [];
    for (const id of ids) await remote("del", `${SHARE_PREFIX}${id}`);
    await remote("del", ownerIndexKey(ownerId));
    return ids.length;
  }
  if (!directory) throw new Error("SHARE_STORE_NOT_CONFIGURED");
  const { promises: fs } = await import("node:fs");
  const path = await import("node:path");
  const dir = path.join(directory, "shares");
  let files: string[];
  try { files = await fs.readdir(dir); } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return 0;
    throw error;
  }
  let deleted = 0;
  for (const file of files) {
    if (!/^[A-Za-z0-9_-]{32}\.json$/.test(file)) continue;
    const filePath = path.join(dir, file);
    try {
      const record = JSON.parse(await fs.readFile(filePath, "utf8")) as Partial<Share>;
      if (record.ownerId === ownerId) {
        await fs.unlink(filePath);
        deleted += 1;
      }
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
  }
  return deleted;
}
