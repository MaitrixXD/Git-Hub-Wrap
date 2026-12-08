import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  disconnectSession: vi.fn(),
  clearCollectionCache: vi.fn(),
  deleteSharesForOwner: vi.fn(),
  enforceRateLimit: vi.fn(async () => null),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/server/auth/github-oauth", () => ({
  TOKEN_COOKIE: "cw_github_session",
  clearAuthCookies: (response: Response) => response.headers.append("set-cookie", "cw_github_session=; Max-Age=0"),
  disconnectSession: mocks.disconnectSession,
  getSessionFromCookies: mocks.getSession,
}));
vi.mock("@/server/github/collect", () => ({ clearCollectionCache: mocks.clearCollectionCache }));
vi.mock("@/server/story/share-store", () => ({ deleteSharesForOwner: mocks.deleteSharesForOwner }));
vi.mock("@/server/security/rate-limit", () => ({ enforceRateLimit: mocks.enforceRateLimit }));

import { POST } from "@/app/api/auth/delete-data/route";

function request(origin = "http://localhost:3003") {
  return new NextRequest("http://localhost:3003/api/auth/delete-data", {
    method: "POST",
    headers: { origin, cookie: "cw_github_session=encrypted-session" },
  });
}

describe("delete data endpoint", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getSession.mockResolvedValue({ token: "secret-token", profile: { id: 123 } });
    mocks.disconnectSession.mockResolvedValue(true);
    mocks.deleteSharesForOwner.mockResolvedValue(2);
  });

  it("rejects cross-origin requests before reading or deleting user data", async () => {
    const response = await POST(request("https://attacker.example"));

    expect(response.status).toBe(403);
    expect(mocks.getSession).not.toHaveBeenCalled();
    expect(mocks.deleteSharesForOwner).not.toHaveBeenCalled();
  });

  it("requires a valid GitHub session", async () => {
    mocks.getSession.mockResolvedValue(null);

    const response = await POST(request());

    expect(response.status).toBe(401);
    expect(mocks.deleteSharesForOwner).not.toHaveBeenCalled();
  });

  it("deletes shares, clears cache, revokes GitHub authorization, and clears the cookie", async () => {
    const response = await POST(request());

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ deleted: true, deletedShares: 2, githubRevoked: true });
    expect(mocks.deleteSharesForOwner).toHaveBeenCalledWith(123);
    expect(mocks.clearCollectionCache).toHaveBeenCalledWith("secret-token");
    expect(mocks.disconnectSession).toHaveBeenCalledWith("encrypted-session");
    expect(response.headers.get("set-cookie")).toContain("Max-Age=0");
  });

  it("keeps the session active if persisted share deletion fails", async () => {
    mocks.deleteSharesForOwner.mockRejectedValue(new Error("storage offline"));

    const response = await POST(request());

    expect(response.status).toBe(503);
    expect(mocks.clearCollectionCache).not.toHaveBeenCalled();
    expect(mocks.disconnectSession).not.toHaveBeenCalled();
  });
});
