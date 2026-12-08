import { NextRequest, NextResponse } from "next/server";
import { getSessionFromCookies } from "@/server/auth/github-oauth";
import { collectGitHubData } from "@/server/github/collect";
import { calculateAnalytics } from "@/server/analytics";
import { generateStory } from "@/server/story/generate";
import { createShare, listSharesForOwner } from "@/server/story/share-store";
import { enforceRateLimit } from "@/server/security/rate-limit";

export async function GET(request: NextRequest) {
  const session = await getSessionFromCookies(request.cookies);
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const limited = await enforceRateLimit(request, { scope: "share-list", subject: String(session.profile.id), limit: 60, windowSeconds: 3600 });
  if (limited) return limited;
  try {
    const shares = await listSharesForOwner(session.profile.id);
    return NextResponse.json({ shares: shares.map((share) => ({ ...share, url: `${request.nextUrl.origin}/share/${share.id}` })) }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "share_list_failed", message: "Saved share links are temporarily unavailable." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}

export async function POST(request: NextRequest) {
  const session = await getSessionFromCookies(request.cookies);
  if (!session) return NextResponse.json({ error: "unauthorized", message: "Reconnect GitHub before creating a share link." }, { status: 401 });
  const limited = await enforceRateLimit(request, { scope: "share-create", subject: String(session.profile.id), limit: 10, windowSeconds: 3600 });
  if (limited) return limited;

  const body: unknown = await request.json().catch(() => null);
  const year = body && typeof body === "object" && "year" in body ? (body as { year?: unknown }).year : new Date().getUTCFullYear();
  const expiryDays = body && typeof body === "object" && "expiryDays" in body ? (body as { expiryDays?: unknown }).expiryDays : 30;
  if (typeof year !== "number" || !Number.isInteger(year) || year < 2008 || year > new Date().getUTCFullYear()) return NextResponse.json({ error: "invalid_year" }, { status: 400 });
  if (expiryDays !== null && expiryDays !== 1 && expiryDays !== 7 && expiryDays !== 30) return NextResponse.json({ error: "invalid_expiry" }, { status: 400 });
  try {
    const profile = session.profile;
    const data = await collectGitHubData({ userId: profile.id, login: profile.login, displayName: profile.name, avatarUrl: profile.avatar_url, profileUrl: profile.html_url, token: session.token, year });
    const story = generateStory(calculateAnalytics(data), profile.login, data.profile);
    const id = await createShare(profile.id, story, expiryDays);
    return NextResponse.json({ id, url: `${request.nextUrl.origin}/share/${id}` }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    const unconfigured = code === "SHARE_STORE_NOT_CONFIGURED";
    const invalidConfiguration = code === "REDIS_REST_CONFIGURATION_INCOMPLETE" || code === "REDIS_REST_CONFIGURATION_INVALID";
    const storageUnavailable = code === "REDIS_REST_UNAVAILABLE";
    return NextResponse.json({
      error: unconfigured ? "share_store_not_configured" : invalidConfiguration ? "share_store_configuration_invalid" : storageUnavailable ? "share_store_unavailable" : "share_create_failed",
      message: unconfigured
        ? "Share links need durable storage. Add SHARE_KV_REST_API_URL and SHARE_KV_REST_API_TOKEN to this deployment, then redeploy."
        : invalidConfiguration
          ? "The share storage settings are incomplete or invalid. Check the Redis REST URL and token, then redeploy."
          : storageUnavailable
            ? "The share storage service could not be reached. Check its URL, token, and service status, then try again."
            : "The share link could not be created. Try again.",
    }, { status: unconfigured || invalidConfiguration || storageUnavailable ? 503 : 502, headers: { "Cache-Control": "no-store" } });
  }
}
