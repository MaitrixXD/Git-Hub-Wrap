import { NextRequest, NextResponse } from "next/server";
import { authErrorPath, beginOAuth, validateGitHubProfileUrl, validateAuthorizationProfile } from "@/server/auth/github-oauth";
import { enforceRateLimit } from "@/server/security/rate-limit";

export async function GET(request: NextRequest) {
  const limited = await enforceRateLimit(request, { scope: "oauth-start", limit: 10, windowSeconds: 600 });
  if (limited) return NextResponse.redirect(new URL(authErrorPath("rate_limited"), request.url));
  const profile = request.nextUrl.searchParams.get("profile") ?? "";
  const yearParam = Number(request.nextUrl.searchParams.get("year"));
  const year = Number.isInteger(yearParam) && yearParam >= 2008 && yearParam <= new Date().getUTCFullYear() ? yearParam : new Date().getUTCFullYear();
  const parsed = validateGitHubProfileUrl(profile);
  if (!parsed) return NextResponse.redirect(new URL(authErrorPath("invalid_profile"), request.url));
  try {
    const user = await validateAuthorizationProfile(parsed.username);
    if (!user) return NextResponse.redirect(new URL(authErrorPath("profile_not_found"), request.url));
    const { authorize, authState } = await beginOAuth(user.login, year);
    const response = NextResponse.redirect(authorize);
    response.cookies.set("cw_oauth_state", authState, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 600 });
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    const slug = code === "GITHUB_OAUTH_NOT_CONFIGURED" || code.includes("SESSION_KEY") || code.startsWith("APP_URL") ? "not_configured" : code === "GITHUB_RATE_LIMITED" ? "rate_limited" : "profile_unavailable";
    return NextResponse.redirect(new URL(authErrorPath(slug), request.url));
  }
}
