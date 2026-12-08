import "server-only";
import { randomBytes } from "node:crypto";
import type { GeneratedStory } from "@/shared/types/story";
import { redisCommand, redisRestConfigured } from "@/server/storage/redis-rest";

type Share = { id: string; ownerId: number; active: boolean; createdAt: string; expiresAt: string | null; story: GeneratedStory };
export type ShareListing = { id: string; year: number; createdAt: string; expiresAt: string | null; expired: boolean };
const directory = process.env.CODEWRAPPED_DATA_DIR ?? (process.env.NODE_ENV === "development" ? ".data" : undefined);
const SHARE_PREFIX = "codewrapped:share:";
const OWNER_PREFIX = "codewrapped:owner-shares:";

function ownerIndexKey(ownerId: number) { return `${OWNER_PREFIX}${ownerId}`; }

export async function createShare(ownerId: number, story: GeneratedStory, expiryDays: 1 | 7 | 30 | null = 30) {
  const id = randomBytes(24).toString("base64url");
  const createdAt = new Date();
  const expiresAt = expiryDays === null ? null : new Date(createdAt.getTime() + expiryDays * 86_400_000).toISOString();
  const record: Share = { id, ownerId, active: true, createdAt: createdAt.toISOString(), expiresAt, story };
  if (redisRestConfigured()) {
    const ttl = expiryDays === null ? [] : ["EX", expiryDays * 86_400];
    await redisCommand("SET", `${SHARE_PREFIX}${id}`, JSON.stringify(record), ...ttl);
    try {
      await redisCommand("SADD", ownerIndexKey(ownerId), id);
    } catch (error) {
      await redisCommand("DEL", `${SHARE_PREFIX}${id}`).catch(() => undefined);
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
    if (redisRestConfigured()) {
      const result = await redisCommand<unknown>("GET", `${SHARE_PREFIX}${id}`);
      raw = typeof result === "string" ? result : null;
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
  if (redisRestConfigured()) {
    const index = await redisCommand<unknown>("SMEMBERS", ownerIndexKey(ownerId));
    const ids = Array.isArray(index) ? index.filter((id): id is string => typeof id === "string" && /^[A-Za-z0-9_-]{32}$/.test(id)) : [];
    const expiredIds: string[] = [];
    for (const id of ids) {
      try {
        const response = await redisCommand<unknown>("GET", `${SHARE_PREFIX}${id}`);
        if (typeof response !== "string") { expiredIds.push(id); continue; }
        const record = JSON.parse(response) as Share;
        if (record.ownerId === ownerId) records.push(record);
      } catch {
        expiredIds.push(id);
      }
    }
    if (expiredIds.length) await redisCommand("SREM", ownerIndexKey(ownerId), ...expiredIds).catch(() => undefined);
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
  if (redisRestConfigured()) {
    await redisCommand("SET", `${SHARE_PREFIX}${id}`, JSON.stringify(record));
    return true;
  }
  if (!directory) return false;
  const { promises: fs } = await import("node:fs");
  const path = await import("node:path");
  await fs.writeFile(path.join(directory, "shares", `${id}.json`), JSON.stringify(record), { mode: 0o600 });
  return true;
}

export async function deleteSharesForOwner(ownerId: number): Promise<number> {
  if (redisRestConfigured()) {
    const index = await redisCommand<unknown>("SMEMBERS", ownerIndexKey(ownerId));
    const ids = Array.isArray(index) ? index.filter((id): id is string => typeof id === "string" && /^[A-Za-z0-9_-]{32}$/.test(id)) : [];
    for (const id of ids) await redisCommand("DEL", `${SHARE_PREFIX}${id}`);
    await redisCommand("DEL", ownerIndexKey(ownerId));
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
