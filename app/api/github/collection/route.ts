import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getSessionFromCookies } from "@/server/auth/github-oauth";
import { collectGitHubData, hasCollectionCache } from "@/server/github/collect";
import { clearCache } from "@/server/github/cache";
import { GitHubApiError } from "@/server/github/errors";
import { calculateAnalytics } from "@/server/analytics";
import { generateStory } from "@/server/story/generate";
import { enforceRateLimit } from "@/server/security/rate-limit";
import type { GitHubCollectionErrorCode } from "@/shared/types/github";

export async function GET(request: NextRequest) {
  const session = await getSessionFromCookies(request.cookies);
  if (!session?.token || !session.profile) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!session.scopes.includes("read:user")) return NextResponse.json({ error: "scope_missing" }, { status: 403 });
  const yearParam = request.nextUrl.searchParams.get("year") ?? String(new Date().getUTCFullYear());
  const year = Number(yearParam);
  const currentYear = new Date().getUTCFullYear();
  if (!Number.isInteger(year) || year < 2008 || year > currentYear) return NextResponse.json({ error: "invalid_year", message: collectionErrorMessage("invalid_year") }, { status: 400 });
  const limited = await enforceRateLimit(request, { scope: "collection", subject: String(session.profile.id), limit: 30, windowSeconds: 300 });
  if (limited) return limited;
  if (request.nextUrl.searchParams.get("refresh") === "1") clearCacheForSession(session.token, year);
  try {
    const cacheHit = hasCollectionCache(session.token, year);
    const data = await collectGitHubData({
      userId: session.profile.id,
      login: session.profile.login,
      displayName: session.profile.name,
      avatarUrl: session.profile.avatar_url,
      profileUrl: session.profile.html_url,
      token: session.token,
      year,
    });
    const analytics = calculateAnalytics(data);
    const story = generateStory(analytics, data.profile.login, data.profile);
    return NextResponse.json({ data, analytics, story, cache: { hit: cacheHit, ttlSeconds: 300 } }, { headers: { "Cache-Control": "private, no-store", Vary: "Cookie" } });
  } catch (error) {
    const code: GitHubCollectionErrorCode = error instanceof GitHubApiError && error.code === "rate_limited" ? "rate_limited"
      : error instanceof GitHubApiError && error.code === "unauthorized" ? "unauthorized"
      : error instanceof GitHubApiError && error.code === "graphql_error" ? "github_graphql_error"
      : "github_unavailable";
    const retryAt = error instanceof GitHubApiError ? error.retryAt : null;
    const status = code === "rate_limited" ? 429 : code === "unauthorized" ? 401 : 502;
    return NextResponse.json({ error: code, message: collectionErrorMessage(code), retryAt }, { status, headers: { "Cache-Control": "private, no-store", Vary: "Cookie" } });
  }
}

function clearCacheForSession(token: string, year: number) {
  clearCache(`github-collection:${createHash("sha256").update(token).digest("hex")}:${year}`);
}

function collectionErrorMessage(code: GitHubCollectionErrorCode) {
  const messages: Record<GitHubCollectionErrorCode, string> = {
    unauthorized: "Your GitHub connection expired. Connect again to collect your recap data.",
    scope_missing: "The connection does not include the profile permission required for collection.",
    rate_limited: "GitHub is rate limiting this request. Wait until the listed retry time before trying again.",
    github_unavailable: "GitHub is temporarily unavailable. Try again later.",
    github_graphql_error: "GitHub could not return the requested contribution fields. Available repository data may still be collected.",
    invalid_year: "Choose a valid year from 2008 through the current year.",
    session_invalid: "The GitHub session could not be read. Connect again.",
  };
  return messages[code];
}
