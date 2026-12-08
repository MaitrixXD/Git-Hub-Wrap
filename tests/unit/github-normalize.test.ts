import { describe, expect, it } from "vitest";
import { contributionLevel, languageDistribution } from "@/server/github/normalize";
import type { NormalizedRepository } from "@/shared/types/github";

const repository = (id: number, languages: NormalizedRepository["languages"]): NormalizedRepository => ({
  id, name: `repo-${id}`, fullName: `octocat/repo-${id}`, description: null, url: "https://github.com/octocat/repo", ownerLogin: "octocat", isOwned: true, createdAt: "2026-01-01T00:00:00Z", stars: 0, forks: 0, primaryLanguage: null, languages, archived: false, fork: false,
});

describe("languageDistribution", () => {
  it("aggregates repository bytes, computes shares, and sorts descending", () => {
    expect(languageDistribution([
      repository(1, [{ name: "TypeScript", bytes: 300 }, { name: "CSS", bytes: 100 }]),
      repository(2, [{ name: "TypeScript", bytes: 100 }, { name: "JavaScript", bytes: 100 }]),
    ])).toEqual([
      { name: "TypeScript", bytes: 400, share: 2 / 3 },
      { name: "CSS", bytes: 100, share: 1 / 6 },
      { name: "JavaScript", bytes: 100, share: 1 / 6 },
    ]);
  });

  it("returns an empty distribution for repositories with no language byte counts", () => {
    expect(languageDistribution([repository(1, [])])).toEqual([]);
  });

  it("normalizes GitHub contribution intensity levels", () => {
    expect(contributionLevel(0, "FOURTH_QUARTILE")).toBe(0);
    expect(contributionLevel(3, "THIRD_QUARTILE")).toBe(3);
    expect(contributionLevel(1, "UNKNOWN")).toBe(1);
  });
});
