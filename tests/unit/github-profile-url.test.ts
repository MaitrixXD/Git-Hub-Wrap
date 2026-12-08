import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { validateGitHubProfileUrl } from "@/server/auth/github-oauth";

describe("validateGitHubProfileUrl", () => {
  it("accepts canonical profile URLs and bare github domains", () => {
    expect(validateGitHubProfileUrl("https://github.com/octocat")).toMatchObject({ username: "octocat", canonicalUrl: "https://github.com/octocat" });
    expect(validateGitHubProfileUrl("github.com/OctoCat/")?.username).toBe("OctoCat");
  });

  it.each([
    "https://github.com/octocat/repo",
    "https://github.com.evil.example/octocat",
    "http://github.com/octocat",
    "https://github.com/octo--cat",
    "https://user@github.com/octocat",
    "https://github.com/octocat?tab=repositories",
    "https://github.com:444/octocat",
    "https://octocat@github.com",
    "https://github.com@attacker.invalid/octocat",
    "",
  ])("rejects unsafe or non-profile URL %s", (value) => {
    expect(validateGitHubProfileUrl(value)).toBeNull();
  });
});
