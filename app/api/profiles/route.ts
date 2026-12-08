import { NextRequest, NextResponse } from "next/server";
import { fetchGitHubProfile, validateGitHubProfileUrl } from "@/server/auth/github-oauth";
import { enforceRateLimit } from "@/server/security/rate-limit";

export async function POST(request: NextRequest) {
  const limited = await enforceRateLimit(request, { scope: "profile-lookup", limit: 20, windowSeconds: 600 });
  if (limited) return limited;
  let body: { profileUrl?: unknown };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "invalid_request" }, { status: 400 }); }
  if (typeof body.profileUrl !== "string") return NextResponse.json({ error: "invalid_profile_url" }, { status: 400 });
  const parsed = validateGitHubProfileUrl(body.profileUrl);
  if (!parsed) return NextResponse.json({ error: "invalid_profile_url", message: "Enter a GitHub profile URL such as https://github.com/username." }, { status: 400 });
  try {
    const profile = await fetchGitHubProfile(parsed.username);
    if (!profile) return NextResponse.json({ error: "profile_not_found" }, { status: 404 });
    return NextResponse.json({ profile: { login: profile.login, name: profile.name, avatarUrl: profile.avatar_url, profileUrl: profile.html_url } }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    if (code === "GITHUB_RATE_LIMITED") return NextResponse.json({ error: "rate_limited", message: "GitHub is temporarily limiting profile lookups. Please try again shortly." }, { status: 429 });
    return NextResponse.json({ error: "profile_unavailable", message: "GitHub could not be reached right now. Please try again." }, { status: 502 });
  }
}
