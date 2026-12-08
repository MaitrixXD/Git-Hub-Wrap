import { NextRequest, NextResponse } from "next/server";
import { clearAuthCookies, disconnectSession, getSessionFromCookies, TOKEN_COOKIE } from "@/server/auth/github-oauth";
import { clearCollectionCache } from "@/server/github/collect";

export async function POST(request: NextRequest) {
  const session = await getSessionFromCookies(request.cookies);
  const sessionCookie = request.cookies.get(TOKEN_COOKIE)?.value;
  if (session?.token) clearCollectionCache(session.token);
  const githubRevoked = await disconnectSession(sessionCookie);
  const response = NextResponse.json({ disconnected: true, githubRevoked }, { headers: { "Cache-Control": "no-store" } });
  clearAuthCookies(response);
  return response;
}
