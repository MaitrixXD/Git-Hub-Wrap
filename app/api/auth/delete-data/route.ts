import { NextRequest, NextResponse } from "next/server";
import { clearAuthCookies, disconnectSession, getSessionFromCookies, TOKEN_COOKIE } from "@/server/auth/github-oauth";
import { clearCollectionCache } from "@/server/github/collect";
import { deleteSharesForOwner } from "@/server/story/share-store";
import { enforceRateLimit } from "@/server/security/rate-limit";

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin && origin !== request.nextUrl.origin) {
    return NextResponse.json({ error: "invalid_origin" }, { status: 403, headers: { "Cache-Control": "no-store" } });
  }

  const session = await getSessionFromCookies(request.cookies);
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401, headers: { "Cache-Control": "no-store" } });
  const limited = await enforceRateLimit(request, { scope: "data-delete", subject: String(session.profile.id), limit: 3, windowSeconds: 900 });
  if (limited) return limited;

  let deletedShares: number;
  try {
    deletedShares = await deleteSharesForOwner(session.profile.id);
  } catch {
    return NextResponse.json({ error: "delete_unavailable", message: "Stored share links could not be deleted. Your GitHub connection is still active; please retry." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }

  clearCollectionCache(session.token);
  const githubRevoked = await disconnectSession(request.cookies.get(TOKEN_COOKIE)?.value);
  const response = NextResponse.json({ deleted: true, deletedShares, githubRevoked }, { headers: { "Cache-Control": "no-store" } });
  clearAuthCookies(response);
  return response;
}
