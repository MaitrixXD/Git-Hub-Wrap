import { describe, expect, it } from "vitest";
import { vi } from "vitest";
vi.mock("server-only", () => ({}));
import { calculateAnalytics } from "@/server/analytics";
import { calculateLongestStreak, calculateMostActiveMonth, calculatePeakDay, contributionMetrics } from "@/server/analytics/contributions";
import { classifyDeveloperPersonality, classifyLanguagePersonality, assignDeveloperAward } from "@/server/analytics/rules";
import { generateStory } from "@/server/story/generate";
import type { GitHubCollection, NormalizedContributionDay, NormalizedRepository } from "@/shared/types/github";

const complete = { state: "complete", source: "github_graphql" } as const;
const partialRest = { state: "partial", source: "github_rest", note: "public scope only", truncated: true } as const;

function day(date: string, count: number): NormalizedContributionDay {
  return { date, count, weekday: new Date(`${date}T00:00:00Z`).getUTCDay(), level: count ? 1 : 0 };
}

function repo(id: number, stars: number, languages: NormalizedRepository["languages"] = []): NormalizedRepository {
  return { id, name: `repo-${id}`, fullName: `octo/repo-${id}`, description: null, url: `https://github.com/octo/repo-${id}`, ownerLogin: "octo", isOwned: true, createdAt: "2026-01-01T00:00:00Z", stars, forks: 0, primaryLanguage: null, languages, archived: false, fork: false };
}

function collection(overrides: Partial<GitHubCollection> = {}): GitHubCollection {
  const base: GitHubCollection = {
    schemaVersion: 1, generatedAt: "2026-12-07T00:00:00.000Z", year: 2026,
    profile: { id: 1, login: "octo", displayName: "Octo Cat", avatarUrl: "https://avatars.example/1", profileUrl: "https://github.com/octo" },
    contributions: { total: 3, days: [day("2026-01-01", 1), day("2026-01-02", 1), day("2026-01-03", 0), day("2026-02-01", 1)], totalCommitContributions: 2, totalIssueContributions: 1, totalPullRequestContributions: 1, totalPullRequestReviewContributions: 0, totalRepositoryContributions: 1 },
    repositories: [repo(1, 10, [{ name: "TypeScript", bytes: 90 }, { name: "CSS", bytes: 10 }])],
    languageTotals: [{ name: "TypeScript", bytes: 90, share: 0.9 }, { name: "CSS", bytes: 10, share: 0.1 }],
    activity: {
      commits: { total: null, items: [], coverage: { state: "unavailable", source: "github_rest", note: "not fetched" } },
      pullRequests: { total: null, items: [], coverage: { state: "unavailable", source: "github_rest", note: "not fetched" } },
      issues: { total: null, items: [], coverage: { state: "unavailable", source: "github_rest", note: "not fetched" } },
      reviews: { total: null, items: [], coverage: { state: "unavailable", source: "github_graphql", note: "not fetched" } },
      mergedPullRequests: { total: null, items: [], coverage: { state: "unavailable", source: "github_rest", note: "not fetched" } },
      newRepositories: { total: 1, repositories: [], coverage: { state: "partial", source: "github_rest", note: "public only" } },
    },
    rateLimit: { remaining: 4999, resetAt: null },
    coverage: {
      profile: { state: "complete", source: "github_rest" }, contributions: complete,
      repositories: partialRest, languages: partialRest,
      perRepositoryYearlyCommits: { state: "unavailable", source: "github_rest", note: "not fetched" },
      privateRepositoryMetadata: { state: "unavailable", source: "github_rest", note: "not in scope" },
      activityTimestamps: { state: "unavailable", source: "github_rest", note: "not fetched" },
      repositoryScope: "public_owned_only",
    },
  };
  return { ...base, ...overrides, contributions: overrides.contributions ?? base.contributions, coverage: overrides.coverage ?? base.coverage };
}

describe("contribution analytics", () => {
  it("calculates streak across sorted input, breaks on zero days and missing dates, earliest tie wins", () => {
    expect(calculateLongestStreak([day("2026-01-05", 1), day("2026-01-02", 1), day("2026-01-01", 1), day("2026-01-03", 0), day("2026-01-04", 1)])).toEqual({ days: 2, startDate: "2026-01-01", endDate: "2026-01-02" });
    expect(calculateLongestStreak([day("2026-01-01", 1), day("2026-01-03", 1)])).toEqual({ days: 1, startDate: "2026-01-01", endDate: "2026-01-01" });
  });

  it("recognizes complete leap-year streak dates when provided", () => {
    expect(calculateLongestStreak([day("2024-02-28", 1), day("2024-02-29", 2), day("2024-03-01", 1)])?.days).toBe(3);
  });

  it("calculates a zero streak for a complete zero-activity calendar", () => {
    expect(calculateLongestStreak([day("2026-01-01", 0), day("2026-01-02", 0)])).toEqual({ days: 0, startDate: null, endDate: null });
  });

  it("selects earliest month and day for ties and computes 12-month average", () => {
    const dates = [day("2026-01-01", 4), day("2026-02-01", 4)];
    expect(calculateMostActiveMonth(dates, 2026)).toMatchObject({ month: 1, label: "January", contributions: 4, averageMonthlyContributions: 8 / 12 });
    expect(calculatePeakDay(dates, 2026)).toEqual({ date: "2026-01-01", weekday: "Thursday", contributions: 4 });
  });

  it("does not add overlapping contribution categories to calendar total", () => {
    const metrics = contributionMetrics(collection());
    expect(metrics.totalContributions.value).toBe(3);
    expect(metrics.totalContributions.value).not.toBe(2 + 1 + 1 + 0);
  });

  it("marks partial source metrics partial and keeps the lower-bound warning", () => {
    const input = collection({ coverage: { ...collection().coverage, contributions: { state: "partial", source: "github_graphql", note: "truncated" } } });
    const metrics = contributionMetrics(input);
    expect(metrics.longestStreak.coverage).toBe("partial");
    expect(metrics.longestStreak.note).toContain("lower bound");
  });

  it("returns unavailable when contribution calendar coverage is unavailable", () => {
    const input = collection({ coverage: { ...collection().coverage, contributions: { state: "unavailable", source: "github_graphql", note: "denied" } } });
    expect(contributionMetrics(input).longestStreak.status).toBe("unavailable");
  });

  it("calculates an all-zero peak day without inventing activity", () => {
    expect(calculatePeakDay([day("2026-03-01", 0), day("2026-03-02", 0)], 2026)).toEqual({ date: "2026-03-01", weekday: "Sunday", contributions: 0 });
  });
});

describe("repository metrics and explainable rules", () => {
  it("chooses most-starred current snapshot deterministically", () => {
    const input = collection({ repositories: [repo(1, 5), repo(2, 9), repo(3, 9)] });
    expect(calculateAnalytics(input).metrics.mostStarredPublicOwnedRepository.value?.name).toBe("octo/repo-2");
  });

  it("does not assign language personality when language data is missing", () => {
    const input = collection({ languageTotals: [], coverage: { ...collection().coverage, languages: { state: "unavailable", source: "github_rest", note: "missing" } } });
    expect(classifyLanguagePersonality(input).status).toBe("unavailable");
  });

  it("classifies dominant language and polyglot by documented thresholds", () => {
    const input = collection({ languageTotals: [{ name: "Rust", bytes: 90, share: 0.9 }, { name: "C", bytes: 10, share: 0.1 }] });
    expect(classifyLanguagePersonality(input).value?.id).toBe("language-rust");
    const polyglot = collection({ languageTotals: ["A", "B", "C", "D", "E"].map((name) => ({ name, bytes: 20, share: 0.2 })) });
    expect(classifyLanguagePersonality(polyglot).value?.id).toBe("polyglot-developer");
  });

  it("uses personality priority and provides evidence for the winning rule", () => {
    const dates = Array.from({ length: 14 }, (_, index) => day(new Date(Date.UTC(2026, 0, index + 1)).toISOString().slice(0, 10), 1));
    const input = collection({ contributions: { ...collection().contributions, days: dates } });
    expect(classifyDeveloperPersonality(input).value?.id).toBe("consistent-coder");
    expect(classifyDeveloperPersonality(input).value?.evidence[0]).toContain("14 days");
    expect(assignDeveloperAward(input).value?.id).toBe("consistency-champion");
  });

  it("keeps unavailable source metrics unavailable in full report", () => {
    const report = calculateAnalytics(collection());
    expect(report.metrics.repositoryActivityRankedByYear.status).toBe("unavailable");
    expect(report.metrics.activeTimeWindow.status).toBe("unavailable");
    expect(report.metrics.openSourceImpact.status).toBe("unavailable");
    expect(report.coverage.excludedOrUnavailable.length).toBeGreaterThan(0);
  });

  it("keeps public-only repository count as partial even when the repo list is empty", () => {
    const input = collection({ repositories: [], coverage: { ...collection().coverage, repositories: { state: "partial", source: "github_rest", note: "public scope", truncated: true } } });
    const report = calculateAnalytics(input);
    expect(report.metrics.publicOwnedRepositoryCount.status).toBe("available");
    expect(report.metrics.publicOwnedRepositoryCount.value).toBe(0);
    expect(report.metrics.publicOwnedRepositoryCount.coverage).toBe("partial");
    expect(report.metrics.mostStarredPublicOwnedRepository.status).toBe("unavailable");
  });

  it("builds story slides only from calculated values and carries metric provenance", () => {
    const base = collection();
    const input = {
      ...base,
      activity: {
        ...base.activity,
        commits: { total: 2, items: [
          { sha: "first", repositoryFullName: "octo/repo-1", repositoryUrl: "https://github.com/octo/repo-1", url: "https://github.com/octo/repo-1/commit/first", authoredAt: "2026-01-01T10:00:00Z", message: "start" },
          { sha: "last", repositoryFullName: "octo/repo-1", repositoryUrl: "https://github.com/octo/repo-1", url: "https://github.com/octo/repo-1/commit/last", authoredAt: "2026-02-01T21:00:00Z", message: "finish" },
        ], coverage: complete },
        pullRequests: { total: 0, items: [], coverage: { state: "complete", source: "github_rest" as const } },
        issues: { total: 0, items: [], coverage: { state: "complete", source: "github_rest" as const } },
        mergedPullRequests: { total: 0, items: [], coverage: { state: "complete", source: "github_rest" as const } },
        reviews: { total: 0, items: [], coverage: complete },
      },
      coverage: { ...base.coverage, contributions: complete, languages: partialRest },
    } satisfies GitHubCollection;
    const analytics = calculateAnalytics(input);
    const story = generateStory(analytics, "octo");
    const summary = story.slides.find((item) => item.id === "year-in-one-sentence");
    const discovery = story.slides.find((item) => item.id === "discovery");
    expect(summary?.displayEligibility.eligible).toBe(true);
    expect(summary?.narrative).toContain("3 contributions across 3 active dates");
    expect(discovery?.narrative).toContain("2026-01-01");
    expect(discovery?.metrics.find((item) => item.id === "firstLastCommit")?.metric.definition).toContain("fetched records");
    expect(discovery?.visualizationData?.layout).toBe("discovery");
    expect(story.slides.every((item) => item.headline.length > 0 && item.type.length > 0)).toBe(true);
  });

  it("does not emit numeric story claims when a source metric is unavailable", () => {
    const input = collection({ contributions: { ...collection().contributions, total: null }, coverage: { ...collection().coverage, contributions: { state: "unavailable", source: "github_graphql", note: "denied" } } });
    const story = generateStory(calculateAnalytics(input), "octo");
    const summary = story.slides.find((item) => item.id === "year-in-one-sentence");
    expect(summary?.displayEligibility.eligible).toBe(false);
    expect(summary?.narrative).toContain("too limited");
    expect(story.slides.some((item) => item.id === "year-summary")).toBe(false);
  });
});

describe("identity reveal source rules", () => {
  it("distinguishes a retrieved zero calendar from missing contributions", () => {
    const base = collection();
    const zero = collection({ contributions: { ...base.contributions, days: [day("2026-01-01", 0)] } });
    expect(classifyDeveloperPersonality(zero).value?.id).toBe("quiet-year");
    const missing = collection({ coverage: { ...base.coverage, contributions: { state: "unavailable", source: "github_graphql" } } });
    expect(classifyDeveloperPersonality(missing).status).toBe("unavailable");
  });
  it("prefers the streak rule over repository presence", () => {
    const base = collection();
    const days = Array.from({length: 14}, (_,i)=>day(new Date(Date.UTC(2026,0,i+1)).toISOString().slice(0,10),1));
    expect(classifyDeveloperPersonality(collection({ contributions: { ...base.contributions, days } })).value?.id).toBe("consistent-coder");
  });
  it("uses the existing timezone conversion for commit windows", async () => {
    const { commitMetrics } = await import("@/server/analytics/activity");
    const base = collection();
    const commit = { sha: "abc", repositoryFullName: "octo/repo", repositoryUrl: "https://github.com/octo/repo", url: "https://github.com/octo/repo", authoredAt: "2026-01-01T00:00:00Z", message: "sample" };
    const input = collection({ activity: { ...base.activity, commits: { total: 1, items: [commit], coverage: partialRest } } });
    expect(commitMetrics(input, "UTC").activeTimeWindow.value?.dominantWindow).toBe("night_owl");
    expect(commitMetrics(input, "Asia/Kolkata").activeTimeWindow.value?.dominantWindow).toBe("early_bird");
  });
});
