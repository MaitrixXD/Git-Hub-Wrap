import type { CoverageItem, GitHubCollection, NormalizedRepository } from "@/shared/types/github";

export function languageDistribution(repositories: NormalizedRepository[]) {
  const totals = new Map<string, number>();
  for (const repository of repositories) {
    for (const language of repository.languages) totals.set(language.name, (totals.get(language.name) ?? 0) + language.bytes);
  }
  const total = Array.from(totals.values()).reduce((sum, bytes) => sum + bytes, 0);
  return Array.from(totals, ([name, bytes]) => ({ name, bytes, share: total ? bytes / total : 0 })).sort((a, b) => b.bytes - a.bytes);
}

export function contributionLevel(count: number, apiLevel: string) {
  if (count <= 0) return 0;
  const levels: Record<string, number> = { FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 };
  return levels[apiLevel] ?? 1;
}

export function emptyUnavailableCollection(input: { year: number; profile: GitHubCollection["profile"]; generatedAt: string }): GitHubCollection {
  const unavailable = (source: CoverageItem["source"], note: string): CoverageItem => ({ state: "unavailable", source, note });
  return {
    schemaVersion: 1,
    generatedAt: input.generatedAt,
    year: input.year,
    profile: input.profile,
    contributions: { total: null, days: [], totalCommitContributions: null, totalIssueContributions: null, totalPullRequestContributions: null, totalPullRequestReviewContributions: null, totalRepositoryContributions: null },
    repositories: [],
    languageTotals: [],
    activity: {
      commits: { total: null, items: [], coverage: unavailable("github_rest", "Authored commits were not collected.") },
      pullRequests: { total: null, items: [], coverage: unavailable("github_rest", "Pull requests were not collected.") },
      issues: { total: null, items: [], coverage: unavailable("github_rest", "Issues were not collected.") },
      reviews: { total: null, items: [], coverage: unavailable("github_graphql", "Reviews were not collected.") },
      mergedPullRequests: { total: null, items: [], coverage: unavailable("github_rest", "Merged pull requests were not collected.") },
      newRepositories: { total: null, repositories: [], coverage: unavailable("github_rest", "New repositories were not collected.") },
    },
    rateLimit: { remaining: null, resetAt: null },
    coverage: {
      profile: { state: "complete", source: "github_rest" },
      contributions: unavailable("github_graphql", "Contribution collection was not returned."),
      repositories: unavailable("github_rest", "Repository collection was not returned."),
      languages: unavailable("github_rest", "No repository language data was returned."),
      perRepositoryYearlyCommits: unavailable("github_rest", "The bounded collection did not enumerate per-repository annual commits."),
      privateRepositoryMetadata: unavailable("github_rest", "This release intentionally does not request private repository access."),
      activityTimestamps: unavailable("github_rest", "Commit timestamps were not enumerated in this collection pass."),
      repositoryScope: "public_owned_only",
    },
  };
}
