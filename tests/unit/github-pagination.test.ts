import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { getNextPage } from "@/server/github/rest/repositories";
import { isRateLimited, rateLimitDetails } from "@/server/github/rate-limit";

describe("GitHub REST pagination and rate-limit headers", () => {
  it("follows next relation from Link headers", () => {
    expect(getNextPage('<https://api.github.com/users/octocat/repos?page=2>; rel="next", <https://api.github.com/users/octocat/repos?page=4>; rel="last"', "/users/octocat/repos")).toBe("https://api.github.com/users/octocat/repos?page=2");
    expect(getNextPage(null)).toBeNull();
  });

  it("rejects pagination links outside the repository endpoint", () => {
    expect(() => getNextPage('<https://attacker.invalid/steal>; rel="next"', "/users/octocat/repos")).toThrow();
  });

  it("reads reset and retry headers for wait messaging", () => {
    const headers = new Headers({ "x-ratelimit-remaining": "0", "x-ratelimit-reset": "1900000000" });
    expect(rateLimitDetails(headers)).toMatchObject({ remaining: 0, resetAt: new Date(1900000000 * 1000).toISOString(), retryAt: new Date(1900000000 * 1000).toISOString() });
    expect(isRateLimited(403, headers)).toBe(true);
    expect(isRateLimited(403, new Headers())).toBe(false);
  });
});
