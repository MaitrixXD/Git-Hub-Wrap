import { NextRequest, NextResponse } from "next/server";
import { authErrorPath, clearAuthCookies, completeOAuth, createSessionCookie, setSessionCookie } from "@/server/auth/github-oauth";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  const denied = request.nextUrl.searchParams.get("error");
  if (denied) {
    const response = NextResponse.redirect(new URL("/connect?error=cancelled", request.url));
    clearAuthCookies(response);
    return response;
  }
  if (request.nextUrl.searchParams.has("error_description")) {
    const response = NextResponse.redirect(new URL("/connect?error=cancelled", request.url));
    clearAuthCookies(response);
    return response;
  }
  if (!code || !state) {
    const response = NextResponse.redirect(new URL(authErrorPath("oauth_failed"), request.url));
    clearAuthCookies(response);
    return response;
  }
  try {
    const result = await completeOAuth(request, code, state);
    const encrypted = await createSessionCookie(result.token, result.profile, result.scopes);
    const response = NextResponse.redirect(new URL(`/generating?connected=1&year=${result.year}`, request.url));
    setSessionCookie(response, encrypted);
    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    const slug = message === "OAUTH_STATE_INVALID" ? "state_invalid"
      : message === "OAUTH_IDENTITY_MISMATCH" ? "identity_mismatch"
      : message === "OAUTH_SCOPE_MISSING" ? "scope_missing"
      : message === "GITHUB_RATE_LIMITED" ? "rate_limited"
      : message.includes("NOT_CONFIGURED") || message.includes("SESSION_KEY") || message.startsWith("APP_URL") ? "not_configured"
      : "oauth_failed";
    const response = NextResponse.redirect(new URL(authErrorPath(slug), request.url));
    clearAuthCookies(response);
    return response;
  }
}
