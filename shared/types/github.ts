export type CoverageState = "complete" | "partial" | "unavailable";

export type GitHubSessionProfile = { id: number; login: string; name: string | null; avatar_url: string; html_url: string };

export type CoverageItem = {
  state: CoverageState;
  source: "github_graphql" | "github_rest" | "derived";
  note?: string;
  observedPages?: number;
  truncated?: boolean;
};

export type NormalizedContributionDay = {
  date: string;
  weekday: number;
  count: number;
  level: number;
};

export type NormalizedRepository = {
  id: number;
  name: string;
  fullName: string;
  description: string | null;
  url: string;
  ownerLogin: string;
  isOwned: boolean;
  createdAt: string;
  stars: number;
  forks: number;
  primaryLanguage: string | null;
  languages: Array<{ name: string; bytes: number }>;
  archived: boolean;
  fork: boolean;
};

export type NormalizedCommit = { sha: string; repositoryFullName: string; repositoryUrl: string; url: string; authoredAt: string; message: string };
export type NormalizedActivityItem = { id: number; number: number; kind: "pull_request" | "issue"; title: string; url: string; repositoryFullName: string; repositoryUrl: string; createdAt: string; closedAt: string | null; merged: boolean };

export type ActivityCategory<T> = { total: number | null; items: T[]; coverage: CoverageItem };

export type GitHubCollection = {
  schemaVersion: 1;
  generatedAt: string;
  year: number;
  profile: { id: number; login: string; displayName: string | null; avatarUrl: string; profileUrl: string };
  contributions: {
    total: number | null;
    days: NormalizedContributionDay[];
    totalCommitContributions: number | null;
    totalIssueContributions: number | null;
    totalPullRequestContributions: number | null;
    totalPullRequestReviewContributions: number | null;
    totalRepositoryContributions: number | null;
  };
  repositories: NormalizedRepository[];
  languageTotals: Array<{ name: string; bytes: number; share: number }>;
  activity: {
    commits: ActivityCategory<NormalizedCommit>;
    pullRequests: ActivityCategory<NormalizedActivityItem>;
    issues: ActivityCategory<NormalizedActivityItem>;
    reviews: ActivityCategory<never>;
    mergedPullRequests: ActivityCategory<NormalizedActivityItem>;
    newRepositories: { total: number | null; repositories: NormalizedRepository[]; coverage: CoverageItem };
  };
  rateLimit: { remaining: number | null; resetAt: string | null };
  coverage: {
    profile: CoverageItem;
    contributions: CoverageItem;
    repositories: CoverageItem;
    languages: CoverageItem;
    perRepositoryYearlyCommits: CoverageItem;
    privateRepositoryMetadata: CoverageItem;
    activityTimestamps: CoverageItem;
    repositoryScope: "public_owned_only";
  };
};

export type GitHubCollectionErrorCode = "unauthorized" | "scope_missing" | "rate_limited" | "github_unavailable" | "github_graphql_error" | "invalid_year" | "session_invalid";
